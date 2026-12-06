create or replace function public.poll_report(p_post_id uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare
  v_body text; v_options jsonb; v_created timestamptz; v_inst text; v_result jsonb;
begin
  select p.body, p.poll_options, p.created_at, i.name
    into v_body, v_options, v_created, v_inst
  from public.posts p
  left join public.institutions i on i.id = p.institution_id
  where p.id = p_post_id and p.category = 'anket' and p.status = 'published';
  if v_body is null then return null; end if;
  if v_options is null or jsonb_array_length(v_options) = 0 then return null; end if;
  select jsonb_build_object(
    'post_id', p_post_id,
    'question', v_body,
    'institution_name', v_inst,
    'created_at', v_created,
    'total', coalesce((select count(*) from public.post_poll_votes where post_id = p_post_id), 0),
    'options', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'option', v_options->x.idx,
        'count', (select count(*) from public.post_poll_votes v where v.post_id = p_post_id and v.option_index = x.idx)
      ) order by x.idx), '[]'::jsonb)
      from generate_series(0, jsonb_array_length(v_options)-1) x(idx)
    )
  ) into v_result;
  return v_result;
end;
$$;
revoke all on function public.poll_report(uuid) from public;
grant execute on function public.poll_report(uuid) to anon, authenticated;