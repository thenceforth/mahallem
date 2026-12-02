-- Etkinlik gönderileri için tarih/saat ve yer alanları
begin;
alter table public.posts
  add column if not exists event_at timestamptz,
  add column if not exists event_place text;
commit;
