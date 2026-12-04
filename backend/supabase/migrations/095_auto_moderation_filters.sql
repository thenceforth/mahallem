begin;
alter table public.moderation_terms
  add column if not exists category text not null default 'genel',
  add column if not exists severity text not null default 'medium' check (severity in ('low','medium','high')),
  add column if not exists auto_generated boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

create or replace function public.moderation_compact(p_text text)
returns text
language sql immutable
as $$
  select regexp_replace(
    translate(
      lower(
        translate(coalesce(p_text, ''), 'İIŞĞÜÖÇ', 'iisguoc')
      ),
      'ışğüöç', 'isguoc'
    ),
    '[^a-z0-9]', '', 'g'
  );
$$;

create or replace function public.internal_seed_moderation_terms()
returns integer
language plpgsql security definer set search_path = public as $$
declare v_count integer := 0;
begin
  insert into public.moderation_terms(term, action, category, severity, active, auto_generated)
  values
    ('kaçak bahis','block','spam','high',true,true),
    ('bahis sitesi','block','spam','high',true,true),
    ('kumar oyna','block','spam','high',true,true),
    ('kumar sitesi','block','spam','high',true,true),
    ('rulet oyna','block','spam','high',true,true),
    ('iddaa sitesi','block','spam','high',true,true),
    ('casino','block','spam','high',true,true),
    ('tıkla kazan','block','spam','high',true,true),
    ('bedava takipçi','block','spam','high',true,true),
    ('takipçi satın','block','spam','high',true,true),
    ('beğeni satın','block','spam','high',true,true),
    ('kripto vurgun','block','fraud','high',true,true),
    ('yatırım garantisi','block','fraud','high',true,true),
    ('dolandırıcı','block','fraud','high',true,true),
    ('iban bana','block','fraud','high',true,true),
    ('kapora gönder','block','fraud','high',true,true),
    ('ön ödeme gönder','block','fraud','high',true,true),
    ('sahte belge','block','fraud','high',true,true),
    ('sahte ehliyet','block','fraud','high',true,true),
    ('kimlik satın','block','fraud','high',true,true),
    ('uyuşturucu','block','illegal','high',true,true),
    ('esrar','block','illegal','high',true,true),
    ('eroin','block','illegal','high',true,true),
    ('kokain','block','illegal','high',true,true),
    ('uyuşturucu sat','block','illegal','high',true,true),
    ('silah sat','block','illegal','high',true,true),
    ('silah satın','block','illegal','high',true,true),
    ('patlayıcı','block','illegal','high',true,true),
    ('bomba yapımı','block','illegal','high',true,true),
    ('kaçakçılık','block','illegal','high',true,true),
    ('seni öldür','block','threat','high',true,true),
    ('sizi öldür','block','threat','high',true,true),
    ('öldürürüm','block','threat','high',true,true),
    ('seni yakarım','block','threat','high',true,true),
    ('sizi yakarım','block','threat','high',true,true),
    ('tehdit ediyorum','block','threat','high',true,true),
    ('porno','block','adult','high',true,true),
    ('cinsel içerik','block','adult','high',true,true),
    ('çıplak fotoğraf','block','adult','high',true,true),
    ('fuhuş','block','adult','high',true,true)
  on conflict (term) do update set
    action = excluded.action,
    category = excluded.category,
    severity = excluded.severity,
    active = true,
    auto_generated = true,
    updated_at = now();
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.internal_seed_moderation_terms() from public;
select public.internal_seed_moderation_terms();

create or replace function public.auto_moderate_post()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_action text; v_category text; v_severity text; v_term text; v_count integer;
  v_compact text := public.moderation_compact(new.body);
begin
  select action, category, severity, term into v_action, v_category, v_severity, v_term
  from public.moderation_terms
  where active and position(public.moderation_compact(term) in v_compact) > 0
  order by case severity when 'high' then 0 when 'medium' then 1 else 2 end, length(term) desc
  limit 1;
  if v_action is not null then
    new.status := 'hidden';
    insert into public.moderation_actions (moderator_id, target_type, target_id, action, reason)
    values (null, 'post', new.id::text, 'auto_hide', 'Filtre: ' || v_category || ' · ' || v_term);
  end if;
  if tg_op = 'INSERT' then
    if new.institution_id is null then
      select count(*) into v_count from public.posts where author_id = new.author_id and created_at > now() - interval '10 minutes';
      if v_count >= 5 then raise exception 'Çok sık paylaşım yapıyorsun. Lütfen birkaç dakika sonra tekrar dene.'; end if;
      if exists (select 1 from public.posts where author_id = new.author_id and body = new.body and created_at > now() - interval '10 minutes') then
        raise exception 'Aynı içeriği kısa süre içinde tekrar paylaşamazsın.';
      end if;
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.auto_moderate_comment()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_action text; v_category text; v_severity text; v_term text; v_count integer;
  v_compact text := public.moderation_compact(new.body);
begin
  select action, category, severity, term into v_action, v_category, v_severity, v_term
  from public.moderation_terms
  where active and position(public.moderation_compact(term) in v_compact) > 0
  order by case severity when 'high' then 0 when 'medium' then 1 else 2 end, length(term) desc
  limit 1;
  if v_action is not null then
    new.status := 'hidden';
    insert into public.moderation_actions (moderator_id, target_type, target_id, action, reason)
    values (null, 'comment', new.id::text, 'auto_hide', 'Filtre: ' || v_category || ' · ' || v_term);
  end if;
  if tg_op = 'INSERT' then
    select count(*) into v_count from public.comments where author_id = new.author_id and created_at > now() - interval '5 minutes';
    if v_count >= 10 then raise exception 'Çok sık yorum yapıyorsun. Lütfen biraz bekle.'; end if;
    if exists (select 1 from public.comments where author_id = new.author_id and body = new.body and created_at > now() - interval '5 minutes') then
      raise exception 'Aynı yorumu kısa süre içinde tekrar gönderemezsin.';
    end if;
  end if;
  return new;
end;
$$;

drop function if exists public.admin_moderation_terms();
create or replace function public.admin_moderation_terms()
returns table(term text, action text, active boolean, category text, severity text, auto_generated boolean, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select t.term, t.action, t.active, t.category, t.severity, t.auto_generated, t.created_at
  from public.moderation_terms t where public.is_admin()
  order by case t.severity when 'high' then 0 when 'medium' then 1 else 2 end, t.category, t.term;
$$;
grant execute on function public.admin_moderation_terms() to authenticated;

create or replace function public.admin_seed_moderation_terms()
returns integer language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  return public.internal_seed_moderation_terms();
end;
$$;
grant execute on function public.admin_seed_moderation_terms() to authenticated;
commit;
