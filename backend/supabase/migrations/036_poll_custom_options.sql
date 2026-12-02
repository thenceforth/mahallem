-- Anketlerde yazılı (açık uçlu) seçenek desteği
begin;

alter table public.group_poll_votes add column if not exists custom_text text;

drop function if exists public.site_add_poll(uuid, text, jsonb);
create or replace function public.site_add_poll(p_group_id uuid, p_question text, p_options jsonb)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare v_id uuid; v_nonempty int; v_blank int;
begin
  if not public.is_group_manager(p_group_id) then raise exception 'Bu işlem için site yöneticisi olmalısın.'; end if;
  if length(trim(coalesce(p_question,''))) < 2 then raise exception 'Anket sorusu gerekli.'; end if;
  if jsonb_typeof(p_options) is distinct from 'array' or jsonb_array_length(p_options) < 2 or jsonb_array_length(p_options) > 8 then
    raise exception 'Anket 2–8 seçenek içermeli.';
  end if;
  select count(*) filter (where trim(value) <> ''), count(*) filter (where trim(value) = '')
    into v_nonempty, v_blank
  from jsonb_array_elements_text(p_options) as e(value);
  if v_nonempty < 2 then raise exception 'En az iki dolu seçenek gerekli.'; end if;
  if v_blank > 1 then raise exception 'Yalnızca bir yazılı cevap seçeneği eklenebilir.'; end if;
  insert into public.group_polls (group_id, created_by, question, options)
  values (p_group_id, auth.uid(), trim(p_question), p_options)
  returning id into v_id;
  return v_id;
end;
$$;
grant execute on function public.site_add_poll(uuid, text, jsonb) to authenticated;

drop function if exists public.site_vote_poll(uuid, int);
create or replace function public.site_vote_poll(p_poll_id uuid, p_option int, p_custom_text text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_group uuid;
  v_closed boolean;
  v_options jsonb;
  v_len int;
  v_is_custom boolean;
  v_custom text;
begin
  select group_id, closed, options into v_group, v_closed, v_options
  from public.group_polls where id = p_poll_id;
  if v_group is null then raise exception 'Anket bulunamadı.'; end if;
  if not public.is_group_member(v_group) and not public.is_group_manager(v_group) then raise exception 'Bu anket için grup üyesi olmalısın.'; end if;
  if v_closed then raise exception 'Anket kapalı.'; end if;
  v_len := jsonb_array_length(v_options);
  if p_option < 0 or p_option >= v_len then raise exception 'Geçersiz seçenek.'; end if;
  v_is_custom := trim(coalesce(v_options ->> p_option, '')) = '';
  v_custom := nullif(trim(coalesce(p_custom_text, '')), '');
  if v_is_custom and v_custom is null then raise exception 'Yazılı cevabını yazmalısın.'; end if;
  if v_custom is not null and length(v_custom) > 300 then raise exception 'Yazılı cevap en fazla 300 karakter olabilir.'; end if;
  insert into public.group_poll_votes (poll_id, profile_id, option_index, custom_text)
  values (p_poll_id, auth.uid(), p_option, case when v_is_custom then v_custom else null end)
  on conflict (poll_id, profile_id) do update
    set option_index = excluded.option_index,
        custom_text = excluded.custom_text,
        created_at = now();
end;
$$;
grant execute on function public.site_vote_poll(uuid, int, text) to authenticated;

commit;
