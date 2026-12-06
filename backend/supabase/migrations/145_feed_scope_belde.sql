-- 145: Akış kapsamına 'belde' eklenir (belde belediyesi: belde > ilçe > il).
-- hood_scope_feed_page mevcut tanımı üzerinde iki noktada değişiklik yapar:
--   1) geçerli kapsam listesine 'belde'
--   2) aday gönderi süzgecine: aynı il + ilçe + belde (belde boş değilse)
-- Değişiklik uygulanamazsa (tanım beklenenden farklıysa) migration hata verir.
do $$
declare
  d text;
  d2 text;
begin
  d := pg_get_functiondef('public.hood_scope_feed_page(bigint,text,integer,timestamp with time zone,uuid)'::regprocedure);
  d2 := replace(d, 'if v_scope not in (''mahalle'', ''ilce'', ''il'')', 'if v_scope not in (''mahalle'', ''belde'', ''ilce'', ''il'')');
  if d2 = d then raise exception '145: kapsam doğrulaması değiştirilemedi'; end if;
  d := d2;
  d2 := replace(d, 'or (v_scope = ''il'' and h.il = v_il))', 'or (v_scope = ''belde'' and v_belde is not null and h.il = v_il and h.ilce = v_ilce and h.belde = v_belde)' || chr(10) || '        or (v_scope = ''il'' and h.il = v_il))');
  if d2 = d then raise exception '145: kapsam süzgeci değiştirilemedi'; end if;
  execute d2;
end $$;

-- Belde belediyesi için akış çapası: belediyenin beldesindeki bir mahalle bulunabilsin.
create index if not exists hoods_il_ilce_belde_idx on public.hoods (il, ilce, belde);
