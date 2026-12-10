// Mahallemiz otomatik e-postaları için ortak yerleşim.
// Tüm kullanıcı e-postaları bu dosyadaki yerleşimi ve bileşenleri kullanır.
// Kurallar: tablo tabanlı, satır içi stil, dış görsel yok, koyu temada okunur,
// 390 px ekranda tek sütun. Sosyal medya bloğu email-social.js'ten gelir.
import { socialFollowHtml } from './email-social.js';

export function esc(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export const MAIL_COLORS = {
  ink: '#14231B', body: '#33443A', muted: '#66746B', brand: '#16694C', deep: '#0E4A35',
  mist: '#F1F5F2', line: '#DAE4DD', page: '#E8EEEA', card: '#FFFFFF',
  warnBg: '#FFF3DC', warnInk: '#7A4E14', dangerBg: '#FBE9E7', dangerInk: '#9C2B2B', okBg: '#E3F3EA', okInk: '#0E4A35'
};
const C = MAIL_COLORS;
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const SERIF = "Georgia,'Times New Roman',serif";

const TONES = {
  info: { bg: C.okBg, ink: C.okInk },
  warn: { bg: C.warnBg, ink: C.warnInk },
  danger: { bg: C.dangerBg, ink: C.dangerInk }
};

// Başlık: serif, sakin ve okunaklı.
export function mailHeading(text, level) {
  const size = level === 2 ? 20 : 26;
  return '<h' + (level || 1) + ' style="margin:0 0 14px;font-family:' + SERIF + ';font-size:' + size + 'px;line-height:1.25;font-weight:700;color:' + C.ink + ';">' + esc(text) + '</h' + (level || 1) + '>';
}

// Paragraf. html=true ise içerik hazır HTML kabul edilir.
export function mailP(content, opts) {
  const o = opts || {};
  const inner = o.html ? content : esc(content);
  return '<p style="margin:0 0 14px;font-size:' + (o.small ? 13 : 15.5) + 'px;line-height:1.65;color:' + (o.muted ? C.muted : C.body) + ';">' + inner + '</p>';
}

// Tam genişlikte mobil uyumlu buton.
export function mailButton(label, url, tone) {
  const bg = tone === 'danger' ? C.dangerInk : C.brand;
  return '<table role="presentation" cellpadding="0" cellspacing="0" border="0" class="mm-btn" style="margin:6px 0 18px;"><tr>' +
    '<td align="center" bgcolor="' + bg + '" style="border-radius:10px;background:' + bg + ';">' +
    '<a href="' + esc(url) + '" style="display:inline-block;padding:14px 26px;font-family:' + SANS + ';font-size:15.5px;font-weight:700;line-height:1.2;color:#FFFFFF;text-decoration:none;border-radius:10px;">' + esc(label) + '</a>' +
    '</td></tr></table>';
}

// Buton çalışmazsa kopyalanacak düz bağlantı.
export function mailLinkFallback(url, lead) {
  return '<p style="margin:0 0 14px;font-size:12.5px;line-height:1.6;color:' + C.muted + ';">' + esc(lead || 'Buton açılmazsa bu adresi tarayıcına yapıştır:') +
    '<br><a href="' + esc(url) + '" style="color:' + C.brand + ';word-break:break-all;">' + esc(url) + '</a></p>';
}

// Vurgu kutusu: info | warn | danger
export function mailCallout(html, tone) {
  const t = TONES[tone] || TONES.info;
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;"><tr>' +
    '<td style="background:' + t.bg + ';border-radius:10px;padding:13px 16px;font-size:14px;line-height:1.6;color:' + t.ink + ';">' + html + '</td></tr></table>';
}

// Etiket/değer satırları: [[etiket, değer], ...]
export function mailFacts(rows) {
  const body = rows.map(function (r, i) {
    const border = i ? 'border-top:1px solid ' + C.line + ';' : '';
    return '<tr><td style="' + border + 'padding:10px 16px;width:34%;font-size:12.5px;color:' + C.muted + ';vertical-align:top;">' + esc(r[0]) + '</td>' +
      '<td style="' + border + 'padding:10px 16px;font-size:14px;font-weight:600;color:' + C.ink + ';vertical-align:top;">' + esc(r[1]) + '</td></tr>';
  }).join('');
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 18px;background:' + C.mist + ';border:1px solid ' + C.line + ';border-radius:12px;">' + body + '</table>';
}

// Öne çıkan değer (ör. referans numarası).
export function mailCode(value, caption) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 18px;"><tr>' +
    '<td align="center" style="background:' + C.mist + ';border:1px dashed #9DB8AA;border-radius:12px;padding:16px;">' +
    (caption ? '<div style="font-size:12px;color:' + C.muted + ';margin-bottom:6px;">' + esc(caption) + '</div>' : '') +
    '<div style="font-family:Consolas,Menlo,monospace;font-size:22px;font-weight:700;letter-spacing:.08em;color:' + C.deep + ';">' + esc(value) + '</div></td></tr></table>';
}

