-- Onay istekleri için yönetici e-posta kuyruğu
begin;

create table if not exists public.admin_email_queue (
  id uuid primary key default gen_random_uuid(),
  ref_type text not null,
  ref_id uuid not null,
  subject text not null,
  body text not null,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  attempts integer not null default 0,
  last_error text
);

create index if not exists admin_email_queue_pending_idx
  on public.admin_email_queue (created_at)
  where sent_at is null;

alter table public.admin_email_queue enable row level security;
revoke all on public.admin_email_queue from anon, authenticated;

create or replace function public.enqueue_admin_approval()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_subject text;
  v_body text;
  v_owner text;
  v_owner_no text;
  v_hood text;
  v_link text := 'https://mahallemiz.net/admin.html';
begin
  if new.status is distinct from 'pending' then return new; end if;
  if tg_op = 'UPDATE' and old.status is not distinct from 'pending' then return new; end if;

  if tg_table_name = 'businesses' then
    select display_name, user_no into v_owner, v_owner_no from public.profiles where id = new.owner_id;
    select name into v_hood from public.hoods where id = new.hood_id;
    v_subject := 'Yeni işletme onay isteği: ' || new.name;
    v_body := format(
      E'Yeni bir işletme başvurusu onay bekliyor.\n\nİşletme: %s\nTür: %s\nSahip: %s (%s)\nMahalle: %s\nBaşvuru: %s\n\nYönetim paneli: %s',
      new.name, coalesce(new.kind, '—'), coalesce(v_owner, '—'), coalesce(v_owner_no, '—'), coalesce(v_hood, '—'), to_char(coalesce(new.applied_at, now()), 'DD.MM.YYYY HH24:MI'), v_link
    );
    insert into public.admin_email_queue (ref_type, ref_id, subject, body) values ('business', new.id, v_subject, v_body);
  elsif tg_table_name = 'institutions' then
    select display_name, user_no into v_owner, v_owner_no from public.profiles where id = new.owner_id;
    v_subject := 'Yeni kurum onay isteği: ' || new.name;
    v_body := format(
      E'Yeni bir kurum başvurusu onay bekliyor.\n\nKurum: %s\nTür: %s\nYetkili: %s (%s)\nKonum: %s / %s\nBaşvuru: %s\n\nYönetim paneli: %s',
      new.name, coalesce(new.kind, '—'), coalesce(v_owner, '—'), coalesce(v_owner_no, '—'), coalesce(new.il, '—'), coalesce(new.ilce, '—'), to_char(coalesce(new.applied_at, now()), 'DD.MM.YYYY HH24:MI'), v_link
    );
    insert into public.admin_email_queue (ref_type, ref_id, subject, body) values ('institution', new.id, v_subject, v_body);
  elsif tg_table_name = 'resident_verifications' then
    select display_name, user_no into v_owner, v_owner_no from public.profiles where id = new.profile_id;
    select name into v_hood from public.hoods where id = new.hood_id;
    v_subject := 'Yeni sakin doğrulama isteği: ' || coalesce(v_owner, 'Sakin');
    v_body := format(
      E'Yeni bir sakin doğrulama başvurusu onay bekliyor.\n\nSakin: %s (%s)\nMahalle: %s\nNot: %s\nBaşvuru: %s\n\nYönetim paneli: %s',
      coalesce(v_owner, '—'), coalesce(v_owner_no, '—'), coalesce(v_hood, '—'), coalesce(new.note, '—'), to_char(coalesce(new.applied_at, now()), 'DD.MM.YYYY HH24:MI'), v_link
    );
    insert into public.admin_email_queue (ref_type, ref_id, subject, body) values ('verification', new.id, v_subject, v_body);
  end if;
  return new;
exception when others then
  -- Başvuru kaydını e-posta hatası yüzünden engelleme.
  return new;
end;
$$;

drop trigger if exists trg_admin_email_business on public.businesses;
create trigger trg_admin_email_business
after insert or update of status on public.businesses
for each row execute function public.enqueue_admin_approval();

drop trigger if exists trg_admin_email_institution on public.institutions;
create trigger trg_admin_email_institution
after insert or update of status on public.institutions
for each row execute function public.enqueue_admin_approval();

drop trigger if exists trg_admin_email_verification on public.resident_verifications;
create trigger trg_admin_email_verification
after insert or update of status on public.resident_verifications
for each row execute function public.enqueue_admin_approval();

commit;
