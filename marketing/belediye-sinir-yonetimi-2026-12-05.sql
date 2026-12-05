-- Belediye resmî uyarı sınırı yönetimi
alter table public.institutions add column if not exists alert_scope text;
alter table public.institutions add column if not exists alert_ilce text;
alter table public.institutions drop constraint if exists institutions_alert_scope_check;
alter table public.institutions add constraint institutions_alert_scope_check check (alert_scope is null or alert_scope in ('il','ilce'));
update public.institutions
set alert_scope = case
      when ilce is null or trim(ilce) = '' then 'il'
      when lower(trim(ilce)) like '%merkez%' or lower(trim(ilce)) = lower(trim(il)) then 'il'
      else 'ilce' end,
    alert_ilce = case
      when ilce is null or trim(ilce) = '' or lower(trim(ilce)) like '%merkez%' or lower(trim(ilce)) = lower(trim(il)) then null
      else ilce end
where kind = 'belediye' and alert_scope is null;

CREATE OR REPLACE FUNCTION public.admin_institution_boundaries()
 RETURNS TABLE(institution_id uuid, name text, il text, ilce text, alert_scope text, alert_ilce text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select i.id, i.name, i.il, i.ilce, i.alert_scope, i.alert_ilce
  from public.institutions i
  where i.kind = 'belediye' and i.status = 'active' and i.verified = true and public.is_admin()
  order by i.il, i.ilce, i.name;
$function$;

CREATE OR REPLACE FUNCTION public.admin_set_institution_boundary(p_institution_id uuid, p_alert_scope text, p_alert_ilce text DEFAULT NULL::text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  v_il text;
  v_ilce text;
  v_scope text := lower(trim(coalesce(p_alert_scope, 'ilce')));
  v_boundary_ilce text;
begin
  if not public.is_admin() then raise exception 'Bu işlem için platform yöneticisi yetkisi gerekli.'; end if;
  if v_scope not in ('il','ilce') then raise exception 'Geçersiz belediye sınırı.'; end if;
  select i.il, i.ilce into v_il, v_ilce from public.institutions i where i.id = p_institution_id and i.kind = 'belediye';
  if not found then raise exception 'Belediye kaydı bulunamadı.'; end if;
  if v_scope = 'il' then
    v_boundary_ilce := null;
  else
    v_boundary_ilce := nullif(trim(coalesce(p_alert_ilce, v_ilce, '')), '');
    if v_boundary_ilce is null then raise exception 'İlçe sınırı için ilçe bilgisi gerekli.'; end if;
    if not exists (select 1 from public.hoods h where h.status = 'active' and h.il = v_il and h.ilce = v_boundary_ilce) then
      raise exception 'Seçilen ilçede aktif mahalle bulunamadı.';
    end if;
  end if;
  update public.institutions set alert_scope = v_scope, alert_ilce = v_boundary_ilce where id = p_institution_id;
end;
$function$;

grant execute on function public.admin_institution_boundaries() to authenticated;
grant execute on function public.admin_set_institution_boundary(uuid,text,text) to authenticated;

-- Admin kurum listesine sınır alanlarını ekle
drop function if exists public.admin_institution_applications();
CREATE OR REPLACE FUNCTION public.admin_institution_applications()
 RETURNS TABLE(institution_id uuid, kind text, name text, il text, ilce text, hood_name text, status text, verified boolean, applied_at timestamp with time zone, reviewed_at timestamp with time zone, owner_display text, owner_no text, owner_id uuid, document_path text, alert_scope text, alert_ilce text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select i.id, i.kind, i.name, i.il, i.ilce, h.name, i.status, i.verified,
         i.applied_at, i.reviewed_at, p.display_name, p.user_no, p.id, d.storage_path,
         i.alert_scope, i.alert_ilce
  from public.institutions i
  join public.profiles p on p.id = i.owner_id
  left join public.hoods h on h.id = i.hood_id
  left join public.institution_documents d on d.institution_id = i.id and d.kind = 'yetki_belgesi'
  where public.is_admin()
  order by case i.status when 'pending' then 0 when 'active' then 1 else 2 end, i.applied_at desc nulls last;
$function$;
grant execute on function public.admin_institution_applications() to authenticated;
