// Tutarlılık taraması 2 — istemci yamaları
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
function load(f) { return fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n'); }
function save(f, s) { fs.writeFileSync(path.join(root, f), s, 'utf8'); }
function rep(s, from, to, label) {
  const n = s.split(from).length - 1;
  if (n !== 1) throw new Error(label + ': eşleşme sayısı ' + n);
  return s.replace(from, () => to);
}

/* ---------------- app.js ---------------- */
let a = load('prod/app.js');

a = rep(a,
  "    return !g.institution_id && !g.business_id && (!ctx.hoodId || g.hood_id === ctx.hoodId);\n  }",
  "    if (g.institution_id || g.business_id) return ctx.kind === 'resident' && !managesOrgOfGroup(g);\n" +
  "    return !ctx.hoodId || g.hood_id === ctx.hoodId;\n  }\n" +
  "  function managesOrgOfGroup(g) {\n" +
  "    if (g.institution_id && institutionContexts().some(function (x) { return x.id === g.institution_id; })) return true;\n" +
  "    if (g.business_id && businessContexts().some(function (x) { return x.id === g.business_id; })) return true;\n" +
  "    return false;\n  }", 'groupBelongsToContext');

a = rep(a,
  "      all = (all || []).filter(function (g) { return groupBelongsToContext(g, ctx); });",
  "      if (ctx.kind === 'resident' && mem && mem.length) {\n" +
  "        try {\n" +
  "          var orgGroups = await api('/rest/v1/groups?select=id,name,description,kind,visibility,owner_id,created_at,institution_id,business_id,hood_id&or=(institution_id.not.is.null,business_id.not.is.null)&id=in.(' + mem.map(function (x) { return x.group_id; }).join(',') + ')');\n" +
  "          all = (all || []).concat(orgGroups || []);\n" +
  "        } catch (oe) {}\n" +
  "      }\n" +
  "      all = (all || []).filter(function (g) { return groupBelongsToContext(g, ctx); });", 'loadGroups');

// Kurumlar: kurum/işletme hesabındayken kurum hesabı açma çağrısı gösterilmez
a = rep(a,
  "    var empty = !k.loading && !k.error && !k.rows.length;\n",
  "    var empty = !k.loading && !k.error && !k.rows.length;\n    var orgMode = !!(activeInstitutionAccount() || currentBusinessAccount());\n", 'kurumlar orgMode');
{
  const s = a.indexOf("'Belediye veya muhtarlık henüz Mahallemiz’de resmî hesap açmamış.");
  const endMark = "Muhtar hesabı aç</button></div></div></section>' :";
  const e = a.indexOf(endMark, s);
  if (s < 0 || e < 0) throw new Error('kurumlar boş durum');
  a = a.slice(0, s) +
    "'Belediye veya muhtarlık henüz Mahallemiz’de resmî hesap açmamış.' + (orgMode ? '</div></section>' :\n" +
    "          ' Kurum yetkilisiysen ücretsiz hesap başvurusu yapabilirsin.' +\n" +
    "          '<div class=\"prod-row\" style=\"justify-content:center;margin-top:12px\"><button class=\"prod-btn sm\" data-kurum-account=\"belediye\">Belediye hesabı aç</button>' +\n" +
    "          '<button class=\"prod-btn ghost sm\" data-kurum-account=\"muhtar\">Muhtar hesabı aç</button></div></div></section>') :" +
    a.slice(e + endMark.length);
}
a = rep(a,
  "      '<p class=\"prod-note\" style=\"margin-top:14px\">Kurum hesapları ücretsizdir. Resmî hesap açmak için sakin girişi ve yetki belgesi gerekir.</p>';",
  "      (orgMode ? '' : '<p class=\"prod-note\" style=\"margin-top:14px\">Kurum hesapları ücretsizdir. Resmî hesap açmak için sakin girişi ve yetki belgesi gerekir.</p>');", 'kurumlar not');
a = a.split('type="button">Bilgileri gör</button>').join('type="button">Profili gör</button>');

// İşletme listesi: işletmeye tıklayınca profili açılır; web sayfası ayrı bağlantı
{
  const s = a.indexOf("              (x.site_slug ? '<span class=\"prod-biz-open\">Siteyi aç ↗</span>' : '');");
  const endMark = "              : '<div class=\"prod-biz\">' + inner + '</div>';";
  const e = a.indexOf(endMark, s);
  if (s < 0 || e < 0) throw new Error('işletme listesi');
  a = a.slice(0, s) +
    "              '';\n" +
    "            return '<div class=\"prod-biz prod-biz-row\"><button type=\"button\" class=\"prod-biz-main\" data-acct=\"business:' + esc(x.id) + '\">' + inner + '</button>' +\n" +
    "              (x.site_slug ? '<a class=\"prod-biz-open\" href=\"https://' + esc(x.site_slug) + '.mahallemiz.net/\" target=\"_blank\" rel=\"noopener\">Siteyi aç ↗</a>' : '') + '</div>';" +
    a.slice(e + endMark.length);
}
// Mobil işletmeler menüsü: işletmeye dokununca profili
a = rep(a,
  "      return '<button type=\"button\" class=\"prod-tabmenu-item\" data-mobile-biz-all=\"1\"><span class=\"prod-tabmenu-ic\">' + icon('store', 16) + '</span><span class=\"prod-tabmenu-txt\"><b>' + esc(x.name) + '</b>",
  "      return '<button type=\"button\" class=\"prod-tabmenu-item\" data-acct=\"business:' + esc(x.id) + '\"><span class=\"prod-tabmenu-ic\">' + icon('store', 16) + '</span><span class=\"prod-tabmenu-txt\"><b>' + esc(x.name) + '</b>", 'mobil işletme');

// İş ilanları modülüne hesap bağlamı
a = rep(a,
  "var jobsMod = window.MHMods.jobs({ confirm:",
  "var jobsMod = window.MHMods.jobs({ orgMode: function () { return !!(activeInstitutionAccount() || currentBusinessAccount()); }, confirm:", 'jobs ctx');
save('prod/app.js', a);

/* ---------------- app-jobs.js ---------------- */
let j = load('prod/app-jobs.js');
j = rep(j,
  "      var apply = x.mine ? '<span class=\"jb-own\">Senin işletmenin ilanı</span>'\n        : x.applied",
  "      var apply = x.mine ? '<span class=\"jb-own\">Senin işletmenin ilanı</span>'\n        : orgMode() ? ''\n        : x.applied", 'jobs apply');
j = rep(j,
  "<div class=\"jb-biz\"><b>' + esc(x.business_name) + '</b>'",
  "<div class=\"jb-biz\"><b><button type=\"button\" class=\"acct-link\" data-acct=\"business:' + esc(x.business_id) + '\">' + esc(x.business_name) + '</button></b>'", 'jobs biz link');
j = rep(j,
  "      var mine = j.mine.length ?",
  "      var mine = (j.mine.length && !orgMode()) ?", 'jobs mine');
j = rep(j,
  "'<p class=\"jb-note\">Başvurduğunda",
  "(orgMode() ? '<p class=\"jb-note\">İlanlara sakin hesabınla başvurabilirsin. Başvurmak için sakin hesabına geç.</p>' : '<p class=\"jb-note\">Başvurduğunda", 'jobs note1');
j = rep(j,
  "anonim numaranla görür.</p>';",
  "anonim numaranla görür.</p>');", 'jobs note2');
j = rep(j,
  "    var state = ctx.state, api = ctx.api, esc = ctx.esc, icon = ctx.icon, toast = ctx.toast;",
  "    var state = ctx.state, api = ctx.api, esc = ctx.esc, icon = ctx.icon, toast = ctx.toast;\n    function orgMode() { return !!(ctx.orgMode && ctx.orgMode()); }", 'jobs orgMode fn');
save('prod/app-jobs.js', j);

/* ---------------- app-feed.js ---------------- */
let f = load('prod/app-feed.js');
f = rep(f,
  "if (state.feed.guestMode) { toast('Misafir mahallede oy veremezsin.'); return; }",
  "if (state.feed.guestMode) { toast('Misafir mahallede oy veremezsin.'); return; }\n          if (!inResidentContext()) { toast('Ankete sakin hesabınla oy verebilirsin. Önce sakin hesabına geç.'); return; }", 'poll');
f = rep(f,
  "if (state.feed.guestMode) { toast('Misafir mahallede katılım bildiremezsin.'); return; }",
  "if (state.feed.guestMode) { toast('Misafir mahallede katılım bildiremezsin.'); return; }\n          if (!inResidentContext()) { toast('Etkinliğe katılımı sakin hesabınla bildirebilirsin. Önce sakin hesabına geç.'); return; }", 'rsvp');
save('prod/app-feed.js', f);

/* ---------------- app-account.js ---------------- */
let c = load('prod/app-account.js');
c = rep(c,
  "b.push('<button type=\"button\" class=\"prod-btn sm\" data-view=\"profile\">' + icon('gear', 14) + ' Gizlilik ayarlarım</button>');",
  "b.push('<button type=\"button\" class=\"prod-btn sm\" data-open-settings=\"1\">' + icon('gear', 14) + ' Gizlilik ayarlarım</button>');", 'self settings');
{
  const lines = c.split('\n');
  const i = lines.findIndex(l => l.indexOf('data-dm-start="resident:') > -1);
  if (i < 0 || lines[i + 1].indexOf('b.push(d.blocked') < 0 || lines[i + 4].indexOf('data-acct-report="profile:') < 0) throw new Error('resident actions');
  const ind = lines[i].match(/^\s*/)[0];
  const msgBtn = lines[i].trim().replace(/^if \(window\.MHDM && !resident\) /, '');
  const blockLines = lines.slice(i + 1, i + 4).map(l => l.trim()).join(' ');
  const reportLine = lines[i + 4].trim();
  const repl = [
    ind + "if (window.MHDM && !resident) { if (d.org_dm_reason) b.push('<span class=\"acct-muted acct-dm-note\">' + esc(d.org_dm_reason) + '</span>'); else " + msgBtn + " }",
    ind + "if (resident) " + blockLines,
    ind + "else if (ctxIds().biz) b.push(d.biz_blocked",
    ind + "  ? '<button type=\"button\" class=\"prod-btn sm ghost\" data-acct-resblock=\"0:' + esc(d.id) + '\">Engeli kaldır</button>'",
    ind + "  : '<button type=\"button\" class=\"prod-btn sm ghost\" data-acct-resblock=\"1:' + esc(d.id) + '\">Sakini engelle</button>');",
    ind + reportLine
  ];
  lines.splice(i, 5, ...repl);
  c = lines.join('\n');
}
c = rep(c,
  "[data-acct-bizunblock], [data-acct-manage]');",
  "[data-acct-bizunblock], [data-acct-manage], [data-acct-resblock]');", 'selector');
c = rep(c,
  "      if (ds.acctBizblock) { e.preventDefault(); openBizBlock(ds.acctBizblock); return; }",
  "      if (ds.acctBizblock) { e.preventDefault(); openBizBlock(ds.acctBizblock); return; }\n" +
  "      if (ds.acctResblock) {\n" +
  "        e.preventDefault();\n" +
  "        var rb = ds.acctResblock.split(':'), bz = ctxIds().biz;\n" +
  "        if (!bz || !rb[1]) return;\n" +
  "        if (rb[0] === '1') {\n" +
  "          var okRb = await ctx.siteConfirm({ title: 'Bu sakini engelle?', text: 'İşletmen bu sakinle mesajlaşamaz. Engeli istediğin zaman kaldırabilirsin.', confirmLabel: 'Engelle', cancelLabel: 'Vazgeç', danger: true });\n" +
  "          if (!okRb) return;\n" +
  "        }\n" +
  "        try {\n" +
  "          await api('/rest/v1/rpc/dm_business_block_resident', { method: 'POST', body: JSON.stringify({ p_business_id: bz, p_profile_id: rb[1], p_block: rb[0] === '1' }) });\n" +
  "          dropCache(); toast(rb[0] === '1' ? 'Sakin engellendi.' : 'Engel kaldırıldı.'); reload();\n" +
  "        } catch (err) { toast(err.message || 'İşlem tamamlanamadı.'); }\n" +
  "        return;\n" +
  "      }", 'resblock handler');
c = rep(c,
  "      if (popEl) popEl.hidden = true;\n      var back =",
  "      if (popEl) popEl.hidden = true;\n      state.tabMenu = null;\n      var back =", 'open tabmenu');
c = c.split("href=\"/isletme?slug=' + encodeURIComponent(d.site_slug) + '\"").join("href=\"https://' + encodeURIComponent(d.site_slug) + '.mahallemiz.net/\"");
save('prod/app-account.js', c);

/* ---------------- app-institution.js ---------------- */
let ins = load('prod/app-institution.js');
ins = rep(ins, 'Bu bilgiler kurum kartındaki “Bilgileri gör” penceresinde herkese açık gösterilir.', 'Bu bilgiler kurumun profil sayfasında herkese açık gösterilir.', 'inst text');
save('prod/app-institution.js', ins);

/* ---------------- legal.html ---------------- */
let lg = load('prod/legal.html');
lg = rep(lg,
  'E-posta adresiniz, telefonunuz, adresiniz ve tam soyadınız hiçbir zaman gösterilmez.',
  'E-posta adresiniz, telefonunuz ve adresiniz hiçbir zaman gösterilmez. Tam soyadınız diğer kullanıcılara gösterilmez; yalnızca sizi üye numaranızla ekleyen ya da üyesi olduğunuz grubun, sitenin veya çalıştığınız işletmenin yöneticileri, yönetim amacıyla tam adınızı görebilir.', 'legal');
save('prod/legal.html', lg);

/* ---------------- styles.css ---------------- */
let css = load('prod/styles.css');
if (css.indexOf('.prod-biz-main') < 0) {
  css += '\n/* İşletme listesi: satır profili açar, site bağlantısı ayrı */\n' +
    '.prod-biz-row .prod-biz-main { display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0; background: none; border: 0; padding: 0; margin: 0; text-align: left; color: inherit; font: inherit; cursor: pointer; border-radius: 10px; }\n' +
    '.prod-biz-row .prod-biz-main:hover b { text-decoration: underline; }\n' +
    '.prod-biz-row .prod-biz-main:focus-visible { outline: 2px solid var(--prod-brand); outline-offset: 2px; }\n' +
    '.prod-biz-row .prod-biz-open { flex: none; text-decoration: none; }\n' +
    '.acct-dm-note { align-self: center; font-size: 13px; }\n';
}
save('prod/styles.css', css);
console.log('tamam');
