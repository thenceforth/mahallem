-- 141: İş ilanı şikâyeti + işletme sayfasında açık pozisyonlar
begin;

-- 1) Durum ve şikâyet hedef türü genişlet
alter table public.business_jobs drop constraint if exists business_jobs_status_check;
alter table public.business_jobs add constraint business_jobs_status_check check (status in ('active','closed','hidden'));

do $$ declare c record; begin
  for c in select conname from pg_constraint
    where conrelid = 'public.reports'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%target_type%'
  loop execute format('alter table public.reports drop constraint %I', c.conname); end loop;
end $$;
alter table public.reports add constraint reports_target_type_check
  check (target_type in ('post','comment','profile','business','group','message','job'));

-- 2) job_save: gizlenmiş ilan işletme tarafından yeniden açılamaz / düzenlenemez
create or replace function public.job_save(
  p_business_id uuid, p_id uuid, p_title text, p_description text, p_employment text,
  p_salary text, p_expires date, p_status text default 'active')
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare
  v_id uuid; v_title text := trim(coalesce(p_title,''));
  v_emp text := lower(trim(coalesce(p_employment,'tam')));
  v_status text := case when lower(trim(coalesce(p_status,'active'))) = 'closed' then 'closed' else 'active' end;
  v_exp date := coalesce(p_expires, current_date + 30);
begin
  if auth.uid() is null or not public.is_business_manager(p_business_id) then raise exception 'Bu işletmeyi yönetme yetkin yok.'; end if;
  if not exists (select 1 from public.businesses b where b.id = p_business_id and b.status = 'active') then raise exception 'İşletme hesabın aktif değil.'; end if;
  if not public.business_module_entitled(p_business_id, 'ilan') then raise exception 'İş ilanları modülü bu işletmede aktif değil.'; end if;
  if char_length(v_title) < 3 or char_length(v_title) > 120 then raise exception 'İlan başlığı 3–120 karakter olmalı.'; end if;
  if char_length(coalesce(p_description,'')) > 2000 then raise exception 'Açıklama en fazla 2000 karakter olabilir.'; end if;
  if v_emp not in ('tam','yari','sezonluk','gunluk','staj') then v_emp := 'tam'; end if;
  if v_exp < current_date or v_exp > current_date + 90 then raise exception 'Son başvuru tarihi bugün ile 90 gün sonrası arasında olmalı.'; end if;
  if p_id is null then
    if v_status = 'active' and (select count(*) from public.business_jobs where business_id = p_business_id and status = 'active' and expires_at >= current_date) >= 10 then
      raise exception 'Aynı anda en fazla 10 aktif ilanın olabilir.';
    end if;
    insert into public.business_jobs (business_id, title, description, employment, salary_text, status, expires_at)
    values (p_business_id, v_title, nullif(trim(coalesce(p_description,'')),''), v_emp, left(nullif(trim(coalesce(p_salary,'')),''),60), v_status, v_exp)
    returning id into v_id;
  else
    if exists (select 1 from public.business_jobs where id = p_id and business_id = p_business_id and status = 'hidden') then
      raise exception 'Bu ilan şikâyetler nedeniyle incelemeye alındı; moderasyon kararına kadar düzenlenemez.';
    end if;
    update public.business_jobs set title = v_title, description = nullif(trim(coalesce(p_description,'')),''), employment = v_emp,
      salary_text = left(nullif(trim(coalesce(p_salary,'')),''),60), status = v_status, expires_at = v_exp, updated_at = now()
    where id = p_id and business_id = p_business_id returning id into v_id;
    if v_id is null then raise exception 'İlan bulunamadı.'; end if;
  end if;
  return v_id;
end $$;

