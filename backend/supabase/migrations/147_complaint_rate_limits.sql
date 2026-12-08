-- Belediye / muhtar taleplerinde sakin başına oran sınırı:
-- günde 2, haftada 3, ayda 10 talep (tüm kurumlara toplam).
-- Dönemler Europe/Istanbul takvimine göre hesaplanır.

create or replace function public.create_municipal_complaint(
  p_title text, p_body text, p_category text default 'diger', p_institution_id uuid default null)
returns uuid language plpgsql security definer set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
  v_inst uuid;
  v_hood bigint;
  v_title text := trim(coalesce(p_title,''));
  v_body text := trim(coalesce(p_body,''));
  v_cat text := lower(trim(coalesce(p_category,'diger')));
  v_id uuid;
  v_daily int;
  v_weekly int;
  v_monthly int;
  v_day_start timestamptz;
  v_week_start timestamptz;
  v_month_start timestamptz;
  v_hood_name text;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if char_length(v_title) < 3 or char_length(v_title) > 160 then raise exception 'Başlık 3–160 karakter olmalı.'; end if;
  if char_length(v_body) > 3000 then raise exception 'Açıklama en fazla 3000 karakter olabilir.'; end if;
  if v_cat not in ('yol','temizlik','aydinlatma','su','park','guvenlik','diger') then v_cat := 'diger'; end if;
  if not public.has_current_age_and_consent() then raise exception 'Devam etmek için KVKK ve kullanım koşulları onayı gerekli.'; end if;
  select me.active_hood_id into v_hood from public.profiles me where me.id = v_uid;
  if v_hood is null then raise exception 'Önce mahalleni seçmelisin.'; end if;

  select (x->>'id')::uuid into v_inst
  from jsonb_array_elements(public.complaint_targets()) x
  where p_institution_id is null or (x->>'id')::uuid = p_institution_id
  limit 1;
  if v_inst is null then raise exception 'Mahalleniz için yetkili bir belediye/muhtar hesabı bulunamadı.'; end if;

  -- Takvim dönemleri Türkiye saatine göre.
  v_day_start := date_trunc('day', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul';
  v_week_start := date_trunc('week', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul';
  v_month_start := date_trunc('month', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul';

  select
    count(*) filter (where created_at >= v_day_start),
    count(*) filter (where created_at >= v_week_start),
    count(*) filter (where created_at >= v_month_start)
  into v_daily, v_weekly, v_monthly
  from public.municipal_complaints
  where author_id = v_uid;

  if v_daily >= 2 then
    raise exception 'Günlük talep sınırına ulaştın (günde en fazla 2 talep). Yarın yeni talep gönderebilirsin.';
  end if;
  if v_weekly >= 3 then
    raise exception 'Haftalık talep sınırına ulaştın (haftada en fazla 3 talep). Gelecek hafta yeni talep gönderebilirsin.';
  end if;
  if v_monthly >= 10 then
    raise exception 'Aylık talep sınırına ulaştın (ayda en fazla 10 talep). Gelecek ay yeni talep gönderebilirsin.';
  end if;

  insert into public.municipal_complaints(author_id, institution_id, hood_id, title, body, category)
  values (v_uid, v_inst, v_hood, v_title, v_body, v_cat) returning id into v_id;

  -- Kuruma bildirim: sahip + aktif personel (tekil)
  select h.name into v_hood_name from public.hoods h where h.id = v_hood;
  insert into public.notifications (profile_id, kind, title, body, link_view, context)
  select distinct s.pid, 'complaint', 'Yeni talep geldi',
         left(v_title, 100) || coalesce(' — ' || v_hood_name || ' Mahallesi', ''), 'talep', 'inst:' || v_inst
  from (
    select i.owner_id as pid from public.institutions i where i.id = v_inst and i.owner_id is not null
    union
    select m.profile_id from public.institution_members m where m.institution_id = v_inst and m.status = 'active'
  ) s;

  return v_id;
end;
$$;
revoke all on function public.create_municipal_complaint(text,text,text,uuid) from public, anon;
grant execute on function public.create_municipal_complaint(text,text,text,uuid) to authenticated;

-- Formda kalan talep hakkını göstermek için.
create or replace function public.complaint_quota()
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
  v_daily int := 0;
  v_weekly int := 0;
  v_monthly int := 0;
  v_day_start timestamptz;
  v_week_start timestamptz;
  v_month_start timestamptz;
begin
  if v_uid is null then
    return jsonb_build_object(
      'daily_limit', 2, 'daily_used', 0, 'daily_remaining', 2,
      'weekly_limit', 3, 'weekly_used', 0, 'weekly_remaining', 3,
      'monthly_limit', 10, 'monthly_used', 0, 'monthly_remaining', 10
    );
  end if;

  v_day_start := date_trunc('day', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul';
  v_week_start := date_trunc('week', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul';
  v_month_start := date_trunc('month', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul';

  select
    count(*) filter (where created_at >= v_day_start),
    count(*) filter (where created_at >= v_week_start),
    count(*) filter (where created_at >= v_month_start)
  into v_daily, v_weekly, v_monthly
  from public.municipal_complaints
  where author_id = v_uid;

  return jsonb_build_object(
    'daily_limit', 2, 'daily_used', v_daily, 'daily_remaining', greatest(0, 2 - v_daily),
    'weekly_limit', 3, 'weekly_used', v_weekly, 'weekly_remaining', greatest(0, 3 - v_weekly),
    'monthly_limit', 10, 'monthly_used', v_monthly, 'monthly_remaining', greatest(0, 10 - v_monthly)
  );
end;
$$;
revoke all on function public.complaint_quota() from public, anon;
grant execute on function public.complaint_quota() to authenticated;
