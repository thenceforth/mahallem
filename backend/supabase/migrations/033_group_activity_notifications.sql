-- Grup içi hareketlerde tüm aktif üyelere bildirim
begin;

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
    v_body := v_group || ' grubuna yeni bir ' || (case when new.kind = 'complaint' then 'şikayet' else 'öneri' end) || ' iletildi.';
  else
    return new;
  end if;

  insert into public.notifications (profile_id, kind, title, body, link_view)
  select gm.profile_id, 'group_activity', v_title, v_body, 'groups'
  from public.group_members gm
  join public.profiles p on p.id = gm.profile_id and p.deleted_at is null
  where gm.group_id = new.group_id
    and gm.status = 'active'
    and gm.profile_id <> new.created_by;

  return new;
end;
$$;

drop trigger if exists group_ledger_notify on public.group_ledger;
create trigger group_ledger_notify after insert on public.group_ledger
for each row execute function public.notify_group_activity();

drop trigger if exists group_polls_notify on public.group_polls;
create trigger group_polls_notify after insert on public.group_polls
for each row execute function public.notify_group_activity();

drop trigger if exists group_events_notify on public.group_events;
create trigger group_events_notify after insert on public.group_events
for each row execute function public.notify_group_activity();

drop trigger if exists group_feedback_notify on public.group_feedback;
create trigger group_feedback_notify after insert on public.group_feedback
for each row execute function public.notify_group_activity();

commit;
