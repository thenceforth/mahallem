begin;

alter table public.profiles add column if not exists guest_hood_id bigint references public.hoods(id) on delete set null;

create table if not exists public.hood_changes (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  old_hood_id bigint,
  new_hood_id bigint,
  kind text not null default 'primary' check (kind in ('primary')),
  changed_at timestamptz not null default now()
);
create index if not exists hood_changes_profile_idx on public.hood_changes (profile_id, changed_at desc);
alter table public.hood_changes enable row level security;
revoke all on public.hood_changes from anon, authenticated;

create or replace function public.join_hood(p_hood_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_old bigint;
  v_name text;
  v_changes bigint;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not public.has_accepted_terms() then
    raise exception 'Devam etmek için KVKK ve kullanım koşullarını kabul etmelisin.';
  end if;
  if not exists (select 1 from public.hoods h where h.id = p_hood_id and h.status = 'active') then
    raise exception 'Mahalle bulunamadı veya kapalı.';
  end if;
  select active_hood_id into v_old from public.profiles where id = v_uid;
  select name into v_name from public.hoods where id = p_hood_id;

  if v_old is not null and v_old <> p_hood_id then
    select count(*) into v_changes from public.hood_changes
     where profile_id = v_uid and kind = 'primary' and changed_at >= now() - interval '365 days';
    if v_changes >= 2 then
      raise exception 'Mahalle yılda en fazla 2 kez değiştirilebilir.';
    end if;
    insert into public.hood_changes (profile_id, old_hood_id, new_hood_id, kind)
    values (v_uid, v_old, p_hood_id, 'primary');
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (v_uid, 'hood_change', 'Mahallen değişti', 'Yeni mahallen: ' || coalesce(v_name, 'Mahalle'), 'feed');
  end if;

  insert into public.hood_members (profile_id, hood_id, status, method)
  values (v_uid, p_hood_id, 'member', 'self')
  on conflict (profile_id, hood_id)
  do update set status = 'member';

  update public.profiles set active_hood_id = p_hood_id where id = v_uid;
end;
$$;

create or replace function public.set_guest_hood(p_hood_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not exists (select 1 from public.hoods h where h.id = p_hood_id and h.status = 'active') then
    raise exception 'Mahalle bulunamadı veya kapalı.';
  end if;
  update public.profiles set guest_hood_id = p_hood_id where id = auth.uid();
end;
$$;
grant execute on function public.set_guest_hood(bigint) to authenticated;

create or replace function public.clear_guest_hood()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  update public.profiles set guest_hood_id = null where id = auth.uid();
end;
$$;
grant execute on function public.clear_guest_hood() to authenticated;

create or replace function public.can_read_post(p_post_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.posts p
    join public.hoods h on h.id = p.hood_id
    join public.profiles me on me.id = auth.uid()
    left join public.hoods mh on mh.id = me.active_hood_id
    left join public.hoods gh on gh.id = me.guest_hood_id
    where p.id = p_post_id
      and p.status = 'published'
      and (
        p.hood_id = me.active_hood_id
        or p.hood_id = me.guest_hood_id
        or (mh.id is not null and ((h.il = mh.il and h.ilce = mh.ilce) or h.il = mh.il))
        or (gh.id is not null and ((h.il = gh.il and h.ilce = gh.ilce) or h.il = gh.il))
      )
  );
$$;
grant execute on function public.can_read_post(uuid) to authenticated;

drop function if exists public.hood_scope_feed(bigint, text, integer);

create or replace function public.hood_scope_feed(
  p_hood_id bigint,
  p_scope text,
  p_limit integer default 30
)
returns table (
  id uuid, hood_id bigint, author_id uuid, body text, category text, scope text,
  author_display text, author_no text, author_verified boolean,
  event_at timestamptz, event_place text, created_at timestamptz,
  comment_count bigint, institution_id uuid, institution_name text,
  institution_kind text, institution_avatar_url text, institution_verified boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_scope text := coalesce(nullif(trim(p_scope), ''), 'mahalle');
  v_limit integer := least(greatest(coalesce(p_limit, 30), 1), 50);
  v_il text;
  v_ilce text;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if v_scope not in ('mahalle', 'ilce', 'il') then raise exception 'Geçersiz akış kapsamı.'; end if;

  select h.il, h.ilce into v_il, v_ilce
  from public.profiles me
  join public.hoods h on h.id = p_hood_id
  where me.id = auth.uid()
    and (
      (me.active_hood_id = p_hood_id and public.is_hood_member(p_hood_id))
      or me.guest_hood_id = p_hood_id
    );
  if not found then raise exception 'Mahalle üyeliği bulunamadı.'; end if;

  return query
  select p.id, p.hood_id, p.author_id, p.body, p.category, p.scope,
    p.author_display, p.author_no, p.author_verified,
    p.event_at, p.event_place, p.created_at,
    (select count(*) from public.comments c where c.post_id = p.id and c.status = 'published')::bigint as comment_count,
    p.institution_id, i.name, i.kind, i.avatar_url, i.verified
  from public.posts p
  join public.hoods h on h.id = p.hood_id
  left join public.institutions i on i.id = p.institution_id
  where p.status = 'published'
    and (
      (v_scope = 'mahalle' and p.hood_id = p_hood_id)
      or (v_scope = 'ilce' and h.il = v_il and h.ilce = v_ilce and p.institution_id is null)
      or (v_scope = 'il' and h.il = v_il and p.institution_id is null)
    )
  order by p.created_at desc
  limit v_limit;
end;
$$;
grant execute on function public.hood_scope_feed(bigint, text, integer) to authenticated;

commit;
