-- Öneri/şikayetler yönetici onayıyla gruba yayınlanır
begin;

alter table public.group_feedback
  add column if not exists published boolean not null default false,
  add column if not exists published_at timestamptz;

drop policy if exists group_feedback_read on public.group_feedback;
create policy group_feedback_read on public.group_feedback for select to authenticated
using (
  public.is_group_manager(group_id)
  or created_by = auth.uid()
  or (published = true and public.is_group_member(group_id))
);

create or replace function public.site_publish_feedback(p_feedback_id uuid, p_publish boolean)
returns void
language plpgsql security definer set search_path = public
as $$
declare v_group uuid; v_title text; v_kind text; v_group_name text;
begin
  select group_id, title, kind into v_group, v_title, v_kind
  from public.group_feedback where id = p_feedback_id;
  if v_group is null then raise exception 'Kayıt bulunamadı.'; end if;
  if not public.is_group_manager(v_group) then raise exception 'Bu işlem için grup yöneticisi olmalısın.'; end if;
  select name into v_group_name from public.groups where id = v_group;
  update public.group_feedback
    set published = coalesce(p_publish, false),
        published_at = case when coalesce(p_publish, false) then now() else null end
    where id = p_feedback_id;

  if coalesce(p_publish, false) then
    insert into public.notifications (profile_id, kind, title, body, link_view)
    select gm.profile_id, 'group_activity',
           case when v_kind = 'complaint' then 'Şikayet yayınlandı: ' else 'Öneri yayınlandı: ' end || v_title,
           v_group_name || ' grubunda yönetici onayıyla yayınlandı.', 'groups'
    from public.group_members gm
    join public.profiles p on p.id = gm.profile_id and p.deleted_at is null
    where gm.group_id = v_group and gm.status = 'active';
  end if;
end;
$$;
grant execute on function public.site_publish_feedback(uuid, boolean) to authenticated;

-- Bekleyen öneri/şikayet bildirimi yalnızca yöneticilere gitsin.
create or replace function public.notify_group_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_group text;
  v_title text;
  v_body text;
begin
  select name into v_group from public.groups where id = new.group_id;
  if v_group is null then return new; end if;

  if tg_table_name = 'group_ledger' then
    v_title := 'Kasa hareketi: ' || new.title;
    v_body := v_group || ' · ' || (case when new.kind = 'income' then 'Gelir' else 'Gider' end) || ' · ' || new.amount::text || ' ₺';
  elsif tg_table_name = 'group_polls' then
    v_title := 'Yeni anket: ' || new.question;
    v_body := v_group || ' grubunda yeni bir anket açıldı. Oy vermek için gruba gir.';
  elsif tg_table_name = 'group_events' then
    if new.kind = 'meeting' then
      v_title := 'Yeni toplantı duyurusu: ' || new.title;
    elsif new.kind = 'event' then
      v_title := 'Yeni etkinlik duyurusu: ' || new.title;
    else
      v_title := 'Toplantı kararı: ' || new.title;
    end if;
    v_body := v_group || ' grubunda yeni bir kayıt yayınlandı.';
  elsif tg_table_name = 'group_feedback' then
    v_title := case when new.kind = 'complaint' then 'Yeni şikayet' else 'Yeni öneri' end;
    v_body := v_group || ' grubuna yeni bir ' || (case when new.kind = 'complaint' then 'şikayet' else 'öneri' end) || ' iletildi. Onaylamak için yönetim panelini aç.';
  else
    return new;
  end if;

  insert into public.notifications (profile_id, kind, title, body, link_view)
  select gm.profile_id, 'group_activity', v_title, v_body, 'groups'
  from public.group_members gm
  join public.profiles p on p.id = gm.profile_id and p.deleted_at is null
  where gm.group_id = new.group_id
    and gm.status = 'active'
    and (
      tg_table_name <> 'group_feedback'
      or gm.role in ('kurucu', 'yonetici')
      or exists (select 1 from public.groups g where g.id = new.group_id and g.owner_id = gm.profile_id)
    );

  return new;
end;
$$;

commit;
