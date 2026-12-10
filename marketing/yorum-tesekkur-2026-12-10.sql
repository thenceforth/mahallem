-- Yorumlarda 🙏 Teşekkürler (10 Aralık 2026): sayı görünür, kimin bastığı hiçbir yerde görünmez
create table if not exists public.comment_thanks (
  comment_id uuid not null references public.comments(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, profile_id)
);
create index if not exists comment_thanks_profile_idx on public.comment_thanks(profile_id);
alter table public.comment_thanks enable row level security;
revoke all on public.comment_thanks from anon, authenticated;

create or replace function public.comment_thanks_info(p_comment_ids uuid[])
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if coalesce(array_length(p_comment_ids, 1), 0) = 0 then return '{}'::jsonb; end if;
  if array_length(p_comment_ids, 1) > 300 then raise exception 'Tek seferde en fazla 300 yorum.'; end if;
  return coalesce((
    select jsonb_object_agg(c.id::text, jsonb_build_object(
      'count', (select count(*) from public.comment_thanks t where t.comment_id = c.id),
      'mine', exists (select 1 from public.comment_thanks t where t.comment_id = c.id and t.profile_id = v_uid)))
    from public.comments c where c.id = any(p_comment_ids) and c.status = 'published'), '{}'::jsonb);
end $f$;
grant execute on function public.comment_thanks_info(uuid[]) to authenticated;

create or replace function public.comment_thanks_toggle(p_comment_id uuid, p_on boolean)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare v_uid uuid := auth.uid(); c record; v_n bigint;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  select id, post_id, author_id into c from public.comments where id = p_comment_id and status = 'published';
  if c.id is null then raise exception 'Yorum bulunamadı.'; end if;
  if c.author_id = v_uid then raise exception 'Kendi yorumuna teşekkür edemezsin.'; end if;
  if not public.can_read_post(c.post_id) then raise exception 'Bu yoruma teşekkür edemezsin.'; end if;
  if p_on then
    insert into public.comment_thanks (comment_id, profile_id) values (c.id, v_uid) on conflict do nothing;
  else
    delete from public.comment_thanks where comment_id = c.id and profile_id = v_uid;
  end if;
  select count(*) into v_n from public.comment_thanks where comment_id = c.id;
  return jsonb_build_object('count', v_n, 'mine', p_on);
end $f$;
grant execute on function public.comment_thanks_toggle(uuid, boolean) to authenticated;
