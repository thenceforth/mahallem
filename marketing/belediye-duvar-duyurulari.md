# Belediye Duvara Otomatik Duyuru

## Ne yapıldı?

- `posts.institution_id` eklendi.
- `public.publish_institution_announcement` RPC'si oluşturuldu.
- Belediye hesabı, ilçesindeki tüm aktif mahalle duvarlarına tek işlemle duyuru gönderebilir.
- Muhtarlık hesabı kendi mahalle duvarına gönderebilir.
- Duyurular anında yayınlanır; ayrı admin onayı gerekmez.
- 2 dakikada birden fazla duyuru gönderimine karşı koruma var.
- Akışta gönderi, kurum adı ve “Resmî” rozetiyle görünür.

## Test

- Test belediye hesabıyla duyuru gönderildi.
- Adana/Aladağ sınırındaki **31 mahalle duvarına** otomatik yayınlandı.
- PostgREST kurum ilişkisi doğrulandı.


## UI testi

- Belediye hesabıyla giriş yapıldı.
- Akışta “Resmî duyuru” besteci göründü.
- Duyuru gönderildi; 31 mahalle duvarına yayınlandı.
- Gönderi, “Wall UI Belediyesi ✓ Resmî” etiketiyle akışta göründü.
- Test verileri temizlendi.
