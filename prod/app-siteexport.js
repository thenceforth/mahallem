/* Mahallemiz — site / veli grubu verilerini Excel (.xlsx) olarak indirme ve ardından grubu kapatma */
(function () {
  'use strict';
  var ctxApi = null, ctxState = null;

  /* ---------- en küçük XLSX yazıcı (sıkıştırmasız zip) ---------- */
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], central = [], offset = 0;
    var d = new Date(), dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xFFFF, dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xFFFF;
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = enc.encode(f.data), crc = crc32(data);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, dt, true); h.setUint16(12, dd, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
      h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, dt, true); c.setUint16(14, dd, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
      c.setUint16(28, name.length, true); c.setUint16(30, 0, true); c.setUint16(32, 0, true); c.setUint16(34, 0, true); c.setUint16(36, 0, true); c.setUint32(38, 0, true); c.setUint32(42, offset, true);
      central.push(new Uint8Array(c.buffer), name);
      offset += 30 + name.length + data.length;
    });
    var cdSize = central.reduce(function (a, p) { return a + p.length; }, 0);
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cdSize, true); e.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [new Uint8Array(e.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function x(s) { return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function colName(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function sheetXml(rows) {
    var widths = [];
    rows.forEach(function (r) { r.forEach(function (v, i) { var l = String(v == null ? '' : v).length; widths[i] = Math.min(60, Math.max(widths[i] || 8, l + 2)); }); });
    var cols = widths.length ? '<cols>' + widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols>' : '';
    var data = rows.map(function (r, ri) {
      return '<row r="' + (ri + 1) + '">' + r.map(function (v, ci) {
        var ref = colName(ci) + (ri + 1), st = ri === 0 ? ' s="1"' : '';
        if (v == null || v === '') return '<c r="' + ref + '"' + st + '/>';
        if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + st + '><v>' + v + '</v></c>';
        return '<c r="' + ref + '" t="inlineStr"' + st + '><is><t xml:space="preserve">' + x(v) + '</t></is></c>';
      }).join('') + '</row>';
    }).join('');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
      cols + '<sheetData>' + data + '</sheetData></worksheet>';
  }
  function buildXlsx(sheets) {
    var files = [];
    var safe = sheets.map(function (s, i) { var n = String(s.name).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31) || ('Sayfa ' + (i + 1)); return { name: n, rows: s.rows }; });
    files.push({ name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + safe.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>' });
    files.push({ name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' });
    files.push({ name: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + safe.map(function (s, i) { return '<sheet name="' + x(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>' });
    files.push({ name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + safe.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (safe.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' });
    files.push({ name: 'xl/styles.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE9F4EC"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs></styleSheet>' });
    safe.forEach(function (s, i) { files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: sheetXml(s.rows) }); });
    return zip(files);
  }

  /* ---------- veriyi okunur tabloya çevirme ---------- */
  var HEAD = {
    'Ad soyad': 'Ad soyad', 'Üye no': 'Üye no', 'Rol': 'Rol', 'Durum': 'Durum', 'Katılma': 'Katılma',
    name: 'Ad', full_name: 'Ad soyad', title: 'Başlık', question: 'Soru', building_id: 'Bina', unit_id: 'Daire', unit_no: 'Daire no', kind: 'Tür', floor: 'Kat',
    resident_id: 'Sakin', profile_id: 'Kişi', role: 'Rol', period: 'Dönem', amount: 'Tutar', total_amount: 'Toplam tutar', paid_amount: 'Ödenen', default_amount: 'Varsayılan tutar',
    due_date: 'Vade', due_day: 'Vade günü', status: 'Durum', responsible_role: 'Sorumlu rol', responsible_profile_id: 'Sorumlu kişi', paid_at: 'Ödeme tarihi', paid_by: 'Ödeyen',
    charge_id: 'Borç', payer_profile_id: 'Ödeyen', method: 'Yöntem', receipt_no: 'Dekont no', raised_by: 'İtiraz eden', reason: 'Neden', resolution: 'Sonuç',
    entry_date: 'Tarih', shift_date: 'Tarih', meeting_date: 'Tarih', attendance_date: 'Tarih', drill_date: 'Tarih', start_time: 'Başlangıç', end_time: 'Bitiş', starts_at: 'Başlangıç',
    body: 'Metin', description: 'Açıklama', details: 'Ayrıntı', note: 'Not', manager_note: 'Yönetici notu', category: 'Kategori', category_id: 'Kategori', priority: 'Öncelik',
    template_id: 'Kalıp', template_kind: 'Kalıp türü', scope_type: 'Kapsam', run_id: 'Kalıp uygulaması', payment_account_id: 'Ödeme hesabı', payment_code: 'Ödeme kodu',
    label: 'Etiket', account_holder: 'Hesap sahibi', bank_name: 'Banka', iban: 'IBAN', is_active: 'Aktif', active: 'Aktif', notify_delay_minutes: 'Bildirim gecikmesi (dk)', auto_draft: 'Otomatik taslak',
    options: 'Seçenekler', closed: 'Kapalı', poll_id: 'Anket', option_index: 'Seçenek no', custom_text: 'Yazılı cevap', published: 'Yayında', published_at: 'Yayın tarihi', pinned: 'Sabit', scheduled_at: 'Planlanan yayın',
    target_type: 'Hedef', place: 'Yer', location: 'Yer', meeting_id: 'Toplantı', event_id: 'Etkinlik', assigned_to: 'Atanan', person_name: 'Görevli', staff_id: 'Personel', plate: 'Plaka', direction: 'Yön',
    action: 'İşlem', actor_id: 'Yapan', target_id: 'Hedef kayıt', from_profile_id: 'Önceki sorumlu', to_profile_id: 'Yeni sorumlu', viewer_id: 'Görüntüleyen',
    original_responsible_profile_id: 'İlk sorumlu', legacy_from_profile_id: 'Devreden', legacy_note: 'Devir notu', resolver_id: 'Sonuçlandıran', resolved_at: 'Sonuç tarihi', resolved_by: 'Çözen',
    confirmed_by: 'Onaylayan', confirmed_at: 'Onay tarihi', rejected_reason: 'Red nedeni', approved_by: 'Onaylayan', approved_at: 'Onay tarihi',
    done_at: 'Tamamlanma', done_by: 'Tamamlayan', closed_at: 'Kapanış', added_by: 'Ekleyen', removed_by: 'Çıkaran', removed_at: 'Çıkarılma', undo_until: 'Geri alma sonu', restored_at: 'Geri alınma', restored_by: 'Geri alan',
    ended_at: 'Bitiş', ended_by: 'Bitiren', parent_profile_id: 'Veli', parent_id: 'Veli', teacher_id: 'Öğretmen', student_id: 'Öğrenci', student_name: 'Öğrenci', slot_id: 'Görüşme saati',
    event_date: 'Etkinlik tarihi', cancelled_at: 'İptal', marked_by: 'İşaretleyen', created_by: 'Oluşturan', created_at: 'Oluşturulma', updated_at: 'Güncelleme'
  };
  var ORDER = Object.keys(HEAD);
  var VALUES = {
    income: 'Gelir', expense: 'Gider', open: 'Açık', partial: 'Kısmi ödendi', paid: 'Ödendi', disputed: 'İtirazlı', waived: 'Muaf', cancelled: 'İptal', pending: 'Bekliyor',
    confirmed: 'Onaylandı', rejected: 'Reddedildi', accepted: 'Kabul edildi', new: 'Yeni', reviewing: 'İnceleniyor', resolved: 'Çözüldü', in_progress: 'İşlemde',
    active: 'Aktif', left: 'Ayrıldı', invited: 'Davetli', requested: 'Katılım isteği', malik: 'Malik', kiraci: 'Kiracı', oturan: 'Oturan', kurucu: 'Kurucu', yonetici: 'Yönetici', uye: 'Üye',
    daire: 'Daire', dukkan: 'Dükkan', giris: 'Giriş', cikis: 'Çıkış', low: 'Düşük', normal: 'Normal', high: 'Yüksek', urgent: 'Acil',
    ariza: 'Arıza', temizlik: 'Temizlik', guvenlik: 'Güvenlik', diger: 'Diğer', all: 'Tüm site', building: 'Bina', unit: 'Daire', site: 'Tüm site', buildings: 'Bina', units: 'Seçili daireler',
    meeting: 'Toplantı', general_meeting: 'Genel kurul', event: 'Etkinlik', decision: 'Karar', suggestion: 'Öneri', complaint: 'Şikâyet', going: 'Katılıyor', interested: 'İlgileniyor', not_going: 'Katılmıyor',
    yes: 'Evet', no: 'Hayır'
  };
  var ENUM_COLS = { kind: 1, status: 1, role: 1, responsible_role: 1, direction: 1, priority: 1, category: 1, target_type: 1, scope_type: 1, template_kind: 1, Rol: 1, Durum: 1 };
  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  var ISO = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/;

  function cell(key, v, labels) {
    if (v == null) return '';
    if (typeof v === 'boolean') return v ? 'Evet' : 'Hayır';
    if (typeof v === 'number') return v;
    if (Array.isArray(v)) return v.map(function (a) { return typeof a === 'object' ? JSON.stringify(a) : String(a); }).filter(Boolean).join(', ');
    if (typeof v === 'object') return Object.keys(v).map(function (k) { var w = v[k]; if (typeof w === 'string' && labels[w]) w = labels[w]; return k + ': ' + (typeof w === 'object' ? JSON.stringify(w) : w); }).join(' · ');
    var s = String(v);
    if (UUID.test(s)) return labels[s] || s;
    var m = s.match(ISO);
    if (m && s.length > 10) return m[1] + ' ' + m[2];
    if (/^-?\d+(\.\d+)?$/.test(s) && /amount|total|qty|participants|capacity|hours/.test(key)) return Number(s);
    if (ENUM_COLS[key] && VALUES[s]) return VALUES[s];
    return s;
  }
  function toRows(list, labels) {
    var keys = [];
    list.forEach(function (o) { Object.keys(o).forEach(function (k) { if (k !== 'id' && k !== 'group_id' && k !== 'token' && keys.indexOf(k) < 0) keys.push(k); }); });
    keys.sort(function (a, b) { var ia = ORDER.indexOf(a), ib = ORDER.indexOf(b); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); });
    var rows = [keys.map(function (k) { return HEAD[k] || k; })];
    list.forEach(function (o) { rows.push(keys.map(function (k) { return cell(k, o[k], labels); })); });
    return rows;
  }
  function fileName(name) {
    var d = new Date(), ds = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    var n = String(name || 'Site').replace(/[^0-9A-Za-zÇĞİÖŞÜçğıöşü .\-_]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Site';
    return n + ' - yedek - ' + ds + '.xlsx';
  }

  async function download(btn) {
    var sp = ctxState && ctxState.sitePanel;
    if (!sp || !ctxApi) return;
    var old = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Hazırlanıyor…'; }
    try {
      var j = await ctxApi('/rest/v1/rpc/site_export', { method: 'POST', body: JSON.stringify({ p_group_id: sp.groupId }) });
      var labels = j.labels || {};
      var isVeli = j.group && j.group.kind === 'veli';
      var core = isVeli ? ['Üyeler', 'Öğrenciler', 'Duyurular', 'Anketler', 'Kasa', 'Toplantı ve etkinlik', 'İzin formları', 'Görüşme saatleri']
        : ['Üyeler', 'Binalar', 'Daireler', 'Daire sakinleri', 'Borçlar', 'Ödemeler', 'Kasa', 'Duyurular', 'Anketler', 'Öneri ve şikâyet', 'Arıza ve talepler', 'Toplantı ve etkinlik'];
      var all = j.sheets || [];
      var sheets = all.filter(function (s) { return s.rows && s.rows.length; });
      var summary = [['Bilgi', 'Değer'], ['Grup', j.group && j.group.name || ''], ['Grup türü', j.group && j.group.kind === 'veli' ? 'Veli grubu' : 'Site yönetimi'],
        ['Kuruluş', cell('created_at', j.group && j.group.created_at, labels)], ['Dışa aktarma', cell('created_at', j.exported_at, labels)], ['', ''], ['Sayfa', 'Kayıt sayısı']];
      all.forEach(function (s) { var n = (s.rows || []).length; if (n || core.indexOf(s.sheet) >= 0) summary.push([s.sheet, n ? n : '0 kayıt (sayfa eklenmedi)']); });
      summary.push(['', ''], ['Not', 'Bu dosya kişisel veriler (ad, üye numarası, IBAN) içerir. Güvenli bir yerde sakla ve başkalarıyla paylaşma. Grup sohbeti dosyaya eklenmez.']);
      var out = [{ name: 'Özet', rows: summary }].concat(sheets.map(function (s) { return { name: s.sheet, rows: toRows(s.rows, labels) }; }));
      var blob = buildXlsx(out);
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileName(j.group && j.group.name);
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
      sp.exportDone = true;
      var next = document.getElementById('site-export-next');
      if (next) next.hidden = false;
    } catch (e) {
      alertMsg(e.message || 'Dosya hazırlanamadı.');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = old; }
    }
  }
  function alertMsg(t) { var el = document.getElementById('site-export-error'); if (el) { el.textContent = t; el.hidden = false; } }

  function mount(state, api) {
    ctxState = state; ctxApi = api;
    var sp = state.sitePanel;
    if (state.view !== 'groupSite' || !sp || sp.staffOnly || sp.tab !== 'ayar' || !sp.canManage) return;
    if (!sp.group || (sp.group.kind !== 'site' && sp.group.kind !== 'veli')) return;
    var content = document.querySelector('.site-admin-content');
    if (!content || document.getElementById('site-export-card')) return;
    var card = document.createElement('section');
    card.className = 'prod-card site-export-card';
    card.id = 'site-export-card';
    card.innerHTML = '<h2>Verileri Excel olarak indir</h2>' +
      '<p class="prod-sub">' + (sp.group.kind === 'veli' ? 'Veli grubunun' : 'Site yönetiminin') + ' tüm kayıtları tek bir Excel dosyasında, her konu ayrı sayfada: üyeler, binalar ve daireler, daire sakinleri, borçlar, ödemeler, itirazlar, kasa, duyurular, anketler, öneri ve şikâyetler, arıza talepleri, toplantılar, operasyon kayıtları ve işlem geçmişi. Grup sohbeti dosyaya eklenmez.</p>' +
      '<p class="prod-note">Dosya kişisel veriler (ad, üye numarası, IBAN) içerir. Güvenli bir yerde sakla, başkalarıyla paylaşma. Her indirme işlem geçmişine yazılır.</p>' +
      '<div class="prod-row"><button type="button" class="prod-btn" data-site-export="1">Excel olarak indir</button></div>' +
      '<p class="prod-error" id="site-export-error" hidden></p>' +
      '<div class="site-export-next" id="site-export-next"' + (sp.exportDone ? '' : ' hidden') + '><b>Dosya indirildi.</b><span>Modülü artık kullanmayacaksan grubu kapatabilirsin. Kapatılan grup 30 gün içinde geri alınabilir; süre dolunca tüm veriler kalıcı olarak silinir.</span>' +
      '<button type="button" class="prod-btn ghost danger sm" data-site-export-close="1">Grubu kapat</button></div>';
    var danger = content.querySelector('.group-danger-zone');
    if (danger) content.insertBefore(card, danger); else content.appendChild(card);
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-site-export]');
    if (b) { e.preventDefault(); download(b); return; }
    var c = e.target.closest && e.target.closest('[data-site-export-close]');
    if (c) {
      e.preventDefault();
      var del = document.querySelector('[data-group-delete]');
      if (del) { del.scrollIntoView({ block: 'center', behavior: 'smooth' }); del.click(); }
    }
  });

  window.MHSiteExport = { mount: mount, build: buildXlsx, toRows: toRows };
})();
