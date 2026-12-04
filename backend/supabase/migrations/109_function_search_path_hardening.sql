begin;

-- Function search_path sertleştirmesi
create or replace function public.current_terms_version()
returns text language sql immutable
set search_path = pg_catalog, public
as $$ select '2026-12-03'::text $$;

create or replace function public.moderation_compact(p_text text)
returns text language sql immutable
set search_path = pg_catalog, public
as $$
  select regexp_replace(
    translate(
      lower(translate(coalesce(p_text, ''), 'İIŞĞÜÖÇ', 'iisguoc')),
      'ışğüöç', 'isguoc'
    ),
    '[^a-z0-9]', '', 'g'
  );
$$;

create or replace function public.iban_checksum_valid(p_iban text)
returns boolean language plpgsql immutable
set search_path = pg_catalog, public
as $$
declare
  v text; v_rearranged text; v_rem integer := 0; v_char text; v_num text; i integer; j integer;
begin
  v := upper(regexp_replace(coalesce(p_iban, ''), '[^A-Za-z0-9]', '', 'g'));
  if length(v) < 15 or length(v) > 34 or v !~ '^[A-Z]{2}[0-9]{2}[A-Z0-9]+$' then return false; end if;
  v_rearranged := substr(v, 5) || substr(v, 1, 4);
  for i in 1..length(v_rearranged) loop
    v_char := substr(v_rearranged, i, 1);
    if v_char ~ '[A-Z]' then v_num := (ascii(v_char) - 55)::text; else v_num := v_char; end if;
    for j in 1..length(v_num) loop
      v_rem := (v_rem * 10 + (substr(v_num, j, 1)::integer)) % 97;
    end loop;
  end loop;
  return v_rem = 1;
end;
$$;

create or replace function public.contains_iban(p_text text)
returns boolean language plpgsql immutable
set search_path = pg_catalog, public
as $$
declare v text; v_match text[];
begin
  v := upper(regexp_replace(coalesce(p_text, ''), '[^A-Za-z0-9]', '', 'g'));
  if length(v) < 15 then return false; end if;
  if v ~ 'TR[0-9]{24}' then return true; end if;
  for v_match in select regexp_matches(v, '[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}', 'g') loop
    if public.iban_checksum_valid(v_match[1]) then return true; end if;
  end loop;
  return false;
end;
$$;

create or replace function public.touch_updated_at()
returns trigger language plpgsql
set search_path = pg_catalog, public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

commit;
