begin;

-- Kısa ömürlü, sunucu taraflı yazma izinleri
create table if not exists public.content_write_grants (
  session_id text primary key,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  write_until timestamptz not null,
  verified_at timestamptz not null default now(),
  method text not null default 'passkey',
  updated_at timestamptz not null default now()
);
create index if not exists content_write_grants_profile_idx on public.content_write_grants(profile_id, write_until);
alter table public.content_write_grants enable row level security;
revoke all on public.content_write_grants from anon, authenticated;

create or replace function public.can_write_content()
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_sid text := auth.jwt() ->> 'session_id';
  v_created timestamptz;
  v_role text;
  v_threshold interval;
  v_grant interval;
  v_until timestamptz;
begin
  if v_uid is null or v_sid is null then return false; end if;
  select s.created_at into v_created
  from auth.sessions s
  where s.id = v_sid::uuid and s.user_id = v_uid;
  if v_created is null then return false; end if;

  -- Mutlak oturum ömrü: 30 gün
  if now() - v_created > interval '30 days' then return false; end if;

  select p.role into v_role
  from public.profiles p
  where p.id = v_uid and p.deleted_at is null;
  if v_role is null then return false; end if;

  v_threshold := case when v_role = 'admin' then interval '1 day' else interval '7 days' end;
  v_grant := case when v_role = 'admin' then interval '10 minutes' else interval '30 minutes' end;

  if now() - v_created <= v_threshold then return true; end if;

  -- Kısa ömürlü yazma iznini doğrula ve kayan pencerede uzat.
  update public.content_write_grants
     set write_until = now() + v_grant, updated_at = now()
   where session_id = v_sid
     and profile_id = v_uid
     and write_until > now()
  returning write_until into v_until;
  return v_until is not null;
end;
$$;
revoke all on function public.can_write_content() from public, anon;
grant execute on function public.can_write_content() to authenticated, service_role;

create or replace function public.write_access_status()
returns table(
  write_allowed boolean,
  reason text,
  session_started_at timestamptz,
  session_age_seconds bigint,
  threshold_seconds integer,
  grant_seconds integer,
  write_until timestamptz,
  absolute_expires_at timestamptz
)
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_sid text := auth.jwt() ->> 'session_id';
  v_created timestamptz;
  v_role text;
  v_threshold integer;
  v_grant_seconds integer;
  v_until timestamptz;
  v_absolute timestamptz;
begin
  if v_uid is null or v_sid is null then
    return query select false, 'no_session'::text, null::timestamptz, 0::bigint, 604800, 1800, null::timestamptz, null::timestamptz;
    return;
  end if;
  select s.created_at into v_created from auth.sessions s where s.id = v_sid::uuid and s.user_id = v_uid;
  if v_created is null then
    return query select false, 'no_session'::text, null::timestamptz, 0::bigint, 604800, 1800, null::timestamptz, null::timestamptz;
    return;
  end if;
  select p.role into v_role from public.profiles p where p.id = v_uid and p.deleted_at is null;
  v_threshold := case when v_role = 'admin' then 86400 else 604800 end;
  v_grant_seconds := case when v_role = 'admin' then 600 else 1800 end;
  v_absolute := v_created + interval '30 days';

  if now() > v_absolute then
    return query select false, 'session_expired'::text, v_created, extract(epoch from now() - v_created)::bigint, v_threshold, v_grant_seconds, null::timestamptz, v_absolute;
    return;
  end if;

  if now() - v_created <= make_interval(secs => v_threshold) then
    return query select true, 'fresh_session'::text, v_created, extract(epoch from now() - v_created)::bigint, v_threshold, v_grant_seconds, null::timestamptz, v_absolute;
    return;
  end if;

  select g.write_until into v_until
  from public.content_write_grants g
  where g.session_id = v_sid and g.profile_id = v_uid and g.write_until > now();
  if v_until is not null then
    return query select true, 'write_grant'::text, v_created, extract(epoch from now() - v_created)::bigint, v_threshold, v_grant_seconds, v_until, v_absolute;
  else
    return query select false, 'verification_required'::text, v_created, extract(epoch from now() - v_created)::bigint, v_threshold, v_grant_seconds, null::timestamptz, v_absolute;
  end if;
end;
$$;
revoke all on function public.write_access_status() from public, anon;
grant execute on function public.write_access_status() to authenticated, service_role;

-- İçerik yazma politikaları
drop policy if exists posts_insert on public.posts;
create policy posts_insert on public.posts for insert to authenticated
with check (
  author_id = auth.uid()
  and public.has_accepted_terms()
  and public.can_write_feed()
  and public.is_hood_member(hood_id)
  and public.can_write_content()
);

drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments for insert to authenticated
with check (
  author_id = auth.uid()
  and public.has_accepted_terms()
  and public.can_write_feed()
  and public.can_read_post(post_id)
  and public.can_write_content()
);

-- Grup mesajı RPC'si de yazma iznini kontrol eder
create or replace function public.send_group_message(p_group_id uuid, p_body text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare v_id uuid; v_name text;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id) then
    raise exception 'Bu grubun sohbetine yazmak için grup üyesi olmalısın.';
  end if;
  if not public.can_write_content() then
    raise exception 'WRITE_VERIFICATION_REQUIRED';
  end if;
  if length(trim(coalesce(p_body,''))) < 1 then raise exception 'Mesaj boş olamaz.'; end if;
  select display_name into v_name from public.profiles where id = auth.uid();
  insert into public.group_messages (group_id, sender_id, sender_display, body)
  values (p_group_id, auth.uid(), v_name, trim(p_body))
  returning id into v_id;
  return v_id;
end;
$$;
grant execute on function public.send_group_message(uuid, text) to authenticated;

commit;
