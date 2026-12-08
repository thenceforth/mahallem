// Kurum grupları: davetli, izinli açma, sohbette kurum adı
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

/* app-messages.js: sohbet RPC üzerinden, kurum mesajı kurum adıyla */
let m = load('prod/app-messages.js');
m = rep(m,
  "c.messages = await api('/rest/v1/group_messages?select=id,sender_id,sender_display,body,edited_at,created_at&group_id=eq.' + encodeURIComponent(c.groupId) + '&order=created_at.asc&limit=100') || [];",
  "c.messages = await api('/rest/v1/rpc/group_chat_messages', { method: 'POST', body: JSON.stringify({ p_group_id: c.groupId, p_limit: 100 }) }) || [];", 'chat load');
m = rep(m,
  "        var mine = m.sender_id === state.session.user_id;",
  "        var mine = !!m.is_mine;\n" +
  "        var senderKey = m.org_kind ? m.org_kind + ':' + m.org_id : (m.sender_ref ? 'resident:' + m.sender_ref : '');\n" +
  "        var senderName = m.org_kind ? (m.sender_display || 'Kurum') : publicName(m.sender_display || 'Komşu');", 'chat mine');
m = rep(m,
  "(mine ? '' : '<div class=\"chat-sender\"><button type=\"button\" class=\"acct-link\" data-acct=\"resident:' + esc(m.sender_id) + '\">' + esc(publicName(m.sender_display || 'Komşu')) + '</button></div>')",
  "(mine ? '' : '<div class=\"chat-sender\">' + (senderKey ? '<button type=\"button\" class=\"acct-link\" data-acct=\"' + esc(senderKey) + '\">' + esc(senderName) + '</button>' : esc(senderName)) + (m.org_kind ? ' <span class=\"chat-org-badge\">' + (m.org_kind === 'institution' ? 'Kurum' : 'İşletme') + '</span>' : '') + '</div>')", 'chat sender');
save('prod/app-messages.js', m);

/* app.js */
let a = load('prod/app.js');
a = rep(a,
  "institution_members?select=role,status,can_publish,institution:",
  "institution_members?select=role,status,can_publish,can_create_groups,institution:", 'inst select');
a = rep(a,
  "        inst.can_publish = !!x.can_publish;\n",
  "        inst.can_publish = !!x.can_publish;\n        inst.can_create_groups = x.role === 'sahip' || !!x.can_create_groups;\n", 'inst perm');
a = rep(a,
  "    return '<div class=\"prod-page-h\"><div><p class=\"prod-eyebrow\">Mahalle toplulukları</p><h1 class=\"prod-title\">Gruplarım</h1>' +\n" +
  "      '<p class=\"prod-sub\">Üye olduğun gruplar ve mahallendeki açık topluluklar.</p></div>' +\n" +
  "      '<button class=\"prod-btn sm\" data-group-new=\"1\">+ Yeni grup</button></div>' +",
  "    var instG = activeInstitutionAccount();\n" +
  "    var canNewGroup = !instG || !!instG.can_create_groups;\n" +
  "    return '<div class=\"prod-page-h\"><div><p class=\"prod-eyebrow\">' + (instG ? 'Kurum grupları' : 'Mahalle toplulukları') + '</p><h1 class=\"prod-title\">Gruplarım</h1>' +\n" +
  "      '<p class=\"prod-sub\">' + (instG ? 'Kurumunun gruplarına yalnızca davetle ve yönetici onayıyla katılınır; mahallede keşfet listesinde görünmez.' : 'Üye olduğun gruplar ve mahallendeki açık topluluklar.') + '</p></div>' +\n" +
  "      (canNewGroup ? '<button class=\"prod-btn sm\" data-group-new=\"1\">+ Yeni grup</button>' : '') + '</div>' +\n" +
  "      (!canNewGroup ? '<p class=\"prod-note\" style=\"margin:-4px 0 12px\">Kurum adına grup açma iznin yok. Kurum sahibi, Kurumu yönet → Ekip bölümünden “Grup açma izni” verebilir.</p>' : '') +", 'groups head');
