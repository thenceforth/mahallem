begin;

-- Eski kapsam değerlerini yeni modele taşı.
alter table public.posts drop constraint if exists posts_scope_check;
update public.posts set scope = 'mahalle' where scope in ('hood', 'neighbor');
update public.posts set scope = 'ilce' where scope = 'district';

alter table public.posts alter column scope set default 'mahalle';
alter table public.posts add constraint posts_scope_check check (scope in ('mahalle', 'ilce', 'il'));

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
    join public.hoods mh on mh.id = me.active_hood_id
    where p.id = p_post_id
      and p.status = 'published'
      and (
        (p.scope = 'mahalle' and p.hood_id = me.active_hood_id)
        or (p.scope = 'ilce' and h.il = mh.il and h.ilce = mh.ilce)
        or (p.scope = 'il' and h.il = mh.il)
      )
  );
$$;
grant execute on function public.can_read_post(uuid) to authenticated;

drop policy if exists comments_read on public.comments;
create policy comments_read on public.comments for select to authenticated
using (status = 'published' and public.can_read_post(post_id));

drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments for insert to authenticated
with check (
  author_id = auth.uid()
  and public.has_accepted_terms()
  and public.can_write_feed()
  and public.can_read_post(post_id)
);

create or replace function public.hood_scope_feed(
  p_hood_id bigint,
  p_scope text,
  p_limit integer default 30
)
returns table (
  id uuid,
  hood_id bigint,
  author_id uuid,
  body text,
  category text,
  scope text,
  author_display text,
  author_no text,
  author_verified boolean,
  event_at timestamptz,
  event_place text,
  created_at timestamptz,
  institution_id uuid,
  institution_name text,
  institution_kind text,
  institution_avatar_url text,
  institution_verified boolean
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
  if auth.uid() is null then
    raise exception 'Giriş gerekli.';
  end if;
  if v_scope not in ('mahalle', 'ilce', 'il') then
    raise exception 'Geçersiz akış kapsamı.';
  end if;

  select h.il, h.ilce
    into v_il, v_ilce
  from public.profiles me
  join public.hoods h on h.id = me.active_hood_id
  where me.id = auth.uid()
    and me.active_hood_id = p_hood_id
    and public.is_hood_member(p_hood_id);

  if not found then
    raise exception 'Mahalle üyeliği bulunamadı.';
  end if;

  return query
  select
    p.id, p.hood_id, p.author_id, p.body, p.category, p.scope,
    p.author_display, p.author_no, p.author_verified,
    p.event_at, p.event_place, p.created_at,
    p.institution_id, i.name, i.kind, i.avatar_url, i.verified
  from public.posts p
  join public.hoods h on h.id = p.hood_id
  left join public.institutions i on i.id = p.institution_id
  where p.status = 'published'
    and p.scope = v_scope
    and (
      (v_scope = 'mahalle' and p.hood_id = p_hood_id)
      or (v_scope = 'ilce' and h.il = v_il and h.ilce = v_ilce)
      or (v_scope = 'il' and h.il = v_il)
    )
  order by p.created_at desc
  limit v_limit;
end;
$$;
grant execute on function public.hood_scope_feed(bigint, text, integer) to authenticated;

commit;
