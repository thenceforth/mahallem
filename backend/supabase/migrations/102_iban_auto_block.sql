begin;

-- IBAN doğrulama yardımcıları
create or replace function public.iban_checksum_valid(p_iban text)
returns boolean
language plpgsql
immutable
as $$
declare
  v text;
  v_rearranged text;
  v_rem integer := 0;
  v_char text;
  v_num text;
  i integer;
  j integer;
begin
  v := upper(regexp_replace(coalesce(p_iban, ''), '[^A-Za-z0-9]', '', 'g'));
  if length(v) < 15 or length(v) > 34 or v !~ '^[A-Z]{2}[0-9]{2}[A-Z0-9]+$' then
    return false;
  end if;
  v_rearranged := substr(v, 5) || substr(v, 1, 4);
  for i in 1..length(v_rearranged) loop
    v_char := substr(v_rearranged, i, 1);
    if v_char ~ '[A-Z]' then
      v_num := (ascii(v_char) - 55)::text;
    else
      v_num := v_char;
    end if;
    for j in 1..length(v_num) loop
      v_rem := (v_rem * 10 + (substr(v_num, j, 1)::integer)) % 97;
    end loop;
  end loop;
  return v_rem = 1;
end;
$$;

create or replace function public.contains_iban(p_text text)
returns boolean
language plpgsql
immutable
as $$
declare
  v text;
  v_match text[];
begin
  v := upper(regexp_replace(coalesce(p_text, ''), '[^A-Za-z0-9]', '', 'g'));
  if length(v) < 15 then return false; end if;

  -- Türkiye IBAN'ı: TR + 24 rakam (26 karakter). Hatalı check digit olsa da yakalanır.
  if v ~ 'TR[0-9]{24}' then return true; end if;

  -- Diğer ülke IBAN'ları: checksum doğrulaması ile yanlış pozitifi azalt.
  for v_match in select regexp_matches(v, '[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}', 'g') loop
    if public.iban_checksum_valid(v_match[1]) then return true; end if;
  end loop;
  return false;
end;
$$;

create or replace function public.auto_moderate_post()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_action text; v_category text; v_severity text; v_term text; v_count integer;
  v_compact text := public.moderation_compact(new.body);
begin
  select action, category, severity, term into v_action, v_category, v_severity, v_term
  from public.moderation_terms
  where active and position(public.moderation_compact(term) in v_compact) > 0
  order by case severity when 'high' then 0 when 'medium' then 1 else 2 end, length(term) desc
  limit 1;

  if public.contains_iban(new.body) then
    new.status := 'hidden';
    insert into public.moderation_actions(moderator_id, target_type, target_id, action, reason)
    values (null, 'post', new.id::text, 'auto_hide', 'IBAN algılandı');
  elsif v_action is not null then
    new.status := 'hidden';
    insert into public.moderation_actions(moderator_id, target_type, target_id, action, reason)
    values (null, 'post', new.id::text, 'auto_hide', 'Filtre: ' || v_category || ' · ' || v_term);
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
  v_compact text := public.moderation_compact(new.body);
begin
  select action, category, severity, term into v_action, v_category, v_severity, v_term
  from public.moderation_terms
  where active and position(public.moderation_compact(term) in v_compact) > 0
  order by case severity when 'high' then 0 when 'medium' then 1 else 2 end, length(term) desc
  limit 1;

  if public.contains_iban(new.body) then
    new.status := 'hidden';
    insert into public.moderation_actions(moderator_id, target_type, target_id, action, reason)
    values (null, 'comment', new.id::text, 'auto_hide', 'IBAN algılandı');
  elsif v_action is not null then
    new.status := 'hidden';
    insert into public.moderation_actions(moderator_id, target_type, target_id, action, reason)
    values (null, 'comment', new.id::text, 'auto_hide', 'Filtre: ' || v_category || ' · ' || v_term);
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

create or replace function public.auto_moderate_group_message()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.contains_iban(new.body) then
    raise exception 'IBAN numarası paylaşımı otomatik olarak engellendi.';
  end if;
  return new;
end;
$$;

drop trigger if exists group_messages_auto_block_iban on public.group_messages;
create trigger group_messages_auto_block_iban before insert or update of body on public.group_messages
for each row execute function public.auto_moderate_group_message();

revoke all on function public.iban_checksum_valid(text) from public, anon, authenticated;
revoke all on function public.contains_iban(text) from public, anon, authenticated;
revoke all on function public.auto_moderate_group_message() from public, anon, authenticated;
grant execute on function public.iban_checksum_valid(text) to service_role;
grant execute on function public.contains_iban(text) to service_role;
commit;
