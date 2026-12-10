// app-feed + app-postx çizimini sahte verilerle dener; çıktıyı feed-out.html'e yazar
const fs = require('fs'), vm = require('vm'), path = require('path');
const listeners = {};
const win = { MHMods: {}, location: { search: '', origin: 'https://mahallemiz.net' }, scrollTo() {}, addEventListener() {}, matchMedia: () => ({ matches: false }) };
const doc = { addEventListener(t, f) { listeners[t] = f; }, querySelectorAll() { return []; }, getElementById() { return null; } };
const ctxv = { window: win, document: doc, location: win.location, URLSearchParams, console, navigator: {}, setTimeout, JSON, Date, Math, Number, String, Object, Array };
vm.createContext(ctxv);
for (const f of ['app-postx.js', 'app-feed.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../../prod', f), 'utf8'), ctxv, { filename: f });
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const icon = n => '<i data-ic="' + n + '"></i>';
const me = 'u1';
const state = { view: 'feed', session: { user_id: me }, profile: { display_name: 'Mehmet Öztürk', verified: true, active_hood_id: 1 }, feed: { posts: [], comments: {}, scope: 'mahalle', hoodName: 'Merkez' }, events: { items: [] }, blockedIds: {} };
const mode = process.argv[2] || 'feed';
const ctx = { canWriteFeed: () => true, canWriteHere: () => true, esc, icon, verifyBadge: (t) => '<span class="vb">' + t + '</span>', siteConfirm: async () => true, toast() {}, timeAgo: () => '2 sa', postTimeLabel: () => '2 sa önce', initials: n => String(n || '?').slice(0, 2), publicName: n => n, api: async () => ({}), renderApp() {}, loadFeed: async () => {}, activeInstitutionAccount: () => mode === 'inst' ? { id: 'i9', kind: 'belediye' } : null, currentBusinessAccount: () => null, accountCommentIdentity: () => null, myAnnouncementInstitution: () => null, institutionAlertIlce: () => '', institutionAlertMaxScope: () => 'ilce', bizAvatar: () => '', instAvatar: () => '', updatePostState() {}, state, shouldShowPasskeyNudge: () => false, renderPasskeyNudge: () => '' };
const feed = win.MHMods.feed(ctx);
const base = { hood_id: 1, author_display: 'Ayşe K.', created_at: '2026-12-10T08:00:00Z', comment_count: 2 };
state.feed.posts = [
  Object.assign({}, base, { id: 'p1', author_id: 'u2', body: 'Sokakta su borusu patladı', category: 'duyuru', _x: { confirms: 4, my_confirm: true, saved: false, following: true, can_comment: true } }),
  Object.assign({}, base, { id: 'p2', author_id: me, body: 'Anahtarımı kaybettim', category: 'kayip', _x: { confirms: 0, can_comment: true } }),
  Object.assign({}, base, { id: 'p3', author_id: 'u3', body: 'Başka ildeki paylaşım', category: 'sohbet', hood_id: 7, _x: { confirms: 1, can_comment: false } }),
  Object.assign({}, base, { id: 'p4', author_id: 'u4', repost_of: 'o1', body: 'x', category: 'duyuru', _x: { confirms: 3, saved: true, original: { id: 'o1', author_id: 'u5', author_display: 'Ali V.', body: 'İlçede elektrik kesintisi 14:00-16:00', category: 'duyuru', hood_name: 'Çamlık', hood_ilce: 'Kartal', hood_il: 'İstanbul', created_at: '2026-12-09T10:00:00Z', comment_count: 5 } } }),
  Object.assign({}, base, { id: 'p5', author_id: 'u6', institution_id: 'i1', institution: { id: 'i1', name: 'Kartal Belediyesi', kind: 'belediye' }, body: 'Resmî duyuru', category: 'duyuru', _x: { confirms: 0 } })
];
state.feed.comments.p3 = [];
state.feed.comments.p1 = [{ id: 'c1', author_id: 'u2', author_display: 'Ayşe K.', body: 'Belediyeye bildirdim', created_at: '2026-12-10T08:30:00Z' }, { id: 'c2', author_id: me, author_display: 'Mehmet Ö.', body: 'Teşekkürler', created_at: '2026-12-10T08:40:00Z' }];
if (mode === 'saved') state.feed.alt = { mode: 'saved', posts: [state.feed.posts[0]] };
if (mode === 'single') state.feed.alt = { mode: 'post', posts: [state.feed.posts[2]] };
const html = feed.renderFeed();
fs.writeFileSync(path.join(__dirname, 'feed-out.html'), html, 'utf8');
const count = (re) => (html.match(re) || []).length;
console.log(JSON.stringify({ mode, len: html.length, dogru: count(/data-px="confirm"/g), kaydet: count(/data-px="save"/g), paylas: count(/aria-label="Paylaş"/g), repostBtn: count(/data-px="repost"/g), menu: count(/px-more/g), embed: count(/class="px-embed"/g), kilit: count(/başka bir ilde/g), cozuldu: count(/data-px="resolve"/g), kaydettiklerim: count(/data-px="saved"/g), ro: count(/kişi doğruladı/g), undef: count(/undefined/g), cthanks: count(/data-px="cthanks"/g) }));
