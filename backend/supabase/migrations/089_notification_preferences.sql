begin;
create table if not exists public.notification_preferences (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  push_comments boolean not null default true,
  push_replies boolean not null default true,
  push_groups boolean not null default true,
  push_security boolean not null default true,
  push_official boolean not null default true,
  quiet_hours_enabled boolean not null default false,
  quiet_start time not null default '22:00',
  quiet_end time not null default '08:00',
  updated_at timestamptz not null default now()
);
alter table public.notification_preferences enable row level security;
revoke all on public.notification_preferences from anon, authenticated;
grant select, insert, update on public.notification_preferences to authenticated;
drop policy if exists notification_preferences_self on public.notification_preferences;
create policy notification_preferences_self on public.notification_preferences for all to authenticated
using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create or replace function public.notify_new_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target uuid;
  v_title text;
  v_body text;
  v_kind text;
begin
  if new.parent_comment_id is not null then
    select author_id into v_target from public.comments where id = new.parent_comment_id;
    v_title := 'Yorumuna yanıt geldi';
    v_kind := 'comment_reply';
  else
    select author_id into v_target from public.posts where id = new.post_id;
    v_title := 'Gönderine yorum geldi';
    v_kind := 'comment';
  end if;
  if v_target is null or v_target = new.author_id then return new; end if;
  v_body := coalesce(new.author_display, 'Bir komşu') || ': ' || left(coalesce(new.body, ''), 120);
  insert into public.notifications (profile_id, kind, title, body, link_view)
  values (v_target, v_kind, v_title, v_body, 'feed');
  return new;
end;
$$;
commit;
