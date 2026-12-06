-- 047: admin_institution_applications çıktısına belde eklenir.
-- Rollback: drop function public.admin_institution_applications(); önceki tanımı (belde sütunsuz) yeniden oluştur.
drop function if exists public.admin_institution_applications();
create or replace function public.admin_institution_applications()
returns table(institution_id uuid, kind text, name text, il text, ilce text, hood_name text, status text, verified boolean, applied_at timestamptz, reviewed_at timestamptz, owner_display text, owner_no text, owner_id uuid, document_path text, alert_scope text, alert_ilce text, belde text)
language sql stable security definer set search_path to 'public' as $$
  select i.id, i.kind, i.name, i.il, i.ilce, h.name, i.status, i.verified,
         i.applied_at, i.reviewed_at, p.display_name, p.user_no, p.id, d.storage_path,
         i.alert_scope, i.alert_ilce, i.belde
  from public.institutions i
  join public.profiles p on p.id = i.owner_id
  left join public.hoods h on h.id = i.hood_id
  left join public.institution_documents d
    on d.institution_id = i.id and d.kind = 'yetki_belgesi'
  where public.is_admin()
  order by
    case i.status when 'pending' then 0 when 'active' then 1 else 2 end,
    i.applied_at desc nulls last;
$$;
revoke all on function public.admin_institution_applications() from public, anon;
grant execute on function public.admin_institution_applications() to authenticated;
