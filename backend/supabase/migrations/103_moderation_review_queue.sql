begin;

-- Otomatik engellenen içeriklerin admin inceleme kuyruğu
create table if not exists public.moderation_reviews (
  id uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('post','comment')),
  target_id text not null,
  author_id uuid references public.profiles(id) on delete set null,
  reason text not null default '',
  preview text not null default '',
  status text not null default 'pending' check (status in ('pending','approved','rejected','banned')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (target_type, target_id)
);
create index if not exists moderation_reviews_pending_idx on public.moderation_reviews(status, created_at desc);
alter table public.moderation_reviews enable row level security;
revoke all on public.moderation_reviews from anon, authenticated;

create or replace function public.auto_moderate_post()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_action text; v_category text; v_severity text; v_term text; v_count integer;
  v_reason text;
  v_compact text := public.moderation_compact(new.body);
begin
  select action, category, severity, term into v_action, v_category, v_severity, v_term
  from public.moderation_terms
  where active and position(public.moderation_compact(term) in v_compact) > 0
  order by case severity when 'high' then 0 when 'medium' then 1 else 2 end, length(term) desc
  limit 1;

  if public.contains_iban(new.body) then
    v_reason := 'IBAN algılandı';
    new.status := 'hidden';
  elsif v_action is not null then
    v_reason := 'Filtre: ' || v_category || ' · ' || v_term;
    new.status := 'hidden';
  end if;

  if v_reason is not null then
    insert into public.moderation_actions(moderator_id, target_type, target_id, action, reason)
    values (null, 'post', new.id::text, 'auto_hide', v_reason);
    insert into public.moderation_reviews(target_type, target_id, author_id, reason, preview, status)
    values ('post', new.id::text, new.author_id, v_reason, left(new.body, 500), 'pending')
    on conflict (target_type, target_id) do update
      set status = 'pending', reason = excluded.reason, preview = excluded.preview,
          reviewed_by = null, reviewed_at = null, author_id = excluded.author_id;
  end if;

  if tg_op = 'INSERT' then
    if new.institution_id is null then
      select count(*) into v_count from public.posts where author_id = new.author_id and created_at > now() - interval '10 minutes';
      if v_count >= 5 then raise exception 'Çok sık paylaşım yapıyorsun. Lütfen birkaç dakika sonra tekrar dene.'; end if;
      if exists (select 1 from public.posts where author_id = new.author_id and body = new.body and created_at > now() - interval '10 minutes') then
        raise exception 'Aynı içeriği kısa süre içinde tekrar paylaşamazsın.';
      end if;
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.auto_moderate_comment()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_action text; v_category text; v_severity text; v_term text; v_count integer;
  v_reason text;
  v_compact text := public.moderation_compact(new.body);
begin
  select action, category, severity, term into v_action, v_category, v_severity, v_term
  from public.moderation_terms
  where active and position(public.moderation_compact(term) in v_compact) > 0
  order by case severity when 'high' then 0 when 'medium' then 1 else 2 end, length(term) desc
  limit 1;

  if public.contains_iban(new.body) then
    v_reason := 'IBAN algılandı';
    new.status := 'hidden';
  elsif v_action is not null then
    v_reason := 'Filtre: ' || v_category || ' · ' || v_term;
    new.status := 'hidden';
  end if;

  if v_reason is not null then
    insert into public.moderation_actions(moderator_id, target_type, target_id, action, reason)
    values (null, 'comment', new.id::text, 'auto_hide', v_reason);
    insert into public.moderation_reviews(target_type, target_id, author_id, reason, preview, status)
    values ('comment', new.id::text, new.author_id, v_reason, left(new.body, 500), 'pending')
    on conflict (target_type, target_id) do update
      set status = 'pending', reason = excluded.reason, preview = excluded.preview,
          reviewed_by = null, reviewed_at = null, author_id = excluded.author_id;
  end if;

  if tg_op = 'INSERT' then
    select count(*) into v_count from public.comments where author_id = new.author_id and created_at > now() - interval '5 minutes';
    if v_count >= 10 then raise exception 'Çok sık yorum yapıyorsun. Lütfen biraz bekle.'; end if;
    if exists (select 1 from public.comments where author_id = new.author_id and body = new.body and created_at > now() - interval '5 minutes') then
      raise exception 'Aynı yorumu kısa süre içinde tekrar gönderemezsin.';
    end if;
  end if;
  return new;
