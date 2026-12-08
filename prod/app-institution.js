(function () {
  'use strict';
  // institution modülü. app.js içinden window.MHMods.institution(ctx) ile kurulur.
  window.MHMods = window.MHMods || {};
  window.MHMods.institution = function (ctx) {
    function safeUrl(u) { var s = String(u || '').trim(); if (!s) return ''; if (!/^https?:\/\//i.test(s)) s = 'https://' + s; try { var x = new URL(s); return (x.protocol === 'https:' || x.protocol === 'http:') ? x.toString() : ''; } catch (e) { return ''; } }
    var esc = ctx.esc, icon = ctx.icon, verifyBadge = ctx.verifyBadge, siteConfirm = ctx.siteConfirm, toast = ctx.toast, initials = ctx.initials, api = ctx.api, renderApp = ctx.renderApp, openImageCrop = ctx.openImageCrop, uploadProfileImage = ctx.uploadProfileImage, instAvatar = ctx.instAvatar, state = ctx.state;
    async function openInstitutionInfo(id) {
      var existing = document.getElementById('inst-info-modal');
      if (existing) existing.remove();
      var wrap = document.createElement('div');
      wrap.className = 'prod-modal-backdrop';
      wrap.id = 'inst-info-modal';
      wrap.innerHTML = '<section class="prod-modal inst-info-modal" role="dialog" aria-modal="true" aria-labelledby="inst-info-title"><div class="prod-empty">Kurum bilgileri yükleniyor…</div></section>';
      document.body.appendChild(wrap);
      function close() {
        wrap.remove();
        document.removeEventListener('keydown', onKey);
      }
      function onKey(e) { if (e.key === 'Escape') close(); }
      document.addEventListener('keydown', onKey);
      wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
      try {
        var rows = await api('/rest/v1/rpc/institution_public_profile', { method: 'POST', body: JSON.stringify({ p_institution_id: id }) });
        var x = rows && rows[0];
        if (!x) throw new Error('Kurum bulunamadı veya yayında değil.');
        var canEditInfo = (state.profile.institutions || []).some(function (i) { return i.id === x.id && (i.member_role === 'sahip' || i.member_role === 'yonetici'); });
        var contacts = '';
        if (x.contact_phone) contacts += '<a class="inst-info-row" href="tel:' + esc(String(x.contact_phone).replace(/[^+0-9]/g, '')) + '"><span class="inst-info-ic">' + icon('phone', 16) + '</span><span><small>Telefon</small><b>' + esc(x.contact_phone) + '</b></span></a>';
        if (x.contact_email) contacts += '<a class="inst-info-row" href="mailto:' + esc(x.contact_email) + '"><span class="inst-info-ic">' + icon('mail', 16) + '</span><span><small>E-posta</small><b>' + esc(x.contact_email) + '</b></span></a>';
        if (x.contact_website && safeUrl(x.contact_website)) contacts += '<a class="inst-info-row" href="' + esc(safeUrl(x.contact_website)) + '" target="_blank" rel="noopener"><span class="inst-info-ic">' + icon('globe', 16) + '</span><span><small>Web sitesi</small><b>' + esc(x.contact_website.replace(/^https?:\/\//i, '')) + '</b></span></a>';
        if (x.contact_address) contacts += '<div class="inst-info-row"><span class="inst-info-ic">' + icon('pin', 16) + '</span><span><small>Adres</small><b>' + esc(x.contact_address) + '</b></span></div>';
        if (!contacts) contacts = '<div class="inst-info-empty">Kurum henüz iletişim bilgisi eklemedi.</div>';
        wrap.innerHTML = '<section class="prod-modal inst-info-modal" role="dialog" aria-modal="true" aria-labelledby="inst-info-title">' +
          '<div class="inst-info-head"><span class="inst-info-logo">' + instAvatar(x) + '</span><div class="inst-info-heading"><span class="prod-eyebrow">Kurum hesabı</span><h2 id="inst-info-title">' + esc(x.name) + '</h2><p>' + (x.kind === 'belediye' ? 'Belediye' : 'Muhtarlık') + ' · ' + esc(x.il) + ' / ' + esc(x.ilce) + (x.verified ? ' · ' + verifyBadge('✓ Onaylı kurum', 'Onaylı kurum') : '') + '</p></div><button class="mfa-modal-close" id="inst-info-close" type="button" aria-label="Kapat">' + icon('x', 16) + '</button></div>' +
          '<div class="inst-info-section"><span class="inst-info-label">İletişim bilgileri</span>' + contacts + '</div>' +
          '<p class="inst-info-note">Kurum hesaplarında mahalle değişikliği yapılmaz; kurum bağlı olduğu il/ilçe üzerinden yayın yapar.</p>' +
          '<div class="inst-info-actions"><button class="prod-btn ghost" id="inst-info-done" type="button">Kapat</button>' +
            (canEditInfo ? '<button class="prod-btn" id="inst-info-manage" type="button">Kurum bilgilerini düzenle</button>' : '') + '</div></section>';
        document.getElementById('inst-info-close').onclick = close;
        document.getElementById('inst-info-done').onclick = close;
        var manage = document.getElementById('inst-info-manage');
        if (manage) manage.onclick = function () { close(); openInstitutionProfile(x.id); };
      } catch (e) {
        wrap.innerHTML = '<section class="prod-modal inst-info-modal" role="dialog" aria-modal="true"><h2>Kurum bilgisi açılamadı</h2><p class="prod-error">' + esc(e.message || 'Kurum yüklenemedi.') + '</p><div class="prod-row"><button class="prod-btn ghost" id="inst-info-error-close" type="button">Kapat</button></div></section>';
        document.getElementById('inst-info-error-close').onclick = close;
      }
    }

    async function openInstitutionProfile(id) {
      state.view = 'institutionProfile';
      state.instProfile = { loading: true, row: null, error: '', data: null, dashboard: [], simple: localStorage.getItem('mh.prod.instSimple') === '1' };
      renderApp();
      try {
        var results = await Promise.all([
          api('/rest/v1/rpc/institution_management_data', { method: 'POST', body: JSON.stringify({ p_institution_id: id }) }),
          api('/rest/v1/rpc/account_profile_posts', { method: 'POST', body: JSON.stringify({ p_context_kind: 'institution', p_context_id: id }) }).catch(function () { return []; })
        ]);
        var data = results[0];
        if (!data || !data.institution) throw new Error('Kurum bulunamadı.');
        state.instProfile.data = data;
        state.instProfile.row = data.institution;
        state.instProfile.dashboard = results[1] || [];
      } catch (e) {
        state.instProfile.error = e.message || 'Kurum yüklenemedi.';
      } finally {
        state.instProfile.loading = false;
        renderApp();
      }
    }

    function renderInstitutionProfile() {
      var p = state.instProfile;
      if (p.loading) return '<div class="prod-card"><div class="prod-empty">Kurum yönetimi yükleniyor…</div></div>';
      if (!p.row || !p.data) return '<div class="prod-card"><p class="prod-error">' + esc(p.error || 'Kurum bulunamadı.') + '</p><button class="prod-btn ghost" data-inst-back="1">Profile dön</button></div>';
      var x = p.row;
      var members = p.data.members || [];
      var posts = p.data.posts || [];
      var permissions = p.data.permissions || {};
      var canManageMembers = permissions.manage_members !== false;
      var canViewAuthors = permissions.view_authors !== false;
      var roleLabel = function (r) { return r === 'sahip' ? 'Kurum sahibi' : r === 'yonetici' ? 'Yetkili' : 'Personel'; };
      var roleDesc = function (r) {
        return r === 'sahip' ? 'Tüm yetkiler' : r === 'yonetici' ? 'Kurum bilgilerini düzenleyebilir' : 'Kurum bilgilerini düzenleyemez';
      };
      var memberHtml = members.map(function (m) {
        var isOwner = m.role === 'sahip';
        return '<div class="inst-member-row"><span class="inst-member-avatar">' + esc(initials(m.display_name || 'Yetkili')) + '</span>' +
          '<div class="inst-member-main"><b>' + esc(m.display_name || 'Yetkili') + '</b><small>' + esc(m.user_no || '') + ' · ' + esc(roleLabel(m.role)) + '</small><span class="inst-member-role-note">' + esc(roleDesc(m.role)) + '</span></div>' +
          (isOwner ? '<span class="prod-badge">Sahip</span>' :
            '<label class="inst-publish-toggle" title="Kurum adına paylaşım yapabilir"><input type="checkbox" data-inst-member-publish="' + m.profile_id + '" data-inst-member-role="' + esc(m.role) + '" ' + (m.can_publish ? 'checked' : '') + '><span>Paylaşım izni</span></label>' +
            '<label class="inst-publish-toggle" title="Kurum adına sakinlerle mesajlaşabilir"><input type="checkbox" data-inst-member-message="' + m.profile_id + '" ' + (m.can_message ? 'checked' : '') + '><span>Mesaj izni</span></label>' +
            '<label class="inst-publish-toggle" title="Kurum adına davetli grup açabilir"><input type="checkbox" data-inst-member-groups="' + m.profile_id + '" ' + (m.can_create_groups ? 'checked' : '') + '><span>Grup açma izni</span></label>' +
            '<button class="prod-linkbtn" type="button" data-inst-member-remove="' + m.profile_id + '">Çıkar</button>') + '</div>';
      }).join('');
      var uniquePosts = [];
      var seenPosts = {};
      posts.forEach(function (post) {
        var key = post.announcement_id || post.id;
        if (seenPosts[key]) return;
        seenPosts[key] = true;
        uniquePosts.push(post);
      });
      var postHtml = uniquePosts.length ? uniquePosts.slice(0, 30).map(function (post) {
        var removed = post.status && post.status !== 'published';
        var created = post.created_at ? new Date(post.created_at).toLocaleString('tr-TR') : '';
        var removedAt = post.removed_at ? new Date(post.removed_at).toLocaleString('tr-TR') : '';
        var statusBadge = removed
          ? '<span class="inst-post-status inst-post-status--removed">Silindi</span>'
          : (post.official_alert ? '<span class="inst-post-status inst-post-status--alert">Resmî uyarı</span>' : '');
        return '<div class="inst-post-row' + (removed ? ' inst-post-row--removed' : '') + '"><div class="inst-post-row-head"><p>' + esc((post.body || 'İçerik kaldırılmış.').slice(0, 240)) + '</p>' + statusBadge + '</div><small>' + esc(created) + ' · Paylaşan: <b>' + esc(post.author_display || 'Bilinmiyor') + '</b>' + (post.author_no ? ' (' + esc(post.author_no) + ')' : '') + '</small>' +
          (removed ? '<small class="inst-post-removed-note">Silinme: ' + esc(removedAt || 'Tarih kaydı yok') + (post.removed_reason ? ' · ' + esc(post.removed_reason) : '') + '</small>' : '') + '</div>';
      }).join('') : '<div class="inst-empty">Kurum adına henüz paylaşım yapılmadı.</div>';
      var simple = x.kind === 'muhtar' && !!p.simple;
      var simpleCard = x.kind === 'muhtar' ? '<section class="prod-card inst-simple-card"><div class="inst-section-head"><div><h2>Muhtar hızlı işlemler</h2><p>Günlük işler için kısa yol. Ayrıntılı ekranlara geçmek istersen üstteki düğmeyi kullan.</p></div><span class="prod-badge">' + (simple ? 'Basit mod' : 'Hızlı erişim') + '</span></div><div class="inst-simple-actions"><button type="button" class="prod-btn" data-inst-simple-compose="1">Duyuru yayınla</button><button type="button" class="prod-btn ghost" data-view="talep">Gelen talepler</button><button type="button" class="prod-btn ghost" data-inst-simple-toggle="1">' + (simple ? 'Ayrıntılı moda geç' : 'Basit moda geç') + '</button></div></section>' : '';
      return '<div class="prod-business-apply inst-manage' + (simple ? ' inst-simple' : '') + '"><button type="button" class="prod-back" data-nav-back="1" data-inst-back="1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Geri</span></button>' +
        '<div class="inst-manage-head"><span class="inst-manage-logo">' + instAvatar(x) + '</span><div><p class="prod-eyebrow">Kurum hesabı · ayrı yönetim</p><h1 class="prod-title">' + esc(x.name) + '</h1><p class="prod-sub">' + (x.kind === 'belediye' ? 'Belediye' : 'Muhtarlık') + ' · ' + esc(x.il) + ' / ' + esc(x.ilce) + ' ' + (x.verified ? verifyBadge('✓ Onaylı') : '') + '</p></div>' + (x.kind === 'muhtar' ? '<button class="prod-btn ghost sm inst-simple-toggle" type="button" data-inst-simple-toggle="1">' + (simple ? 'Ayrıntılı mod' : 'Basit mod') + '</button>' : '') + '</div>' +
        (canManageMembers ? '<div class="inst-manage-note"><b>Kurum hesabı sakin hesabından ayrıdır.</b> Kurum adına paylaşım yapmak için yetkilendirilen sakinler kendi hesaplarıyla giriş yapar; paylaşanın kim olduğunu yalnızca kurum sahipleri görebilir. Kurum hesaplarında mahalle değişikliği yapılmaz.</div>' : '<div class="inst-manage-note"><b>Yetkili olarak kurum bilgilerini düzenleyebilirsin.</b> Yönetici ekleme/çıkarma ve paylaşan kimliğini görüntüleme yalnızca kurum sahibindedir. Personel yalnızca paylaşım yapabilir. Kurum hesaplarında mahalle değişikliği yapılmaz.</div>') +

        simpleCard +
        (function () {
          var dash = p.dashboard || [];
          var totals = dash.reduce(function (a, x) { a.posts++; a.views += Number(x.views) || 0; a.comments += Number(x.comments) || 0; a.clicks += Number(x.comment_clicks) || 0; return a; }, { posts: 0, views: 0, comments: 0, clicks: 0 });
          var top = dash.slice().sort(function (a, b) { return (Number(b.views) || 0) - (Number(a.views) || 0); }).slice(0, 4);
          return '<section class="prod-card inst-section"><div class="inst-section-head"><div><h2>Kurum panosu</h2><p>Kurum adına yapılan yayınların anonim etkileşim özeti.</p></div><span class="prod-badge">' + totals.posts + ' paylaşım</span></div><div class="inst-dashboard-stats"><div><b>' + totals.views + '</b><span>Görüntülenme</span></div><div><b>' + totals.comments + '</b><span>Yorum</span></div><div><b>' + totals.clicks + '</b><span>Yorum tıklaması</span></div><div><b>' + (totals.views ? '%' + Math.round((totals.comments + totals.clicks) / totals.views * 100) : '%0') + '</b><span>Etkileşim</span></div></div>' +
            (top.length ? '<div class="inst-dashboard-list">' + top.map(function (x) { return '<div class="inst-dashboard-row"><p>' + esc((x.body || '').slice(0, 120)) + '</p><span>' + Number(x.views || 0) + ' görüntülenme · ' + Number(x.comments || 0) + ' yorum</span></div>'; }).join('') + '</div>' : '<p class="prod-note">Henüz yayınlanmış kurum paylaşımı yok.</p>') +
            '<button class="prod-btn ghost sm" type="button" id="inst-dashboard-open-posts">Paylaşım kayıtlarını gör</button></section>';
        })() +
        '<section class="prod-card inst-section"><div class="inst-section-head"><div><h2>İletişim bilgileri</h2><p>Bu bilgiler kurumun profil sayfasında herkese açık gösterilir.</p></div><span class="prod-badge">Herkese açık</span></div>' +
          '<form id="inst-contact-form"><div class="inst-form-grid"><label class="prod-field"><span>Telefon</span><input class="prod-input" id="inst-contact-phone" maxlength="40" value="' + esc(x.contact_phone || '') + '" placeholder="0226 000 00 00"></label>' +
          '<label class="prod-field"><span>E-posta</span><input class="prod-input" id="inst-contact-email" type="email" maxlength="160" value="' + esc(x.contact_email || '') + '" placeholder="kurum@ornek.com"></label>' +
          '<label class="prod-field"><span>Web sitesi</span><input class="prod-input" id="inst-contact-website" maxlength="240" value="' + esc(x.contact_website || '') + '" placeholder="https://..."></label>' +
          '<label class="prod-field"><span>Adres</span><input class="prod-input" id="inst-contact-address" maxlength="240" value="' + esc(x.contact_address || '') + '" placeholder="İlçe / il"></label></div>' +
          '<button class="prod-btn sm" type="submit">İletişim bilgilerini kaydet</button></form></section>' +

        (canManageMembers ? '<section class="prod-card inst-section"><div class="inst-section-head"><div><h2>Kurum ekibi</h2><p>Kurum hesabına erişebilen kişiler. Sahip tüm yetkilere sahiptir; diğer kişilerin paylaşım iznini buradan açıp kapatabilirsin.</p></div><span class="prod-badge">' + members.length + ' kişi</span></div>' +
          '<p class="inst-members-help">' + icon('info', 12) + ' <span><b>Yetkili</b> kurum bilgilerini düzenleyebilir, <b>Personel</b> düzenleyemez. Paylaşım izni her iki rol için ayrıca verilir.</span></p>' +
          '<div class="inst-member-list">' + (memberHtml || '<div class="inst-empty">Henüz ekip üyesi yok. Aşağıdan ilk kişiyi ekleyebilirsin.</div>') + '</div>' +
          '<form id="inst-member-form" class="inst-member-form"><div class="inst-member-form-title"><b>Ekibe kişi ekle</b><small>Onaylı bir sakinin MH numarasını gir.</small></div>' +
          '<div class="inst-form-grid"><label class="prod-field"><span>Sakin numarası</span><input class="prod-input" id="inst-member-user-no" maxlength="20" placeholder="Örn. MH-123456" autocomplete="off"></label>' +
          '<label class="prod-field"><span>Rol</span><select class="prod-select" id="inst-member-role"><option value="yonetici">Yetkili — kurum bilgilerini düzenler</option><option value="personel">Personel — kurum bilgilerini düzenleyemez</option></select></label></div>' +
          '<label class="inst-check"><input type="checkbox" id="inst-member-can-publish" checked> <span>Kurum adına paylaşım yapabilsin</span></label>' +
          '<p class="inst-form-note">Paylaşım izni kapalıysa kişi kurum hesabına erişebilir ama paylaşım yapamaz. En fazla 20 kişi eklenebilir.</p>' +
          '<button class="prod-btn sm" type="submit">Ekibe ekle</button></form></section>' : '') +

        (canViewAuthors ? '<section class="prod-card inst-section inst-posts-section"><div class="inst-section-head"><div><h2>Kurum adına paylaşımlar</h2><p>Paylaşan kişi, resmî uyarı ve silinme kayıtları burada görünür. Aynı duyurunun mahalle kopyaları tek satırda gösterilir.</p></div><span class="prod-badge">' + uniquePosts.length + ' kayıt</span></div><div class="inst-post-list">' + postHtml + '</div></section>' : '') +

        '<section class="prod-card inst-section"><h2>Profil fotoğrafı</h2><div class="prod-row" style="align-items:center;gap:14px;margin-top:6px"><span class="prod-profile-photo big">' + instAvatar(x) + '</span>' +
          '<div><p class="prod-sub" style="margin:0 0 8px">Kurum kartlarında görünen resmî logo veya fotoğraf.</p><input type="file" id="inst-avatar-input" accept="image/jpeg,image/png,image/webp" hidden><button class="prod-btn ghost sm" type="button" data-inst-avatar-pick="1">Fotoğraf seç</button>' +
          (x.avatar_url ? ' <button class="prod-linkbtn" type="button" data-inst-avatar-remove="1" style="margin-left:8px;color:#A33A2A">Kaldır</button>' : '') +
          '</div></div><p class="prod-avatar-size-note">Kare fotoğraf · önerilen <b>512×512 px</b> · en az 200×200 · maks. 2 MB · JPG/PNG/WebP</p><p class="prod-note">Fotoğraf herkese açık görünür; belge veya kişisel bilgi yüklemeyin. Yüklemeden önce kare kırpma ekranı açılır.</p></section></div>';
    }

    async function bindInstitutionProfile() {
      document.querySelectorAll('[data-inst-back]').forEach(function (b) {
        b.onclick = function () { state.view = 'profile'; renderApp(); };
      });
      var row = state.instProfile.row;
      var input = document.getElementById('inst-avatar-input');
      document.querySelectorAll('[data-inst-avatar-pick]').forEach(function (b) {
        b.onclick = function () { if (input) input.click(); };
      });
      if (input) input.onchange = async function () {
        var file = input.files && input.files[0];
        if (!row || !file) return;
        try {
          var cropped = await openImageCrop(file, { title: 'Kurum profil fotoğrafını kırp' });
          if (!cropped) return;
          toast('Fotoğraf yükleniyor…');
          var url = await uploadProfileImage(cropped, 'institution-' + row.id);
          await api('/rest/v1/rpc/set_institution_avatar', { method: 'POST', body: JSON.stringify({ p_institution_id: row.id, p_avatar_url: url }) });
          await openInstitutionProfile(row.id);
          toast('Kurum fotoğrafı güncellendi.');
        } catch (e) {
          toast(e.message || 'Fotoğraf yüklenemedi.');
        } finally { input.value = ''; }
      };
      document.querySelectorAll('[data-inst-avatar-remove]').forEach(function (b) {
        b.onclick = async function () {
          if (!row) return;
          try {
            await api('/rest/v1/rpc/set_institution_avatar', { method: 'POST', body: JSON.stringify({ p_institution_id: row.id, p_avatar_url: null }) });
            await openInstitutionProfile(row.id);
            toast('Kurum fotoğrafı kaldırıldı.');
          } catch (e) { toast(e.message || 'Fotoğraf kaldırılamadı.'); }
        };
      });
      var contactForm = document.getElementById('inst-contact-form');
      if (contactForm) contactForm.onsubmit = async function (e) {
        e.preventDefault();
        try {
          await api('/rest/v1/rpc/institution_update_contact', { method: 'POST', body: JSON.stringify({
            p_institution_id: row.id,
            p_phone: document.getElementById('inst-contact-phone').value.trim(),
            p_email: document.getElementById('inst-contact-email').value.trim(),
            p_website: document.getElementById('inst-contact-website').value.trim(),
            p_address: document.getElementById('inst-contact-address').value.trim()
          }) });
          await openInstitutionProfile(row.id);
          toast('Kurum iletişim bilgileri kaydedildi.');
        } catch (err) { toast(err.message || 'İletişim bilgileri kaydedilemedi.'); }
      };
      var memberForm = document.getElementById('inst-member-form');
      if (memberForm) memberForm.onsubmit = async function (e) {
        e.preventDefault();
        var userNo = document.getElementById('inst-member-user-no').value.trim();
        if (!userNo) { toast('Sakin numarası gir.'); return; }
        try {
          await api('/rest/v1/rpc/institution_member_add', { method: 'POST', body: JSON.stringify({
            p_institution_id: row.id, p_user_no: userNo,
            p_role: document.getElementById('inst-member-role').value,
            p_can_publish: document.getElementById('inst-member-can-publish').checked
          }) });
          await openInstitutionProfile(row.id);
          toast('Kişi kurum ekibine eklendi.');
        } catch (err) { toast(err.message || 'Kişi ekibe eklenemedi.'); }
      };
      document.querySelectorAll('[data-inst-member-publish]').forEach(function (box) {
        box.onchange = async function () {
          try {
            await api('/rest/v1/rpc/institution_member_update', { method: 'POST', body: JSON.stringify({
              p_institution_id: row.id, p_profile_id: box.dataset.instMemberPublish,
              p_can_publish: box.checked, p_role: box.dataset.instMemberRole
            }) });
            toast(box.checked ? 'Paylaşım izni açıldı.' : 'Paylaşım izni kapatıldı.');
          } catch (err) { toast(err.message || 'Yetki güncellenemedi.'); await openInstitutionProfile(row.id); }
        };
      });
      document.querySelectorAll('[data-inst-member-message]').forEach(function (box) {
        box.onchange = async function () {
          try {
            await api('/rest/v1/rpc/institution_member_set_message', { method: 'POST', body: JSON.stringify({ p_institution_id: row.id, p_profile_id: box.dataset.instMemberMessage, p_can_message: box.checked }) });
            toast(box.checked ? 'Mesaj izni a\u00e7\u0131ld\u0131.' : 'Mesaj izni kapat\u0131ld\u0131.');
          } catch (err) { toast(err.message || 'Yetki g\u00fcncellenemedi.'); box.checked = !box.checked; }
        };
      });
      document.querySelectorAll('[data-inst-member-groups]').forEach(function (box) {
        box.onchange = async function () {
          try {
            await api('/rest/v1/rpc/institution_member_set_groups', { method: 'POST', body: JSON.stringify({ p_institution_id: row.id, p_profile_id: box.dataset.instMemberGroups, p_can_create: box.checked }) });
            toast(box.checked ? 'Grup açma izni açıldı.' : 'Grup açma izni kapatıldı.');
          } catch (err) { toast(err.message || 'Yetki güncellenemedi.'); box.checked = !box.checked; }
        };
      });
      document.querySelectorAll('[data-inst-member-remove]').forEach(function (b) {
        b.onclick = async function () {
          var sure = await siteConfirm({ title: 'Kişiyi ekipten çıkar?', text: 'Bu kişi artık kurum hesabına erişemeyecek ve kurum adına paylaşım yapamayacak.', confirmLabel: 'Çıkar', cancelLabel: 'Vazgeç', danger: true });
          if (!sure) return;
          try {
            await api('/rest/v1/rpc/institution_member_remove', { method: 'POST', body: JSON.stringify({ p_institution_id: row.id, p_profile_id: b.dataset.instMemberRemove }) });
            await openInstitutionProfile(row.id);
            toast('Kişi kurum ekibinden çıkarıldı.');
          } catch (err) { toast(err.message || 'Yetkili çıkarılamadı.'); }
        };
      });
    }

    return { openInstitutionInfo: openInstitutionInfo, openInstitutionProfile: openInstitutionProfile, renderInstitutionProfile: renderInstitutionProfile, bindInstitutionProfile: bindInstitutionProfile };
  };
})();
