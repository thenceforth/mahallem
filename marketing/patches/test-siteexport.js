const fs = require('fs'), vm = require('vm');
const ctx = { window: {}, document: { addEventListener() {} }, TextEncoder, Blob, DataView, Uint8Array, Uint32Array, ArrayBuffer, console, Date, Math, String, Number, JSON, Object, Array, isFinite };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('prod/app-siteexport.js', 'utf8'), ctx);
const X = ctx.window.MHSiteExport;
const labels = { 'bbba553f-498f-485a-993d-8186a374acaa': 'A Blok' };
const rows = X.toRows([
  { id: '1', group_id: 'g', building_id: 'bbba553f-498f-485a-993d-8186a374acaa', unit_no: '1', floor: '0', kind: 'dukkan', created_at: '2026-12-08T14:47:32.089338+00:00' },
  { id: '2', group_id: 'g', building_id: 'bbba553f-498f-485a-993d-8186a374acaa', unit_no: '2 & <3>', floor: '1', kind: 'daire', amount: '1250.50', created_at: '2026-12-08T14:47:32+00:00' }
], labels);
console.log(JSON.stringify(rows));
const blob = X.build([{ name: 'Özet', rows: [['Bilgi', 'Değer'], ['Grup', 'Selvi Apartmanı'], ['Sayı', 7]] }, { name: 'Daireler/Test:uzun isim bir iki üç dört beş', rows }]);
blob.arrayBuffer().then(b => { fs.writeFileSync('marketing/audit/site-export-test.xlsx', Buffer.from(b)); console.log('bytes', b.byteLength); });
