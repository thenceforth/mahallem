// İşlem e-postalarının ortak sosyal medya bloğu.
// E-posta istemcileri için tablo tabanlı, satır içi stilli ve görsel gerektirmeyen yapı.
const SOCIAL_LINKS = [
  {
    label: 'X',
    href: 'https://x.com/mahallemiznet',
    color: '#17211D',
    background: '#F2F5F3',
    border: '#DCE5DF'
  },
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/mahallemiz_net/',
    color: '#9B3965',
    background: '#FCF1F5',
    border: '#F0DCE5'
  },
  {
    label: 'Facebook',
    href: 'https://www.facebook.com/mahallemiznet/',
    color: '#185FA8',
    background: '#EFF5FC',
    border: '#DCE9F7'
  },
  {
    label: 'TikTok',
    href: 'https://www.tiktok.com/@mahallemiz.net',
    color: '#1D2A2A',
    background: '#F1F5F4',
    border: '#DCE7E3'
  },
  {
    label: 'YouTube',
    href: 'https://www.youtube.com/@mahallemiznet',
    color: '#B52E28',
    background: '#FDF1F0',
    border: '#F3DAD7'
  }
];

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function socialFollowHtml() {
  function buttonCell(item) {
    return '<td style="padding:0 5px 5px 0;mso-padding-alt:0 5px 5px 0;">' +
      '<a href="' + escapeAttr(item.href) + '" target="_blank" rel="noopener" ' +
      'aria-label="Mahallemiz ' + escapeAttr(item.label) + ' hesabı" ' +
      'style="display:inline-block;padding:7px 10px;border:1px solid ' + item.border + ';border-radius:999px;' +
      'background:' + item.background + ';color:' + item.color + ';font-family:Arial,Helvetica,sans-serif;' +
      'font-size:11px;line-height:1.25;font-weight:700;text-decoration:none;white-space:nowrap;">' +
      escapeAttr(item.label) + '</a></td>';
  }
  const firstRow = SOCIAL_LINKS.slice(0, 3).map(buttonCell).join('');
  const secondRow = SOCIAL_LINKS.slice(3).map(buttonCell).join('');

  return '<div style="margin:18px 0 0;padding:16px 0 0;border-top:1px solid #E4DDCF;">' +
    '<p style="margin:0 0 9px;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.4;' +
    'font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#1B5E4A;">Bizi takip edin · Follow us</p>' +
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;mso-table-lspace:0;mso-table-rspace:0;">' +
    '<tr>' + firstRow + '</tr><tr>' + secondRow + '</tr></table>' +
    '<p style="margin:7px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.5;color:#8A948E;">' +
    'Mahalle gündemi, yeni mahalleler ve etkinlikler.</p></div>';
}

export function socialFollowText() {
  return 'Bizi takip edin / Follow us:\n' +
    SOCIAL_LINKS.map(function (item) {
      return item.label + ': ' + item.href;
    }).join('\n');
}
