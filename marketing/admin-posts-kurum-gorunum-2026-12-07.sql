-- admin_posts: kurum paylaşımında ad kurum adı olarak kalır; paylaşan personel ikinci satırda (author_no alanı) gösterilir.
-- (Önceki sürümde personel adı kurum adına eklenince panel "Test Ö." diye kısaltıyordu.)
CREATE OR REPLACE FUNCTION public.admin_posts()
 RETURNS TABLE(post_id uuid, author_id uuid, author_display text, author_no text, author_verified boolean, hood_name text, il text, ilce text, category text, scope text, body text, status text, created_at timestamp with time zone, event_at timestamp with time zone, event_place text, comment_count bigint, report_count bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select p.id, p.author_id,
         case when p.institution_id is not null then coalesce(i.name, 'Kurum') else coalesce(pr.display_name, p.author_display) end,
         case when p.institution_id is not null
              then 'Kurum · Paylaşan: ' || coalesce(pr.display_name, p.author_display, '—')
              else coalesce(pr.user_no, p.author_no) end,
         case when p.institution_id is not null then coalesce(i.verified, false) else coalesce(pr.verified, p.author_verified) end,
         case when p.institution_id is not null and p.scope = 'il' then coalesce(h.il, '') || ' geneli' else h.name end,
         h.il, h.ilce, p.category, p.scope, p.body, p.status,
         p.created_at, p.event_at, p.event_place,
         (select count(*) from public.comments c where c.post_id = p.id and c.removed_at is null),
         (select count(*) from public.reports r where r.target_type = 'post' and r.target_id = p.id::text)
  from public.posts p
  join public.profiles pr on pr.id = p.author_id
  left join public.institutions i on i.id = p.institution_id
  left join public.hoods h on h.id = p.hood_id
  where public.is_admin()
  order by p.created_at desc
  limit 500;
$function$;
