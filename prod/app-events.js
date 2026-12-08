(function () {
  'use strict';
  // Etkinlik takvimi modülü. app.js içinden window.MHMods.events(ctx) ile kurulur.
  window.MHMods = window.MHMods || {};
  window.MHMods.events = function (ctx) {
    var state = ctx.state, api = ctx.api, esc = ctx.esc, icon = ctx.icon, publicName = ctx.publicName, renderRsvpBlock = ctx.renderRsvpBlock;
    async function loadEvents() {
      state.events.loading = true;
      state.events.error = '';
      try {
        var p = state.profile;
        var viewHoodId = state.feed.guestMode && p.guest_hood_id ? p.guest_hood_id : p.active_hood_id;
        var rows = await api('/rest/v1/rpc/hood_scope_feed', {
          method: 'POST',
          body: JSON.stringify({ p_hood_id: viewHoodId, p_scope: state.feed.guestMode ? 'mahalle' : 'il', p_limit: 50 })
        });
        state.events.items = (rows || []).filter(function (r) {
          return r.category === 'etkinlik' && r.event_at && new Date(r.event_at).getTime() >= Date.now() - 60 * 60 * 1000;
        }).map(function (r) {
          if (r.institution_id) r.institution = { id: r.institution_id, name: r.institution_name, kind: r.institution_kind, avatar_url: r.institution_avatar_url, verified: r.institution_verified };
          return r;
        }).sort(function (a, b) { return new Date(a.event_at) - new Date(b.event_at); });
        try {
          var near = await api('/rest/v1/rpc/neighbor_province_events', { method: 'POST', body: JSON.stringify({ p_hood_id: viewHoodId, p_limit: 30 }) });
          state.events.nearby = near || [];
        } catch (ne) { state.events.nearby = []; }
      } catch (e) { state.events.error = e.message || 'Etkinlikler yüklenemedi.'; }
      state.events.loading = false;
    }

    function eventDateKey(d) {
      var x = new Date(d);
      return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
    }

    function renderEventCalendar() {
      var month = state.events.month || new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      if (!state.events.month) state.events.month = month;
      var year = month.getFullYear();
      var m = month.getMonth();
      var first = new Date(year, m, 1);
      var startOffset = (first.getDay() + 6) % 7;
      var daysInMonth = new Date(year, m + 1, 0).getDate();
      var todayKey = eventDateKey(new Date());
      var byDay = {};
      (state.events.items || []).forEach(function (ev) {
        var d = new Date(ev.event_at);
        if (d.getFullYear() === year && d.getMonth() === m) {
          var k = eventDateKey(d);
          (byDay[k] = byDay[k] || []).push(ev);
        }
      });
      var cells = '';
      for (var i = 0; i < startOffset; i++) cells += '<span class="prod-cal-day prod-cal-day--blank"></span>';
      for (var day = 1; day <= daysInMonth; day++) {
        var key = year + '-' + String(m + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
        var count = (byDay[key] || []).length;
        var cls = 'prod-cal-day' + (key === todayKey ? ' today' : '') + (key === state.events.selectedDate ? ' selected' : '') + (count ? ' has-event' : '');
        cells += '<button type="button" class="' + cls + '" data-cal-day="' + key + '" aria-label="' + day + ' ' + esc(month.toLocaleDateString('tr-TR', { month: 'long' })) + (count ? ', ' + count + ' etkinlik' : '') + '"><span>' + day + '</span>' + (count ? '<i class="prod-cal-dot"></i>' : '') + '</button>';
      }
      var total = daysInMonth + startOffset;
      var trailing = (7 - (total % 7)) % 7;
      for (var t = 0; t < trailing; t++) cells += '<span class="prod-cal-day prod-cal-day--blank"></span>';
      var monthLabel = month.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
      monthLabel = monthLabel.charAt(0).toLocaleUpperCase('tr-TR') + monthLabel.slice(1);
      var monthCount = Object.keys(byDay).reduce(function (n, k) { return n + byDay[k].length; }, 0);
      return '<section class="prod-calendar-card"><div class="prod-calendar-head"><div><p class="prod-eyebrow">Takvim</p><h2>' + esc(monthLabel) + '</h2></div><div class="prod-calendar-nav"><button class="prod-cal-today" type="button" data-cal-today="1">Bugün</button><button class="prod-cal-nav" type="button" data-cal-nav="-1" aria-label="Önceki ay">' + icon('chevron-left', 14) + '</button><button class="prod-cal-nav" type="button" data-cal-nav="1" aria-label="Sonraki ay">' + icon('chevron-right', 14) + '</button></div></div><div class="prod-calendar-weekdays"><span>Pzt</span><span>Sal</span><span>Çar</span><span>Per</span><span>Cum</span><span>Cmt</span><span>Paz</span></div><div class="prod-calendar-grid">' + cells + '</div>' + (state.events.selectedDate ? '<div class="prod-calendar-selection"><span>' + icon('calendar', 13) + ' ' + new Date(state.events.selectedDate + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' }) + '</span><button class="prod-linkbtn" type="button" data-cal-clear="1">Tümünü göster</button></div>' : '') + '<div class="prod-calendar-foot"><span class="prod-calendar-legend"><i></i> Etkinlik günü</span><span>Bu ay <b>' + monthCount + '</b> etkinlik</span></div></section>';
    }

    function renderNearbyEvents() {
      var list = state.events.nearby || [];
      if (!list.length) return '';
      return '<section class="prod-event-group prod-event-nearby"><h2 class="prod-event-group-title">Çevre illerde<span>' + list.length + '</span></h2><p class="prod-event-nearby-note">Komşu illerdeki belediye ve işletme etkinlikleri.</p><div class="prod-event-list">' + list.map(function (ev) {
        var d = new Date(ev.event_at);
        var by = ev.institution_name || ev.business_name || '';
        return '<article class="prod-event-card"><div class="prod-event-date"><b>' + d.getDate() + '</b><span>' + d.toLocaleDateString('tr-TR', { month: 'short' }) + '</span></div><div class="prod-event-main"><div class="prod-event-top"><span class="prod-post-cat">' + esc(ev.il) + (ev.ilce ? ' · ' + esc(ev.ilce) : '') + '</span><time>' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) + '</time></div><h3>' + esc(ev.body) + '</h3><p>' + icon('pin', 13) + ' ' + esc(ev.event_place || 'Yer belirtilmedi') + (by ? ' · ' + (ev.institution_id || ev.business_id ? '<button type="button" class="acct-link" data-acct="' + (ev.institution_id ? 'institution:' + esc(ev.institution_id) : 'business:' + esc(ev.business_id)) + '">' + esc(by) + '</button>' : esc(by)) : '') + '</p></div></article>';
      }).join('') + '</div></section>';
    }

    function renderEvents() {
      var main = renderEventsMain();
      return state.events.loading || state.events.error ? main : main + renderNearbyEvents();
    }

    function renderEventsMain() {
      var e = state.events;
      var header = '<div class="prod-page-h"><div><p class="prod-eyebrow">Mahalle</p><h1 class="prod-title">Etkinlik takvimi</h1><p class="prod-sub">Mahallendeki yaklaşan etkinlikleri takvimde gör ve katılımını bildir.</p></div><button class="prod-btn ghost sm" type="button" data-view="feed">Akışa dön</button></div>';
      if (e.loading) return header + '<div class="prod-notif-skeleton-list">' + [0,1,2].map(function (i) { return '<div class="prod-notif-skeleton" style="--i:' + i + '"><span></span><div><i></i><i></i><i></i></div></div>'; }).join('') + '</div>';
      if (e.error) return header + '<div class="prod-card"><div class="prod-error">' + esc(e.error) + '</div></div>';
      var calendar = renderEventCalendar();
      var items = e.items;
      if (e.selectedDate) items = items.filter(function (ev) { return eventDateKey(ev.event_at) === e.selectedDate; });
      if (!e.items.length) {
        return header + calendar + '<div class="prod-notif-empty"><span class="prod-notif-empty-ic">' + icon('calendar', 22) + '</span><b>Yaklaşan etkinlik yok</b><p>Mahallende yeni bir etkinlik paylaşıldığında burada görünecek.</p><button class="prod-btn sm" type="button" data-view="feed" style="margin-top:12px">Akışa dön</button></div>';
      }
      if (e.selectedDate && !items.length) {
        return header + calendar + '<div class="prod-calendar-empty"><b>Bu gün etkinlik yok</b><p>Başka bir güne dokun veya tüm etkinlikleri gör.</p><button class="prod-btn ghost sm" type="button" data-cal-clear="1">Tüm etkinlikleri göster</button></div>';
      }
      var groups = {};
      items.forEach(function (ev) {
        var d = new Date(ev.event_at);
        var key = d.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
        (groups[key] = groups[key] || []).push(ev);
      });
      return header + calendar + (e.selectedDate ? '<div class="prod-calendar-empty" style="display:none"></div>' : '') + Object.keys(groups).map(function (label) {
        return '<section class="prod-event-group"><h2 class="prod-event-group-title">' + esc(label) + '<span>' + groups[label].length + '</span></h2><div class="prod-event-list">' + groups[label].map(function (ev) {
          var d = new Date(ev.event_at);
          var inst = ev.institution;
          return '<article class="prod-event-card" data-post-id="' + ev.id + '"><div class="prod-event-date"><b>' + d.getDate() + '</b><span>' + d.toLocaleDateString('tr-TR', { month: 'short' }) + '</span></div><div class="prod-event-main"><div class="prod-event-top"><span class="prod-post-cat">Etkinlik</span><time>' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) + '</time></div><h3>' + esc(ev.body) + '</h3><p>' + icon('pin', 13) + ' ' + esc(ev.event_place || 'Yer belirtilmedi') + (inst ? ' · <button type="button" class="acct-link" data-acct="institution:' + esc(inst.id) + '">' + esc(inst.name) + '</button>' : ev.business_id && ev.business_name ? ' · <button type="button" class="acct-link" data-acct="business:' + esc(ev.business_id) + '">' + esc(ev.business_name) + '</button>' : ev.author_id ? ' · <button type="button" class="acct-link" data-acct="resident:' + esc(ev.author_id) + '">' + esc(publicName(ev.author_display || 'Komşu')) + '</button>' : ' · ' + esc(publicName(ev.author_display || 'Komşu'))) + '</p>' + renderRsvpBlock(ev) + '</div></article>';
        }).join('') + '</div></section>';
      }).join('');
    }

    return { load: loadEvents, render: renderEvents, dateKey: eventDateKey, calendar: renderEventCalendar };
  };
})();