-- 3) Sakin: ilanı şikâyet et
create or replace function public.job_report(p_job_id uuid, p_reason text, p_note text default '')
returns void language plpgsql security definer set search_path to 'public' as $$
declare
  v_uid uuid := auth.uid(); jb record; v_reason text := lower(trim(coalesce(p_reason,''))); v_label text; v_note text := nullif(trim(coalesce(p_note,'')),'');
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not public.has_current_age_and_consent() then raise exception 'Devam etmek için KVKK ve kullanım koşulları onayı gerekli.'; end if;
  v_label := case v_reason
    when 'ayrimci' then 'İlan ayrımcı' when 'sahte' then 'Sahte veya yanıltıcı ilan'
    when 'dolandiricilik' then 'Dolandırıcılık şüphesi (ön ödeme/para isteme)' when 'uygunsuz' then 'Uygunsuz içerik'
    when 'diger' then 'Diğer' else null end;
  if v_label is null then raise exception 'Şikâyet nedenini seç.'; end if;
  if v_note is not null and char_length(v_note) > 500 then raise exception 'Not en fazla 500 karakter olabilir.'; end if;
  select j.id, j.business_id into jb from public.business_jobs j join public.businesses b on b.id = j.business_id
    where j.id = p_job_id and j.status = 'active' and b.status = 'active';
  if jb.id is null then raise exception 'Bu ilan artık yayında değil.'; end if;
  if public.is_business_manager(jb.business_id) then raise exception 'Kendi ilanını şikâyet edemezsin.'; end if;
  if exists (select 1 from public.reports where reporter_id = v_uid and target_type = 'job' and target_id = p_job_id::text) then
    raise exception 'Bu ilanı zaten bildirdin.';
  end if;
  insert into public.reports (reporter_id, target_type, target_id, reason, note) values (v_uid, 'job', p_job_id::text, v_label, v_note);
end $$;

-- 4) 3 farklı kişi şikâyet ederse ilan otomatik gizlenir
create or replace function public.auto_hide_reported_job()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_n int; v_biz uuid; v_owner uuid; v_title text;
begin
  if new.target_type <> 'job' then return new; end if;
  select count(distinct reporter_id) into v_n from public.reports
    where target_type = 'job' and target_id = new.target_id and status in ('open','reviewing');
  if v_n < 3 then return new; end if;
  update public.business_jobs set status = 'hidden', updated_at = now()
    where id::text = new.target_id and status = 'active' returning business_id, title into v_biz, v_title;
  if v_biz is null then return new; end if;
  select owner_id into v_owner from public.businesses where id = v_biz;
  insert into public.moderation_actions (moderator_id, target_type, target_id, action, reason)
    values (null, 'job', new.target_id, 'auto_hide', '3 farklı şikâyet');
  if v_owner is not null then
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (v_owner, 'moderation', 'İş ilanın incelemeye alındı', left(v_title, 120) || ' — şikâyetler nedeniyle geçici olarak gizlendi.', 'businessPanel');
  end if;
  return new;
end $$;
drop trigger if exists reports_auto_hide_job on public.reports;
create trigger reports_auto_hide_job after insert on public.reports
  for each row execute function public.auto_hide_reported_job();

-- 5) Admin: şikâyet listesinde ilan önizlemesi
create or replace function public.admin_reports()
returns table (
  id uuid, reporter_id uuid, reporter_name text, reporter_no text, target_type text, target_id text,
  reason text, note text, status text, created_at timestamptz, preview text,
  author_id uuid, author_name text, author_no text, report_count bigint
)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  return query
  select r.id, r.reporter_id, rp.display_name, rp.user_no, r.target_type, r.target_id,
    r.reason, r.note, r.status, r.created_at,
    coalesce(left(po.body,180), left(co.body,180), left(jb.title || coalesce(' — ' || jb.description, ''), 180), ''),
    coalesce(po.author_id, co.author_id, bz.owner_id, rp.id),
    coalesce(pa.display_name, ca.display_name, ja.display_name, ''),
    coalesce(pa.user_no, ca.user_no, ja.user_no, ''),
    (select count(*) from public.reports x where x.target_type=r.target_type and x.target_id=r.target_id)
  from public.reports r
  join public.profiles rp on rp.id = r.reporter_id
  left join public.posts po on r.target_type='post' and po.id::text=r.target_id
  left join public.comments co on r.target_type='comment' and co.id::text=r.target_id
  left join public.business_jobs jb on r.target_type='job' and jb.id::text=r.target_id
  left join public.businesses bz on bz.id = jb.business_id
  left join public.profiles pa on pa.id = po.author_id
  left join public.profiles ca on ca.id = co.author_id
  left join public.profiles ja on ja.id = bz.owner_id
  order by case r.status when 'open' then 0 when 'reviewing' then 1 else 2 end, r.created_at desc
  limit 300;
end;
$$;
grant execute on function public.admin_reports() to authenticated;

