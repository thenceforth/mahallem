(function () {
  'use strict';
  // bizsite modülü. app.js içinden window.MHMods.bizsite(ctx) ile kurulur.
  window.MHMods = window.MHMods || {};
  window.MHMods.bizsite = function (ctx) {
    var esc = ctx.esc, toast = ctx.toast, api = ctx.api, renderApp = ctx.renderApp, CFG = ctx.CFG, state = ctx.state, loadBusinessPanel = ctx.loadBusinessPanel;
    function slugify(text) {
      return String(text || '').toLowerCase()
        .replace(/ı/g, 'i').replace(/İ/g, 'i')
        .replace(/ş/g, 's').replace(/Ş/g, 's')
        .replace(/ğ/g, 'g').replace(/Ğ/g, 'g')
        .replace(/ü/g, 'u').replace(/Ü/g, 'u')
        .replace(/ö/g, 'o').replace(/Ö/g, 'o')
        .replace(/ç/g, 'c').replace(/Ç/g, 'c')
        .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
    }

    async function openWebsiteEditorForBusiness(id) {
      try {
        var p = state.businesses.panel;
        if (!p || !p.active || p.active.indexOf('sayfa') < 0) {
          await api('/rest/v1/business_modules', {
            method: 'POST',
            headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
            body: JSON.stringify({ business_id: id, module_id: 'sayfa' })
          });
          await loadBusinessPanel(id);
        }
        await openBusinessSiteEditor(id);
      } catch (e) {
        toast(e.message || 'Web sitesi açılamadı.');
      }
    }

    async function openBusinessSiteEditor(id) {
      state.businesses.siteLoading = true;
      state.businesses.siteError = '';
      state.view = 'businessSite';
      renderApp();
      try {
        var results = await Promise.all([
          api('/rest/v1/business_sites?select=slug,headline,description,services,address,hours,phone,whatsapp,cover_url,gallery,published&business_id=eq.' + encodeURIComponent(id)),
          api('/rest/v1/rpc/business_appointment_manage_list', { method: 'POST', body: JSON.stringify({ p_business_id: id }) }).catch(function () { return []; })
        ]);
        var rows = results[0];
        state.businesses.site = rows && rows[0] ? rows[0] : null;
        state.businesses.appointments = results[1] || [];
      } catch (e) {
        state.businesses.siteError = e.message || 'Site bilgisi yüklenemedi.';
        state.businesses.site = null;
      } finally {
        state.businesses.siteLoading = false;
        renderApp();
      }
    }

    async function uploadSiteImage(file) {
      var allowed = ['image/jpeg', 'image/png', 'image/webp'];
      if (!file || allowed.indexOf(file.type) < 0) throw new Error('Sadece JPG, PNG veya WebP yükleyebilirsin.');
      if (file.size > 5 * 1024 * 1024) throw new Error('Fotoğraf en fazla 5 MB olabilir.');
      var ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      var rand = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
      var path = state.session.user_id + '/' + rand + '.' + ext;
      var encodedPath = path.split('/').map(encodeURIComponent).join('/');
      var res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/storage/v1/object/business-site-media/' + encodedPath, {
        method: 'POST',
        headers: {
          apikey: CFG.supabaseKey,
          Authorization: 'Bearer ' + state.session.access_token,
          'Content-Type': file.type
        },
        body: file
      });
      var data = await res.json().catch(function () { return null; });
      if (!res.ok) throw new Error((data && (data.message || data.error)) || 'Fotoğraf yüklenemedi.');
      return CFG.supabaseUrl.replace(/\/$/, '') + '/storage/v1/object/public/business-site-media/' + encodedPath;
    }

    function siteGalleryHtml(urls) {
      if (!urls || !urls.length) return '<div class="site-gallery-empty">Henüz fotoğraf yok.</div>';
      return urls.map(function (url, i) {
        return '<div class="site-gallery-thumb"><img src="' + esc(url) + '" alt=""><button type="button" class="site-gallery-remove" data-remove-gallery="' + i + '" aria-label="Fotoğrafı kaldır">×</button></div>';
      }).join('');
    }

    function sitePreviewGalleryHtml(urls) {
      if (!urls || !urls.length) return '';
      return '<div class="site-preview-gallery">' + urls.slice(0, 6).map(function (url) {
        return '<img src="' + esc(url) + '" alt="">';
      }).join('') + '</div>';
    }

    function qrSvgForUrl(url) {
      try {
        if (!window.qrcode) return '';
        var qr = qrcode(0, 'M');
        qr.addData(url);
        qr.make();
        return qr.createSvgTag({ cellSize: 4, margin: 4 });
      } catch (e) { return ''; }
    }

    function renderBusinessSiteEditor() {
      var p = state.businesses.panel;
      var biz = p && p.biz ? p.biz : null;
      if (state.businesses.siteLoading) return '<div class="prod-card"><div class="prod-empty">Site yükleniyor…</div></div>';
      if (!biz) return '<div class="prod-card"><p class="prod-error">İşletme bulunamadı.</p><button class="prod-btn ghost" data-site-back="1">İşletme paneline dön</button></div>';
      var s = state.businesses.site || {};
      var slug = s.slug || slugify(biz.name);
      var headline = s.headline || biz.name;
      var gallery = Array.isArray(s.gallery) ? s.gallery : [];
      var cover = s.cover_url || '';
      var publicUrl = slug ? ('https://' + slug + '.mahallemiz.net/') : '';
      return '<div class="prod-site-editor"><button type="button" class="prod-back" data-nav-back="1" data-site-back="1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Geri</span></button>' +
        '<div class="site-editor-head"><div><p class="prod-eyebrow" style="margin-top:16px">Tek sayfa web sitesi</p><h1 class="prod-title">' + esc(biz.name) + '</h1>' +
        '<p class="prod-sub">Bilgileri yazdıkça sağdaki canlı önizleme güncellenir. Fotoğraf ekleyebilir, kapak seçebilirsin.</p></div>' +
        (publicUrl ? '<a class="prod-btn ghost sm" href="' + esc(publicUrl) + '" target="_blank" rel="noopener">Siteyi aç</a>' : '') + '</div>' +
        (state.businesses.siteError ? '<p class="prod-error" style="margin-top:12px">' + esc(state.businesses.siteError) + '</p>' : '') +
        '<div class="site-editor-grid"><form id="business-site-form" class="site-editor-form">' +
          '<section class="prod-card"><h2>Temel bilgiler</h2>' +
            '<label class="prod-field"><span>Site adresi <small>adresin.mahallemiz.net</small></span><input class="prod-input" id="site-slug" maxlength="80" required value="' + esc(slug) + '" placeholder="ornek-isletme"></label>' +
            '<label class="prod-field"><span>Vitrin başlığı</span><input class="prod-input" id="site-headline" maxlength="120" required value="' + esc(headline) + '" placeholder="Örn. Mahallenin en taze fırını"></label>' +
            '<label class="prod-field"><span>Hakkında</span><textarea class="prod-textarea" id="site-description" maxlength="2000" rows="3" placeholder="İşletmeni ve hizmetlerini anlat…">' + esc(s.description || '') + '</textarea></label>' +
            '<label class="prod-field"><span>Hizmetler <small>virgül veya satırla ayır</small></span><textarea class="prod-textarea" id="site-services" maxlength="1000" rows="3" placeholder="Taze ekmek, Kahvaltı, Pastane">' + esc(s.services || '') + '</textarea></label>' +
          '</section>' +
          '<section class="prod-card"><h2>Fotoğraflar</h2>' +
            '<div class="site-media-block"><div class="site-media-copy"><b>Kapak fotoğrafı</b><small>Sayfanın en üstünde görünür. Yatay fotoğraf daha iyi durur.</small></div>' +
              '<div class="site-cover-editor"><div id="site-cover-preview">' + (cover ? '<img src="' + esc(cover) + '" alt="">' : '<div class="site-gallery-empty">Kapak fotoğrafı seçilmedi.</div>') + '</div>' +
                '<input type="file" id="site-cover-input" accept="image/jpeg,image/png,image/webp" hidden><input type="hidden" id="site-cover-url" value="' + esc(cover) + '"></div>' +
              '<button type="button" class="prod-btn ghost sm" data-cover-pick="1">Kapak fotoğrafı seç</button></div>' +
            '<div class="site-media-block"><div class="site-media-copy"><b>Galeri</b><small>En fazla 12 fotoğraf. İlk fotoğraflar önizlemede görünür.</small></div>' +
              '<input type="file" id="site-gallery-input" accept="image/jpeg,image/png,image/webp" multiple hidden><input type="hidden" id="site-gallery-urls" value="' + esc(JSON.stringify(gallery)) + '">' +
              '<div class="site-gallery-editor" id="site-gallery-preview">' + siteGalleryHtml(gallery) + '</div>' +
              '<button type="button" class="prod-btn ghost sm" data-gallery-pick="1" style="margin-top:8px">+ Fotoğraf ekle</button></div>' +
          '</section>' +
          '<section class="prod-card"><h2>İletişim</h2>' +
            '<label class="prod-field"><span>Açık adres <small>herkese açık</small></span><input class="prod-input" id="site-address" maxlength="160" value="' + esc(s.address || biz.address_public || '') + '"></label>' +
            '<div class="prod-row" style="gap:8px;align-items:flex-start"><label class="prod-field" style="flex:1"><span>Çalışma saatleri</span><input class="prod-input" id="site-hours" maxlength="160" value="' + esc(s.hours || '') + '" placeholder="Örn. Her gün 08:00–20:00"></label>' +
            '<label class="prod-field" style="flex:1"><span>Telefon <small>isteğe bağlı</small></span><input class="prod-input" id="site-phone" maxlength="30" value="' + esc(s.phone || '') + '" placeholder="05xx xxx xx xx"></label></div>' +
            '<label class="prod-field"><span>WhatsApp <small>isteğe bağlı</small></span><input class="prod-input" id="site-whatsapp" maxlength="30" value="' + esc(s.whatsapp || '') + '" placeholder="05xx xxx xx xx"></label>' +
            '<label class="prod-consent"><input type="checkbox" id="site-published"' + (s.published ? ' checked' : '') + '><span>Siteyi yayında tut</span></label>' +
            '<div class="prod-row" style="margin-top:12px"><button class="prod-btn" type="submit">Kaydet</button><button class="prod-btn ghost" type="button" data-site-back="1">Vazgeç</button></div>' +
            '<p class="prod-note">Fotoğraflar yalnızca işletme sahibi tarafından yüklenebilir. Yayınlanan sayfa herkes tarafından görülebilir.</p>' +
          '</section>' +
          '<section class="prod-card site-share-card"><h2>Kısa link ve QR</h2><p class="prod-sub" style="margin-top:-3px">Müşterilerin telefonuyla okutabileceği karekod; vitrin adresin değiştikçe güncellenir.</p>' +
            '<div class="site-share-link"><code id="site-share-url">' + esc(publicUrl || 'Site adresi kaydedilince oluşur') + '</code><button class="prod-btn ghost sm" type="button" id="site-share-copy">Kopyala</button></div>' +
            '<div class="site-qr-box" id="site-qr-box">' + (publicUrl ? qrSvgForUrl(publicUrl) : '') + '</div>' +
            '<div class="prod-row" style="margin-top:8px"><button class="prod-btn sm" type="button" id="site-qr-download">QR kodunu indir</button></div>' +
          '</section>' +
        '</form>' +
        (function () {
          var appts = state.businesses.appointments || [];
          var rows = appts.map(function (a) {
            var booked = a.status === 'booked';
            var closed = a.status === 'closed';
            var dt = new Date(a.slot_start);
            return '<div class="site-appt-row' + (booked ? ' booked' : '') + '"><div><b>' + dt.toLocaleString('tr-TR', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' }) + '–' + new Date(a.slot_end).toLocaleTimeString('tr-TR', { hour:'2-digit', minute:'2-digit' }) + '</b><small>' + (booked ? 'Dolu · ' + esc(a.customer_name || 'Müşteri') + (a.customer_phone ? ' · ' + esc(a.customer_phone) : '') : closed ? 'Kapalı' : 'Müsait') + (a.booking_note ? ' · ' + esc(a.booking_note) : '') + '</small></div>' + (booked || !closed ? '<button class="prod-linkbtn" type="button" data-appt-cancel="' + a.id + '">' + (booked ? 'İptal et' : 'Kapat') + '</button>' : '') + '</div>';
          }).join('');
          return '<section class="prod-card site-appointment-card"><div class="inst-section-head"><div><h2>Randevu saatleri</h2><p class="prod-sub" style="margin-top:-3px">Müşterilerin randevu alabileceği saatleri aç. Dolu saatlerde müşteri adı ve telefonu görünür.</p></div><a class="prod-btn ghost sm" href="/randevu?isletme=' + encodeURIComponent(biz.id) + '" target="_blank" rel="noopener">Randevu sayfası</a></div>' +
            '<div class="site-appt-list">' + (rows || '<p class="prod-note">Henüz açılmış randevu saati yok.</p>') + '</div>' +
            '<form id="site-appt-form" class="site-appt-form"><div class="prod-row" style="align-items:flex-start"><label class="prod-field site-f1"><span>Tarih</span><input class="prod-input" type="date" id="site-appt-date" required></label><label class="prod-field site-f1"><span>Başlangıç</span><input class="prod-input" type="time" id="site-appt-start" value="10:00" required></label><label class="prod-field site-f1"><span>Bitiş</span><input class="prod-input" type="time" id="site-appt-end" value="12:00" required></label></div><div class="prod-row" style="align-items:flex-start"><label class="prod-field site-f1"><span>Görüşme süresi</span><select class="prod-select" id="site-appt-interval"><option value="15">15 dk</option><option value="20" selected>20 dk</option><option value="30">30 dk</option><option value="45">45 dk</option><option value="60">60 dk</option></select></label><label class="prod-field site-f1"><span>Not</span><input class="prod-input" id="site-appt-note" maxlength="160" placeholder="Örn. Kısa danışma"></label></div><button class="prod-btn sm" type="submit">Saatleri aç</button></form></section>';
        })() +
        '<aside class="site-live-preview"><div class="site-preview-label">Canlı önizleme</div>' +
          '<div class="site-preview-card"><div class="site-preview-cover" id="preview-cover">' + (cover ? '<img src="' + esc(cover) + '" alt="">' : '<div class="site-preview-cover-empty">Kapak fotoğrafı</div>') + '</div>' +
            '<div class="site-preview-in"><span class="site-preview-kind">' + esc(biz.kind) + '</span>' +
              '<h1 id="preview-headline">' + esc(headline) + '</h1><p class="site-preview-desc" id="preview-description">' + esc(s.description || 'İşletme açıklaması burada görünecek.') + '</p>' +
              '<div class="site-preview-meta" id="preview-meta"></div>' +
              '<div class="site-preview-services" id="preview-services"></div>' +
              '<div id="preview-gallery">' + sitePreviewGalleryHtml(gallery) + '</div>' +
            '</div></div></aside>' +
        '</div></div>';
    }

    async function saveBusinessSite() {
      var p = state.businesses.panel;
      if (!p || !p.biz) return;
      var slug = slugify(document.getElementById('site-slug').value);
      var headline = document.getElementById('site-headline').value.trim();
      var gallery = [];
      try { gallery = JSON.parse(document.getElementById('site-gallery-urls').value || '[]'); } catch (e) { gallery = []; }
      var btn = document.querySelector('#business-site-form button[type="submit"]');
      if (!slug || slug.length < 3) { toast('Site adresi en az 3 karakter olmalı.'); return; }
      if (!headline) { toast('Vitrin başlığı gerekli.'); return; }
      btn.disabled = true; btn.textContent = 'Kaydediliyor…';
      state.businesses.siteError = '';
      try {
        await api('/rest/v1/rpc/save_business_site', {
          method: 'POST',
          body: JSON.stringify({
            p_business_id: p.biz.id,
            p_slug: slug,
            p_headline: headline,
            p_description: document.getElementById('site-description').value.trim(),
            p_services: document.getElementById('site-services').value.trim(),
            p_address: document.getElementById('site-address').value.trim(),
            p_hours: document.getElementById('site-hours').value.trim(),
            p_phone: document.getElementById('site-phone').value.trim(),
            p_whatsapp: document.getElementById('site-whatsapp').value.trim(),
            p_published: document.getElementById('site-published').checked,
            p_cover_url: document.getElementById('site-cover-url').value,
            p_gallery: gallery
          })
        });
        await openBusinessSiteEditor(p.biz.id);
        toast('Web siten kaydedildi.');
      } catch (e) {
        state.businesses.siteError = e.message || 'Site kaydedilemedi.';
        btn.disabled = false; btn.textContent = 'Kaydet';
        renderApp();
      }
    }

    function bindBusinessSiteEditor() {
      document.querySelectorAll('[data-site-back]').forEach(function (b) {
        b.onclick = function () { state.view = 'businessPanel'; renderApp(); };
      });
      var form = document.getElementById('business-site-form');
      if (!form) return;
      var coverInput = document.getElementById('site-cover-input');
      var coverUrl = document.getElementById('site-cover-url');
      var galleryInput = document.getElementById('site-gallery-input');
      var galleryUrls = document.getElementById('site-gallery-urls');
      var galleryPreview = document.getElementById('site-gallery-preview');
      var coverPreview = document.getElementById('site-cover-preview');
      function currentGallery() {
        try { var v = JSON.parse(galleryUrls.value || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
      }
      function setGallery(list) {
        galleryUrls.value = JSON.stringify(list);
        galleryPreview.innerHTML = siteGalleryHtml(list);
        bindRemoveGallery();
        updatePreview();
      }
      function bindRemoveGallery() {
        galleryPreview.querySelectorAll('[data-remove-gallery]').forEach(function (b) {
          b.onclick = function () {
            var list = currentGallery();
            list.splice(Number(b.dataset.removeGallery), 1);
            setGallery(list);
          };
        });
      }
      function updatePreview() {
        var h = document.getElementById('site-headline').value.trim();
        var d = document.getElementById('site-description').value.trim();
        var svc = document.getElementById('site-services').value.split(/[\n,]+/).map(function (x) { return x.trim(); }).filter(Boolean);
        var addr = document.getElementById('site-address').value.trim();
        var hrs = document.getElementById('site-hours').value.trim();
        document.getElementById('preview-headline').textContent = h || 'Vitrin başlığı';
        document.getElementById('preview-description').textContent = d || 'İşletme açıklaması burada görünecek.';
        var meta = [];
        if (addr) meta.push('📍 ' + addr);
        if (hrs) meta.push('🕘 ' + hrs);
        document.getElementById('preview-meta').innerHTML = meta.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('');
        document.getElementById('preview-services').innerHTML = svc.slice(0, 4).map(function (x) { return '<span>✓ ' + esc(x) + '</span>'; }).join('');
        var cover = coverUrl.value;
        document.getElementById('preview-cover').innerHTML = cover ? '<img src="' + esc(cover) + '" alt="">' : '<div class="site-preview-cover-empty">Kapak fotoğrafı</div>';
        document.getElementById('preview-gallery').innerHTML = sitePreviewGalleryHtml(currentGallery());
      }
      ['site-headline', 'site-description', 'site-services', 'site-address', 'site-hours'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.addEventListener('input', updatePreview);
      });
      document.querySelectorAll('[data-cover-pick]').forEach(function (b) {
        b.onclick = function () { coverInput.click(); };
      });
      coverInput.onchange = async function () {
        var file = coverInput.files && coverInput.files[0];
        if (!file) return;
        try {
          toast('Kapak fotoğrafı yükleniyor…');
          coverUrl.value = await uploadSiteImage(file);
          coverPreview.innerHTML = '<img src="' + esc(coverUrl.value) + '" alt="">';
          updatePreview();
          toast('Kapak fotoğrafı eklendi.');
        } catch (e) {
          toast(e.message || 'Fotoğraf yüklenemedi.');
        } finally {
          coverInput.value = '';
        }
      };
      document.querySelectorAll('[data-gallery-pick]').forEach(function (b) {
        b.onclick = function () { galleryInput.click(); };
      });
      galleryInput.onchange = async function () {
        var files = Array.prototype.slice.call(galleryInput.files || []);
        if (!files.length) return;
        var list = currentGallery();
        try {
          for (var i = 0; i < files.length && list.length < 12; i++) {
            toast('Fotoğraf yükleniyor…');
            list.push(await uploadSiteImage(files[i]));
            setGallery(list);
          }
          toast('Fotoğraflar eklendi.');
        } catch (e) {
          toast(e.message || 'Fotoğraf yüklenemedi.');
        } finally {
          galleryInput.value = '';
        }
      };
      bindRemoveGallery();
      updatePreview();
      function currentSiteUrl() {
        var el = document.getElementById('site-slug');
        var slug = el ? slugify(el.value) : '';
        return slug ? 'https://' + slug + '.mahallemiz.net/' : '';
      }
      function updateQr() {
        var url = currentSiteUrl();
        var urlBox = document.getElementById('site-share-url');
        var qrBox = document.getElementById('site-qr-box');
        if (urlBox) urlBox.textContent = url || 'Site adresi kaydedilince oluşur';
        if (qrBox) qrBox.innerHTML = url ? qrSvgForUrl(url) : '';
      }
      var slugInput = document.getElementById('site-slug');
      if (slugInput) slugInput.addEventListener('input', updateQr);
      var copyBtn = document.getElementById('site-share-copy');
      if (copyBtn) copyBtn.onclick = async function () {
        try { await navigator.clipboard.writeText(currentSiteUrl()); toast('Site adresi kopyalandı.'); }
        catch (e) { toast(currentSiteUrl() || 'Adres henüz yok.'); }
      };
      var qrDownload = document.getElementById('site-qr-download');
      if (qrDownload) qrDownload.onclick = function () {
        var url = currentSiteUrl(); var svg = qrSvgForUrl(url); if (!svg) return;
        var a = document.createElement('a');
        a.href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        a.download = 'mahallemiz-isletme-qr.svg'; a.click();
      };
      var apptForm = document.getElementById('site-appt-form');
      if (apptForm) apptForm.onsubmit = async function (e) {
        e.preventDefault();
        var date = document.getElementById('site-appt-date');
        var start = document.getElementById('site-appt-start');
        var end = document.getElementById('site-appt-end');
        var interval = document.getElementById('site-appt-interval');
        var note = document.getElementById('site-appt-note');
        try {
          var count = await api('/rest/v1/rpc/business_appointment_create_slots', { method: 'POST', body: JSON.stringify({ p_business_id: biz.id, p_date: date.value, p_start: start.value, p_end: end.value, p_interval: Number(interval.value), p_note: note ? note.value : '' }) });
          toast(count + ' randevu saati açıldı.'); await openBusinessSiteEditor(biz.id);
        } catch (err) { toast(err.message || 'Saatler açılamadı.'); }
      };
      document.querySelectorAll('[data-appt-cancel]').forEach(function (b) {
        b.onclick = async function () {
          try { await api('/rest/v1/rpc/business_appointment_cancel', { method: 'POST', body: JSON.stringify({ p_slot_id: b.dataset.apptCancel }) }); await openBusinessSiteEditor(biz.id); }
          catch (err) { toast(err.message || 'Randevu güncellenemedi.'); }
        };
      });
      form.onsubmit = function (e) { e.preventDefault(); saveBusinessSite(); };
    }

    return { openWebsiteEditorForBusiness: openWebsiteEditorForBusiness, openBusinessSiteEditor: openBusinessSiteEditor, renderBusinessSiteEditor: renderBusinessSiteEditor, bindBusinessSiteEditor: bindBusinessSiteEditor };
  };
})();
