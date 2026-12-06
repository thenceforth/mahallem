-- İş ilanı modülü: işletmeler ilan açar, sakinler mahalle/ilçe/il kapsamında görür ve başvurur.
-- Sakin gizliliği: işletme yalnızca anonim numarayı (user_no) ve sakinin isteğe bağlı yazdığı iletişim notunu görür.
-- Rollback: drop function job_save, job_delete, business_jobs_list, jobs_list, job_apply, my_job_applications, job_applications_list,
--           job_application_update, job_application_withdraw; drop table job_applications, business_jobs;
--           delete from business_modules where module_id='ilan'; delete from modules where id='ilan';

insert into public.modules (id, name, description, status, free)
values ('ilan', 'İş ilanları', 'Mahalle, ilçe veya il genelinde iş ilanı yayınla, başvuruları tek ekrandan yönet.', 'active', true)
on conflict (id) do nothing;

-- Mevcut aktif işletmeler için modülü ücretsiz aç
insert into public.business_modules (business_id, module_id)
select b.id, 'ilan' from public.businesses b where b.status = 'active'
on conflict do nothing;

create table if not exists public.business_jobs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  description text check (description is null or char_length(description) <= 2000),
  employment text not null default 'tam' check (employment in ('tam','yari','sezonluk','gunluk','staj')),
  salary_text text check (salary_text is null or char_length(salary_text) <= 60),
  status text not null default 'active' check (status in ('active','closed')),
  expires_at date not null default (current_date + 30),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists business_jobs_biz_idx on public.business_jobs (business_id, created_at desc);
alter table public.business_jobs enable row level security;
revoke all on public.business_jobs from anon, authenticated;

create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.business_jobs(id) on delete cascade,
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  note text check (note is null or char_length(note) <= 1000),
  contact text check (contact is null or char_length(contact) <= 120),
  status text not null default 'new' check (status in ('new','seen','shortlisted','rejected')),
  reply text check (reply is null or char_length(reply) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (job_id, applicant_id)
);
create index if not exists job_applications_applicant_idx on public.job_applications (applicant_id, created_at desc);
alter table public.job_applications enable row level security;
revoke all on public.job_applications from anon, authenticated;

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
    update public.business_jobs set title = v_title, description = nullif(trim(coalesce(p_description,'')),''), employment = v_emp,
      salary_text = left(nullif(trim(coalesce(p_salary,'')),''),60), status = v_status, expires_at = v_exp, updated_at = now()
    where id = p_id and business_id = p_business_id returning id into v_id;
    if v_id is null then raise exception 'İlan bulunamadı.'; end if;
  end if;
  return v_id;
end $$;

create or replace function public.job_delete(p_id uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v_biz uuid;
begin
  select business_id into v_biz from public.business_jobs where id = p_id;
  if v_biz is null or auth.uid() is null or not public.is_business_manager(v_biz) then raise exception 'İlan silinemedi.'; end if;
  delete from public.business_jobs where id = p_id;
end $$;

create or replace function public.business_jobs_list(p_business_id uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  if auth.uid() is null or not public.is_business_manager(p_business_id) then raise exception 'Bu işletmeyi yönetme yetkin yok.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
    'id', j.id, 'title', j.title, 'description', j.description, 'employment', j.employment, 'salary_text', j.salary_text,
    'status', j.status, 'expires_at', j.expires_at, 'created_at', j.created_at,
    'expired', j.expires_at < current_date,
    'applications', (select count(*) from public.job_applications a where a.job_id = j.id),
    'new_applications', (select count(*) from public.job_applications a where a.job_id = j.id and a.status = 'new')
  ) order by j.created_at desc) from public.business_jobs j where j.business_id = p_business_id), '[]'::jsonb);
end $$;

-- Sakin: kapsamdaki aktif ilanlar (mahalle | ilce | il)
create or replace function public.jobs_list(p_scope text default 'ilce')
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid(); me record; v jsonb; v_scope text := lower(trim(coalesce(p_scope,'ilce')));
begin
  if v_uid is null then return '[]'::jsonb; end if;
  select h.id as hood_id, h.il, h.ilce into me from public.profiles p join public.hoods h on h.id = p.active_hood_id where p.id = v_uid;
  if me.hood_id is null then return '[]'::jsonb; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', j.id, 'title', j.title, 'description', j.description, 'employment', j.employment, 'salary_text', j.salary_text,
    'expires_at', j.expires_at, 'created_at', j.created_at,
    'business_id', b.id, 'business_name', b.name, 'business_kind', b.kind, 'business_avatar', b.avatar_url,
    'hood_name', bh.name, 'ilce', bh.ilce,
    'applied', exists (select 1 from public.job_applications a where a.job_id = j.id and a.applicant_id = v_uid),
    'mine', public.is_business_manager(b.id)
  ) order by j.created_at desc), '[]'::jsonb) into v
  from public.business_jobs j
  join public.businesses b on b.id = j.business_id and b.status = 'active'
  join public.hoods bh on bh.id = b.hood_id
  where j.status = 'active' and j.expires_at >= current_date
    and public.business_module_entitled(b.id, 'ilan')
    and (case v_scope when 'mahalle' then bh.id = me.hood_id when 'il' then bh.il = me.il else (bh.il = me.il and bh.ilce = me.ilce) end);
  return v;
end $$;

