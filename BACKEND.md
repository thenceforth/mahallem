# Mahallem — Backend yol haritası

Bu doküman, tarayıcıda çalışan prototipin (localStorage) gerçek çok kullanıcılı ürüne geçiş planıdır.
Hedef mimari: **Supabase (Postgres + Auth + Edge Functions + Realtime)**. Alternatif: Cloudflare
Workers + D1/R2; ancak RLS ve auth ekosistemi nedeniyle Supabase ile başlanması önerilir.

## İlkeler

1. **Sunucu tarafı yetki**: İstemci hiçbir zaman "ben işletme personeliyim / moderatörüm" diyemez.
   Rol ve modül yetkisi yalnızca veritabanı politikalarıyla verilir.
2. **Az veri**: Yalnızca e-posta, mahalle, kullanıcı numarası ve kullanıcı içeriği. Telefon, adres,
   konum, fotoğraf ve gerçek isim veri modelinde **hiç yoktur**.
3. **KVKK-uyumlu varsayılan**: Toplanan veri envanteri bellidir; silme/indirme akışı fonksiyonlarla
   uygulanır; loglar kişisel veri içermez.
4. **Yeniden üretilebilir demo**: Mevcut statik prototip `?demo=1` ile çalışmaya devam eder; gerçek
   backend ayrı URL'de açılır. Demo verisi üretim veritabanına karışmaz.

## Bileşenler

| Katman | Teknoloji | Not |
|---|---|---|
| İstemci | Mevcut statik SPA (HTML/CSS/JS) | `fetch` katmanı eklenir; `state` → API adaptörü |
| Auth | Supabase Auth — **magic link** (e-posta) | Şifre yok, SMS yok; e-posta doğrulaması tek adım |
| Veritabanı | Postgres + RLS | Tüm erişim politikayla |
| İşlevler | Edge Functions (Deno) | Randevu kilidi, görev atama, e-posta, KVKK, cron |
| E-posta | Resend / Postmark | Magic link + "randevun onaylandı" + haftalık özet |
| Barındırma | GitHub Pages → **Cloudflare Pages** | Custom domain + güvenlik başlıkları + cache |
| Görsel | Yok | Profil fotoğrafı bilinçli olarak yok |
| Analitik | Sunucu tarafı olay sayacı (kişisel veri yok) | Toplu sayımlar; üçüncü taraf izleme yok |
| Cron | Supabase pg_cron | Kaynak çekme, hatırlatma, süre temizliği |

## Kimlik ve kullanıcı numarası

- Her profile otomatik `MH-####` numarası atanır (`user_no`), benzersiz ve tahmin edilemez üretim
  (5 haneli rastgele + çakışma kontrolü; 4 hane demo içindir).
- Numara **yalnızca** personel eşleştirmesi için kullanılır:
  - İşletme, `staff.invite_by_user_no` RPC'sine numara gönderir.
  - Fonksiyon yalnızca `display` (baş harfler) ve uygunluk döner; e-posta/adres **dönmez**.
  - Oran sınırı: dakikada 5 deneme, günde 50; başarısız denemeler audit'lenir.
- Sakin numarasını profilden görebilir, kopyalayabilir; paylaşıp paylaşmamak kendi kararıdır.

## Şema (özet DDL)

