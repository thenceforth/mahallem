(function () {
  'use strict';
  // business modülü. app.js içinden window.MHMods.business(ctx) ile kurulur.
  window.MHMods = window.MHMods || {};
  window.MHMods.business = function (ctx) {
    var esc = ctx.esc, toast = ctx.toast, api = ctx.api, renderApp = ctx.renderApp, contextTriggerHtml = ctx.contextTriggerHtml, bizAvatar = ctx.bizAvatar, bizStatus = ctx.bizStatus, siteDate = ctx.siteDate, state = ctx.state;
    async function loadBusinessPanel(id) {
      state.businesses.panelLoading = true;
      state.businesses.panelError = '';
      try {
        var b = await api('/rest/v1/businesses?select=id,name,kind,address_public,avatar_url,status,verified,review_note,applied_at&id=eq.' + encodeURIComponent(id));
        if (!b || !b.length) throw new Error('İşletme bulunamadı.');
        var mods = await api('/rest/v1/modules?select=id,name,description,status&order=name');
        var active = await api('/rest/v1/business_modules?select=module_id&business_id=eq.' + encodeURIComponent(id));
        var docs = await api('/rest/v1/business_documents?select=kind,status,created_at&business_id=eq.' + encodeURIComponent(id));
        var plan = null;
        try { plan = await api('/rest/v1/rpc/business_plan_summary', { method: 'POST', body: JSON.stringify({ p_business_id: id }) }); } catch (ePlan) { plan = null; }
        var activeIds = (active || []).map(function (x) { return x.module_id; });
        var products = [], promos = [];
        if (b[0].status === 'active' && activeIds.indexOf('satis') > -1) {
          try { products = await api('/rest/v1/rpc/business_products_list', { method: 'POST', body: JSON.stringify({ p_business_id: id }) }) || []; } catch (e1) { products = []; }
        }
        if (b[0].status === 'active' && activeIds.indexOf('promosyon') > -1) {
          try { promos = await api('/rest/v1/rpc/business_promos_list', { method: 'POST', body: JSON.stringify({ p_business_id: id }) }) || []; } catch (e2) { promos = []; }
        }
        state.businesses.panel = { biz: b[0], modules: mods || [], active: activeIds, docs: docs || [], products: products, promos: promos, plan: plan };
      } catch (e) {
        state.businesses.panelError = e.message || 'İşletme paneli yüklenemedi.';
        state.businesses.panel = null;
      } finally {
        state.businesses.panelLoading = false;
      }
    }

    function renderBusinessPanel() {
      var p = state.businesses.panel;
      if (state.businesses.panelLoading) return '<div class="prod-empty">İşletme paneli yükleniyor…</div>';
      if (!p) return '<section class="prod-card"><p class="prod-error">' + esc(state.businesses.panelError || 'İşletme bulunamadı.') + '</p><button class="prod-btn ghost" data-biz-back="1">Geri</button></section>';
      var biz = p.biz;
      var canManage = biz.status === 'active';
      return '<div class="prod-business-apply"><div class="prod-page-h"><button class="prod-linkbtn" data-biz-back="1">← İşletmeler</button>' + contextTriggerHtml(true, 'business-context-switcher') + '</div>' +
        '<p class="prod-eyebrow" style="margin-top:16px">İşletme paneli</p><h1 class="prod-title">' + esc(biz.name) + '</h1>' +
        '<p class="prod-sub">' + esc(biz.kind) + ' · ' + esc(bizStatus(biz)) + (biz.address_public ? ' · ' + esc(biz.address_public) : '') + '</p>' +
        (canManage ? '<section class="prod-card" style="margin-top:14px"><h2>Tek sayfa web siten</h2>' +
          '<p class="prod-sub" style="margin-top:-3px">İşletmen için mahallemiz.net üzerinde herkese açık bir vitrin oluştur. Modül kapalıysa otomatik açılır.</p>' +
          '<button class="prod-btn sm" style="margin-top:10px" data-open-site="' + biz.id + '">Site oluştur / düzenle</button></section>' : '') +
        (canManage && p.plan ? '<section class="prod-card" style="margin-top:14px"><div class="inst-section-head"><div><h2>Plan ve kullanım</h2><p class="prod-sub" style="margin-top:-3px">İşletme planı ve modül kullanımı.</p></div><span class="prod-badge">' + esc(p.plan.plan_name) + '</span></div>' +
          '<div class="biz-plan-features">' + (p.plan.features || []).map(function (f) { return '<span>✓ ' + esc(f) + '</span>'; }).join('') + '</div>' +
          '<div class="biz-plan-usage"><div><b>' + Number((p.plan.usage || {}).products || 0) + '</b><span>Ürün</span></div><div><b>' + Number((p.plan.usage || {}).promos || 0) + '</b><span>Kampanya</span></div><div><b>' + Number((p.plan.usage || {}).modules || 0) + '</b><span>Modül</span></div></div>' +
          '<p class="prod-note">Şu anda tüm modüller ücretsizdir. Ücretli plan altyapısı hazır; ödeme altyapısı açıldığında plan yükseltmesi burada görünecek.</p></section>' : '') +
        (canManage ? '<section class="prod-card" style="margin-top:14px"><h2>Profil fotoğrafı</h2>' +
          '<div class="prod-row" style="align-items:center;gap:12px;margin-top:4px"><span class="prod-profile-photo">' + bizAvatar(biz) + '</span>' +
          '<div><p class="prod-sub" style="margin:0 0 6px">İşletme kartında görünen logo veya fotoğraf.</p>' +
          '<p class="prod-avatar-size-note">Kare fotoğraf · önerilen <b>512×512 px</b> · en az 200×200 · maks. 2 MB · JPG/PNG/WebP<br>Yüklemeden önce kare kırpma ekranı açılır.</p>' +
          '<input type="file" id="biz-avatar-input" accept="image/jpeg,image/png,image/webp" hidden><button class="prod-btn ghost sm" type="button" data-biz-avatar-pick="1">Fotoğraf seç</button>' +
          (biz.avatar_url ? ' <button class="prod-linkbtn" type="button" data-biz-avatar-remove="1" style="margin-left:8px;color:#A33A2A">Kaldır</button>' : '') + '</div></div></section>' : '') +
        (biz.status === 'pending' ? '<p class="prod-note" style="padding:12px;border:1px solid var(--prod-line);border-radius:10px;background:#fff">Vergi levhası inceleniyor. Onaydan sonra modüllerini açabilirsin.</p>' : '') +
        '<section class="prod-card" style="margin-top:16px"><h2>Belge durumu</h2>' + (p.docs.length ? p.docs.map(function (d) {
          return '<div class="prod-row" style="justify-content:space-between;border-bottom:1px solid var(--prod-line);padding:8px 0"><span>Vergi levhası</span><span class="prod-badge">' + (d.status === 'approved' ? 'Onaylandı' : d.status === 'rejected' ? 'Reddedildi' : 'İnceleniyor') + '</span></div>';
        }).join('') : '<p class="prod-sub">Belge kaydı yok.</p>') +
        '<p class="prod-note">Belge herkese açık değildir; işletme sayfasında gösterilmez.</p></section>' +
        '<section class="prod-card" style="margin-top:14px"><h2>Modüller</h2>' +
        '<p class="prod-sub" style="margin-top:-3px">Tüm modüller ücretsizdir. Yalnızca açık modüller işletme panelinde görünür.</p>' +
        (canManage ? '<div class="prod-mod-list">' + p.modules.filter(function (m) { return m.status === 'active'; }).map(function (m) {
          var on = p.active.indexOf(m.id) > -1;
          return '<div class="prod-mod-row"><div><b>' + esc(m.name) + '</b><small>' + esc(m.description || '') + '</small></div>' +
            '<div class="prod-row" style="gap:6px;flex-wrap:nowrap;align-items:center">' +
            (on && m.id === 'sayfa' ? '<button class="prod-btn sm" data-edit-site="' + biz.id + '">Siteyi düzenle</button>' : '') +
            '<button class="prod-btn ' + (on ? 'ghost ' : '') + 'sm" data-mod-toggle="' + esc(m.id) + '">' + (on ? 'Kapat' : 'Ücretsiz aç') + '</button></div></div>';
        }).join('') + '</div>' : '<p class="prod-note">Başvuru onaylanınca modüller açılır.</p>') +
        '</section>' + renderBizCatalog(p) + '</div>';
    }

    function bizPrice(cents) {
      if (cents == null) return 'Fiyat için sorun';
      return (Number(cents) / 100).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' });
    }

    function renderBizCatalog(p) {
      var out = '';
      if (p.biz.status !== 'active') return out;
      if (p.active.indexOf('satis') > -1) {
        var rows = (p.products || []).map(function (x) {
          return '<div class="site-log-row"><div><b>' + esc(x.name) + '</b> · ' + esc(bizPrice(x.price_cents)) + (x.available ? '' : ' · <em>Tükendi</em>') + (x.description ? '<small>' + esc(x.description) + '</small>' : '') + '</div>' +
            '<div class="prod-row" style="gap:6px;flex-wrap:nowrap"><button class="prod-linkbtn" type="button" data-prod-toggle="' + x.id + '">' + (x.available ? 'Tükendi yap' : 'Satışa aç') + '</button><button class="prod-linkbtn site-danger-link" type="button" data-prod-delete="' + x.id + '">Sil</button></div></div>';
        }).join('') || '<p class="prod-sub">Henüz ürün yok.</p>';
        out += '<section class="prod-card" style="margin-top:14px"><h2>Ürün ve fiyat listesi</h2><p class="prod-sub" style="margin-top:-3px">Tek sayfa sitende gösterilir. Sipariş ve ödeme alınmaz; yalnızca katalog.</p>' + rows +
          '<form id="prod-form" style="margin-top:12px"><label class="prod-field"><span>Ürün / hizmet adı</span><input class="prod-input" id="prod-name" maxlength="120" required></label>' +
          '<div class="prod-row" style="gap:8px"><label class="prod-field" style="flex:1"><span>Fiyat (₺, boş = sorun)</span><input class="prod-input" id="prod-price" inputmode="decimal" maxlength="12" placeholder="125,50"></label>' +
          '<label class="prod-field" style="flex:2"><span>Açıklama</span><input class="prod-input" id="prod-desc" maxlength="500"></label></div>' +
          '<button class="prod-btn sm" type="submit">Ürünü ekle</button></form></section>';
      }
      if (p.active.indexOf('promosyon') > -1) {
        var prow = (p.promos || []).map(function (x) {
          return '<div class="site-log-row"><div><b>' + esc(x.title) + '</b>' + (x.active ? '' : ' · <em>Kapalı</em>') + '<small>' + (x.valid_until ? 'Son gün: ' + esc(siteDate(x.valid_until)) : 'Süresiz') + (x.description ? ' · ' + esc(x.description) : '') + '</small></div>' +
            '<div class="prod-row" style="gap:6px;flex-wrap:nowrap"><button class="prod-linkbtn" type="button" data-promo-toggle="' + x.id + '">' + (x.active ? 'Kapat' : 'Aç') + '</button><button class="prod-linkbtn site-danger-link" type="button" data-promo-delete="' + x.id + '">Sil</button></div></div>';
        }).join('') || '<p class="prod-sub">Henüz kampanya yok.</p>';
        out += '<section class="prod-card" style="margin-top:14px"><h2>Promosyon ve kampanyalar</h2><p class="prod-sub" style="margin-top:-3px">Süresi dolan kampanyalar sitede otomatik gizlenir.</p>' + prow +
          '<form id="promo-form" style="margin-top:12px"><label class="prod-field"><span>Kampanya başlığı</span><input class="prod-input" id="promo-title" maxlength="120" required></label>' +
          '<div class="prod-row" style="gap:8px"><label class="prod-field" style="flex:1"><span>Son gün</span><input class="prod-input" type="date" id="promo-until"></label>' +
          '<label class="prod-field" style="flex:2"><span>Açıklama</span><input class="prod-input" id="promo-desc" maxlength="500"></label></div>' +
          '<button class="prod-btn sm" type="submit">Kampanyayı ekle</button></form></section>';
      }
      if (p.active.indexOf('ilan') > -1 && p.biz.status === 'active') out += '<div id="biz-jobs-slot" data-biz="' + p.biz.id + '"></div>';
      return out;
    }

    async function bizCatalogCall(fn, body, okMsg) {
      var p = state.businesses.panel;
      try {
        await api('/rest/v1/rpc/' + fn, { method: 'POST', body: JSON.stringify(body) });
        await loadBusinessPanel(p.biz.id);
        renderApp();
        toast(okMsg);
      } catch (e) { toast(e.message || 'İşlem tamamlanamadı.'); }
    }

    function bindBizCatalog() {
      var p = state.businesses.panel;
      if (!p || !p.biz) return;
      var pf = document.getElementById('prod-form');
      if (pf) pf.onsubmit = function (e) {
        e.preventDefault();
        var raw = (document.getElementById('prod-price').value || '').trim().replace(/\./g, '').replace(',', '.');
        var price = raw === '' ? null : Number(raw);
        if (price !== null && (isNaN(price) || price < 0)) { toast('Fiyat geçersiz.'); return; }
        bizCatalogCall('business_product_save', { p_business_id: p.biz.id, p_id: null, p_name: document.getElementById('prod-name').value, p_description: document.getElementById('prod-desc').value, p_price: price, p_available: true }, 'Ürün eklendi.');
      };
      var qf = document.getElementById('promo-form');
      if (qf) qf.onsubmit = function (e) {
        e.preventDefault();
        var until = document.getElementById('promo-until').value;
        bizCatalogCall('business_promo_save', { p_business_id: p.biz.id, p_id: null, p_title: document.getElementById('promo-title').value, p_description: document.getElementById('promo-desc').value, p_valid_until: until || null, p_active: true }, 'Kampanya eklendi.');
      };
      document.querySelectorAll('[data-prod-delete]').forEach(function (b) { b.onclick = function () { bizCatalogCall('business_product_delete', { p_id: b.dataset.prodDelete }, 'Ürün silindi.'); }; });
      document.querySelectorAll('[data-promo-delete]').forEach(function (b) { b.onclick = function () { bizCatalogCall('business_promo_delete', { p_id: b.dataset.promoDelete }, 'Kampanya silindi.'); }; });
      document.querySelectorAll('[data-prod-toggle]').forEach(function (b) {
        b.onclick = function () {
          var x = (p.products || []).filter(function (r) { return r.id === b.dataset.prodToggle; })[0];
          if (!x) return;
          bizCatalogCall('business_product_save', { p_business_id: p.biz.id, p_id: x.id, p_name: x.name, p_description: x.description, p_price: x.price_cents == null ? null : x.price_cents / 100, p_available: !x.available }, 'Ürün güncellendi.');
        };
      });
      document.querySelectorAll('[data-promo-toggle]').forEach(function (b) {
        b.onclick = function () {
          var x = (p.promos || []).filter(function (r) { return r.id === b.dataset.promoToggle; })[0];
          if (!x) return;
          bizCatalogCall('business_promo_save', { p_business_id: p.biz.id, p_id: x.id, p_title: x.title, p_description: x.description, p_valid_until: x.valid_until, p_active: !x.active }, 'Kampanya güncellendi.');
        };
      });
    }

    return { loadBusinessPanel: loadBusinessPanel, renderBusinessPanel: renderBusinessPanel, bindBizCatalog: bindBizCatalog };
  };
})();
