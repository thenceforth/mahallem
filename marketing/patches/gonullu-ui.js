// Gönüllü grup modülleri — app.js, index.html, legal.html, styles.css bağlantıları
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

let a = load('prod/app.js');
// modül
{
  const i = a.indexOf('  var accountMod = window.MHMods.account(');
  if (i < 0) throw new Error('accountMod');
  a = a.slice(0, i) +
    "  var teamMod = window.MHMods.team({ state: state, esc: function () { return esc.apply(this, arguments); }, icon: function () { return icon.apply(this, arguments); }, api: function () { return api.apply(this, arguments); }, toast: function () { return toast.apply(this, arguments); }, renderApp: function () { return renderApp.apply(this, arguments); }, activeInstitutionAccount: function () { return activeInstitutionAccount.apply(this, arguments); }, currentBusinessAccount: function () { return currentBusinessAccount.apply(this, arguments); }, siteConfirm: function () { return siteConfirm.apply(this, arguments); }, sitePrompt: function () { return sitePrompt.apply(this, arguments); }, loadGroups: function () { return loadGroups.apply(this, arguments); } });\n" +
    a.slice(i);
}
a = rep(a,
  "  function groupKindLabel(kind) {\n",
  "  function groupKindLabel(kind) {\n    if (teamMod && teamMod.kindLabel(kind)) return teamMod.kindLabel(kind);\n", 'kind label');
a = rep(a,
  "      (!canNewGroup ? '<p class=\"prod-note\" style=\"margin:-4px 0 12px\">Kurum adına grup açma iznin yok. Kurum sahibi, Kurumu yönet → Ekip bölümünden “Grup açma izni” verebilir.</p>' : '') +",
  "      (!canNewGroup ? '<p class=\"prod-note\" style=\"margin:-4px 0 12px\">Kurum adına grup açma iznin yok. Kurum sahibi, Kurumu yönet → Ekip bölümünden “Grup açma izni” verebilir.</p>' : '') +\n      teamMod.requestsSection() +", 'requests section');
a = rep(a,
  "(instG ? '<option value=\"topluluk\">Topluluk</option><option value=\"diger\">Diğer</option>' : '<option value=\"topluluk\">Topluluk</option><option value=\"site\">Site yönetimi</option><option value=\"veli\">Veli grubu</option><option value=\"okul\">Okul</option><option value=\"hobi\">Hobi</option><option value=\"diger\">Diğer</option>') + '</select></label>' +",
  "(instG ? '<option value=\"topluluk\">Topluluk</option>' + teamMod.kindOptions(true) + '<option value=\"diger\">Diğer</option>' : '<option value=\"topluluk\">Topluluk</option><option value=\"site\">Site yönetimi</option><option value=\"veli\">Veli grubu</option><option value=\"okul\">Okul</option><option value=\"hobi\">Hobi</option>' + (currentBusinessAccount() ? '' : teamMod.kindOptions(false)) + '<option value=\"diger\">Diğer</option>') + '</select></label>' +", 'kind options');
a = rep(a,
  "              '<option value=\"hood\">Mahalle (herkes görebilir)</option><option value=\"invite\">Davetli</option><option value=\"private\">Özel</option></select><small id=\"group-visibility-hint\"></small></label></div>') +",
  "              '<option value=\"hood\">Mahalle (herkes görebilir)</option><option value=\"invite\">Davetli</option><option value=\"private\">Özel</option></select><small id=\"group-visibility-hint\"></small></label></div>') +\n" +
  "          '<p class=\"prod-note team-kind-info\" id=\"team-kind-info\" hidden></p>' + (instG || currentBusinessAccount() ? '' : teamMod.instSelectHtml()) +", 'inst select');
a = rep(a,
  "    if (groupKind) { groupKind.onchange = syncGroupVisibility; syncGroupVisibility(); }",
  "    if (groupKind) { groupKind.onchange = syncGroupVisibility; syncGroupVisibility(); }\n    teamMod.afterFormRender();", 'after form');
a = rep(a,
  "    var visibility = (groupKind === 'site' || groupKind === 'veli') ? 'private' : document.getElementById('group-visibility').value;\n",
  "    var visibility = (groupKind === 'site' || groupKind === 'veli') ? 'private' : document.getElementById('group-visibility').value;\n" +
  "    if (teamMod.isTeamKind(groupKind) && !activeInstitutionAccount()) {\n" +
  "      try {\n" +
  "        var sentReq = await teamMod.submitRequest(name, document.getElementById('group-desc').value.trim(), groupKind);\n" +
  "        if (sentReq) { state.groups.formOpen = false; renderApp(); }\n" +
  "      } catch (reqErr) { toast(reqErr.message || 'Başvuru gönderilemedi.'); }\n" +
  "      return;\n" +
  "    }\n", 'create hook');
a = rep(a,
  "    return P.head + P.admin + P.members",
  "    return P.head + teamMod.panel(state.groups.detail.group) + P.admin + P.members", 'detail panel');
a = rep(a,
  "        var rows = await api('/rest/v1/groups?select=id,name,description,kind,visibility,owner_id,created_at&id=eq.' + encodeURIComponent(id));",
  "        var rows = await api('/rest/v1/groups?select=id,name,description,kind,visibility,owner_id,created_at,institution_id,business_id,hood_id&id=eq.' + encodeURIComponent(id));", 'detail select');