// Türkçe / İngilizce ayırıcı.
export function mailLangSplit(enHtml) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 22px;"><tr><td style="border-top:1px solid ' + C.line + ';font-size:0;line-height:0;">&nbsp;</td></tr></table>' +
    '<div lang="en">' + enHtml + '</div>';
}

// Rozet: küçük etiket.
export function mailBadge(text, tone) {
  const t = TONES[tone] || TONES.info;
  return '<div style="margin:0 0 14px;"><span style="display:inline-block;background:' + t.bg + ';color:' + t.ink + ';border-radius:999px;padding:5px 12px;font-family:' + SANS + ';font-size:12px;font-weight:700;">' + esc(text) + '</span></div>';
}

/**
 * Tam e-posta belgesi.
 * opts: { lang, preheader, badge, badgeTone, title, bodyHtml, footerNote, social (varsayılan true), internal }
 */
export function renderEmail(opts) {
  const o = opts || {};
  const internal = !!o.internal;
  const social = o.social !== false && !internal;
  const pre = o.preheader ? '<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;font-size:1px;line-height:1px;">' + esc(o.preheader) + '&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>' : '';
  const header = '<tr><td class="mm-px" style="background:' + C.deep + ';padding:22px 32px;">' +
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>' +
    '<td width="38" height="38" align="center" valign="middle" bgcolor="#F1F5F2" style="width:38px;height:38px;border-radius:10px;background:#F1F5F2;"><img src="https://mahallemiz.net/brand/logo-mark-64.png?v=4" width="34" height="34" alt="Mahallemiz" style="display:block;border:0;border-radius:8px;"></td>' +
    '<td style="padding-left:12px;font-family:' + SANS + ';">' +
    '<div style="font-size:19px;font-weight:800;letter-spacing:-.02em;color:#FFFFFF;line-height:1.1;">Mahallemiz</div>' +
    '<div style="font-size:12px;color:#A9CDBB;margin-top:3px;">' + (internal ? 'Dahili bildirim' : 'Mahallenin komşuluk ağı') + '</div></td>' +
    '</tr></table></td></tr>';
  const main = '<tr><td class="mm-px" style="padding:32px 32px 14px;font-family:' + SANS + ';">' +
    (o.badge ? mailBadge(o.badge, o.badgeTone) : '') +
    (o.title ? mailHeading(o.title, 1) : '') +
    (o.bodyHtml || '') + '</td></tr>';
  const footer = '<tr><td class="mm-px" style="background:' + C.mist + ';border-top:1px solid ' + C.line + ';padding:22px 32px 26px;font-family:' + SANS + ';font-size:12.5px;line-height:1.65;color:' + C.muted + ';">' +
    (internal ? '<div>Mahallemiz iç bildirimi. Kullanıcılara iletilmez.</div>' :
      '<div style="color:' + C.ink + ';font-weight:700;">Mahallemiz</div>' +
      '<div><a href="https://mahallemiz.net" style="color:' + C.brand + ';text-decoration:none;">mahallemiz.net</a> · <a href="mailto:destek@mahallemiz.net" style="color:' + C.brand + ';text-decoration:none;">destek@mahallemiz.net</a></div>') +
    (social ? socialFollowHtml() : '') +
    (o.footerNote ? '<div style="margin-top:12px;">' + o.footerNote + '</div>' : '') +
    (internal ? '' : '<div style="margin-top:12px;font-size:11.5px;color:#7C8A82;">Bu e-posta noreply@mahallemiz.net adresinden otomatik gönderildi.' + (o.en ? ' · This is an automated email from noreply@mahallemiz.net.' : '') + '</div>') +
    '</td></tr>';
  return '<!doctype html><html lang="' + (o.lang || 'tr') + '"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">' +
    '<title>' + esc(o.title || 'Mahallemiz') + '</title>' +
    '<style>@media only screen and (max-width:480px){.mm-px{padding-left:20px!important;padding-right:20px!important}.mm-btn,.mm-btn td,.mm-btn a{width:100%!important;box-sizing:border-box}}</style>' +
    '</head><body style="margin:0;padding:0;background:' + C.page + ';">' + pre +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' + C.page + ';"><tr><td align="center" style="padding:24px 12px;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;background:' + C.card + ';border-radius:16px;overflow:hidden;border:1px solid ' + C.line + ';">' +
    header + main + footer +
    '</table></td></tr></table></body></html>';
}