// Kurum bağlamında form: tür sınırlı, görünürlük kilitli
a = rep(a,
  "          '<option value=\"topluluk\">Topluluk</option><option value=\"site\">Site yönetimi</option><option value=\"veli\">Veli grubu</option><option value=\"okul\">Okul</option><option value=\"hobi\">Hobi</option><option value=\"diger\">Diğer</option></select></label>' +\n" +
  "          '<label class=\"prod-field\" style=\"flex:1\"><span>Görünürlük</span><select class=\"prod-select\" id=\"group-visibility\">' +\n" +
  "          '<option value=\"hood\">Mahalle (herkes görebilir)</option><option value=\"invite\">Davetli</option><option value=\"private\">Özel</option></select><small id=\"group-visibility-hint\"></small></label></div>' +",
  "          (instG ? '<option value=\"topluluk\">Topluluk</option><option value=\"diger\">Diğer</option>' : '<option value=\"topluluk\">Topluluk</option><option value=\"site\">Site yönetimi</option><option value=\"veli\">Veli grubu</option><option value=\"okul\">Okul</option><option value=\"hobi\">Hobi</option><option value=\"diger\">Diğer</option>') + '</select></label>' +\n" +
  "          (instG\n" +
  "            ? '<label class=\"prod-field\" style=\"flex:1\"><span>Görünürlük</span><select class=\"prod-select\" id=\"group-visibility\" data-locked=\"1\" disabled><option value=\"invite\">Davetli — davet ve onayla</option></select><small id=\"group-visibility-hint\">Kurum grupları her zaman davetlidir.</small></label></div>'\n" +
  "            : '<label class=\"prod-field\" style=\"flex:1\"><span>Görünürlük</span><select class=\"prod-select\" id=\"group-visibility\">' +\n" +
  "              '<option value=\"hood\">Mahalle (herkes görebilir)</option><option value=\"invite\">Davetli</option><option value=\"private\">Özel</option></select><small id=\"group-visibility-hint\"></small></label></div>') +", 'group form');
a = rep(a,
  "    if (!kind || !vis) return;\n    if (kind.value === 'site'",
  "    if (!kind || !vis || vis.dataset.locked) return;\n    if (kind.value === 'site'", 'sync lock');
save('prod/app.js', a);

/* app-institution.js: Grup açma izni */
let i = load('prod/app-institution.js');
i = rep(i,
  "'<label class=\"inst-publish-toggle\" title=\"Kurum adına sakinlerle mesajlaşabilir\"><input type=\"checkbox\" data-inst-member-message=\"' + m.profile_id + '\" ' + (m.can_message ? 'checked' : '') + '><span>Mesaj izni</span></label>' +",
  "'<label class=\"inst-publish-toggle\" title=\"Kurum adına sakinlerle mesajlaşabilir\"><input type=\"checkbox\" data-inst-member-message=\"' + m.profile_id + '\" ' + (m.can_message ? 'checked' : '') + '><span>Mesaj izni</span></label>' +\n" +
  "            '<label class=\"inst-publish-toggle\" title=\"Kurum adına davetli grup açabilir\"><input type=\"checkbox\" data-inst-member-groups=\"' + m.profile_id + '\" ' + (m.can_create_groups ? 'checked' : '') + '><span>Grup açma izni</span></label>' +", 'inst toggle');
i = rep(i,
  "      document.querySelectorAll('[data-inst-member-remove]').forEach(function (b) {",
  "      document.querySelectorAll('[data-inst-member-groups]').forEach(function (box) {\n" +
  "        box.onchange = async function () {\n" +
  "          try {\n" +
  "            await api('/rest/v1/rpc/institution_member_set_groups', { method: 'POST', body: JSON.stringify({ p_institution_id: row.id, p_profile_id: box.dataset.instMemberGroups, p_can_create: box.checked }) });\n" +
  "            toast(box.checked ? 'Grup açma izni açıldı.' : 'Grup açma izni kapatıldı.');\n" +
  "          } catch (err) { toast(err.message || 'Yetki güncellenemedi.'); box.checked = !box.checked; }\n" +
  "        };\n" +
  "      });\n" +
  "      document.querySelectorAll('[data-inst-member-remove]').forEach(function (b) {", 'inst handler');
save('prod/app-institution.js', i);

let css = load('prod/styles.css');
if (css.indexOf('.chat-org-badge') < 0) {
  css += '.chat-org-badge { display: inline-block; margin-left: 4px; padding: 0 6px; border-radius: 999px; background: var(--prod-brand-soft, rgba(0,0,0,.06)); color: var(--prod-brand); font-size: 10.5px; font-weight: 700; vertical-align: middle; }\n';
  save('prod/styles.css', css);
}
console.log('tamam');