-- 6) Admin: gizle / kaldır / geri yükle artık ilanları da kapsar
create or replace function public.admin_moderate_content(p_target_type text, p_target_id text, p_action text, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_author uuid; v_title text; v_link text := 'feed'; v_what text := 'İçeriğin';
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  if p_target_type not in ('post','comment','job') then raise exception 'Bu içerik türü desteklenmiyor.'; end if;
  if p_action not in ('hide','remove','restore') then raise exception 'Geçersiz işlem.'; end if;
  if p_target_type = 'post' then
    select author_id into v_author from public.posts where id::text=p_target_id;
    if p_action='restore' then update public.posts set status='published', removed_at=null, removed_reason=null where id::text=p_target_id;
    elsif p_action='remove' then update public.posts set status='removed', removed_at=now(), removed_reason=coalesce(p_reason,'Moderasyon kararı') where id::text=p_target_id;
    else update public.posts set status='hidden' where id::text=p_target_id; end if;
  elsif p_target_type = 'comment' then
    select author_id into v_author from public.comments where id::text=p_target_id;
    if p_action='restore' then update public.comments set status='published', removed_at=null where id::text=p_target_id;
    elsif p_action='remove' then update public.comments set status='removed', removed_at=now() where id::text=p_target_id;
    else update public.comments set status='hidden' where id::text=p_target_id; end if;
  else
    select b.owner_id into v_author from public.business_jobs j join public.businesses b on b.id = j.business_id where j.id::text = p_target_id;
    v_link := 'businessPanel'; v_what := 'İş ilanın';
    if p_action='restore' then update public.business_jobs set status='active', updated_at=now() where id::text=p_target_id and status='hidden';
    elsif p_action='remove' then delete from public.business_jobs where id::text=p_target_id;
    else update public.business_jobs set status='hidden', updated_at=now() where id::text=p_target_id; end if;
  end if;
  insert into public.moderation_actions (moderator_id, target_type, target_id, action, reason)
  values (auth.uid(), p_target_type, p_target_id, p_action, p_reason);
  if v_author is not null then
    v_title := v_what || case p_action when 'restore' then ' yeniden yayınlandı' when 'remove' then ' kaldırıldı' else ' gizlendi' end;
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (v_author, 'moderation', v_title, coalesce(p_reason,'Moderasyon ekibi tarafından incelendi.'), v_link);
  end if;
end;
$$;
grant execute on function public.admin_moderate_content(text,text,text,text) to authenticated;

-- 7) Herkese açık işletme sayfası: açık pozisyonlar (yalnızca yayınlanmış sayfası olan işletmeler)
create or replace function public.public_business_catalog(p_slug text)
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object(
    'products', case when public.business_module_entitled(b.id, 'satis') then coalesce((
      select jsonb_agg(jsonb_build_object('name', p.name, 'description', p.description, 'price_cents', p.price_cents, 'available', p.available) order by p.created_at)
      from public.business_products p where p.business_id = b.id), '[]'::jsonb) else '[]'::jsonb end,
    'promos', case when public.business_module_entitled(b.id, 'promosyon') then coalesce((
      select jsonb_agg(jsonb_build_object('title', q.title, 'description', q.description, 'valid_until', q.valid_until) order by q.created_at desc)
      from public.business_promos q where q.business_id = b.id and q.active and (q.valid_until is null or q.valid_until >= current_date)), '[]'::jsonb) else '[]'::jsonb end,
    'jobs', case when public.business_module_entitled(b.id, 'ilan') then coalesce((
      select jsonb_agg(jsonb_build_object('title', j.title, 'description', j.description, 'employment', j.employment, 'salary_text', j.salary_text, 'expires_at', j.expires_at) order by j.created_at desc)
      from public.business_jobs j where j.business_id = b.id and j.status = 'active' and j.expires_at >= current_date), '[]'::jsonb) else '[]'::jsonb end
  )
  from public.business_sites s join public.businesses b on b.id = s.business_id
  where s.slug = lower(trim(coalesce(p_slug, ''))) and s.published = true and b.status = 'active'
  limit 1;
$$;

revoke all on function public.job_report(uuid,text,text) from public, anon;
grant execute on function public.job_report(uuid,text,text) to authenticated;
revoke all on function public.public_business_catalog(text) from public;
grant execute on function public.public_business_catalog(text) to anon, authenticated;

commit;