end;
$$;

-- Daha önce otomatik gizlenmiş içerikleri inceleme kuyruğuna al.
insert into public.moderation_reviews(target_type, target_id, author_id, reason, preview, status)
select 'post', ma.target_id, p.author_id, ma.reason, left(p.body,500), 'pending'
from public.moderation_actions ma
join public.posts p on p.id::text = ma.target_id
where ma.target_type = 'post' and ma.action = 'auto_hide' and p.status = 'hidden'
on conflict (target_type, target_id) do nothing;
insert into public.moderation_reviews(target_type, target_id, author_id, reason, preview, status)
select 'comment', ma.target_id, c.author_id, ma.reason, left(c.body,500), 'pending'
from public.moderation_actions ma
join public.comments c on c.id::text = ma.target_id
where ma.target_type = 'comment' and ma.action = 'auto_hide' and c.status = 'hidden'
on conflict (target_type, target_id) do nothing;

create or replace function public.admin_moderation_reviews()
returns table(
  id uuid, target_type text, target_id text, author_id uuid, author_name text, author_no text,
  reason text, preview text, created_at timestamptz
)
language sql stable security definer set search_path = public as $$
  select r.id, r.target_type, r.target_id, r.author_id, p.display_name, p.user_no,
         r.reason, r.preview, r.created_at
  from public.moderation_reviews r
  left join public.profiles p on p.id = r.author_id
  where public.is_admin() and r.status = 'pending'
  order by r.created_at asc;
$$;
grant execute on function public.admin_moderation_reviews() to authenticated;

create or replace function public.admin_review_moderation(p_review_id uuid, p_decision text)
returns boolean
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_review public.moderation_reviews%rowtype;
  v_status text;
  v_action text;
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  if p_decision not in ('approve','reject','ban') then raise exception 'Geçersiz karar.'; end if;
  select * into v_review from public.moderation_reviews where id = p_review_id for update;
  if not found then raise exception 'İnceleme kaydı bulunamadı.'; end if;
  if v_review.status <> 'pending' then raise exception 'Bu içerik zaten incelenmiş.'; end if;

  if p_decision = 'approve' then
    if v_review.target_type = 'post' then
      update public.posts set status = 'published' where id = v_review.target_id::uuid;
    else
      update public.comments set status = 'published' where id = v_review.target_id::uuid;
    end if;
    v_status := 'approved';
    v_action := 'review_approve';
  elsif p_decision = 'reject' then
    v_status := 'rejected';
    v_action := 'review_reject';
  else
    v_status := 'banned';
    v_action := 'review_ban';
    if v_review.author_id is not null then
      if exists (select 1 from public.profiles where id = v_review.author_id and role = 'admin') then
        raise exception 'Yönetici hesabı buradan kapatılamaz.';
      end if;
      update auth.users set banned_until = now() + interval '30 days', updated_at = now()
       where id = v_review.author_id;
      delete from auth.refresh_tokens where user_id = v_review.author_id::text;
      delete from auth.sessions where user_id::text = v_review.author_id::text;
    end if;
  end if;

  update public.moderation_reviews
     set status = v_status, reviewed_by = auth.uid(), reviewed_at = now()
   where id = p_review_id;

  insert into public.moderation_actions(moderator_id, target_type, target_id, action, reason)
  values (auth.uid(), v_review.target_type, v_review.target_id, v_action,
          case p_decision
            when 'approve' then 'Otomatik filtre incelemesi: yayınlandı'
            when 'reject' then 'Otomatik filtre incelemesi: gizli tutuldu'
            else 'Otomatik filtre incelemesi: hesap donduruldu'
          end);
  return true;
end;
$$;
revoke all on function public.admin_review_moderation(uuid, text) from public, anon;
grant execute on function public.admin_review_moderation(uuid, text) to authenticated;

commit;
