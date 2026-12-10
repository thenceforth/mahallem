-- claim_activity_emails: "profile_id" adı dönüş sütunuyla çakışıyordu (42702). Kısıt adıyla düzeltildi.
do $$
declare d text;
begin
  select pg_get_functiondef('public.claim_activity_emails(integer)'::regprocedure) into d;
  if position('on conflict (profile_id)' in d) = 0 then raise exception 'kalıp bulunamadı'; end if;
  d := replace(d, 'on conflict (profile_id)', 'on conflict on constraint notification_preferences_pkey');
  execute d;
end $$;

-- aynı sorun diğer yeni fonksiyonlarda var mı: deneme (geri alınır değil, sadece kontrol)
do $$
declare d text;
begin
  select pg_get_functiondef('public.set_email_activity(boolean)'::regprocedure) into d;
  if position('on conflict (profile_id)' in d) > 0 and position('returns void' in lower(d)) = 0 and position('table' in lower(d)) > 0 then
    execute replace(d, 'on conflict (profile_id)', 'on conflict on constraint notification_preferences_pkey');
  end if;
end $$;
