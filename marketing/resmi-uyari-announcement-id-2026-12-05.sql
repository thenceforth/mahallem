-- Resmî uyarı duyurularını tek grup altında toplama
alter table public.posts add column if not exists announcement_id uuid;
create index if not exists posts_announcement_id_idx on public.posts(announcement_id) where announcement_id is not null;
update public.posts
set announcement_id = md5(institution_id::text || created_at::text)::uuid
where institution_id is not null;