a = rep(a,
  "      var canManage = group.owner_id === state.session.user_id || !!(self && (self.role === 'kurucu' || self.role === 'yonetici'));",
  "      var instMgr = activeInstitutionAccount();\n" +
  "      var canManage = group.owner_id === state.session.user_id || !!(self && (self.role === 'kurucu' || self.role === 'yonetici')) || !!(instMgr && group.institution_id && instMgr.id === group.institution_id && instMgr.can_create_groups);", 'canManage');
save('prod/app.js', a);

let ix = load('prod/index.html');
ix = rep(ix, '<script src="app-dm.js?v=1"></script>', '<script src="app-dm.js?v=1"></script><script src="app-team.js?v=1"></script>', 'index');
save('prod/index.html', ix);

let lg = load('prod/legal.html');
lg = rep(lg, '      <h3>11. Değişiklikler</h3>',
  '      <p><b>Gönüllü ekipleri:</b> Mahalle gönüllüleri, yaşlılara yardım ve afet toplanma ekipleri yalnızca bir belediye veya muhtarlığın çatısı altında, davetle kurulur. Yaşlılara yardım kayıtlarında açık adres, tam ad ve sağlık bilgisi tutulmaz; yalnızca sokak veya bölge yazılır. Kaydın ayrıntı notunu yalnızca o işi üstlenen gönüllü ve grup yöneticileri görür; kapanan kayıtların notları 30 gün sonra silinir. Afet yoklamasında verdiğiniz “Güvendeyim” veya “Yardım lazım” yanıtını ve notunuzu grup yöneticileri görür; notlar 90 gün sonra silinir. Gönüllü saatleriniz ve becerileriniz yalnızca grup yöneticilerine görünür.</p>\n      <h3>11. Değişiklikler</h3>', 'legal');
save('prod/legal.html', lg);

let css = load('prod/styles.css');
if (css.indexOf('.team-panel') < 0) {
  css += `
/* Gönüllü grup modülleri */
.team-panel { margin-bottom: 14px; }
.team-sub-h { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 18px 0 8px; }
.team-sub-h h3 { margin: 0; font-size: 15px; }
.team-stat { display: flex; align-items: baseline; gap: 8px; padding: 10px 12px; border: 1px solid var(--prod-line); border-radius: 12px; }
.team-stat b { font-size: 22px; }
.team-stat span { color: var(--prod-muted); font-size: 13px; }
.team-form { display: grid; gap: 8px; padding: 12px; border: 1px solid var(--prod-line); border-radius: 12px; margin-bottom: 10px; }
.team-form.team-inline { display: flex; flex-wrap: wrap; align-items: center; border: 0; padding: 0; }
.team-form.team-inline .prod-input, .team-form.team-inline .prod-select { flex: 1 1 180px; width: auto; }
.team-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; }
.team-item { padding: 12px 0; border-top: 1px solid var(--prod-line); }
.team-item p { margin: 6px 0 0; font-size: 14px; line-height: 1.5; }
.team-item-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.team-meta { display: block; color: var(--prod-muted); font-size: 12.5px; margin-top: 3px; }
.team-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 8px; }
.team-pill { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11.5px; font-weight: 700; background: rgba(0,0,0,.06); color: var(--prod-muted); white-space: nowrap; }
.team-pill--open { background: rgba(31,122,77,.12); color: #1F7A4D; }
.team-pill--busy, .team-pill--wait { background: rgba(176,112,20,.14); color: #8A5A10; }
.team-pill--done { background: rgba(40,90,160,.12); color: #2A5A9E; }
.team-list { display: grid; gap: 2px; }
.team-row { display: flex; align-items: baseline; gap: 10px; padding: 8px 0; border-top: 1px solid var(--prod-line); font-size: 14px; }
.team-row b { flex: 0 0 auto; min-width: 120px; }
.team-row span { flex: 1; color: var(--prod-muted); }
.team-row--help b, .team-row--help span { color: #A33A2A; }
.team-people { margin-top: 8px; display: grid; gap: 4px; }
.team-person { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 13.5px; }
.team-hours { display: flex; align-items: center; gap: 4px; }
.team-hours .prod-input { width: 76px; padding: 6px 8px; }
.team-hint { color: var(--prod-muted); font-size: 12.5px; margin: 4px 0 0; }
.team-warn { display: flex; gap: 6px; align-items: flex-start; padding: 10px 12px; border-radius: 12px; background: rgba(176,112,20,.10); font-size: 13px; line-height: 1.45; margin: 0 0 6px; }
.team-private { padding: 8px 10px; border-radius: 10px; background: rgba(0,0,0,.04); }
.team-check { padding: 14px; border: 1px solid var(--prod-line); border-radius: 14px; display: grid; gap: 8px; }
.team-check.live { border-color: #A33A2A; box-shadow: inset 4px 0 0 #A33A2A; }
.team-check-counts { display: flex; flex-wrap: wrap; gap: 14px; font-size: 14px; }
.team-check-counts b { font-size: 20px; margin-right: 3px; }
.team-check-counts .ok b { color: #1F7A4D; }
.team-check-counts .help b { color: #A33A2A; }
.team-help-btn { background: #A33A2A; border-color: #A33A2A; color: #fff; }
.team-req-row { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-top: 1px solid var(--prod-line); flex-wrap: wrap; }
.team-req-row small { display: block; color: var(--prod-muted); margin-top: 3px; }
.team-req-row p { margin: 6px 0 0; font-size: 14px; }
.team-req { margin-bottom: 14px; }
@media (max-width: 560px) { .team-row { flex-direction: column; gap: 2px; } .team-row b { min-width: 0; } }
`;
  save('prod/styles.css', css);
}
console.log('tamam');
