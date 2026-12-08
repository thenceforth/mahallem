(function () {
  'use strict';
  // business modülü. app.js içinden window.MHMods.business(ctx) ile kurulur.
  window.MHMods = window.MHMods || {};
  window.MHMods.business = function (ctx) {
    var esc = ctx.esc, toast = ctx.toast, api = ctx.api, renderApp = ctx.renderApp, bizAvatar = ctx.bizAvatar, bizStatus = ctx.bizStatus, siteDate = ctx.siteDate, state = ctx.state;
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
      if (!p) return '<section class="prod-card"><p class="prod-error">' + esc(state.businesses.panelError || 'İşletme bulunamadı.') + '</p><button class="prod-btn ghost" data-biz-back="1">İşletmelere dön</button></section>';
      var biz = p.biz;
      var canManage = biz.status === 'active';
      var usage = (p.plan && p.plan.usage) || {};
      var activeMods = (p.active || []).length;
      var hero = '<header class="bz-hero"><span class="bz-logo">' + bizAvatar(biz) + '</span>' +
        '<div class="bz-hero-main"><h1>' + esc(biz.name) + '</h1>' +
        '<p>' + esc(biz.kind) + (biz.address_public ? ' · ' + esc(biz.address_public) : '') + '</p>' +
        '<div class="bz-chips"><span class="bz-chip ' + (canManage ? 'ok' : 'wait') + '">' + esc(bizStatus(biz)) + '</span>' + (p.plan ? '<span class="bz-chip">' + esc(p.plan.plan_name) + ' plan</span>' : '') + '</div></div>' +
        (canManage ? '<div class="bz-hero-act"><button class="prod-btn" data-open-site="' + biz.id + '">Site oluştur / düzenle</button><small>mahallemiz.net üzerinde herkese açık tek sayfa vitrin</small></div>' : '') + '</header>';
      var stats = canManage ? '<div class="bz-stats"><div><b>' + Number(usage.products || 0) + '</b><span>Ürün</span></div><div><b>' + Number(usage.promos || 0) + '</b><span>Kampanya</span></div><div><b>' + activeMods + '</b><span>Açık modül</span></div></div>' : '';
      var pending = biz.status === 'pending' ? '<p class="bz-alert">Vergi levhası inceleniyor. Onaydan sonra modüllerini açabilirsin.</p>' : '';
      var modules = '<section class="bz-sec"><div class="bz-sec-head"><div><h2>Modüller</h2><p>Tüm modüller ücretsizdir. Yalnızca açık modüller işletme panelinde görünür.</p></div></div>' +
        (canManage ? '<div class="bz-mods">' + p.modules.filter(function (m) { return m.status === 'active'; }).map(function (m) {
          var on = p.active.indexOf(m.id) > -1;
          return '<div class="bz-mod' + (on ? ' on' : '') + '"><div class="bz-mod-text"><b>' + esc(m.name) + '</b><small>' + esc(m.description || '') + '</small>' +
            (on && m.id === 'sayfa' ? '<button class="jb-more" type="button" data-edit-site="' + biz.id + '">Siteyi düzenle</button>' : '') + '</div>' +
            '<button type="button" class="bz-switch" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" aria-label="' + esc(m.name) + (on ? ' kapat' : ' aç') + '" data-mod-toggle="' + esc(m.id) + '"></button></div>';
        }).join('') + '</div>' : '<p class="bz-empty">Başvuru onaylanınca modüller açılır.</p>') + '</section>';
      var docs = (p.docs || []).length ? p.docs.map(function (d) {
        var st = d.status === 'approved' ? ['Onaylandı', 'ok'] : d.status === 'rejected' ? ['Reddedildi', 'bad'] : ['İnceleniyor', 'wait'];
        return '<div class="bz-doc"><span>Vergi levhası</span><span class="bz-chip ' + st[1] + '">' + st[0] + '</span></div>';
      }).join('') : '<p class="bz-empty">Belge kaydı yok.</p>';
      var account = '<section class="bz-sec"><div class="bz-sec-head"><div><h2>Hesap ve belgeler</h2><p>İşletme kartında görünen bilgiler ve doğrulama durumu.</p></div></div>' +
        '<div class="bz-account">' +
        (canManage ? '<div class="bz-acc-col"><h3>Logo veya fotoğraf</h3><div class="bz-photo"><span class="bz-logo sm">' + bizAvatar(biz) + '</span><div>' +
          '<p>Kare fotoğraf · önerilen <b>512×512 px</b> · en az 200×200 · en çok 2 MB · JPG, PNG veya WebP. Yüklemeden önce kare kırpma ekranı açılır.</p>' +
          '<input type="file" id="biz-avatar-input" accept="image/jpeg,image/png,image/webp" hidden><div class="bz-photo-act"><button class="prod-btn ghost sm" type="button" data-biz-avatar-pick="1">Fotoğraf seç</button>' +
          (biz.avatar_url ? '<button class="jb-flag jp-del" type="button" data-biz-avatar-remove="1" style="margin-left:0">Kaldır</button>' : '') + '</div></div></div></div>' : '') +
        '<div class="bz-acc-col"><h3>Belge durumu</h3>' + docs + '<p class="bz-fine">Belge herkese açık değildir; işletme sayfasında gösterilmez.</p></div></div>' +
        (canManage && p.plan ? '<div class="bz-plan"><div class="bz-plan-feat">' + (p.plan.features || []).map(function (f) { return '<span>' + esc(f) + '</span>'; }).join('') + '</div><p class="bz-fine">Şu anda tüm modüller ücretsizdir. Ücretli plan altyapısı hazır; ödeme açıldığında plan yükseltmesi burada görünecek.</p></div>' : '') + '</section>';
      return '<div class="prod-business-apply bz"><div class="prod-page-h"><button type="button" class="prod-back" data-nav-back="1" data-biz-back="1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Geri</span></button></div>' +
        hero + stats + pending + renderBizCatalog(p) + modules + account + '</div>';
    }

    function bizPrice(cents) {
      if (cents == null) return 'Fiyat için sorun';
      return (Number(cents) / 100).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' });
    }

    function renderBizCatalog(p) {
      var out = '';
      if (p.biz.status !== 'active') return out;
      if (p.active.indexOf('ekip') > -1 && p.biz.status === 'active') out += '<div id="bizops-slot" class="bz-sec bo" data-biz="' + p.biz.id + '" data-mode="manager"></div>';
      if (p.active.indexOf('satis') > -1) {
        var list = p.products || [];
        var rows = list.length ? '<div class="bz-rows">' + list.map(function (x) {
          return '<div class="bz-row' + (x.available ? '' : ' off') + '"><div class="bz-row-main"><b>' + esc(x.name) + '</b>' + (x.description ? '<small>' + esc(x.description) + '</small>' : '') + '</div>' +
            '<span class="bz-price">' + esc(bizPrice(x.price_cents)) + '</span>' + (x.available ? '' : '<span class="bz-chip wait">Tükendi</span>') +
            '<div class="bz-row-act"><button class="jb-flag" type="button" data-prod-toggle="' + x.id + '">' + (x.available ? 'Tükendi yap' : 'Satışa aç') + '</button><button class="jb-flag jp-del" type="button" data-prod-delete="' + x.id + '">Sil</button></div></div>';
        }).join('') + '</div>' : '<p class="bz-empty">Henüz ürün yok. Aşağıdan ilk ürününü ekle.</p>';
        out += '<section class="bz-sec"><div class="bz-sec-head"><div><h2>Ürün ve fiyat listesi</h2><p>Tek sayfa sitende gösterilir. Sipariş ve ödeme alınmaz; yalnızca katalog.</p></div><span class="bz-count">' + list.length + '</span></div>' + rows +
          '<form id="prod-form" class="bz-form"><h3>Yeni ürün ekle</h3><label class="prod-field"><span>Ürün / hizmet adı</span><input class="prod-input" id="prod-name" maxlength="120" required></label>' +
          '<div class="bz-grid"><label class="prod-field"><span>Fiyat (₺) <small>boş bırakırsan “fiyat için sorun” yazar</small></span><input class="prod-input" id="prod-price" inputmode="decimal" maxlength="12" placeholder="125,50"></label>' +
          '<label class="prod-field"><span>Açıklama <small>isteğe bağlı</small></span><input class="prod-input" id="prod-desc" maxlength="500"></label></div>' +
          '<div><button class="prod-btn sm" type="submit">Ürünü ekle</button></div></form></section>';
      }
      if (p.active.indexOf('promosyon') > -1) {
        var plist = p.promos || [];
        var prow = plist.length ? '<div class="bz-rows">' + plist.map(function (x) {
          return '<div class="bz-row' + (x.active ? '' : ' off') + '"><div class="bz-row-main"><b>' + esc(x.title) + '</b><small>' + (x.valid_until ? 'Son gün: ' + esc(siteDate(x.valid_until)) : 'Süresiz') + (x.description ? ' · ' + esc(x.description) : '') + '</small></div>' +
            (x.active ? '<span class="bz-chip ok">Yayında</span>' : '<span class="bz-chip wait">Kapalı</span>') +
            '<div class="bz-row-act"><button class="jb-flag" type="button" data-promo-toggle="' + x.id + '">' + (x.active ? 'Kapat' : 'Aç') + '</button><button class="jb-flag jp-del" type="button" data-promo-delete="' + x.id + '">Sil</button></div></div>';
        }).join('') + '</div>' : '<p class="bz-empty">Henüz kampanya yok. Aşağıdan ilk kampanyanı ekle.</p>';
        out += '<section class="bz-sec"><div class="bz-sec-head"><div><h2>Promosyon ve kampanyalar</h2><p>Süresi dolan kampanyalar sitede otomatik gizlenir.</p></div><span class="bz-count">' + plist.length + '</span></div>' + prow +
          '<form id="promo-form" class="bz-form"><h3>Yeni kampanya ekle</h3><label class="prod-field"><span>Kampanya başlığı</span><input class="prod-input" id="promo-title" maxlength="120" required></label>' +
          '<div class="bz-grid"><label class="prod-field"><span>Son gün <small>isteğe bağlı</small></span><input class="prod-input" type="date" id="promo-until"></label>' +
          '<label class="prod-field"><span>Açıklama <small>isteğe bağlı</small></span><input class="prod-input" id="promo-desc" maxlength="500"></label></div>' +
          '<div><button class="prod-btn sm" type="submit">Kampanyayı ekle</button></div></form></section>';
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