create or replace function public.job_apply(p_job_id uuid, p_note text, p_contact text default '')
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare
  v_uid uuid := auth.uid(); jb record; v_id uuid; v_note text := trim(coalesce(p_note,'')); v_contact text := nullif(trim(coalesce(p_contact,'')),'');
  v_recent int; v_owner uuid;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not public.has_current_age_and_consent() then raise exception 'Devam etmek için KVKK ve kullanım koşulları onayı gerekli.'; end if;
  select j.id, j.business_id, j.title, b.owner_id into jb from public.business_jobs j join public.businesses b on b.id = j.business_id
    where j.id = p_job_id and j.status = 'active' and j.expires_at >= current_date and b.status = 'active';
  if jb.id is null then raise exception 'Bu ilan artık yayında değil.'; end if;
  if public.is_business_manager(jb.business_id) then raise exception 'Kendi işletmenin ilanına başvuramazsın.'; end if;
  if char_length(v_note) > 1000 then raise exception 'Not en fazla 1000 karakter olabilir.'; end if;
  if v_contact is not null and char_length(v_contact) > 120 then raise exception 'İletişim bilgisi en fazla 120 karakter olabilir.'; end if;
  select count(*) into v_recent from public.job_applications where applicant_id = v_uid and created_at > now() - interval '1 day';
  if v_recent >= 10 then raise exception 'Günde en fazla 10 başvuru yapabilirsin.'; end if;
  insert into public.job_applications (job_id, applicant_id, note, contact) values (p_job_id, v_uid, nullif(v_note,''), v_contact)
    on conflict (job_id, applicant_id) do nothing returning id into v_id;
  if v_id is null then raise exception 'Bu ilana zaten başvurdun.'; end if;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  values (jb.owner_id, 'job', 'İlanına yeni başvuru', left(jb.title, 120), 'businessPanel');
  return v_id;
end $$;

create or replace function public.my_job_applications()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
    'id', a.id, 'job_id', j.id, 'title', j.title, 'business_name', b.name, 'status', a.status, 'reply', a.reply,
    'note', a.note, 'created_at', a.created_at, 'job_active', (j.status = 'active' and j.expires_at >= current_date)
  ) order by a.created_at desc) from public.job_applications a
    join public.business_jobs j on j.id = a.job_id join public.businesses b on b.id = j.business_id where a.applicant_id = v_uid), '[]'::jsonb);
end $$;

create or replace function public.job_application_withdraw(p_id uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  delete from public.job_applications where id = p_id and applicant_id = auth.uid();
end $$;

create or replace function public.job_applications_list(p_job_id uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare v_biz uuid;
begin
  select business_id into v_biz from public.business_jobs where id = p_job_id;
  if v_biz is null or auth.uid() is null or not public.is_business_manager(v_biz) then raise exception 'Bu ilan için yetkin yok.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
    'id', a.id, 'applicant_no', p.user_no, 'note', a.note, 'contact', a.contact, 'status', a.status, 'reply', a.reply, 'created_at', a.created_at
  ) order by (a.status = 'new') desc, a.created_at desc) from public.job_applications a join public.profiles p on p.id = a.applicant_id where a.job_id = p_job_id), '[]'::jsonb);
end $$;

create or replace function public.job_application_update(p_id uuid, p_status text, p_reply text default '')
returns void language plpgsql security definer set search_path to 'public' as $$
declare ap record; v_status text := lower(trim(coalesce(p_status,''))); v_reply text := nullif(trim(coalesce(p_reply,'')),''); v_label text;
begin
  if v_status not in ('new','seen','shortlisted','rejected') then raise exception 'Geçersiz durum.'; end if;
  if v_reply is not null and char_length(v_reply) > 500 then raise exception 'Yanıt en fazla 500 karakter olabilir.'; end if;
  select a.id, a.applicant_id, a.status, j.business_id, j.title into ap from public.job_applications a join public.business_jobs j on j.id = a.job_id where a.id = p_id;
  if ap.id is null or auth.uid() is null or not public.is_business_manager(ap.business_id) then raise exception 'Bu başvuru için yetkin yok.'; end if;
  update public.job_applications set status = v_status, reply = v_reply, updated_at = now() where id = p_id;
  if v_status in ('shortlisted','rejected') and v_status <> ap.status then
    v_label := case v_status when 'shortlisted' then 'değerlendirmeye alındı' else 'olumsuz sonuçlandı' end;
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (ap.applicant_id, 'job', 'Başvurun ' || v_label, left(ap.title, 100) || coalesce(' — ' || v_reply, ''), 'ilanlar');
  end if;
end $$;

revoke all on function public.job_save(uuid,uuid,text,text,text,text,date,text), public.job_delete(uuid), public.business_jobs_list(uuid),
  public.jobs_list(text), public.job_apply(uuid,text,text), public.my_job_applications(), public.job_application_withdraw(uuid),
  public.job_applications_list(uuid), public.job_application_update(uuid,text,text) from public, anon;
grant execute on function public.job_save(uuid,uuid,text,text,text,text,date,text), public.job_delete(uuid), public.business_jobs_list(uuid),
  public.jobs_list(text), public.job_apply(uuid,text,text), public.my_job_applications(), public.job_application_withdraw(uuid),
  public.job_applications_list(uuid), public.job_application_update(uuid,text,text) to authenticated;
