(function () {
  'use strict';
  // bizlist modülü. app.js içinden window.MHMods.bizlist(ctx) ile kurulur.
  window.MHMods = window.MHMods || {};
  window.MHMods.bizlist = function (ctx) {
    var api = ctx.api, activeInstitutionAccount = ctx.activeInstitutionAccount, currentBusinessAccount = ctx.currentBusinessAccount, state = ctx.state;
    var PHARM_API = 'https://eczaneadresi.com/api/public/v1';
    function trSlug(v) {
      return String(v || '').toLocaleLowerCase('tr-TR').replace(/ı/g,'i').replace(/ş/g,'s').replace(/ç/g,'c').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/â/g,'a').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
    }
    function pharmCache(key, maxAge) {
      try { var x = JSON.parse(localStorage.getItem(key) || 'null'); if (x && x.at && Date.now() - x.at < maxAge) return x.data; } catch (e) {}
      return null;
    }
    function setPharmCache(key, data) { try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), data: data })); } catch (e) {} }
    async function activeHoodRegion() {
      var hood = state.feed.guestMode && state.profile.guest_hood_id ? { il: state.profile.guest_hood_il, ilce: state.profile.guest_hood_ilce, name: state.profile.guest_hood_name } : (state.feed.hoodIl && state.feed.hoodIlce ? { il: state.feed.hoodIl, ilce: state.feed.hoodIlce, name: state.feed.hoodName } : null);
      if (hood) return hood;
      try {
        var rows = await api('/rest/v1/hoods?select=il,ilce,name&id=eq.' + encodeURIComponent(state.profile.active_hood_id));
        if (rows && rows[0]) return rows[0];
      } catch (e) {}
      return { il: '', ilce: '', name: state.profile.active_hood_name || '' };
    }
    async function loadDutyPharmacies(force) {
      state.businesses.pharmacyMode = 'duty';
      state.businesses.pharmacies = { loading: true, error: '', rows: [], meta: null, nearby: false };
      try {
        var region = await activeHoodRegion();
        var city = trSlug(region.il), district = trSlug(region.ilce);
        if (!city) throw new Error('Mahalle bölgesi bulunamadı.');
        var key = 'mh.pharm.duty.' + city + '.' + district;
        var cached = force ? null : pharmCache(key, 15 * 60 * 1000);
        var data = cached;
        if (!data) {
          var res = await fetch(PHARM_API + '/duty-pharmacies?city=' + encodeURIComponent(city) + (district ? '&district=' + encodeURIComponent(district) : '') + '&limit=50', { headers: { Accept: 'application/json' } });
          if (!res.ok) throw new Error('Nöbet listesi alınamadı (' + res.status + ').');
          data = await res.json(); setPharmCache(key, data);
        }
        state.businesses.pharmacies = { loading: false, error: '', rows: data.pharmacies || [], meta: data, nearby: false };
      } catch (e) {
        state.businesses.pharmacies = { loading: false, error: e.message || 'Nöbet listesi alınamadı.', rows: [], meta: null, nearby: false };
      }
    }
    async function loadNearbyPharmacies() {
      state.businesses.pharmacyMode = 'nearby';
      state.businesses.pharmacies = { loading: true, error: '', rows: [], meta: null, nearby: true };
      if (!navigator.geolocation) { state.businesses.pharmacies = { loading: false, error: 'Bu tarayıcı konum desteği vermiyor.', rows: [], meta: null, nearby: true }; return; }
      try {
        var pos = await new Promise(function (resolve, reject) { navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 12000, maximumAge: 5 * 60 * 1000 }); });
        var lat = pos.coords.latitude, lng = pos.coords.longitude;
        var key = 'mh.pharm.near.' + lat.toFixed(3) + '.' + lng.toFixed(3);
        var data = pharmCache(key, 10 * 60 * 1000);
        if (!data) {
          var res = await fetch(PHARM_API + '/nearest-pharmacies?lat=' + encodeURIComponent(lat) + '&lng=' + encodeURIComponent(lng) + '&limit=20', { headers: { Accept: 'application/json' } });
          if (!res.ok) throw new Error('Yakın eczane listesi alınamadı (' + res.status + ').');
          data = await res.json(); setPharmCache(key, data);
        }
        state.businesses.pharmacies = { loading: false, error: '', rows: data.pharmacies || [], meta: data, nearby: true, coords: { lat: lat, lng: lng } };
      } catch (e) {
        var msg = e && e.code === 1 ? 'Konum izni verilmedi. Dilersen ilçendeki nöbetçi eczanelere dönebilirsin.' : (e.message || 'Konum alınamadı.');
        state.businesses.pharmacies = { loading: false, error: msg, rows: [], meta: null, nearby: true };
      }
    }
    async function loadBusinesses() {
      state.businesses.loading = true;
      state.businesses.error = '';
      try {
        var hood = state.feed.guestMode && state.profile.guest_hood_id ? state.profile.guest_hood_id : state.profile.active_hood_id;
        var uid = state.session.user_id;
        state.businesses.rows = await api('/rest/v1/businesses?select=id,name,kind,address_public,avatar_url,verified&hood_id=eq.' + encodeURIComponent(hood) + '&status=eq.active&order=name');
        var rowList = state.businesses.rows || [];
        if (rowList.length) {
          try {
            var ids = rowList.map(function (x) { return x.id; }).join(',');
            var sites = await api('/rest/v1/business_sites?select=business_id,slug&published=eq.true&business_id=in.(' + encodeURIComponent(ids) + ')');
            var siteMap = {};
            (sites || []).forEach(function (x) { siteMap[x.business_id] = x.slug; });
            rowList.forEach(function (x) { x.site_slug = siteMap[x.id] || ''; });
          } catch (e) {}
        }
        try {
          var own = await api('/rest/v1/business_members?select=business_id,role,status,business:businesses(id,name,kind,address_public,avatar_url,status,verified,review_note,applied_at)&profile_id=eq.' + encodeURIComponent(uid) + '&status=eq.active&order=created_at.desc');
          var ownedRows = state.feed.guestMode ? [] : (own || []);
          var activeInst = activeInstitutionAccount();
          var activeBiz = currentBusinessAccount();
          if (activeInst) ownedRows = [];
          else if (activeBiz) ownedRows = ownedRows.filter(function (x) { return x.business && x.business.id === activeBiz.id; });
          state.businesses.owned = ownedRows;
        } catch (e) {
          state.businesses.owned = [];
          state.businesses.error = e.message;
        }
        await loadDutyPharmacies();
      } catch (e) {
        state.businesses.error = e.message || 'İşletmeler yüklenemedi.';
      } finally {
        state.businesses.loading = false;
      }
    }

    return { loadBusinesses: loadBusinesses, loadDutyPharmacies: loadDutyPharmacies, loadNearbyPharmacies: loadNearbyPharmacies };
  };
})();