```sql
-- kimlik
profiles(id uuid pk references auth.users, display text, user_no text unique,
         hood_id uuid, role text check (role in ('sakin','kurum','isletme')),
         created_at timestamptz, deleted_at timestamptz);
hoods(id uuid pk, il text, ilce text, name text, slug text unique);
hood_members(hood_id, profile_id, status text, method text, created_at,
             unique(hood_id, profile_id));

-- içerik
posts(id uuid pk, hood_id, author_id, cat text, scope text, text text,
      created_at, removed_at, removed_reason text);
comments(id uuid pk, post_id, author_id, text, created_at, removed_at);
post_reports(id uuid pk, post_id, reporter_id, reason, evidence_ref, created_at);
events(id uuid pk, hood_id, title, description, place, starts_at, capacity int,
       host_type text, host_id uuid, created_at);
event_rsvps(event_id, profile_id, created_at, primary key(event_id, profile_id));

-- kurum / işletme
businesses(id uuid pk, name, kind, addr, wa, rating numeric, hood_id,
           plan text, theme text, created_at);
business_members(business_id, profile_id, role text, created_at,
                 primary key(business_id, profile_id));
modules(id text pk, name, price_monthly int, status text); -- 20 modül
business_modules(business_id, module_id, active_since, disabled_at,
                 primary key(business_id, module_id));

-- personel ve iş takibi
staff(id uuid pk, business_id, profile_id, user_no text, role_label text,
      modules text[], created_at, removed_at,
      unique(business_id, profile_id));
tasks(id uuid pk, business_id, staff_id, title, description, due_at,
      status int check (status in (0,1,2)), created_by, created_at);
task_updates(id uuid pk, task_id, author_id, status int, note text, created_at);
leave_requests(id uuid pk, business_id, staff_id, start_date, days int,
               type text, note text, status text, decided_by, decided_at);
shifts(id uuid pk, business_id, staff_id, starts_at, ends_at, note text);

-- işletme hizmet modülleri
appointments(id uuid pk, business_id, service_id, staff_ref text, day date,
             time time, customer_id uuid, status text, created_at,
             unique(business_id, day, time, staff_ref));
work_orders(id uuid pk, business_id, code text, customer_name text, item text,
            status int, created_at, updated_at);

-- mesaj / bildirim
threads(id uuid pk, subject text, created_at);
thread_members(thread_id, profile_id, last_read_at);
messages(id uuid pk, thread_id, sender_id, body text, created_at, removed_at);
notifications(id uuid pk, profile_id, kind text, payload jsonb, read_at, created_at);

-- güvenlik / uyum
audit_logs(id bigserial pk, actor_id uuid, action text, target text,
           ip_hash text, created_at);
moderation_actions(id uuid pk, moderator_id, target_type, target_id, action,
                   reason, created_at);
kvkk_requests(id uuid pk, profile_id, kind text, status text, created_at, done_at);
sources(id uuid pk, ilce text, title text, url text, published_at, fetched_at,
        status text);
```

## RLS politikaları (örnekler)

```sql
alter table posts enable row level security;

-- okuma: kendi mahallesi + komşu mahallelerde yalnızca public kategoriler
create policy posts_read on posts for select using (
  removed_at is null and (
    hood_id = (select hood_id from profiles where id = auth.uid())
    or (scope = 'komsu' and cat in ('kayip','etkinlik','duyuru')
        and hood_id in (select neighbor_id from hood_neighbors
                        where hood_id = (select hood_id from profiles where id = auth.uid())))
  )
);

-- yazma: yalnızca kendi adına, kendi mahallesinde, filtreden geçmiş
create policy posts_insert on posts for insert with check (
  author_id = auth.uid()
  and hood_id = (select hood_id from profiles where id = auth.uid())
  and not is_political(text)
);

-- personel: işletme yalnızca kendi personelini görür
create policy staff_read on staff for select using (
  exists (select 1 from business_members bm
          where bm.business_id = staff.business_id and bm.profile_id = auth.uid())
  or staff.profile_id = auth.uid()
);

-- modül yetkisi: randevu yalnızca modülü açık işletmede
create policy appt_insert on appointments for insert with check (
  exists (select 1 from business_modules bm
          where bm.business_id = appointments.business_id
            and bm.module_id = 'randevu' and bm.disabled_at is null)
);
```

Moderatör/admin: ayrı `role` + `moderators` tablosu, `service_role` yalnızca Edge Function içinde.

## Edge Functions

| Fonksiyon | Görev |
|---|---|
| `create-post` | Siyasi içerik filtresi (sunucu), oran sınırı, moderation kuyruğu |
| `book-appointment` | Slot kilidi (transaction), çift rezervasyon engeli, bildirim |
| `assign-task` | Yalnızca işletme üyesi; personel modülü açık mı kontrolü |
| `update-task` | Personel yalnızca kendi görevini günceller; audit |
| `decide-leave` | İşletme onayı; personel bildirimi |
| `invite-staff` | `user_no` ile eşleştirme + oran sınırı + PII dönmeme |
| `report-content` | Şikayet + kanıt referansı; moderasyon kuyruğu |
| `send-notify` | E-posta bildirimleri (Resend), kişisel veri minimum |
| `kvkk-export` / `kvkk-delete` | JSON indirme / 30 gün içinde silme iş akışı |
| `fetch-sources` | Belediye kaynaklarını çek, `sources` tablosuna yaz (pg_cron) |
| `weekly-digest` | Haftalık özet e-postası (opt-in) |

## Yetki matrisi

