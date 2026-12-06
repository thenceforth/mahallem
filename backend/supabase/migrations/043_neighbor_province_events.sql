-- 043: Çevre il etkinlikleri
-- Komşu il tablosu (Wikidata P47, 81 il, simetrik) + yalnızca işletme/belediye etkinliklerini döndüren RPC.
-- Rollback: drop function public.neighbor_province_events(bigint, integer); drop table public.province_neighbors;

create table if not exists public.province_neighbors (
  il text not null,
  neighbor_il text not null,
  primary key (il, neighbor_il),
  check (il <> neighbor_il)
);
alter table public.province_neighbors enable row level security;
drop policy if exists province_neighbors_read on public.province_neighbors;
create policy province_neighbors_read on public.province_neighbors for select to authenticated using (true);

insert into public.province_neighbors (il, neighbor_il)
select a, b from (values
('Adana','Hatay'),('Adana','Kahramanmaraş'),('Adana','Kayseri'),('Adana','Mersin'),('Adana','Niğde'),('Adana','Osmaniye'),
('Adıyaman','Diyarbakır'),('Adıyaman','Gaziantep'),('Adıyaman','Kahramanmaraş'),('Adıyaman','Malatya'),('Adıyaman','Şanlıurfa'),
('Afyonkarahisar','Burdur'),('Afyonkarahisar','Denizli'),('Afyonkarahisar','Eskişehir'),('Afyonkarahisar','Isparta'),('Afyonkarahisar','Konya'),('Afyonkarahisar','Kütahya'),('Afyonkarahisar','Uşak'),
('Ağrı','Bitlis'),('Ağrı','Erzurum'),('Ağrı','Iğdır'),('Ağrı','Kars'),('Ağrı','Muş'),('Ağrı','Van'),
('Aksaray','Ankara'),('Aksaray','Kırşehir'),('Aksaray','Konya'),('Aksaray','Nevşehir'),('Aksaray','Niğde'),
('Amasya','Çorum'),('Amasya','Samsun'),('Amasya','Tokat'),('Amasya','Yozgat'),
('Ankara','Bolu'),('Ankara','Çankırı'),('Ankara','Eskişehir'),('Ankara','Kırıkkale'),('Ankara','Kırşehir'),('Ankara','Konya'),
('Antalya','Burdur'),('Antalya','Isparta'),('Antalya','Karaman'),('Antalya','Konya'),('Antalya','Mersin'),('Antalya','Muğla'),
('Ardahan','Artvin'),('Ardahan','Erzurum'),('Ardahan','Kars'),('Artvin','Erzurum'),('Artvin','Rize'),
('Aydın','Denizli'),('Aydın','İzmir'),('Aydın','Manisa'),('Aydın','Muğla'),
('Balıkesir','Bursa'),('Balıkesir','Çanakkale'),('Balıkesir','İzmir'),('Balıkesir','Kütahya'),('Balıkesir','Manisa'),
('Bartın','Karabük'),('Bartın','Kastamonu'),('Bartın','Zonguldak'),
('Batman','Bitlis'),('Batman','Diyarbakır'),('Batman','Mardin'),('Batman','Muş'),('Batman','Siirt'),
('Bayburt','Erzincan'),('Bayburt','Erzurum'),('Bayburt','Gümüşhane'),('Bayburt','Rize'),('Bayburt','Trabzon'),
('Bilecik','Bolu'),('Bilecik','Bursa'),('Bilecik','Eskişehir'),('Bilecik','Kütahya'),('Bilecik','Sakarya'),
('Bingöl','Diyarbakır'),('Bingöl','Elazığ'),('Bingöl','Erzincan'),('Bingöl','Erzurum'),('Bingöl','Muş'),('Bingöl','Tunceli'),
('Bitlis','Muş'),('Bitlis','Siirt'),('Bitlis','Van'),
('Bolu','Çankırı'),('Bolu','Düzce'),('Bolu','Eskişehir'),('Bolu','Karabük'),('Bolu','Sakarya'),('Bolu','Zonguldak'),
('Burdur','Denizli'),('Burdur','Isparta'),('Burdur','Muğla'),
('Bursa','Kocaeli'),('Bursa','Kütahya'),('Bursa','Sakarya'),('Bursa','Yalova'),
('Çankırı','Çorum'),
('Denizli','Manisa'),('Denizli','Muğla'),('Denizli','Uşak'),
('Diyarbakır','Elazığ'),('Diyarbakır','Malatya'),('Diyarbakır','Mardin'),('Diyarbakır','Muş'),('Diyarbakır','Şanlıurfa'),
('Düzce','Sakarya'),('Düzce','Zonguldak'),
('Edirne','Çanakkale'),('Edirne','Kırklareli'),('Edirne','Tekirdağ'),
('Elazığ','Erzincan'),('Elazığ','Malatya'),('Elazığ','Tunceli'),
('Erzincan','Erzurum'),('Erzincan','Giresun'),('Erzincan','Gümüşhane'),('Erzincan','Malatya'),('Erzincan','Sivas'),('Erzincan','Tunceli'),
('Erzurum','Kars'),('Erzurum','Muş'),('Erzurum','Rize'),
('Eskişehir','Konya'),('Eskişehir','Kütahya'),
('Gaziantep','Hatay'),('Gaziantep','Kahramanmaraş'),('Gaziantep','Kilis'),('Gaziantep','Osmaniye'),('Gaziantep','Şanlıurfa'),
('Giresun','Gümüşhane'),('Giresun','Ordu'),('Giresun','Sivas'),('Giresun','Trabzon'),
('Gümüşhane','Trabzon'),
('Hakkari','Şırnak'),('Hakkari','Van'),
('Hatay','Osmaniye'),
('Iğdır','Kars'),
('Isparta','Konya'),
('Kahramanmaraş','Kayseri'),('Kahramanmaraş','Malatya'),('Kahramanmaraş','Osmaniye'),('Kahramanmaraş','Sivas'),
('Karabük','Çankırı'),('Karabük','Kastamonu'),('Karabük','Zonguldak'),
('Karaman','Konya'),('Karaman','Mersin'),
('Kastamonu','Çankırı'),('Kastamonu','Çorum'),('Kastamonu','Sinop'),
('Kayseri','Nevşehir'),('Kayseri','Niğde'),('Kayseri','Sivas'),('Kayseri','Yozgat'),
('Kırıkkale','Çankırı'),('Kırıkkale','Çorum'),('Kırıkkale','Kırşehir'),('Kırıkkale','Yozgat'),
('Kırklareli','Tekirdağ'),
('Kırşehir','Nevşehir'),('Kırşehir','Yozgat'),
('Kocaeli','İstanbul'),('Kocaeli','Sakarya'),('Kocaeli','Yalova'),
('Konya','Mersin'),('Konya','Niğde'),
('Kütahya','Manisa'),('Kütahya','Uşak'),
('Malatya','Sivas'),
('Manisa','İzmir'),('Manisa','Uşak'),
('Mardin','Siirt'),('Mardin','Şanlıurfa'),('Mardin','Şırnak'),
('Mersin','Niğde'),
('Nevşehir','Niğde'),('Nevşehir','Yozgat'),
('Ordu','Samsun'),('Ordu','Sivas'),('Ordu','Tokat'),
('Rize','Trabzon'),
('Samsun','Çorum'),('Samsun','Sinop'),('Samsun','Tokat'),
('Siirt','Şırnak'),('Siirt','Van'),
('Sinop','Çorum'),
('Sivas','Tokat'),('Sivas','Yozgat'),
('Tekirdağ','Çanakkale'),('Tekirdağ','İstanbul'),
('Tokat','Yozgat'),
('Van','Şırnak'),
('Yozgat','Çorum')
) v(a, b)
on conflict do nothing;

