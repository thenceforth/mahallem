-- Site yönetimi modülleri: kasa, anket, öneri/şikayet, toplantı-etkinlik-karar
begin;

create table if not exists public.group_ledger (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('income', 'expense')),
  title text not null,
  amount numeric(12,2) not null check (amount > 0),
  entry_date date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.group_polls (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  question text not null,
  options jsonb not null,
  closed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.group_poll_votes (
  poll_id uuid not null references public.group_polls(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  option_index int not null check (option_index >= 0),
  created_at timestamptz not null default now(),
  primary key (poll_id, profile_id)
);

create table if not exists public.group_feedback (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('suggestion', 'complaint')),
  title text not null,
  body text,
  status text not null default 'new' check (status in ('new', 'reviewing', 'resolved')),
  created_at timestamptz not null default now()
);

create table if not exists public.group_events (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('meeting', 'event', 'decision')),
  title text not null,
  description text,
  starts_at timestamptz,
  place text,
  created_at timestamptz not null default now()
);

alter table public.group_ledger enable row level security;
alter table public.group_polls enable row level security;
alter table public.group_poll_votes enable row level security;
alter table public.group_feedback enable row level security;
alter table public.group_events enable row level security;

drop policy if exists group_ledger_read on public.group_ledger;
create policy group_ledger_read on public.group_ledger for select to authenticated
using (public.is_group_member(group_id) or public.is_group_manager(group_id));

drop policy if exists group_polls_read on public.group_polls;
create policy group_polls_read on public.group_polls for select to authenticated
using (public.is_group_member(group_id) or public.is_group_manager(group_id));

drop policy if exists group_poll_votes_read on public.group_poll_votes;
create policy group_poll_votes_read on public.group_poll_votes for select to authenticated
using (exists (
  select 1 from public.group_polls p
  where p.id = group_poll_votes.poll_id
    and (public.is_group_member(p.group_id) or public.is_group_manager(p.group_id))
));

drop policy if exists group_feedback_read on public.group_feedback;
create policy group_feedback_read on public.group_feedback for select to authenticated
using (public.is_group_manager(group_id) or created_by = auth.uid());

drop policy if exists group_events_read on public.group_events;
create policy group_events_read on public.group_events for select to authenticated
using (public.is_group_member(group_id) or public.is_group_manager(group_id));

-- Site yönetimi grubu kurulunca tüm alt modülleri yükle.
create or replace function public.group_auto_modules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.kind = 'site' then
    insert into public.group_modules (group_id, module_id)
    values
      (new.id, 'site_yonetimi'),
      (new.id, 'kasa'),
      (new.id, 'anket'),
      (new.id, 'gorus_oneri'),
      (new.id, 'toplanti')
    on conflict (group_id, module_id) do nothing;
  end if;
  return new;
end;
$$;

insert into public.group_modules (group_id, module_id)
select g.id, m.module_id
from public.groups g
cross join (values ('site_yonetimi'), ('kasa'), ('anket'), ('gorus_oneri'), ('toplanti')) as m(module_id)
where g.kind = 'site'
on conflict (group_id, module_id) do nothing;

