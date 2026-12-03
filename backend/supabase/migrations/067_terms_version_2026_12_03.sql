begin;

create or replace function public.current_terms_version()
returns text
language sql
immutable
as $$ select '2026-12-03'::text $$;

grant execute on function public.current_terms_version() to anon, authenticated;

commit;
