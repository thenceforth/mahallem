-- İşletme hesabından paylaşım
alter table public.posts add column if not exists business_id uuid;
create index if not exists posts_business_id_idx on public.posts(business_id) where business_id is not null;

CREATE OR REPLACE FUNCTION public.create_business_post(p_business_id uuid, p_body text, p_category text DEFAULT 'duyuru'::text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_biz record;
  v_body text := trim(coalesce(p_body, ''));
  v_cat text := coalesce(nullif(trim(p_category), ''), 'duyuru');
  v_post_id uuid;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if char_length(v_body) < 2 or char_length(v_body) > 5000 then raise exception 'Paylaşım 2–5000 karakter olmalı.'; end if;
  if v_cat not in ('duyuru','sohbet','etkinlik') then v_cat := 'duyuru'; end if;
  select b.id, b.name, b.hood_id, b.status into v_biz
  from public.businesses b
  where b.id = p_business_id and b.status = 'active'
    and (b.owner_id = v_uid or exists (
      select 1 from public.business_members bm
      where bm.business_id = b.id and bm.profile_id = v_uid and bm.status = 'active'
    ));
  if v_biz.id is null then raise exception 'Bu işletme adına paylaşım yapma yetkin yok.'; end if;
  if v_biz.hood_id is null then raise exception 'İşletmenin mahallesi tanımlı değil.'; end if;
  insert into public.posts(hood_id, author_id, business_id, category, scope, body, status, author_display, author_verified)
  values (v_biz.hood_id, v_uid, v_biz.id, v_cat, 'il', v_body, 'published', v_biz.name, true)
  returning id into v_post_id;
  return v_post_id;
end;
$function$;
grant execute on function public.create_business_post(uuid,text,text) to authenticated;
