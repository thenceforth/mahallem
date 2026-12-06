-- 046: Belde yönetim araçları (yalnızca platform yöneticisi)
-- Rollback: drop function public.admin_set_institution_belde(uuid, text); drop function public.admin_assign_belde_hoods(text, text, text, text[]);

create or replace function public.admin_set_institution_belde(p_institution_id uuid, p_belde text)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v_belde text := nullif(trim(coalesce(p_belde, '')), '');
begin
  if not public.is_admin() then raise exception 'Bu işlem için platform yöneticisi yetkisi gerekli.'; end if;
  if v_belde is not null and char_length(v_belde) > 80 then raise exception 'Belde adı çok uzun.'; end if;
  update public.institutions set belde = v_belde where id = p_institution_id and kind = 'belediye';
  if not found then raise exception 'Belediye kaydı bulunamadı.'; end if;
end $$;

-- Belirtilen ilçedeki mahalleleri (ada göre) belirli bir belde'ye bağlar. Boş belde adı bağı kaldırır.
create or replace function public.admin_assign_belde_hoods(p_il text, p_ilce text, p_belde text, p_hood_names text[])
returns integer language plpgsql security definer set search_path to 'public' as $$
declare v_n integer; v_belde text := nullif(trim(coalesce(p_belde, '')), '');
begin
  if not public.is_admin() then raise exception 'Bu işlem için platform yöneticisi yetkisi gerekli.'; end if;
  if coalesce(array_length(p_hood_names, 1), 0) = 0 then raise exception 'En az bir mahalle adı gerekli.'; end if;
  update public.hoods h set belde = v_belde
  where h.il = p_il and h.ilce = p_ilce
    and lower(h.name) = any (select lower(trim(regexp_replace(x, '\s+(mah\.?|mahallesi)$', '', 'i'))) from unnest(p_hood_names) x);
  get diagnostics v_n = row_count;
  return v_n;
end $$;

revoke all on function public.admin_set_institution_belde(uuid, text), public.admin_assign_belde_hoods(text, text, text, text[]) from public, anon;
grant execute on function public.admin_set_institution_belde(uuid, text), public.admin_assign_belde_hoods(text, text, text, text[]) to authenticated;