create or replace function public.site_add_ledger(p_group_id uuid, p_kind text, p_title text, p_amount numeric, p_date date, p_note text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare v_id uuid;
begin
  if not public.is_group_manager(p_group_id) then raise exception 'Bu işlem için site yöneticisi olmalısın.'; end if;
  if p_kind not in ('income', 'expense') then raise exception 'Geçersiz kasa türü.'; end if;
  if length(trim(coalesce(p_title,''))) < 2 then raise exception 'Açıklama gerekli.'; end if;
  if coalesce(p_amount, 0) <= 0 then raise exception 'Tutar sıfırdan büyük olmalı.'; end if;
  insert into public.group_ledger (group_id, created_by, kind, title, amount, entry_date, note)
  values (p_group_id, auth.uid(), p_kind, trim(p_title), p_amount, coalesce(p_date, current_date), nullif(trim(coalesce(p_note,'')), ''))
  returning id into v_id;
  return v_id;
end;
$$;
grant execute on function public.site_add_ledger(uuid, text, text, numeric, date, text) to authenticated;

create or replace function public.site_add_poll(p_group_id uuid, p_question text, p_options jsonb)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare v_id uuid;
begin
  if not public.is_group_manager(p_group_id) then raise exception 'Bu işlem için site yöneticisi olmalısın.'; end if;
  if length(trim(coalesce(p_question,''))) < 2 then raise exception 'Anket sorusu gerekli.'; end if;
  if jsonb_typeof(p_options) <> 'array' or jsonb_array_length(p_options) < 2 or jsonb_array_length(p_options) > 8 then
    raise exception 'Anket 2–8 seçenek içermeli.';
  end if;
  insert into public.group_polls (group_id, created_by, question, options)
  values (p_group_id, auth.uid(), trim(p_question), p_options)
  returning id into v_id;
  return v_id;
end;
$$;
grant execute on function public.site_add_poll(uuid, text, jsonb) to authenticated;

create or replace function public.site_vote_poll(p_poll_id uuid, p_option int)
returns void
language plpgsql security definer set search_path = public
as $$
declare v_group uuid; v_closed boolean; v_len int;
begin
  select group_id, closed, jsonb_array_length(options) into v_group, v_closed, v_len from public.group_polls where id = p_poll_id;
  if v_group is null then raise exception 'Anket bulunamadı.'; end if;
  if not public.is_group_member(v_group) and not public.is_group_manager(v_group) then raise exception 'Bu anket için grup üyesi olmalısın.'; end if;
  if v_closed then raise exception 'Anket kapalı.'; end if;
  if p_option < 0 or p_option >= v_len then raise exception 'Geçersiz seçenek.'; end if;
  insert into public.group_poll_votes (poll_id, profile_id, option_index)
  values (p_poll_id, auth.uid(), p_option)
  on conflict (poll_id, profile_id) do update set option_index = excluded.option_index;
end;
$$;
grant execute on function public.site_vote_poll(uuid, int) to authenticated;

create or replace function public.site_close_poll(p_poll_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare v_group uuid;
begin
  select group_id into v_group from public.group_polls where id = p_poll_id;
  if v_group is null then raise exception 'Anket bulunamadı.'; end if;
  if not public.is_group_manager(v_group) then raise exception 'Bu işlem için site yöneticisi olmalısın.'; end if;
  update public.group_polls set closed = true where id = p_poll_id;
end;
$$;
grant execute on function public.site_close_poll(uuid) to authenticated;

create or replace function public.site_add_feedback(p_group_id uuid, p_kind text, p_title text, p_body text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare v_id uuid;
begin
  if not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id) then
    raise exception 'Bu grubun üyesi olmalısın.';
  end if;
  if p_kind not in ('suggestion', 'complaint') then raise exception 'Geçersiz tür.'; end if;
  if length(trim(coalesce(p_title,''))) < 2 then raise exception 'Başlık gerekli.'; end if;
  insert into public.group_feedback (group_id, created_by, kind, title, body)
  values (p_group_id, auth.uid(), p_kind, trim(p_title), nullif(trim(coalesce(p_body,'')), ''))
  returning id into v_id;
  return v_id;
end;
$$;
grant execute on function public.site_add_feedback(uuid, text, text, text) to authenticated;

create or replace function public.site_set_feedback_status(p_feedback_id uuid, p_status text)
returns void
language plpgsql security definer set search_path = public
as $$
declare v_group uuid;
begin
  select group_id into v_group from public.group_feedback where id = p_feedback_id;
  if v_group is null then raise exception 'Kayıt bulunamadı.'; end if;
  if not public.is_group_manager(v_group) then raise exception 'Bu işlem için site yöneticisi olmalısın.'; end if;
  if p_status not in ('new', 'reviewing', 'resolved') then raise exception 'Geçersiz durum.'; end if;
  update public.group_feedback set status = p_status where id = p_feedback_id;
end;
$$;
grant execute on function public.site_set_feedback_status(uuid, text) to authenticated;

create or replace function public.site_add_event(p_group_id uuid, p_kind text, p_title text, p_description text, p_starts_at timestamptz, p_place text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare v_id uuid;
begin
  if not public.is_group_manager(p_group_id) then raise exception 'Bu işlem için site yöneticisi olmalısın.'; end if;
  if p_kind not in ('meeting', 'event', 'decision') then raise exception 'Geçersiz tür.'; end if;
  if length(trim(coalesce(p_title,''))) < 2 then raise exception 'Başlık gerekli.'; end if;
  insert into public.group_events (group_id, created_by, kind, title, description, starts_at, place)
  values (p_group_id, auth.uid(), p_kind, trim(p_title), nullif(trim(coalesce(p_description,'')), ''),
          case when p_kind = 'decision' then null else p_starts_at end, nullif(trim(coalesce(p_place,'')), ''))
  returning id into v_id;
  return v_id;
end;
$$;
grant execute on function public.site_add_event(uuid, text, text, text, timestamptz, text) to authenticated;

commit;
