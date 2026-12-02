-- Doğrulanmış sakin rozeti için gönderi/yorum yazarı snapshot'ı
begin;

alter table public.posts add column if not exists author_verified boolean not null default false;
alter table public.comments add column if not exists author_verified boolean not null default false;

create or replace function public.fill_author_snapshot()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select p.display_name, p.user_no, (p.verified = true or p.role = 'admin')
    into new.author_display, new.author_no, new.author_verified
  from public.profiles p
  where p.id = new.author_id;
  return new;
end;
$$;

create or replace function public.sync_author_verified()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_badge boolean := (new.verified = true or new.role = 'admin');
begin
  update public.posts set author_verified = v_badge where author_id = new.id;
  update public.comments set author_verified = v_badge where author_id = new.id;
  return new;
end;
$$;

drop trigger if exists profiles_sync_author_verified on public.profiles;
create trigger profiles_sync_author_verified
after update of verified, role on public.profiles
for each row execute function public.sync_author_verified();

-- Mevcut içerikleri geriye dönük doldur.
update public.posts p
set author_verified = (pr.verified = true or pr.role = 'admin')
from public.profiles pr
where pr.id = p.author_id;

update public.comments c
set author_verified = (pr.verified = true or pr.role = 'admin')
from public.profiles pr
where pr.id = c.author_id;

commit;
