(function () {
  'use strict';
  // bizlist modülü. app.js içinden window.MHMods.bizlist(ctx) ile kurulur.
  window.MHMods = window.MHMods || {};
  window.MHMods.bizlist = function (ctx) {
    var api = ctx.api, activeInstitutionAccount = ctx.activeInstitutionAccount, currentBusinessAccount = ctx.currentBusinessAccount, state = ctx.state;
    async function loadBusinesses() {
      state.businesses.loading = true;
      state.businesses.error = '';
      try {
        var hood = state.profile.active_hood_id;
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
          var ownedRows = own || [];
          var activeInst = activeInstitutionAccount();
          var activeBiz = currentBusinessAccount();
          if (activeInst) ownedRows = [];
          else if (activeBiz) ownedRows = ownedRows.filter(function (x) { return x.business && x.business.id === activeBiz.id; });
          state.businesses.owned = ownedRows;
        } catch (e) {
          state.businesses.owned = [];
          state.businesses.error = e.message;
        }
      } catch (e) {
        state.businesses.error = e.message || 'İşletmeler yüklenemedi.';
      } finally {
        state.businesses.loading = false;
      }
    }

    return { loadBusinesses: loadBusinesses };
  };
})();
