-- Kasa hareketlerini düzenleme ve silme
begin;

create or replace function public.site_update_ledger(
  p_id uuid, p_kind text, p_title text, p_amount numeric, p_date date, p_note text
)
returns void
language plpgsql security definer set search_path = public
as $$
declare v_group uuid;
begin
  select group_id into v_group from public.group_ledger where id = p_id;
  if v_group is null then raise exception 'Kasa kaydı bulunamadı.'; end if;
  if not public.is_group_manager(v_group) then raise exception 'Bu işlem için site yöneticisi olmalısın.'; end if;
  if p_kind not in ('income', 'expense') then raise exception 'Geçersiz kasa türü.'; end if;
  if length(trim(coalesce(p_title,''))) < 2 then raise exception 'Açıklama gerekli.'; end if;
  if coalesce(p_amount, 0) <= 0 then raise exception 'Tutar sıfırdan büyük olmalı.'; end if;
  update public.group_ledger
    set kind = p_kind,
        title = trim(p_title),
        amount = p_amount,
        entry_date = coalesce(p_date, current_date),
        note = nullif(trim(coalesce(p_note,'')), '')
    where id = p_id;
end;
$$;
grant execute on function public.site_update_ledger(uuid, text, text, numeric, date, text) to authenticated;

create or replace function public.site_delete_ledger(p_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare v_group uuid;
begin
  select group_id into v_group from public.group_ledger where id = p_id;
  if v_group is null then raise exception 'Kasa kaydı bulunamadı.'; end if;
  if not public.is_group_manager(v_group) then raise exception 'Bu işlem için site yöneticisi olmalısın.'; end if;
  delete from public.group_ledger where id = p_id;
end;
$$;
grant execute on function public.site_delete_ledger(uuid) to authenticated;

commit;