| İşlem | Sakin | Personel | İşletme | Kurum | Moderatör |
|---|---|---|---|---|---|
| Gönderi paylaş | ✅ kendi mahallesi | ✅ | ❌ (yalnız promosyon) | ❌ (yalnız duyuru) | ✅ |
| Randevu al | ✅ modül açıksa | — | ❌ | — | — |
| Personel ekle | ❌ | ❌ | ✅ kendi işletmesi | ❌ | ❌ |
| Görev ata / onayla | ❌ | ❌ | ✅ | ❌ | ❌ |
| Görev durumunu güncelle | ❌ | ✅ kendi görevi | ✅ | ❌ | ❌ |
| Duyuru yayınla | ❌ | ❌ | ❌ | ✅ | ✅ |
| İçerik kaldır | ❌ | ❌ | ❌ | ❌ | ✅ + audit |
| KVKK silme | ✅ kendi hesabı | ✅ | ✅ | ✅ | — |

## Güvenlik ve kötüye kullanım

- Auth: magic link, oturum süresi kısa + yenileme; cihaz başına oturum listesi.
- Oran sınırları: gönderi 5/saat, mesaj 30/saat, personel eşleştirme 5/dk, randevu 10/saat.
- Siyasi içerik filtresi **sunucuda** (kelime + bağlam); istemci filtresi yalnızca UX.
- Şikayet/kanıt: kanıtlar ayrı bucket'ta, erişim yalnızca moderatör; 90 gün sonra silinir.
- IP adresi saklanmaz; güvenlik için yalnızca tuzlanmış IP hash'i (audit) tutulur.
- Yedekleme: günlük tam yedek, 7 gün PITR; yedekler şifreli.
- Hosting başlıkları: CSP (mevcut), HSTS, X-Content-Type-Options, Referrer-Policy,
  Permissions-Policy (konum/kamera/mikrofon kapalı).

## KVKK operasyonu

1. **Veri envanteri**: profiles (e-posta, user_no, mahalle), içerik, loglar.
2. **Saklama**: hesap aktif olduğu sürece; silme talebinde 30 gün içinde hard delete.
3. **Veri işleyen sözleşmeleri**: Supabase, Resend, Cloudflare (TR/Avrupa bölgesi seçimi).
4. **İhlal bildirimi**: tespitten itibaren 72 saat içinde etkilenenlere e-posta + uygulama bildirimi.
5. **Aydınlatma metni**: `?view=kvkk` ekranındaki metin hukuk incelemesinden sonra yayına alınır.

## Geçiş planı (demo → gerçek)

| Faz | İş | Süre (tahmini) |
|---|---|---|
| 0 | Domain + Cloudflare Pages + güvenlik başlıkları | 0,5 gün |
| 1 | Supabase proje, `profiles/hoods/hood_members`, magic-link auth | 2-3 gün |
| 2 | Akış okuma/yazma + RLS + siyasi filtre + şikayet | 4-5 gün |
| 3 | İşletme modülleri (randevu, durum, sayfa) + personel | 5-7 gün |
| 4 | Bildirimler, e-posta, haftalık özet, KVKK akışları | 3-4 gün |
| 5 | Moderasyon paneli, audit, yük testi, pilot (1 mahalle) | 4-5 gün |

Toplam: ~3-4 hafta tek geliştirici; modül kapsamı daraltılırsa 2 hafta.

## Maliyet (aylık, pilot)

| Kalem | Ücretsiz başlangıç | Ölçekli |
|---|---|---|
| Supabase | Free (2 proje, 500 MB DB) | Pro ~$25 |
| Cloudflare Pages | Free | Free/Pro $20 |
| E-posta (Resend) | 3.000/ay ücretsiz | ~$20 |
| Domain | ~₺400/yıl | aynı |
| **Toplam** | **≈₺0-50/ay** | **≈$65/ay** |

## Riskler

| Risk | Azaltma |
|---|---|
| Siyasi içerik filtresinin yanlış pozitifi | İtiraz akışı + moderatör incelemesi, kelime listesi sürümlenir |
| Personel eşleştirmesiyle taciz | Oran sınırı, karşı taraf onayı, engelleme, audit |
| Randevu slot yarışı | Transaction + unique constraint |
| Veri silme talebinin kaçırılması | pg_cron hatırlatıcı + 30 gün SLA + audit |
| Tek mahalle pilotunun yetersiz kalması | 2-3 komşu mahalle ile başlat, kapsam seviyeleri hazır |
| Gerçek e-posta deliverability | SPF/DKIM/DMARC, ısınma planı, bounce yönetimi |
