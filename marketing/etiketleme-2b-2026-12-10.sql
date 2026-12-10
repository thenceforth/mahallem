do $$
declare d text;
begin
  d := pg_get_functiondef('public.thread_participants(uuid)'::regprocedure);
  d := replace(d, 'not (kind = ''resident'' and id = auth.uid())', 'not (kind = ''resident'' and id is not distinct from auth.uid())');
  if position('is not distinct from auth.uid()' in d) = 0 then raise exception 'yamalanamadı'; end if;
  execute d;
end $$;
