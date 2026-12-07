-- Sakin gönderi/yorumlarında ad + soyadın ilk harfi (örn. "Ahmet K."). Kurum ve işletme paylaşımları tam adla kalır.
-- Site arayüzü zaten publicName() ile kısaltıyordu; burada sunucu tarafında da kısaltılıyor ki API yanıtında tam soyad dolaşmasın.
-- Yönetici paneli (admin_posts) profildeki tam adı kullanmaya devam eder.

CREATE OR REPLACE FUNCTION public.mask_public_name(n text)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
declare
  t text := btrim(regexp_replace(coalesce(n, ''), '\s+', ' ', 'g'));
  parts text[];
  last_w text;
  c text;
begin
  if t = '' then return 'Komşu'; end if;
  if t = 'Yeni komşu' then return t; end if;
  parts := string_to_array(t, ' ');
  if array_length(parts, 1) = 1 then return parts[1]; end if;
  last_w := replace(parts[array_length(parts, 1)], '.', '');
  if last_w = '' then return parts[1]; end if;
  c := substr(last_w, 1, 1);
  c := case c when 'i' then 'İ' when 'ı' then 'I' else upper(c) end;
  return parts[1] || ' ' || c || '.';
end;
$function$;

CREATE OR REPLACE FUNCTION public.fill_author_snapshot()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  select p.display_name, p.user_no, (p.verified = true or p.role = 'admin')
    into new.author_display, new.author_no, new.author_verified
  from public.profiles p
  where p.id = new.author_id;
  -- Sakin paylaşımı: yalnızca ad + soyadın ilk harfi. Kurum/işletme paylaşımı tam adla kalır.
  if new.institution_id is null and new.business_id is null then
    new.author_display := public.mask_public_name(new.author_display);
  end if;
  return new;
end;
$function$;

-- Mevcut kayıtlar (yalnızca değişmesi gerekenler; edited_at tetiklenmez)
update public.posts set author_display = public.mask_public_name(author_display)
where institution_id is null and business_id is null and author_display is distinct from public.mask_public_name(author_display);

update public.comments set author_display = public.mask_public_name(author_display)
where institution_id is null and business_id is null and author_display is distinct from public.mask_public_name(author_display);
