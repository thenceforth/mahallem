begin;

-- Kurum gönderilerinde gerçek paylaşan sakin kimliği yalnızca kurum sahiplerine açılır.
-- Doğrudan tablo sorgusunda yazar kolonları istemciye verilmez; akış RPC'si maskeli döner.
revoke select on public.posts from authenticated, anon;
grant select (id, hood_id, body, category, scope, event_at, event_place, created_at, status,
  institution_id, poll_options, poll_ends_at, official_alert, alert_level, alert_until)
  on public.posts to authenticated;

commit;
