/* Yönetim paneli otomatik işlev testi. ?selftest=1 ile açılır; sonuçları #selftest içine yazar.
   Çalıştırma: chrome --headless=new --virtual-time-budget=40000 --dump-dom ".../index.html?selftest=1" */
(function () {
  if (!/selftest/.test(location.search)) return;
  var out = [], pass = 0, fail = 0;
  function log(ok, name, extra) { if (ok) pass++; else fail++; out.push((ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' — ' + extra : '')); }
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  async function until(fn, ms) { var t = 0; ms = ms || 3000; while (t < ms) { try { var v = fn(); if (v) return v; } catch (e) { /* tekrar dene */ } await sleep(50); t += 50; } return null; }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function calls(name) { return window.__calls.filter(function (c) { return c.rpc === name; }); }
  function fns(part) { return window.__calls.filter(function (c) { return c.fn && c.fn.indexOf(part) >= 0; }); }
  function reset() { window.__calls.length = 0; }
  async function go(view) {
    var b = $('[data-act="go"][data-view="' + view + '"]');
    if (!b) return false;
    b.click();
    return until(function () { var h = $('.adm-pagehead h1'); return location.hash === '#/' + view && h && h.textContent === MHA.views[view].title && !$('.adm-skel'); });
  }
  function actBtn(act, filter) { return $$('[data-act="' + act + '"]').filter(filter || function () { return true; })[0]; }
  async function confirmOk(o) {
    o = o || {};
    var form = await until(function () { return $('.adm-dialog form'); });
    if (!form) return false;
    var reason = $('#cf-reason', form); if (reason && o.reason) reason.value = o.reason; else if (reason && reason.value === '' && /Gerekçe \(denetim/.test(form.textContent)) reason.value = 'test gerekçe';
    form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    await sleep(120);
    return true;
  }
  function typeInto(input, value) { input.focus(); input.value = value; try { input.setSelectionRange(value.length, value.length); } catch (e) { /* */ } input.dispatchEvent(new Event('input', { bubbles: true })); }

  async function run() {
    await until(function () { return $('.adm-pagehead h1') && !$('.adm-skel'); }, 5000);
    log(!!$('.adm-app'), 'kabuk açıldı');
    log($$('.adm-navitem').length === 14, 'menüde 14 ekran', String($$('.adm-navitem').length));

    /* Tüm ekranlar açılıyor mu */
    var titles = { overview: 'Genel bakış', traffic: 'Site trafiği', hoods: 'Mahalleler', profiles: 'Üyeler', posts: 'Gönderiler', business: 'İşletmeler', institutions: 'Belediye ve muhtarlıklar', leads: 'Kurumsal talepler', moderation: 'Moderasyon', verification: 'Sakin doğrulamaları', recovery: 'Hesap kurtarma', audit: 'Denetim günlüğü', mail: 'E-posta ve bülten', system: 'Sistem sağlığı' };
    for (var v in titles) {
      var ok = await go(v);
      await sleep(80);
      var h1 = $('.adm-pagehead h1');
      log(ok && h1 && h1.textContent === titles[v] && !$('.adm-empty.is-error'), 'ekran: ' + v, h1 && h1.textContent);
    }

    /* Üyeler: arama, odak, süzgeç, sıralama, çekmece */
    await go('profiles');
    var q = $('#adm-q'); q.focus();
    typeInto(q, 'fatma');
    await sleep(350);
    log($$('tbody tr').length === 1, 'üye araması 1 sonuç', String($$('tbody tr').length));
    log(document.activeElement && document.activeElement.id === 'adm-q' && document.activeElement.value === 'fatma', 'arama kutusu odağı korunuyor');
    typeInto($('#adm-q'), ''); await sleep(350);
    $('[data-act="chip"][data-f="prof"][data-v="verified"]').click(); await sleep(100);
    log($$('tbody tr').length === 10, 'onaylı sakin süzgeci 10', String($$('tbody tr').length));
    $('[data-act="chip"][data-f="prof"][data-v="all"]').click(); await sleep(100);
    $('[data-act="tsort"][data-k="display_name"]').click(); await sleep(100);
    log(/Ali/.test($$('tbody tr')[0].textContent), 'ada göre sıralama', $$('tbody tr')[0].textContent.slice(0, 20));
    $('[data-act="tpage"][data-d="1"]').click(); await sleep(100);
    log(/26 \/ 28|26–28/.test($('.adm-pager').textContent) || /26–28 \/ 28/.test($('.adm-pager').textContent), 'sayfalama', $('.adm-pager').textContent.slice(0, 30));

    reset();
    $$('tbody tr')[0].click();
    var drawer = await until(function () { return $('.adm-drawer h2'); });
    log(!!drawer && calls('admin_profile_detail').length === 1 && calls('admin_user_security').length === 1, 'üye çekmecesi açıldı + güvenlik bilgisi');
    var sessionsBtn = actBtn('p-sessions');
    log(!!sessionsBtn, 'oturum kapatma düğmesi var');
    if (sessionsBtn) { sessionsBtn.click(); await confirmOk(); await sleep(150); log(calls('admin_revoke_user_sessions').length === 1 && calls('admin_log_action').some(function (c) { return c.args.p_action === 'sessions_revoked'; }), 'oturumlar kapatıldı + denetim kaydı'); }
    var banBtn = actBtn('p-ban');
    if (banBtn) { reset(); banBtn.click(); await confirmOk({ reason: 'test' }); await sleep(150); log(calls('admin_set_user_ban').length === 1 && calls('admin_set_user_ban')[0].args.p_banned === true, 'hesap dondurma çağrısı'); }
    var delBtn = actBtn('p-delete');
    if (delBtn) { reset(); delBtn.click(); var f = await until(function () { return $('.adm-dialog form'); }); var typed = $('#cf-typed'); typed.value = 'yanlis'; f.dispatchEvent(new Event('submit', { cancelable: true })); await sleep(80); log(fns('delete-account').length === 0 && /eşleşmiyor/.test($('#cf-err').textContent), 'silme: yanlış MH no reddedildi'); typed.value = delBtn.dataset.no; f.dispatchEvent(new Event('submit', { cancelable: true })); await sleep(200); log(fns('delete-account').length === 1, 'silme: doğru MH no ile çağrı yapıldı'); }
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(100);
    log(!$('.adm-drawer'), 'Esc ile çekmece kapandı');

    /* Gönderiler */
    await go('posts'); reset();
    var hide = actBtn('post-mod', function (b) { return b.dataset.m === 'hide'; });
    hide.click(); await confirmOk({ reason: 'spam' }); await sleep(150);
    log(calls('admin_moderate_content').length === 1 && calls('admin_moderate_content')[0].args.p_action === 'hide' && calls('admin_moderate_content')[0].args.p_reason === 'spam', 'gönderi gizleme');

    /* İşletmeler */
    await go('business'); reset();
    var ap = actBtn('biz-approve'); ap.click(); await confirmOk(); await sleep(250);
    log(calls('review_business').length === 1 && calls('review_business')[0].args.p_approved === true, 'işletme onayı');
    log(fns('approval-email').length === 1 && /business/.test(fns('approval-email')[0].body), 'işletme onay e-postası istendi');
    reset(); var rj = actBtn('biz-reject'); rj.click(); await confirmOk({ reason: 'eksik belge' }); await sleep(200);
    log(calls('review_business').length === 1 && calls('review_business')[0].args.p_approved === false && calls('review_business')[0].args.p_note === 'eksik belge', 'işletme reddi + gerekçe');
    reset(); var docBtn = actBtn('open-doc'); var anchors = 0; var origClick = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.target === '_blank') anchors++; else origClick.call(this); };
    docBtn.click(); await sleep(250); HTMLAnchorElement.prototype.click = origClick;
    log(anchors === 1 && calls('admin_log_action').some(function (c) { return c.args.p_action === 'document_viewed'; }), 'belge imzalı bağlantıyla açıldı + denetim kaydı');
    $('[data-act="chip"][data-f="bizTab"][data-v="sites"]').click(); await sleep(100);
    log($$('.adm-item').length === 2, 'mahalle siteleri listesi', String($$('.adm-item').length));
    $('[data-act="chip"][data-f="bizTab"][data-v="all"]').click(); await sleep(100);
    log($$('.adm-item').length === 5, 'tüm işletmeler 5', String($$('.adm-item').length));

    /* Kurumlar */
    await go('institutions'); reset();
    var ia = actBtn('inst-approve', function (b) { return b.dataset.id === 'i1'; }); ia.click();
    var sel = await until(function () { return $('#cf-sel'); });
    log(!!sel && sel.options.length === 2, 'belediye onayında uyarı sınırı seçimi');
    if (sel) { sel.value = 'il'; await confirmOk(); await sleep(250); log(calls('admin_set_institution_boundary').length === 1 && calls('admin_set_institution_boundary')[0].args.p_alert_scope === 'il' && calls('review_institution').length === 1 && fns('approval-email').length === 1, 'belediye onayı: sınır + onay + e-posta'); }
    reset(); var ia2 = actBtn('inst-approve', function (b) { return b.dataset.id === 'i2'; }); ia2.click(); await sleep(150); log(!$('#cf-sel'), 'muhtarlık onayında sınır seçimi yok'); await confirmOk(); await sleep(250);
    log(calls('admin_set_institution_boundary').length === 0 && calls('review_institution').length === 1, 'muhtarlık onayı sınır çağırmadı');

    /* Yetkililer penceresi */
    reset(); actBtn('inst-managers').click();
    var rows = await until(function () { return $$('.adm-dialog .adm-row').length === 3 && $$('.adm-dialog .adm-row'); });
    log(!!rows, 'yetkili listesi 3 kişi');
    reset(); actBtn('mgr-publish').click(); await sleep(250);
    log(calls('institution_member_update').length === 1 && calls('institution_member_update')[0].args.p_can_publish === false, 'paylaşım yetkisi değiştirildi');
    reset(); $('#mgr-add-no').value = 'bozuk'; actBtn('mgr-add').click(); await sleep(150); log(calls('institution_member_add').length === 0, 'geçersiz MH no eklenmedi');
    $('#mgr-add-no').value = 'mh-1234'; actBtn('mgr-add').click(); await sleep(250);
    log(calls('institution_member_add').length === 1 && calls('institution_member_add')[0].args.p_user_no === 'MH-1234', 'yetkili eklendi (büyük harfe çevrildi)');
    reset(); actBtn('mgr-remove').click(); await confirmOk(); await sleep(250); log(calls('institution_member_remove').length === 1, 'yetkili çıkarıldı');
    reset(); $('#mgr-tr-no').value = 'MH-1008'; actBtn('mgr-transfer').click(); await confirmOk(); await sleep(250); log(calls('admin_institution_transfer_owner').length === 1, 'sahiplik devri');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(100);

    /* Kurumsal talepler */
    await go('leads'); reset();
    log($$('tbody tr').length === 1, 'yeni talepler süzgeci 1', String($$('tbody tr').length));
    $$('tbody tr')[0].click(); await until(function () { return $('.adm-drawer'); });
    actBtn('lead-set', function (b) { return b.dataset.s === 'contacted'; }).click(); await sleep(300);
    log(calls('admin_update_institution_lead').length === 1 && calls('admin_update_institution_lead')[0].args.p_status === 'contacted', 'talep durumu güncellendi');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(100);

    /* Moderasyon */
    await go('moderation'); reset();
    log($$('.adm-item').length === 2 && /Otomatik engeller/.test($('.adm-seg .on').textContent), 'moderasyon otomatik engellerle açıldı');
    actBtn('review-set', function (b) { return b.dataset.dec === 'approve'; }).click(); await sleep(250);
    log(calls('admin_review_moderation').length === 1 && calls('admin_review_moderation')[0].args.p_decision === 'approve', 'otomatik engel: yayınla');
    reset(); actBtn('review-set', function (b) { return b.dataset.dec === 'ban'; }).click(); await confirmOk(); await sleep(250);
    log(calls('admin_review_moderation').length === 1 && calls('admin_review_moderation')[0].args.p_decision === 'ban', 'otomatik engel: hesabı dondur (onaylı)');
    $('[data-act="chip"][data-f="modTab"][data-v="reports"]').click(); await sleep(100);
    log($$('.adm-item').length === 2, 'bekleyen şikâyet 2', String($$('.adm-item').length));
    reset(); actBtn('report-set', function (b) { return b.dataset.s === 'resolved'; }).click(); await confirmOk({ reason: 'tamam' }); await sleep(250);
    log(calls('admin_update_report').length === 1 && calls('admin_update_report')[0].args.p_note === 'tamam', 'şikâyet çözüldü + not');
    reset(); actBtn('mod-content', function (b) { return b.dataset.m === 'remove'; }).click(); await confirmOk(); await sleep(250);
    log(calls('admin_moderate_content').length === 1 && calls('admin_moderate_content')[0].args.p_action === 'remove', 'şikâyetli içerik kaldırıldı');
    $('[data-act="chip"][data-f="modTab"][data-v="terms"]').click(); await sleep(100);
    log($$('tbody tr').length === 8, 'filtre kelimeleri 8', String($$('tbody tr').length));
    reset(); $('#adm-term-input').value = 'yeni kelime'; actBtn('term-add').click(); await sleep(250);
    log(calls('admin_add_moderation_term').length === 1 && calls('admin_add_moderation_term')[0].args.p_term === 'yeni kelime', 'filtre kelimesi eklendi');
    reset(); actBtn('term-del').click(); await confirmOk(); await sleep(250); log(calls('admin_delete_moderation_term').length === 1, 'filtre kelimesi silindi');
    reset(); actBtn('term-seed').click(); await confirmOk(); await sleep(250); log(calls('admin_seed_moderation_terms').length === 1, 'varsayılan filtreler');

    /* Doğrulama ve kurtarma */
    await go('verification'); reset();
    log($$('.adm-item').length === 2, 'bekleyen doğrulama 2', String($$('.adm-item').length));
    actBtn('ver-approve').click(); await confirmOk(); await sleep(300);
    log(calls('review_resident_verification').length === 1 && fns('approval-email').length === 1 && /resident/.test(fns('approval-email')[0].body), 'doğrulama onayı + e-posta');
    await go('recovery'); reset();
    log($$('.adm-item').length === 2, 'açık kurtarma talebi 2', String($$('.adm-item').length));
    actBtn('rec-status', function (b) { return b.dataset.s === 'resolved'; }).click(); await confirmOk({ reason: 'çözüldü' }); await sleep(250);
    log(calls('admin_update_recovery_request').length === 1 && calls('admin_update_recovery_request')[0].args.p_status === 'resolved', 'kurtarma talebi çözüldü');
    reset(); actBtn('rec-ban').click(); await confirmOk(); await sleep(250); log(calls('admin_set_user_ban').length === 1, 'kurtarma: hesap dondurma');

    /* Sistem */
    await go('system'); reset();
    actBtn('sys-check').click(); await sleep(500);
    log($$('.adm-row .adm-state').length >= 4, 'canlı kontroller çalıştı', String($$('.adm-row .adm-state').length));
    log($$('.adm-check').length === 6, 'veri kalitesi 6 kontrol', String($$('.adm-check').length));
    await go('mail'); $('[data-act="chip"][data-f="mailTab"][data-v="news"]').click(); await sleep(100); log($$('tbody tr').length === 2, 'bülten aboneleri');
    $('[data-act="chip"][data-f="mailTab"][data-v="inactive"]').click(); await sleep(100); log($$('tbody tr').length === 1, 'hareketsiz hesaplar');
    await go('audit'); log($$('tbody tr').length === 4, 'denetim günlüğü 4 kayıt', String($$('tbody tr').length));

    /* Komut paleti */
    await go('overview');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
    var pin = await until(function () { return $('#adm-pal-q'); });
    log(!!pin, 'Ctrl+K paleti açtı');
    if (pin) {
      pin.value = 'fatma'; pin.dispatchEvent(new Event('input', { bubbles: true })); await sleep(100);
      log($$('.adm-pal-item').length >= 1, 'palet üye buldu', String($$('.adm-pal-item').length));
      reset(); pin.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await sleep(300);
      log(!!$('.adm-drawer') && calls('admin_profile_detail').length === 1, 'palet seçimi üye çekmecesini açtı');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(100);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })); pin = await until(function () { return $('#adm-pal-q'); });
      pin.value = 'fırın'; pin.dispatchEvent(new Event('input', { bubbles: true })); await sleep(100);
      pin.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await sleep(300);
      log(location.hash === '#/business' && $('#adm-q').value === 'Fırın Sokağı Ekmek' && $$('.adm-item').length === 1, 'palet işletmeyi arayıp ilgili ekrana gitti', location.hash + ' / ' + $$('.adm-item').length);
    }
    /* Geri tuşu / hash */
    location.hash = '#/posts'; await sleep(250);
    log($('.adm-pagehead h1').textContent === 'Gönderiler', 'hash ile gezinme');
    log(/Gönderiler/.test(document.title), 'sayfa başlığı güncellendi', document.title);
  }

  run().catch(function (e) { out.push('FAIL test çöktü: ' + (e && e.stack || e)); fail++; }).then(function () {
    var pre = document.createElement('pre'); pre.id = 'selftest';
    pre.textContent = out.join('\n') + '\n---\nSONUC pass=' + pass + ' fail=' + fail + '\nBITTI';
    document.body.appendChild(pre);
  });
})();
