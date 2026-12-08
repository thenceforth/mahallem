/* Mahallemiz — alan açıklamaları: etiketlerin yanında (i) simgesi, üzerine gelince / dokununca kısa açıklama */
(function () {
  'use strict';
  var FIN_MULTI = 'Birden fazla seçmek için Ctrl (Mac’te Cmd) tuşuna basılı tutarak tıkla.';
  // Anahtar: alan adı. Değer: metin ya da { form-id: metin, '*': varsayılan }
  var TIPS = {
    /* --- Finans: borç ve aidat --- */
    'Başlık': {
      'fin-manual-form': 'Borcun adı. Sakinler borç listesinde bunu görür. Örn. “Aralık aidatı”.',
      'group-announcement-form': 'Duyurunun başlığı. Üyelere giden bildirimde de bu görünür.',
      'site-unit-notice-form': 'Bilgilendirmenin başlığı. Yalnızca seçtiğin dairelere gider.',
      'site-request-form': 'Sorunu kısaca yaz. Örn. “B Blok asansörü çalışmıyor”.',
      'group-task-form': 'Yapılacak işin kısa adı.',
      '*': 'Kısa ve anlaşılır bir başlık yaz.'
    },
    'Açıklama': {
      'fin-manual-form': 'İsteğe bağlı ek bilgi. Sakinler borcun ayrıntısında görür.',
      'fin-account-form': 'Sakinlerin ödeme yaparken göreceği not. Örn. “Açıklamaya daire numaranızı yazın”.',
      'site-request-form': 'Sorunun yerini ve ne zamandır sürdüğünü yaz; yönetim daha hızlı çözer.',
      'site-ledger-form': 'Bu para hareketinin ne olduğu. Örn. “Aralık aidat tahsilatı”, “Asansör bakımı”.',
      '*': 'İsteğe bağlı ek bilgi.'
    },
    'Dönem': {
      'fin-manual-form': 'Borcun ait olduğu ay. Raporlar bu aya göre gruplanır; aynı ay için aynı borcu iki kez oluşturmamana yardım eder.',
      '*': 'İşlemin ait olduğu ay.'
    },
    'Toplam tutar (₺)': 'Seçtiğin kapsamdaki tüm dairelere eşit bölünecek toplam tutar. Örn. 10 daire için 5.000 ₺ yazarsan her daireye 500 ₺ düşer. Daire başına tutarı “Önizle” ile görebilirsin.',
    'Vade': 'Son ödeme tarihi. Bu tarihten sonra ödenmeyen borç “gecikmiş” olarak görünür.',
    'Kapsam': 'Borcun hangi dairelere yazılacağı. “Tüm site”: bütün daireler. “Bina / apartman”: seçtiğin binalardaki daireler. “Seçili daireler”: tek tek seçtiğin daireler. Tutar bu dairelere eşit bölünür.',
    'Sorumlu': 'Borcu kimin ödeyeceği. “Malikler”: daire sahibi. “Kiracılar”: dairede kirada oturan. Genelde aidat kiracıya, demirbaş ve büyük onarımlar malike yazılır.',
    'Ödeme hesabı': 'Sakinlerin bu borcu yatıracağı banka hesabı (IBAN). Borç ekranında sakinlere gösterilir. Seçmezsen hesap bilgisi gösterilmez.',
    'Bina': { 'fin-manual-form': FIN_MULTI, 'site-wizard-unit-form': 'Dairelerin ekleneceği bina.', '*': 'İşlemin yapılacağı bina.' },
    'Binalar': FIN_MULTI,
    'Daire': {
      'fin-manual-form': FIN_MULTI,
      'fin-person-form': 'Kişinin bağlanacağı daire. Bir dairede birden fazla malik ve kiracı olabilir.',
      'site-request-form': 'Sorunun olduğu daire. Ortak alandaysa boş bırak.',
      '*': 'İlgili daire.'
    },
    'Daireler': FIN_MULTI,
    'Bildirimi hemen gönder': 'İşaretlersen sakinlere bildirim, gecikme süresini beklemeden hemen gider.',

    /* --- Finans: maliyet kalıpları --- */
    'Kalıp adı': 'Bu tekrarlayan gidere vereceğin ad. Örn. “Aylık aidat” veya “Asansör bakımı – A Blok”. Her dönem bu adla borç oluşturulur.',
    'Kategori': {
      'fin-template-form': 'Gideri gruplamak için (asansör, temizlik, bahçe gibi). Raporlarda ve borç listesinde görünür. Zorunlu değil; listede yoksa “+ Yeni kategori ekle” ile hemen oluşturabilirsin.',
      'site-request-form': 'Talebin konusu. Yönetim talepleri buna göre ayırır.',
      '*': 'Kaydın konusu.'
    },
    'Tür': {
      'fin-template-form': '“Daire borcu”: tutar seçilen dairelere bölünür, her daireye borç yazılır. “Grup gideri”: dairelere bölünmez, doğrudan kasaya gider olarak işlenir (örn. sitenin ödediği bir fatura).',
      'site-ledger-form': '“Gelir”: kasaya giren para (tahsilat, bağış). “Gider”: kasadan çıkan para (fatura, bakım ücreti).',
      'site-feedback-form': '“Öneri”: bir fikir ya da iyileştirme. “Şikâyet”: bir sorunu bildirmek. Yönetici onaylarsa grupta yayınlanır.',
      '*': 'Kaydın türü.'
    },
    'Varsayılan tutar (₺)': 'Bu kalıpla her dönem borç oluştururken önerilecek toplam tutar. Uygularken değiştirebilirsin.',
    'Vade günü': 'Borcun ayın kaçında ödenmesi gerektiği (1–28). Örn. 10 yazarsan her dönemin borcu o ayın 10’unda vadesi dolar; sonrasında “gecikmiş” görünür.',
    'Bildirim gecikmesi (dk)': 'Borç oluşturulduktan kaç dakika sonra sakinlere bildirim gideceği. Bu süre içinde hatalı bir borcu düzeltebilirsin, bildirim yanlış gitmez. 0 yazarsan hemen gider.',
    'Aktif': {
      'fin-template-form': 'Pasif kalıplar listede kalır ama dönem uygulanırken kullanılamaz.',
      'fin-account-form': 'Pasif hesaplar sakinlere gösterilmez.',
      '*': 'Kaydın kullanımda olup olmadığı.'
    },
    'Yeni kategori adı': 'Örn. Asansör, Temizlik, Bahçe, Güvenlik.',

    /* --- Finans: hesaplar, sakinler --- */
    'Hesap etiketi': 'Hesabı ayırt etmek için kısa ad. Örn. “Aidat”, “Yakıt”, “Demirbaş”.',
    'Hesap sahibi': 'Banka hesabının sahibi. Sakinler havale yaparken alıcı adı olarak bunu yazar; genelde site yönetimi ya da yöneticinin adıdır.',
    'IBAN': 'TR ile başlayan 26 karakterlik hesap numarası. IBAN değişiklikleri işlem geçmişine kaydedilir.',
    'Banka': 'Hesabın bulunduğu banka. Sakinlerin işini kolaylaştırır.',
    'Sakin': 'Daireye bağlanacak kişi. Yalnızca grup üyeleri seçilebilir; listede yoksa önce gruba davet et.',
    'Rol': '“Malik”: dairenin sahibi. “Kiracı”: dairede kirada oturan. “Oturan”: sahibi olmayan ama dairede yaşayan (aile bireyi gibi). Borçlar sorumlu role göre yönlenir.',
    'Üye': 'Gruptan çıkarılacak kişi. Daire ilişkileri de kapanır; üyelik 30 gün içinde geri alınabilir.',

    /* --- Bina ve daireler --- */
    'İlk bina / apartman adı': 'Sitedeki ilk binanın adı. Örn. “A Blok”. Sonra başka binalar da ekleyebilirsin.',
    'Bina kat sayısı': 'Binanın kaç katlı olduğu. Daireler katlara dağıtılırken kullanılır.',
    'İlk daire no': 'Numaralandırmanın başlayacağı daire numarası. Örn. 1 yazıp 10 adet seçersen 1–10 arası daireler oluşur.',
    'Daire adedi': 'Bu binada oluşturulacak daire sayısı.',
    'İlk dükkan no': 'Numaralandırmanın başlayacağı dükkan numarası.',
    'Dükkan adedi': 'Bu binada oluşturulacak dükkan sayısı.',
    'Daire no': 'Dairenin kapı numarası.',
    'Dükkan no': 'Dükkanın numarası.',
    'Kat': 'Bulunduğu kat. Örn. “Zemin”, “3”.',
    'Hedef': 'Bilgilendirmenin kime gideceği: tüm site, bir bina ya da tek bir daire. Yalnızca hedefteki dairelerin sorumlularına bildirim gider.',
    'Mesaj': 'Bilgilendirmenin metni.',

    /* --- Kasa --- */
    'Tutar (₺)': 'Kasaya giren ya da kasadan çıkan tutar.',
    'Tarih': { 'site-ledger-form': 'Para hareketinin gerçekleştiği gün. Yıllık kasa raporunda bu tarihe göre yer alır.', '*': 'İşlemin tarihi.' },
    'Not': { 'site-ledger-form': 'İsteğe bağlı. Örn. fatura ya da dekont numarası.', '*': 'İsteğe bağlı kısa not.' },

    /* --- Duyuru, anket, görüş --- */
    'Hazır şablon': 'Sık kullanılan duyurulardan birini seç; başlık ve metin kendiliğinden dolar, sonra düzenleyebilirsin.',
    'Duyuru metni': 'Duyurunun tamamı. Tüm grup üyeleri görür ve bildirim alır.',
    'Yayın zamanı': 'Boş bırakırsan duyuru hemen yayınlanır. İleri bir tarih seçersen o saatte yayınlanır ve bildirim o zaman gider.',
    'Soru': 'Üyelere soracağın soru. Kısa ve tek konuya odaklı olsun.',
    'Seçenekler': 'Her satıra bir seçenek yaz, en az 2 tane.',
    'Detay': 'Önerini ya da şikâyetini ayrıntılı yaz. Yönetici onaylamadan diğer üyeler göremez.',
    'Öncelik': 'Sorunun aciliyeti. “Acil”: güvenlik, su baskını gibi hemen müdahale gereken durumlar.',

    /* --- Görev, vardiya, plaka, personel --- */
    'Son tarih': 'Görevin bitmesi gereken tarih. Geçince “geciken görev” olarak görünür.',
    'Kime?': 'Görevi belirli bir kişiye ata ya da herkese açık bırak.',
    'Personel': 'Vardiyayı alacak site personeli. Listede yoksa “+ Personel ekle” ile personel bölümüne geç.',
    'Görevli adı': 'Personel listesinde olmayan biri (örn. dışarıdan gelen bekçi) için adını yaz.',
    'Başlangıç': 'Başlama saati.',
    'Bitiş': 'Bitiş saati.',
    'Plaka': 'Giren ya da çıkan aracın plakası. Kayıtlar yalnızca yönetim ve personele görünür, 90 gün saklanır.',
    'Kişi (isteğe bağlı)': 'Ziyaretçinin adı. Aracı olmayan ziyaretçiler için plakasız da kayıt açabilirsin.',
    'Yön': 'Siteye giriş mi, siteden çıkış mı.',
    'Üye numarası': 'Personelin Mahallemiz üye numarası (MH-…). Kişi bunu kendi profilinde görür.',
    'Görevi': 'Personelin unvanı. Örn. Kapıcı, Bahçıvan, Güvenlik.',
    'Görev': 'Yapılacak işin kısa tanımı.',
    'Atanan': 'Görevi yapacak personel.',
    'Ayrıntı': 'Ek bilgi.',

    /* --- Veli grubu --- */
    'Öğrenci adı': 'Öğrencinin adı. Veli yalnızca kendi çocuğunu görür.',
    'Veli': 'Öğrenciyle eşleşecek veli (grup üyesi).',
    'Görüşme süresi': 'Her veliye ayrılacak süre. Seçtiğin saat aralığı bu süreye bölünerek randevu saatleri oluşturulur.',
    'Yer': 'Görüşmenin ya da etkinliğin yapılacağı yer.',
    'Etkinlik tarihi': 'Formun ilgili olduğu etkinliğin tarihi.',
    'Son yanıt': 'Velilerin onay vermesi gereken son tarih.',

    /* --- Başlıklar --- */
    'Bekleyen bildirimler': 'Borç bildirimleri, gecikme süresi dolana kadar burada bekler. “Hemen gönder” ile beklemeden gönderebilirsin.',
    'Geri alınabilir üyelikler': 'Gruptan çıkarılan üyelikler 30 gün içinde geri alınabilir. Daire ilişkisini ayrıca yeniden kurman gerekir.',
    '30 gün içinde geri alınabilir': 'Gruptan çıkarılan üyelikler 30 gün içinde geri alınabilir. Daire ilişkisini ayrıca yeniden kurman gerekir.',
    'Borç görüntüleme kaydı': 'Hangi sakinin hangi borcu ne zaman görüntülediği. Anlaşmazlıklarda “borcu gördü mü?” sorusunu yanıtlar.',
    'İşlem geçmişi': 'Borç, ödeme, IBAN değişikliği gibi tüm mali işlemlerin kim tarafından ne zaman yapıldığı. Bu kayıtlar silinemez.',
    'Borç itirazları': 'Sakin bir borca itiraz ederse o borç için hatırlatmalar durur; yönetici kabul ya da ret ile sonuçlandırır.',
    'Ödemeler': 'Sakinlerin “ödedim” bildirimleri. Onayladığında borç kapanır ve kasaya gelir olarak yazılır.',
    'Yönetim ödeme hesapları': 'Sakinlerin aidat ve borçlarını yatıracağı banka hesapları.',
    'Borçlar': 'Dairelere yazılmış borçlar. Sakin yalnızca kendi dairesinin borçlarını görür.',
    'Kasa özeti': 'Bu yılın aylara göre gelir, gider ve bakiyesi. Genel kurulda sunmak için yazdırabilirsin.',
    'Başlangıç adımları': 'Sitenin kullanıma hazır olması için önerilen ilk adımlar. Tamamlananlar işaretlenir.',
    'Daire bilgilendirmesi gönder': 'Tüm siteye değil, yalnızca seçtiğin bina ya da daireye mesaj gönderir.',
    'Giriş / çıkış kaydı': 'Siteye giren ve çıkan araç ve ziyaretçilerin defteri. Yalnızca yönetim ve personel görür.'
  };

  function norm(t) { return String(t || '').replace(/\s+/g, ' ').replace(/[:*]\s*$/, '').trim(); }
  function lookup(key, el) {
    var v = TIPS[key];
    if (!v) return '';
    if (typeof v === 'string') return v;
    var form = el.closest && el.closest('form');
    var fid = form && form.id ? form.id : '';
    return v[fid] || v['*'] || '';
  }
  function makeBtn(tip, key) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'mh-info';
    b.setAttribute('aria-label', key + ' hakkında bilgi');
    b.setAttribute('aria-expanded', 'false');
    b.dataset.tip = tip;
    b.textContent = 'i';
    return b;
  }
  function firstText(node) {
    for (var i = 0; i < node.childNodes.length; i++) {
      var c = node.childNodes[i];
      if (c.nodeType === 3 && c.nodeValue.trim()) return c;
    }
    return null;
  }
  function apply(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('label, h2, h3').forEach(function (el) {
      if (el.dataset.tipDone) return;
      el.dataset.tipDone = '1';
      if (el.closest('.mh-tip-skip')) return;
      var span = el.tagName === 'LABEL' ? el.querySelector(':scope > span') : null;
      var host = span && el.classList.contains('prod-field') ? span : el;
      var tn = firstText(host);
      if (!tn) return;
      var key = norm(tn.nodeValue);
      var tip = lookup(key, el);
      if (!tip) return;
      var btn = makeBtn(tip, key);
      if (host === span || el.tagName !== 'LABEL') {
        tn.parentNode.insertBefore(btn, tn.nextSibling);
      } else {
        var wrap = document.createElement('span');
        wrap.className = 'mh-tip-label';
        tn.parentNode.insertBefore(wrap, tn);
        wrap.appendChild(tn);
        wrap.appendChild(btn);
      }
    });
  }

  /* ---- açıklama balonu ---- */
  var pop = null, cur = null, pinned = false;
  function hide() {
    if (pop) { pop.remove(); pop = null; }
    if (cur) { cur.setAttribute('aria-expanded', 'false'); cur.removeAttribute('aria-describedby'); }
    cur = null; pinned = false;
  }
  function show(btn) {
    if (cur === btn && pop) return;
    hide();
    cur = btn;
    pop = document.createElement('div');
    pop.className = 'mh-tip-pop';
    pop.id = 'mh-tip-pop';
    pop.setAttribute('role', 'tooltip');
    pop.textContent = btn.dataset.tip;
    document.body.appendChild(pop);
    btn.setAttribute('aria-describedby', 'mh-tip-pop');
    btn.setAttribute('aria-expanded', 'true');
    var r = btn.getBoundingClientRect();
    var vw = window.innerWidth || document.documentElement.clientWidth;
    pop.style.maxWidth = Math.min(300, vw - 24) + 'px';
    var w = pop.offsetWidth, h = pop.offsetHeight;
    var left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, vw - w - 12));
    var top = r.top - h - 8;
    if (top < 8) top = r.bottom + 8;
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }
  document.addEventListener('mouseover', function (e) {
    var b = e.target.closest && e.target.closest('.mh-info');
    if (b && !pinned) show(b);
  });
  document.addEventListener('mouseout', function (e) {
    var b = e.target.closest && e.target.closest('.mh-info');
    if (b && !pinned && (!e.relatedTarget || !b.contains(e.relatedTarget))) hide();
  });
  document.addEventListener('focusin', function (e) { if (e.target.classList && e.target.classList.contains('mh-info')) show(e.target); });
  document.addEventListener('focusout', function (e) { if (e.target.classList && e.target.classList.contains('mh-info') && !pinned) hide(); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.mh-info');
    if (b) {
      e.preventDefault(); e.stopPropagation();
      if (cur === b && pinned) { hide(); return; }
      show(b); pinned = true;
      return;
    }
    if (pop) hide();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pop) hide(); });
  window.addEventListener('scroll', function () { if (pop) hide(); }, true);

  window.MHTips = { apply: apply, hide: hide };
})();
