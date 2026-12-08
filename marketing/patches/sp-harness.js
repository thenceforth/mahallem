// Site paneli için örnek veriyle HTML üretir (görsel kontrol amaçlı)
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..', '..');
const tab = process.argv[2] || 'ozet', member = process.argv[3] === 'uye';
const win = { MHMods: {} };
win.MHMods.ops = () => ({ load: async () => {}, render: () => '<section class="prod-card"><h2>Operasyon</h2></section>', bind: () => {} });
const ctxv = vm.createContext({ window: win, document: { querySelector: () => null, querySelectorAll: () => [], addEventListener: () => {} }, console, setTimeout, Promise, Date, Math, JSON, String, Number, Object, Array });
for (const f of ['prod/app-sitefinance.js', 'prod/app-sitepanel.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctxv);
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const icon = (n, s) => '<svg class="ic ic-' + n + '" width="' + (s || 16) + '" height="' + (s || 16) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="7"/></svg>';
const money = n => (Number(n) || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺';
const date = d => d ? String(d).slice(0, 10) : '';
const members = [{ profile_id: 'u1', display_name: 'Mehmet Öztürk', user_no: 'MH-1', status: 'active', role: 'kurucu' }, { profile_id: 'u2', display_name: 'Ayşe Yılmaz', user_no: 'MH-2', status: 'active', role: 'uye' }, { profile_id: 'u3', display_name: 'Kenan Kaplan', user_no: 'MH-3', status: 'active', role: 'uye' }];
const state = { session: { user_id: member ? 'u2' : 'u1' }, view: 'groupSite', groups: { detail: { group: { id: 'g1', name: 'Sahil Evleri Sitesi', kind: process.env.SPKIND || 'site', owner_id: 'u1' }, canManage: !member, isOwner: !member }, members, detailLoading: false } };
const api = async (url) => {
  if (url.includes('site_fin_summary')) return [{ total_units: 15, total_people: 9, open_charge_total: 12450, open_charge_count: 8, overdue_charge_total: 3200, pending_payment_count: 2 }];
  if (url.includes('site_fin_people')) return [{ unit_id: 'n1', building_id: 'b1', building_name: 'A Blok', unit_no: '1', floor: '1', person_id: 'u2', display_name: 'Ayşe Yılmaz', role: 'malik' }];
  if (url.includes('site_fin_charges')) return [{ charge_id: 'c1', unit_id: 'n1', building_name: 'A Blok', unit_no: '1', title: 'Aralık aidatı', amount: 1500, paid_amount: 0, due_date: '2026-12-01', status: 'open', responsible_display: 'Ayşe Yılmaz' }];
  if (url.includes('site_fin_payments')) return [{ payment_id: 'pp', status: 'pending', amount: 1500 }];
  if (url.includes('site_fin_accounts')) return [{ id: 'acc', label: 'Site hesabı' }];
  if (url.includes('site_building_list')) return [{ building_id: 'b1', name: 'A Blok', unit_count: 10, assigned_count: 6 }, { building_id: 'b2', name: 'B Blok', unit_count: 5, assigned_count: 2 }];
  if (url.includes('site_unit_list')) return [{ unit_id: 'n1', building_id: 'b1', building_name: 'A Blok', unit_no: '1', floor: '1', resident_id: 'u2', resident_display: 'Ayşe Yılmaz' }, { unit_id: 'n2', building_id: 'b1', building_name: 'A Blok', unit_no: '2', floor: '1' }];
  if (url.includes('group_ledger')) return [{ id: 'l1', kind: 'income', title: 'Aidat tahsilatı', amount: 4500, entry_date: '2026-12-01' }, { id: 'l2', kind: 'expense', title: 'Asansör bakımı', amount: 1800, entry_date: '2026-12-03', note: 'Yıllık sözleşme' }];
  if (url.includes('group_polls')) return [{ id: 'p1', question: 'Bahçeye bank konulsun mu?', options: ['Evet', 'Hayır'], closed: false, created_at: '2026-12-02' }];
  if (url.includes('group_feedback')) return [{ id: 'f1', kind: 'complaint', title: 'Otopark ışığı yanmıyor', body: 'B blok önü', status: 'new', published: false, created_at: '2026-12-05' }];
  if (url.includes('group_announcements_list')) return [{ id: 'a1', title: 'Su kesintisi', body: 'Perşembe 10-14 arası', created_at: '2026-12-06T09:00:00Z', pinned: true, creator_display: 'Mehmet Öztürk' }];
  if (url.includes('site_requests_list')) return [{ request_id: 'r1', title: 'Asansör sesi', category: 'ariza', priority: 'high', status: 'open', created_at: '2026-12-07', creator_display: 'Ayşe Y.' }];
  return [];
};
const groupParts = () => ({ members: '<section class="prod-card"><h2>Üyeler</h2></section>', inviteNo: '<section class="prod-card"><h2>Davet</h2></section>', inviteLink: '', transfer: '', danger: '<section class="prod-card">Grubu sil</section>', d: state.groups.detail });
const m = win.MHMods.sitepanel({ esc, icon, siteConfirm: async () => true, toast: () => {}, api, refreshUnreadNotifications: () => {}, renderApp: () => {}, openGroupDetail: async () => {}, groupParts, bindGroupDetail: () => {}, openGroupChat: () => {}, siteMoney: money, siteDate: date, siteDateTime: date, pollOptions: p => p.options || [], state });
(async () => {
  await m.openGroupSitePanel('g1');
  state.sitePanel.tab = tab;
  if (process.argv[4] === 'open') state.sitePanel.navSheet = true;
  const html = m.renderGroupSite();
  fs.writeFileSync(path.join(__dirname, 'sp-out.html'), html, 'utf8');
  console.log('ok ' + html.length);
})().catch(e => { console.error('HATA', e && e.stack || e); process.exit(1); });