-- simetri
insert into public.province_neighbors (il, neighbor_il)
select neighbor_il, il from public.province_neighbors
on conflict do nothing;

create or replace function public.neighbor_province_events(p_hood_id bigint, p_limit integer default 30)
returns table(
  id uuid, hood_id bigint, il text, ilce text, body text,
  event_at timestamptz, event_place text, created_at timestamptz,
  institution_id uuid, institution_name text, institution_kind text, institution_avatar_url text, institution_verified boolean,
  business_id uuid, business_name text, business_kind text, business_avatar_url text, business_verified boolean
)
language plpgsql security definer set search_path to 'public'
as $function$
declare
  v_limit integer := least(greatest(coalesce(p_limit, 30), 1), 60);
  v_il text;
begin
  if not public.has_current_age_and_consent() then
    raise exception 'Devam etmek için 18 yaş ve güncel KVKK/kullanım koşulları onayı gerekli.';
  end if;
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  select h.il into v_il
  from public.profiles me join public.hoods h on h.id = p_hood_id
  where me.id = auth.uid() and h.status = 'active'
    and ((me.active_hood_id = p_hood_id and public.is_hood_member(p_hood_id)) or me.guest_hood_id = p_hood_id);
  if v_il is null then raise exception 'Bu hesap için konum bulunamadı.'; end if;

  return query
  with cand as (
    select p.*, h.il as p_il, h.ilce as p_ilce,
      row_number() over (partition by coalesce(p.announcement_id, p.id) order by p.created_at desc, p.id desc) as rn
    from public.posts p
    join public.hoods h on h.id = p.hood_id
    where p.status = 'published'
      and p.category = 'etkinlik'
      and p.event_at is not null and p.event_at >= now() - interval '3 hours'
      and h.il in (select n.neighbor_il from public.province_neighbors n where n.il = v_il)
      and (
        exists (select 1 from public.institutions ii where ii.id = p.institution_id and ii.kind = 'belediye' and ii.status = 'active')
        or exists (select 1 from public.businesses bb where bb.id = p.business_id and bb.status = 'active')
      )
  )
  select c.id, c.hood_id, c.p_il, c.p_ilce, c.body, c.event_at, c.event_place, c.created_at,
    c.institution_id, i.name, i.kind, i.avatar_url, i.verified,
    c.business_id, b.name, b.kind, b.avatar_url, b.verified
  from cand c
  left join public.institutions i on i.id = c.institution_id
  left join public.businesses b on b.id = c.business_id
  where c.rn = 1
  order by c.event_at asc, c.id
  limit v_limit;
end;
$function$;

revoke all on function public.neighbor_province_events(bigint, integer) from public, anon;
grant execute on function public.neighbor_province_events(bigint, integer) to authenticated;
