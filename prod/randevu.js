(function () {
  'use strict';
  var CFG = window.MH_CONFIG || {};
  var KEY = 'mh.prod.session.v1';
  var businessId = new URLSearchParams(location.search).get('isletme') || '';
  var list = document.getElementById('appt-list');
  var modal = document.getElementById('appt-modal');
  var currentSlot = null;
  function session() { try { var s = JSON.parse(localStorage.getItem(KEY) || '{}'); return s && s.access_token ? s : null; } catch (e) { return null; } }
  function esc(v) { return String(v == null ? '' : v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function fmt(iso) { return new Date(iso).toLocaleString('tr-TR', { weekday:'short', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' }); }
  async function rpc(name, body, s) {
    var headers = { apikey: CFG.supabaseKey, 'Content-Type': 'application/json' };
    if (s) headers.Authorization = 'Bearer ' + s.access_token;
    var res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/rest/v1/rpc/' + name, { method: 'POST', headers: headers, body: JSON.stringify(body || {}) });
    var data = await res.json().catch(function () { return null; });
    if (!res.ok) throw new Error((data && (data.message || data.error)) || 'İşlem tamamlanamadı.');
    return data;
  }
  async function load() {
    if (!/^[0-9a-f-]{36}$/i.test(businessId)) { list.innerHTML = '<div class="prod-card"><div class="prod-empty">Geçerli bir işletme seçilmedi. İşletme sayfasındaki randevu bağlantısını kullan.</div></div>'; return; }
    try {
      var slots = await rpc('business_appointment_open_slots', { p_business_id: businessId }, session());
      var s = session();
      if (!s) document.getElementById('appt-auth-note').hidden = false;
      if (!slots || !slots.length) { list.innerHTML = '<div class="prod-card"><div class="prod-empty">Şu anda açık randevu saati yok. Daha sonra tekrar bak.</div></div>'; return; }
      document.getElementById('appt-title').textContent = slots[0].business_name + ' · Randevu';
      document.getElementById('appt-sub').textContent = (slots[0].business_kind || 'İşletme') + ' · Uygun saatlerden birini seç.';
      var groups = {};
      slots.forEach(function (x) { var d = new Date(x.slot_start).toLocaleDateString('tr-TR', { weekday:'long', day:'numeric', month:'long' }); (groups[d] = groups[d] || []).push(x); });
      list.innerHTML = Object.keys(groups).map(function (day) {
        return '<section class="prod-card" style="margin-bottom:10px"><h2 style="font-size:14px">' + esc(day) + '</h2><div class="appt-slots">' + groups[day].map(function (x) {
          return '<button type="button" class="appt-slot" data-book-slot="' + x.id + '">' + esc(new Date(x.slot_start).toLocaleTimeString('tr-TR', { hour:'2-digit', minute:'2-digit' })) + '–' + esc(new Date(x.slot_end).toLocaleTimeString('tr-TR', { hour:'2-digit', minute:'2-digit' })) + (x.note ? '<small>' + esc(x.note) + '</small>' : '') + '</button>';
        }).join('') + '</div></section>';
      }).join('');
    } catch (e) { list.innerHTML = '<div class="prod-card"><div class="prod-empty">' + esc(e.message) + '</div></div>'; }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-book-slot]');
    if (b) {
      if (!session()) { location.href = '/?giris=1'; return; }
      currentSlot = b.dataset.bookSlot;
      var all = []; document.querySelectorAll('.appt-slot').forEach(function (x) { all.push(x); });
      document.getElementById('appt-modal-slot').textContent = b.innerText;
      modal.hidden = false;
    }
  });
  document.getElementById('appt-close').onclick = function () { modal.hidden = true; };
  document.getElementById('appt-book-form').onsubmit = async function (e) {
    e.preventDefault();
    var s = session(); if (!s) return;
    var btn = e.target.querySelector('button[type="submit"]'); btn.disabled = true;
    try {
      await rpc('business_appointment_book', { p_slot_id: currentSlot, p_name: document.getElementById('appt-name').value, p_phone: document.getElementById('appt-phone').value, p_note: document.getElementById('appt-note').value }, s);
      modal.hidden = true; await load();
    } catch (err) {
      var er = document.getElementById('appt-err');
      if (!er) { er = document.createElement('p'); er.id = 'appt-err'; er.setAttribute('role', 'alert'); er.style.cssText = 'color:#A33A2A;margin:10px 0 0;font-size:14px'; e.target.appendChild(er); }
      er.textContent = err.message || 'Randevu alınamadı.';
      btn.disabled = false;
    }
  };
  load();
})();