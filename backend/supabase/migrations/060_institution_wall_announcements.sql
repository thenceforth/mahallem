begin;

alter table public.posts
  add column if not exists institution_id uuid references public.institutions(id) on delete set null;

create index if not exists posts_institution_idx
  on public.posts (institution_id, created_at desc)
  where institution_id is not null;

create or replace function public.publish_institution_announcement(
  p_institution_id uuid,
  p_body text,
  p_category text default 'duyuru'
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_inst record;
  v_body text := trim(coalesce(p_body, ''));
  v_cat text := coalesce(nullif(trim(p_category), ''), 'duyuru');
  v_count integer := 0;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not public.has_accepted_terms() then raise exception 'KVKK ve kullanım koşulları onayı gerekli.'; end if;
  if v_cat not in ('duyuru', 'etkinlik', 'sohbet') then v_cat := 'duyuru'; end if;
  if char_length(v_body) < 2 or char_length(v_body) > 5000 then
    raise exception 'Duyuru metni 2–5000 karakter olmalı.';
  end if;

  select i.id, i.kind, i.name, i.il, i.ilce, i.hood_id, i.status, i.verified
    into v_inst
  from public.institutions i
  where i.id = p_institution_id
    and i.status = 'active'
    and i.verified = true
    and i.kind in ('belediye', 'muhtar')
    and (
      i.owner_id = v_uid
      or exists (
        select 1 from public.institution_members m
        where m.institution_id = i.id and m.profile_id = v_uid and m.status = 'active'
      )
    );

  if v_inst.id is null then
    raise exception 'Bu kurum için duyuru gönderme yetkin yok.';
  end if;

  if exists (
    select 1 from public.posts p
    where p.institution_id = v_inst.id
      and p.created_at > now() - interval '2 minutes'
      and p.status = 'published'
  ) then
    raise exception 'Çok sık duyuru gönderiliyor; birkaç dakika sonra tekrar dene.';
  end if;

  if v_inst.kind = 'muhtar' then
    if v_inst.hood_id is null then raise exception 'Muhtarlık mahallesi tanımlı değil.'; end if;
    insert into public.posts (hood_id, author_id, institution_id, category, body, status)
    select h.id, v_uid, v_inst.id, v_cat, v_body, 'published'
    from public.hoods h
    where h.id = v_inst.hood_id and h.status = 'active';
  else
    insert into public.posts (hood_id, author_id, institution_id, category, body, status)
    select h.id, v_uid, v_inst.id, v_cat, v_body, 'published'
    from public.hoods h
    where h.status = 'active'
      and h.il = v_inst.il
      and h.ilce = v_inst.ilce;
  end if;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

grant execute on function public.publish_institution_announcement(uuid, text, text) to authenticated;

commit;
