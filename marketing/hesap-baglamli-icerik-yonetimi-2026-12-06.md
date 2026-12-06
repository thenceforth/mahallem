# Hesap Bağlamlı İçerik Yönetimi — 2026-12-06

## Hesap bağlamına göre içerik

- Belediye/kurum ve işletme hesapları kendi adlarına paylaşım yapıyor.
- İşletme paylaşımları `business_id`, kurum paylaşımları `institution_id` ile kaydediliyor.
- Hesap bağlamında yapılan yorumlar da o hesabın kimliğiyle görünüyor.
- Kurum/işletme bağlamında kişisel paylaşım formu gösterilmiyor.

## Düzenleme/silme

- Kurum kendi normal paylaşımlarını akıştan düzenleyebilir ve silebilir.
- İşletme kendi paylaşımlarını akıştan düzenleyebilir ve silebilir.
- Kurum silmeleri tüm mahalle kopyalarına uygulanır ve yönetim listesinde silinme kaydı olarak görünür.
- İşletme silmeleri gönderiyi akıştan kaldırır.
- Resmî uyarıların düzenleme/silme işlemleri uyarı bandındaki mevcut düğmelerden yapılır.

## Testler

- Kurum gönderisi düzenleme: 8 mahalle kopyası güncellendi.
- Kurum gönderisi silme: 8 kopya silindi.
- İşletme gönderisi düzenleme/silme: 1 kayıt üzerinde başarılı.
- İşletme yorumu “Mahallemiz.net · İşletme” kimliğiyle oluştu; test kaydı temizlendi.
