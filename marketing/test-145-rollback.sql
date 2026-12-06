-- 145 testi: hood_scope_feed_page 'belde' kapsamını tanıyor ve 'mahalle','ilce','il' korunuyor.
do $$
declare d text;
begin
  d := pg_get_functiondef('public.hood_scope_feed_page(bigint,text,integer,timestamp with time zone,uuid)'::regprocedure);
  if position('''belde'', ''ilce'', ''il''' in d) = 0 then raise exception 'FAIL kapsam listesi'; end if;
  if position('v_scope = ''belde''' in d) = 0 then raise exception 'FAIL belde süzgeci'; end if;
  if position('v_scope = ''mahalle'' and p.hood_id = p_hood_id' in d) = 0 then raise exception 'FAIL mahalle süzgeci bozuldu'; end if;
  raise exception 'TEST-OK 145';
end $$;
