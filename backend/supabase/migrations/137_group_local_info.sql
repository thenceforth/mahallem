create table if not exists public.group_local_info (
  group_id uuid primary key references public.groups(id) on delete cascade,
  pharmacy_name text,
  pharmacy_phone text,
  pharmacy_address text,
  pharmacy_date date,
  market_day text,
  market_place text,
  updated_at timestamptz not null default now()
);
alter table public.group_local_info enable row level security;

create or replace function public.group_local_info_get(p_group_id uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare v jsonb;
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then raise exception 'Bu bilgileri görmek için grup üyesi olmalısın.'; end if;
  select jsonb_build_object('group_id', group_id, 'pharmacy_name', pharmacy_name, 'pharmacy_phone', pharmacy_phone, 'pharmacy_address', pharmacy_address,
    'pharmacy_date', pharmacy_date, 'market_day', market_day, 'market_place', market_place, 'updated_at', updated_at)
  into v from public.group_local_info where group_id=p_group_id;
  return coalesce(v, jsonb_build_object('group_id', p_group_id, 'pharmacy_name', null, 'pharmacy_phone', null, 'pharmacy_address', null, 'pharmacy_date', null, 'market_day', null, 'market_place', null, 'updated_at', null));
end;
$$;
revoke all on function public.group_local_info_get(uuid) from public, anon;
grant execute on function public.group_local_info_get(uuid) to authenticated;

create or replace function public.group_local_info_save(p_group_id uuid, p_pharmacy_name text, p_pharmacy_phone text, p_pharmacy_address text, p_pharmacy_date date, p_market_day text, p_market_place text)
returns void language plpgsql security definer set search_path to 'public'
as $$
begin
  if not public.is_group_manager(p_group_id) then raise exception 'Bu bilgileri düzenlemek için grup yöneticisi olmalısın.'; end if;
  insert into public.group_local_info(group_id, pharmacy_name, pharmacy_phone, pharmacy_address, pharmacy_date, market_day, market_place, updated_at)
  values (p_group_id, nullif(trim(coalesce(p_pharmacy_name,'')),''), nullif(trim(coalesce(p_pharmacy_phone,'')),''), nullif(trim(coalesce(p_pharmacy_address,'')),''), p_pharmacy_date, nullif(trim(coalesce(p_market_day,'')),''), nullif(trim(coalesce(p_market_place,'')),''), now())
  on conflict (group_id) do update set pharmacy_name=excluded.pharmacy_name, pharmacy_phone=excluded.pharmacy_phone, pharmacy_address=excluded.pharmacy_address, pharmacy_date=excluded.pharmacy_date, market_day=excluded.market_day, market_place=excluded.market_place, updated_at=now();
end;
$$;
revoke all on function public.group_local_info_save(uuid,text,text,text,date,text,text) from public, anon;
grant execute on function public.group_local_info_save(uuid,text,text,text,date,text,text) to authenticated;