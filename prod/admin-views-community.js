/* Mahallemiz Yönetim — Profiller (+ üye çekmecesi) ve Gönderiler */
(function () {
  'use strict';
  var MHA = window.MHA, U = MHA.u, S = MHA.state, UI = MHA.ui, esc = U.esc, d = MHA.d;

  /* Onay e-postası (işletme / kurum / sakin) — başarısız olursa işlem yine de tamamlanır */
  MHA.approvalMail = async function (kind, id) {
    try { await MHA.fn('/api/admin/approval-email', { kind: kind, id: id }); return { ok: true }; }
    catch (e) { return { ok: false, error: e.message || 'E-posta gönderilemedi.' }; }
  };
  function reloadCore(keys) {
    return MHA.load(keys, { force: true }).then(function () { MHA.app.refresh(); });
  }

  /* ── Üye türü ─────────────────────────────────── */
  function typeOf(p) {
    if (p.role === 'admin') return { key: 'admin', label: 'Yönetici', tone: 'violet' };
    if (U.num(p.business_count) > 0) return { key: 'business', label: 'İşletme sahibi', tone: 'info' };
    if (U.num(p.institution_count) > 0) return { key: 'institution', label: 'Kurum yetkilisi', tone: 'info' };
    return p.verified ? { key: 'verified', label: 'Onaylı sakin', tone: 'ok' } : { key: 'resident', label: 'Sakin', tone: 'mute' };
  }

  /* ── Profiller ─────────────────────────────────── */
  MHA.act('profiles-csv', function () {
    var rows = [['Ad Soyad', 'MH No', 'E-posta', 'Tür', 'Mahalle', 'Kayıt', 'Son giriş', 'Sakin onayı', 'İşletme', 'Gönderi', 'KVKK güncel']];
    filtered().forEach(function (p) {
      rows.push([p.display_name || '', p.user_no || '', p.email || '', typeOf(p).label, p.hood_name || '', U.date(p.registered_at), U.date(p.last_sign_in_at), p.verified ? 'Evet' : 'Hayır', p.business_count || 0, p.posts_count || 0, p.kvkk_current ? 'Evet' : 'Hayır']);
    });
    U.csv('mahallemiz-uyeler.csv', rows);
  });

  function filtered() {
    var f = UI.f('prof', 'all'), q = UI.q();
    return d('profiles').filter(function (p) {
      var t = typeOf(p).key;
      if (f === 'verified' && !p.verified) return false;
      if (f === 'unverified' && (p.verified || t === 'admin')) return false;
      if (f === 'business' && U.num(p.business_count) === 0) return false;
      if (f === 'institution' && U.num(p.institution_count) === 0) return false;
      if (f === 'admin' && p.role !== 'admin') return false;
      if (f === 'kvkk' && p.kvkk_current) return false;
      return U.match(q, [p.display_name, p.user_no, p.email, p.hood_name, typeOf(p).label]);
    });
  }

  MHA.view({
    id: 'profiles', group: 'topluluk', title: 'Üyeler', icon: 'users', eyebrow: 'Topluluk',
    desc: 'Platformdaki tüm hesaplar. Bir satıra tıklayarak ayrıntıları, güvenlik durumunu ve yönetim işlemlerini aç.',
    needs: ['profiles'],
    render: function () {
      var all = d('profiles'), rows = filtered();
      function n(fn) { return all.filter(fn).length; }
      var chips = UI.chips('prof', [
        { v: 'all', label: 'Tümü', n: all.length },
        { v: 'verified', label: 'Onaylı sakin', n: n(function (p) { return p.verified; }) },
        { v: 'unverified', label: 'Onaysız', n: n(function (p) { return !p.verified && p.role !== 'admin'; }) },
        { v: 'business', label: 'İşletme sahibi', n: n(function (p) { return U.num(p.business_count) > 0; }) },
        { v: 'institution', label: 'Kurum yetkilisi', n: n(function (p) { return U.num(p.institution_count) > 0; }) },
        { v: 'kvkk', label: 'KVKK eksik', n: n(function (p) { return !p.kvkk_current; }) }
      ], 'all');
      var cols = [
        { k: 'display_name', label: 'Üye', cls: 'wide', sort: true, html: function (p) { return UI.person(p.display_name, p.user_no); } },
        { k: 'email', label: 'E-posta', sort: true, html: function (p) { return '<span class="adm-meta">' + esc(p.email || '—') + '</span>'; } },
        { k: 'hood_name', label: 'Mahalle', sort: true, html: function (p) { return esc(p.hood_name || '—'); } },
        { k: 'type', label: 'Tür', sort: function (p) { return typeOf(p).label; }, html: function (p) { var t = typeOf(p); return UI.badge(t.label, t.tone); } },
        { k: 'registered_at', label: 'Kayıt', cls: 'nw', sort: true, html: function (p) { return esc(U.date(p.registered_at)); } },
        { k: 'last_sign_in_at', label: 'Son giriş', cls: 'nw', sort: true, html: function (p) { return esc(U.ago(p.last_sign_in_at)); } },
        { k: 'posts_count', label: 'Gönderi', cls: 'r', sort: true, html: function (p) { return U.nf(p.posts_count); } },
        { k: 'kvkk_current', label: 'KVKK', sort: function (p) { return p.kvkk_current ? 1 : 0; }, html: function (p) { return p.kvkk_current ? UI.badge('Güncel', 'ok') : UI.badge('Eksik', 'warn'); } }
      ];
      return {
        actions: UI.btn('CSV indir', 'profiles-csv', null, { tone: 'ghost', icon: 'download' }),
        html: '<div class="adm-toolbar">' + UI.search('Ad, MH no, e-posta veya mahalle ara…') + '<span class="adm-count">' + rows.length + ' / ' + all.length + ' üye</span></div>' +
          '<div class="adm-toolbar">' + chips + '</div>' +
          UI.table({ id: 'profiles', cols: cols, rows: rows, sort: 'registered_at', dir: -1, row: function (p) { return 'class="is-click" tabindex="0" data-act="open-profile" data-id="' + esc(p.profile_id) + '"'; }, emptyTitle: 'Üye bulunamadı', emptyText: 'Arama veya süzgeci değiştirerek tekrar dene.' })
      };
    }
  });

  /* ── Üye çekmecesi ─────────────────────────────── */
  var cur = null;
  MHA.act('open-profile', function (el) { if (el.dataset.id) openProfile(el.dataset.id); });
  async function openProfile(id) {
    var h = UI.open(UI.skeleton(4), { drawer: true, label: 'Üye ayrıntısı', onClose: function () { cur = null; } });
    cur = { h: h, id: id };
    await fillDrawer();
  }
  async function fillDrawer() {
    if (!cur) return;
    var h = cur.h, id = cur.id;
    try {
      var rows = await MHA.rpc('admin_profile_detail', { p_profile_id: id });
      var p = rows && rows[0];
      if (!p) throw new Error('Profil bulunamadı.');
      var sec = null, secErr = null;
      try { sec = await MHA.rpc('admin_user_security', { p_profile_id: id }); } catch (e) { secErr = e; }
      if (cur && cur.h === h) h.set(drawerHtml(p, sec, secErr));
    } catch (e) { if (cur && cur.h === h) h.set('<h2>Profil yüklenemedi</h2><p class="adm-meta" style="margin-top:8px">' + esc(e.message) + '</p>'); }
  }
  var PROVIDER = { google: 'Google', email: 'E-posta', phone: 'Telefon' };
  function drawerHtml(p, sec, secErr) {
    var biz = Array.isArray(p.businesses) ? p.businesses : [], inst = Array.isArray(p.institutions) ? p.institutions : [];
    var isAdmin = p.role === 'admin', isSelf = p.profile_id === (S.profile && S.profile.id);
    var banned = sec && sec.banned_until && new Date(sec.banned_until) > new Date();
    var ver = p.verification_status === 'approved' ? 'Onaylı' : p.verification_status === 'pending' ? 'Bekliyor' : p.verification_status === 'rejected' ? 'Reddedildi' : 'Başvuru yok';
    var badges = UI.badge(p.verified ? 'Onaylı sakin' : 'Sakin', p.verified ? 'ok' : 'mute') + UI.badge(p.email_confirmed_at ? 'E-posta doğrulandı' : 'E-posta bekliyor', p.email_confirmed_at ? 'ok' : 'warn') + (banned ? UI.badge('Donduruldu', 'bad') : '');
    var secHtml;
    if (sec) {
      secHtml = UI.kv('Giriş yöntemi', esc((sec.providers || []).map(function (x) { return PROVIDER[x] || x; }).join(', ') || '—')) +
        UI.kv('Parola', sec.password_set ? 'Belirlenmiş' : 'Yok') + UI.kv('2 adımlı doğrulama', sec.mfa_enabled ? UI.badge('Açık', 'ok') : 'Kapalı') +
        UI.kv('Aktif cihaz', U.nf(sec.devices)) + UI.kv('Hesap durumu', banned ? UI.badge('Dondurulmuş · ' + U.date(sec.banned_until) + ' tarihine kadar', 'bad') : UI.badge('Normal', 'ok'));
    } else {
      secHtml = '<div class="adm-meta">' + (secErr && secErr.missing ? 'Güvenlik ayrıntıları için veritabanı güncellemesi gerekiyor.' : 'Güvenlik bilgisi alınamadı: ' + esc(secErr && secErr.message)) + '</div>';
    }
    var secActions = (!isAdmin && !isSelf) ? '<div class="adm-actions" style="margin-top:12px">' +
      UI.btn('Oturumları kapat', 'p-sessions', { id: p.profile_id }, { tone: 'ghost' }) + UI.btn('2FA sıfırla', 'p-mfa', { id: p.profile_id }, { tone: 'ghost' }) +
      (banned ? UI.btn('Dondurmayı kaldır', 'p-unban', { id: p.profile_id }, { tone: 'ghost' }) : UI.btn('Hesabı dondur (30 gün)', 'p-ban', { id: p.profile_id }, { tone: 'ghost danger' })) + '</div>' : '';
    var verActions = !isAdmin ? '<div class="adm-actions" style="margin-top:10px">' + (p.verified ? UI.btn('Sakin onayını kaldır', 'p-revoke', { id: p.profile_id }, { tone: 'ghost' }) : UI.btn('Onaylı sakin yap', 'p-grant', { id: p.profile_id })) + '</div>' : '';
    return '<div class="adm-dhead"><span class="adm-av lg">' + esc(U.initials(p.display_name)) + '</span><div><h2>' + esc(U.publicName(p.display_name)) + '</h2><p>' + esc(p.user_no) + ' · ' + (isAdmin ? 'Platform yöneticisi' : biz.length ? 'İşletme sahibi' : inst.length ? 'Kurum yetkilisi' : 'Sakin') + ' · ' + esc(p.hood_name || 'Mahalle seçilmedi') + '</p><div class="adm-badges">' + badges + '</div></div></div>' +
      '<div class="adm-infogrid"><div><span>E-posta</span><b>' + esc(p.email || '—') + '</b></div><div><span>Kayıt tarihi</span><b>' + esc(U.dateTime(p.registered_at)) + '</b></div>' +
      '<div><span>Son oturum açma</span><b>' + esc(U.dateTime(p.last_sign_in_at)) + '</b></div><div><span>Son aktivite</span><b>' + esc(U.dateTime(p.last_activity_at)) + '</b></div>' +
      '<div><span>Mahalle</span><b>' + esc(p.hood_name || '—') + (p.il ? '<small>' + esc(p.il) + (p.ilce ? ' / ' + esc(p.ilce) : '') + '</small>' : '') + '</b></div>' +
      '<div><span>KVKK onayı</span><b>' + esc(U.dateTime(p.kvkk_accepted_at)) + '</b></div><div><span>Kullanım koşulları</span><b>' + esc(U.dateTime(p.terms_accepted_at)) + '</b></div></div>' +
      '<div class="adm-mini"><div><b>' + U.nf(p.posts_count) + '</b><span>Gönderi</span></div><div><b>' + U.nf(p.comments_count) + '</b><span>Yorum</span></div><div><b>' + U.nf(p.groups_count) + '</b><span>Grup</span></div><div><b>' + biz.length + '</b><span>İşletme</span></div><div><b>' + inst.length + '</b><span>Kurum</span></div></div>' +
      '<div class="adm-dsec"><h3>Sakin doğrulaması</h3><div class="adm-meta">' + esc(ver) + (p.verification_note ? ' · “' + esc(p.verification_note) + '”' : '') + '</div>' + verActions + '</div>' +
      '<div class="adm-dsec"><h3>Güvenlik</h3>' + secHtml + secActions + '</div>' +
      (biz.length ? '<div class="adm-dsec"><h3>İşletmeler</h3>' + biz.map(function (b) { return UI.kv(b.name, UI.statusBadge(b.status)); }).join('') + '</div>' : '') +
      (inst.length ? '<div class="adm-dsec"><h3>Kurumlar</h3>' + inst.map(function (i) { return UI.kv(i.name, UI.statusBadge(i.status)); }).join('') + '</div>' : '') +
      '<div class="adm-actions" style="margin-top:16px">' + UI.btn('E-postayı kopyala', 'p-copy', { email: p.email || '' }, { tone: 'ghost' }) + '</div>' +
      ((!isAdmin && !isSelf) ? '<div class="adm-danger"><h3>Tehlikeli bölge</h3><p class="adm-meta" style="margin-bottom:10px">Hesap, profil, içerikler ve ilişkili bağlantılar kalıcı olarak silinir. Bu işlem geri alınamaz.</p>' + UI.btn('Hesabı kalıcı sil', 'p-delete', { id: p.profile_id, no: p.user_no }, { tone: 'danger' }) + '</div>' : '');
  }
  function afterProfileChange() { return Promise.all([fillDrawer(), reloadCore(['profiles', 'verifications', 'metrics'])]); }

  MHA.act('p-copy', function (el) {
    var email = el.dataset.email;
    if (!email) { UI.toast('Bu üyenin e-posta adresi yok.', 'warn'); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(email) : Promise.reject()).then(function () { UI.toast('E-posta kopyalandı.', 'ok'); }, function () { UI.toast(email, 'info', 9000); });
  });
  MHA.act('p-grant', async function (el) {
    var r = await UI.confirm({ title: 'Onaylı sakin yapılsın mı?', body: 'Hesap “Onaylı sakin” rozeti alır ve bilgilendirme e-postası gönderilir.', ok: 'Onayla' });
    if (!r.ok) return;
    var res = await MHA.run(el, async function () {
      await MHA.rpc('admin_grant_resident_verification', { p_profile_id: el.dataset.id, p_note: '' });
      return MHA.approvalMail('resident', el.dataset.id);
    });
    if (res.ok) { UI.toast(res.value.ok ? 'Onaylı sakin yapıldı, e-posta gönderildi.' : 'Onaylandı ancak e-posta gönderilemedi: ' + res.value.error, res.value.ok ? 'ok' : 'warn'); afterProfileChange(); }
  });
  MHA.act('p-revoke', async function (el) {
    var r = await UI.confirm({ title: 'Sakin onayı kaldırılsın mı?', body: 'Hesap yeniden başvuru yapabilir.', ok: 'Onayı kaldır', tone: 'danger' });
    if (!r.ok) return;
    var res = await MHA.run(el, function () { return MHA.rpc('admin_revoke_resident_verification', { p_profile_id: el.dataset.id, p_note: '' }); }, 'Sakin onayı kaldırıldı.');
    if (res.ok) afterProfileChange();
  });
  MHA.act('p-sessions', async function (el) {
    var r = await UI.confirm({ title: 'Tüm oturumlar kapatılsın mı?', body: 'Üye tüm cihazlardan çıkış yapar ve yeniden giriş yapmak zorunda kalır.', ok: 'Oturumları kapat' });
    if (!r.ok) return;
    var res = await MHA.run(el, function () { return MHA.rpc('admin_revoke_user_sessions', { p_profile_id: el.dataset.id }); }, 'Tüm oturumlar kapatıldı.');
    if (res.ok) { MHA.audit('sessions_revoked', 'profile:' + el.dataset.id); fillDrawer(); }
  });
  MHA.act('p-mfa', async function (el) {
    var r = await UI.confirm({ title: '2 adımlı doğrulama sıfırlansın mı?', body: 'Üyenin kayıtlı 2FA ayarları silinir. Yalnızca hesap sahibinin kimliğinden emin olduysan yap.', ok: 'Sıfırla', tone: 'danger' });
    if (!r.ok) return;
    var res = await MHA.run(el, function () { return MHA.rpc('admin_reset_user_mfa', { p_profile_id: el.dataset.id }); }, '2FA ayarları sıfırlandı.');
    if (res.ok) { MHA.audit('mfa_reset', 'profile:' + el.dataset.id); fillDrawer(); }
  });
  MHA.act('p-ban', async function (el) {
    var r = await UI.confirm({ title: 'Hesap 30 gün dondurulsun mu?', body: 'Üye bu süre boyunca giriş yapamaz. İstediğin zaman dondurmayı kaldırabilirsin.', ok: 'Dondur', tone: 'danger', reason: { label: 'Gerekçe (denetim günlüğüne yazılır)', required: true } });
    if (!r.ok) return;
    var res = await MHA.run(el, function () { return MHA.rpc('admin_set_user_ban', { p_profile_id: el.dataset.id, p_banned: true }); }, 'Hesap donduruldu.');
    if (res.ok) { MHA.audit('user_ban', 'profile:' + el.dataset.id, { reason: r.reason }); fillDrawer(); }
  });
  MHA.act('p-unban', async function (el) {
    var res = await MHA.run(el, function () { return MHA.rpc('admin_set_user_ban', { p_profile_id: el.dataset.id, p_banned: false }); }, 'Dondurma kaldırıldı.');
    if (res.ok) { MHA.audit('user_unban', 'profile:' + el.dataset.id); fillDrawer(); }
  });
  MHA.act('p-delete', async function (el) {
    var r = await UI.confirm({ title: 'Hesap kalıcı olarak silinsin mi?', body: '<b>Bu işlem geri alınamaz.</b> Profil, içerikler ve ilişkili bağlantılar silinir.', ok: 'Kalıcı sil', tone: 'danger', typed: el.dataset.no });
    if (!r.ok) return;
    var res = await MHA.run(el, function () { return MHA.fn('/api/admin/delete-account', { profile_id: el.dataset.id }); }, 'Hesap kalıcı olarak silindi.');
    if (res.ok) { UI.closeAll(); reloadCore(['profiles', 'posts', 'verifications', 'metrics']); }
  });

  /* ── Gönderiler ────────────────────────────────── */
  var POST_STATE = { published: ['Yayında', 'ok'], hidden: ['Gizli', 'warn'], removed: ['Kaldırıldı', 'bad'] };
  var MOD = {
    hide: { title: 'Gönderi gizlensin mi?', ok: 'Gizle', status: 'hidden', done: 'Gönderi gizlendi.' },
    remove: { title: 'Gönderi kaldırılsın mı?', ok: 'Kaldır', tone: 'danger', status: 'removed', done: 'Gönderi kaldırıldı.' },
    restore: { title: 'Gönderi geri yüklensin mi?', ok: 'Geri yükle', status: 'published', done: 'Gönderi yeniden yayında.' }
  };
  MHA.act('post-mod', async function (el) {
    var m = MOD[el.dataset.m], id = el.dataset.id;
    var r = await UI.confirm({ title: m.title, body: el.dataset.m === 'restore' ? 'Gönderi tüm üyelere yeniden görünür olur.' : 'Yazara bir bildirim gider. Gerekçe bildirimde gösterilir.', ok: m.ok, tone: m.tone, reason: el.dataset.m === 'restore' ? null : { label: 'Gerekçe', placeholder: 'Topluluk kuralları' } });
    if (!r.ok) return;
    var res = await MHA.run(el, function () { return MHA.rpc('admin_moderate_content', { p_target_type: 'post', p_target_id: id, p_action: el.dataset.m, p_reason: r.reason || null }); }, m.done);
    if (!res.ok) return;
    var row = d('posts').filter(function (p) { return p.post_id === id; })[0];
    if (row) row.status = m.status;
    MHA.app.body(); MHA.load(['posts', 'reports'], { force: true }).then(function () { MHA.app.refresh(); });
  });

  MHA.view({
    id: 'posts', group: 'topluluk', title: 'Gönderiler', icon: 'message', eyebrow: 'Topluluk',
    desc: 'Mahalle akışındaki gönderiler. Şikâyetli veya uygunsuz içeriği buradan gizle, kaldır ya da geri yükle.',
    needs: ['posts'],
    render: function () {
      var all = d('posts'), f = UI.f('post', 'all'), q = UI.q();
      function n(fn) { return all.filter(fn).length; }
      var rows = all.filter(function (p) {
        if (f === 'published' && p.status !== 'published') return false;
        if (f === 'hidden' && p.status !== 'hidden') return false;
        if (f === 'removed' && p.status !== 'removed') return false;
        if (f === 'reported' && !U.num(p.report_count)) return false;
        return U.match(q, [p.author_display, p.author_no, p.hood_name, p.body, MHA.labels.category[p.category], p.il, p.ilce]);
      });
      var chips = UI.chips('post', [
        { v: 'all', label: 'Tümü', n: all.length }, { v: 'published', label: 'Yayında', n: n(function (p) { return p.status === 'published'; }) },
        { v: 'reported', label: 'Şikâyetli', n: n(function (p) { return U.num(p.report_count) > 0; }) },
        { v: 'hidden', label: 'Gizli', n: n(function (p) { return p.status === 'hidden'; }) }, { v: 'removed', label: 'Kaldırılmış', n: n(function (p) { return p.status === 'removed'; }) }
      ], 'all');
      var items = rows.slice(0, 100).map(function (p) {
        var st = POST_STATE[p.status] || [p.status, 'info'];
        var acts = (p.status === 'published' ? UI.btn('Gizle', 'post-mod', { m: 'hide', id: p.post_id }, { tone: 'ghost' }) + UI.btn('Kaldır', 'post-mod', { m: 'remove', id: p.post_id }, { tone: 'ghost danger' }) : UI.btn('Geri yükle', 'post-mod', { m: 'restore', id: p.post_id })) +
          UI.btn('Yazarı gör', 'open-profile', { id: p.author_id }, { tone: 'ghost' });
        return '<article class="adm-item"><div class="adm-itemtop">' + (String(p.author_no || '').indexOf('Kurum') === 0 ? '<div class="adm-cell"><span class="adm-av">' + esc(U.initials(p.author_display)) + '</span><div><b>' + esc(p.author_display) + '</b><small>' + esc(p.author_no) + ' · ' + esc(p.hood_name || '') + '</small></div></div>' : UI.person(p.author_display, p.author_no, p.hood_name || 'Mahalle yok')) +
          '<div class="adm-badges">' + UI.badge(st[0], st[1]) + UI.badge(MHA.labels.category[p.category] || 'Sohbet', 'mute') + UI.badge(MHA.labels.scope[p.scope] || 'Mahalle', 'mute') + '</div></div>' +
          '<p class="adm-body">' + esc(p.body) + '</p>' +
          '<div class="adm-meta">' + esc(U.dateTime(p.created_at)) + ' · ' + U.nf(p.comment_count) + ' yorum' + (U.num(p.report_count) ? ' · <b style="color:var(--red)">' + U.nf(p.report_count) + ' şikâyet</b>' : '') + (p.event_at || p.event_place ? ' · Etkinlik: ' + esc(U.dateTime(p.event_at)) + (p.event_place ? ', ' + esc(p.event_place) : '') : '') + '</div>' +
          '<div class="adm-actions" style="margin-top:12px">' + acts + '</div></article>';
      }).join('');
      return {
        html: '<div class="adm-toolbar">' + UI.search('Yazar, MH no, mahalle veya metin ara…') + '<span class="adm-count">' + rows.length + ' / ' + all.length + ' gönderi</span></div><div class="adm-toolbar">' + chips + '</div>' +
          (items ? '<div class="adm-list">' + items + '</div>' + (rows.length > 100 ? '<p class="adm-note" style="margin-top:10px">İlk 100 gönderi gösteriliyor; aramayı daraltabilirsin.</p>' : '') : UI.empty('Gönderi bulunamadı', all.length ? 'Arama veya süzgeci değiştir.' : 'Henüz gönderi paylaşılmadı.'))
      };
    }
  });
})();
