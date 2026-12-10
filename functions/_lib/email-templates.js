// Mahallemiz otomatik e-posta şablonları. Her fonksiyon { subject, html, text } döner.
// Yerleşim ve bileşenler email-layout.js'ten, sosyal medya bloğu email-social.js'ten gelir.
// Yeni şablon eklerken: kullanıcıya gidiyorsa renderEmail ile (sosyal footer dahil),
// ekip içiyse internal:true ile üret. Metin sürümünü de ver.
import { socialFollowText } from './email-social.js';
import {
  esc, renderEmail, mailP, mailButton, mailLinkFallback, mailCallout, mailFacts, mailCode, mailLangSplit, mailHeading
} from './email-layout.js';

const SIGN = '\n\nMahallemiz · mahallemiz.net · destek@mahallemiz.net';

function userText(lines) {
  return lines.filter(function (l) { return l != null; }).join('\n') + SIGN + '\n\n' + socialFollowText();
}

export function magicLinkEmail(p) {
  const rejectNote = 'Bu girişi sen istemediysen <a href="' + esc(p.rejectUrl) + '" style="color:#9C2B2B;font-weight:700;">bu ben değilim</a> de. · If this wasn’t you, <a href="' + esc(p.rejectUrl) + '" style="color:#9C2B2B;font-weight:700;">let us know</a>.';
  const body =
    mailP('Merhaba, Mahallemiz hesabına tek dokunuşla girebilirsin.') +
    mailButton('Güvenli giriş yap', p.verifyUrl) +
    mailP('Bağlantı tek kullanımlıktır ve kısa süre geçerlidir. Giriş isteğini sen yapmadıysan bu e-postayı yok sayabilirsin.', { small: true, muted: true }) +
    mailLangSplit(
      mailHeading('Your sign-in link is ready', 2) +
      mailP('Use the button below to securely sign in to your Mahallemiz account.') +
      mailButton('Sign in securely', p.verifyUrl) +
      mailP('This link is single-use and expires shortly. If you did not request it, you can ignore this email.', { small: true, muted: true })
    ) +
    mailLinkFallback(p.verifyUrl, 'Buton açılmazsa · If the button does not open:');
  return {
    subject: 'Mahallemiz giriş bağlantın hazır · Your Mahallemiz sign-in link',
    html: renderEmail({ title: 'Giriş bağlantın hazır', preheader: 'Tek kullanımlık güvenli giriş bağlantın. · Your single-use sign-in link.', bodyHtml: body, footerNote: rejectNote, en: true }),
    text: userText(['Mahallemiz giriş bağlantın hazır:', p.verifyUrl, '', 'Your Mahallemiz sign-in link:', p.verifyUrl, '', 'Bu girişi sen istemediysen: ' + p.rejectUrl, 'If this wasn’t you: ' + p.rejectUrl, '', 'Bağlantı tek kullanımlıktır. / This link is single-use.'])
  };
}

export function passwordRecoveryEmail(p) {
  const body =
    mailP('Hesabın için parola sıfırlama talebi aldık. Yeni parolanı belirlemek için butonu kullan.') +
    mailButton('Yeni parola belirle', p.verifyUrl) +
    mailCallout('Talebi sen yapmadıysan bir şey yapma. Bu e-postayı yok sayabilirsin, parolan değişmez.', 'warn') +
    mailP('Bağlantı tek kullanımlıktır ve kısa süre geçerlidir.', { small: true, muted: true }) +
    mailLangSplit(
      mailHeading('Reset your password', 2) +
      mailP('Use the button below to choose a new password for your Mahallemiz account.') +
      mailButton('Choose a new password', p.verifyUrl) +
      mailP('This link is single-use and expires shortly. If you did not request it, ignore this email and your password stays the same.', { small: true, muted: true })
    ) +
    mailLinkFallback(p.verifyUrl, 'Buton açılmazsa · If the button does not open:');
  return {
    subject: 'Mahallemiz parola sıfırlama · Reset your password',
    html: renderEmail({ badge: 'Güvenlik', badgeTone: 'warn', title: 'Parolanı sıfırla', preheader: 'Yeni parola belirlemek için bağlantın hazır. · Your password reset link.', bodyHtml: body, en: true }),
    text: userText(['Mahallemiz parola sıfırlama bağlantın:', p.verifyUrl, '', 'Reset your password:', p.verifyUrl, '', 'Talebi sen yapmadıysan yok sayabilirsin. / If you did not request this, ignore it.'])
  };
}

export function newDeviceEmail(p) {
  const body =
    mailP('Merhaba ' + esc(p.userName || 'komşu') + ', hesabına yeni bir cihazdan giriş yapıldı.', { html: true }) +
    mailFacts([['Cihaz', p.device], ['IP adresi', p.ip || '—'], ['Zaman', p.when]]) +
    mailP('Bu giriş sana aitse bir şey yapman gerekmez.') +
    mailCallout('Tanımadığın bir giriş mi? Hesabına gir, profilindeki cihaz listesinden oturumu kapat ve destek@mahallemiz.net adresine yaz.', 'warn') +
    mailButton('Mahallemiz’e git', 'https://mahallemiz.net/');
  return {
    subject: 'Yeni cihazdan giriş yapıldı · Mahallemiz',
    html: renderEmail({ badge: 'Güvenlik bildirimi', badgeTone: 'warn', title: 'Yeni cihazdan giriş yapıldı', preheader: p.device + ' · ' + p.when, bodyHtml: body }),
    text: userText(['Merhaba ' + (p.userName || 'komşu') + ', hesabına yeni bir cihazdan giriş yapıldı.', '', 'Cihaz: ' + p.device, 'IP: ' + (p.ip || '—'), 'Zaman: ' + p.when, '', 'Bu giriş sana aitse bir şey yapman gerekmez.', 'Tanımadığın bir girişse oturumu kapat ve destek@mahallemiz.net adresine yaz.', 'https://mahallemiz.net/'])
  };
}

// kind: resident | business | institution
export function approvalEmail(p) {
  const body =
    mailP(p.intro) +
    mailFacts([[p.factLabel, p.name], ['Durum', 'Onaylandı']]) +
    mailButton(p.label, p.url) +
    mailP('Mahallemiz’e giriş yaparak devam edebilirsin.', { small: true, muted: true });
  return {
    subject: p.subject,
    html: renderEmail({ badge: p.eyebrow, badgeTone: 'info', title: p.title, preheader: p.intro, bodyHtml: body }),
    text: userText([p.title, '', p.intro, '', p.label + ': ' + p.url])
  };
}

export function recoveryAckEmail(p) {
  const body =
    mailP('Merhaba ' + esc(p.contactName || 'komşu') + ', hesabına erişim sorunu için talebini aldık. Referans numaran:', { html: true }) +
    mailCode(p.reference, 'Referans numarası') +
    mailP('Güvenlik ekibimiz talebini inceleyecek. Kimlik doğrulaması için kayıtlı e-posta hesabına erişim, hesap bilgileri ve son cihaz hareketleri kontrol edilir.') +
    mailCallout('Destek ekibimiz senden asla parola, doğrulama kodu veya kimlik belgesi fotoğrafı istemez. Talebi sen başlatmadıysan bu e-postayı yok sayabilirsin.', 'warn') +
    mailButton('Kurtarma sayfası', 'https://mahallemiz.net/hesap-kurtarma');
  return {
    subject: 'Hesap kurtarma talebin alındı · ' + p.reference,
    html: renderEmail({ badge: 'Talep alındı', badgeTone: 'info', title: 'Hesap kurtarma talebin', preheader: 'Referans numaran: ' + p.reference, bodyHtml: body }),
    text: userText(['Hesap kurtarma talebin alındı. Referans numaran: ' + p.reference, '', 'Güvenlik ekibimiz talebini inceleyecek.', 'Destek ekibimiz senden asla parola, doğrulama kodu veya kimlik belgesi fotoğrafı istemez.', 'https://mahallemiz.net/hesap-kurtarma'])
  };
}

// Ekip içi: sade, sosyal blok yok.
export function recoverySupportEmail(row) {
  const body =
    mailFacts([
      ['Kayıtlı e-posta', row.email], ['İletişim e-postası', row.contact_email || '—'], ['Profil eşleşmesi', row.profile_id || 'Bulunamadı'],
      ['MH no', row.user_no || '—'], ['Görünen ad', row.display_name || '—'], ['Mahalle', row.hood || '—'],
      ['Talep türü', row.issue], ['IP', row.ip || '—']
    ]) +
    mailHeading('Açıklama', 2) +
    '<div style="white-space:pre-wrap;margin:0 0 16px;background:#F1F5F2;border:1px solid #DAE4DD;border-radius:10px;padding:13px 15px;font-size:14px;line-height:1.6;color:#14231B;">' + esc(row.details || '—') + '</div>' +
    mailCallout('Talep hesabı otomatik kilitlemez. Kimlik doğrulaması yapılmadan oturum veya 2FA sıfırlanmamalıdır.', 'warn');
  return {
    subject: '[KURTARMA] ' + row.reference + ' · ' + row.email,
    html: renderEmail({ internal: true, badge: 'Hesap kurtarma', badgeTone: 'warn', title: 'Talep · ' + row.reference, bodyHtml: body }),
    text: 'Hesap kurtarma talebi ' + row.reference + '\nKayıtlı e-posta: ' + row.email + '\nİletişim: ' + (row.contact_email || '-') + '\nProfil: ' + (row.profile_id || 'Bulunamadı') + '\nMH no: ' + (row.user_no || '-') + '\nAd: ' + (row.display_name || '-') + '\nMahalle: ' + (row.hood || '-') + '\nTür: ' + row.issue + '\nIP: ' + (row.ip || '-') + '\n\nAçıklama:\n' + (row.details || '-')
  };
}

export function institutionLeadEmail(p) {
  const body =
    mailFacts([
      ['Tür', p.kind], ['Kurum', p.name], ['İl / İlçe', p.il + ' / ' + p.ilce],
      ['Yetkili', p.contactName], ['E-posta', p.email], ['Telefon', p.phone || '-']
    ]) +
    mailHeading('Not', 2) +
    '<div style="white-space:pre-wrap;margin:0 0 16px;background:#F1F5F2;border:1px solid #DAE4DD;border-radius:10px;padding:13px 15px;font-size:14px;line-height:1.6;color:#14231B;">' + esc(p.note || '-') + '</div>';
  return {
    subject: 'Yeni kurum başvurusu: ' + p.name,
    html: renderEmail({ internal: true, badge: 'Kurum başvurusu', badgeTone: 'info', title: p.name, bodyHtml: body }),
    text: 'Yeni kurum başvurusu\n\nTür: ' + p.kind + '\nKurum: ' + p.name + '\nİl / İlçe: ' + p.il + ' / ' + p.ilce + '\nYetkili: ' + p.contactName + '\nE-posta: ' + p.email + '\nTelefon: ' + (p.phone || '-') + '\n\nNot:\n' + (p.note || '-')
  };
}


// Yorum / yanıt / etiket bildirimi. p: { kind, title, body, userName, postUrl, unsubscribeUrl }
export function activityEmail(p) {
  const kindLine = p.kind === 'mention' ? 'Bir paylaşımda adın geçti.' : p.kind === 'comment_reply' ? 'Yorumuna yanıt geldi.' : 'Paylaşımına yeni bir yorum geldi.';
  const quote = String(p.body || '').slice(0, 400);
  const body =
    mailP('Merhaba ' + esc(p.userName ? String(p.userName).split(' ')[0] : 'komşu') + ', ' + esc(kindLine), { html: true }) +
    (quote ? mailCallout(esc(quote), 'info') : '') +
    mailButton('Paylaşımı aç', p.postUrl) +
    mailP('Yanıt vermek için paylaşımı Mahallemiz’de açabilirsin.', { small: true, muted: true });
  const foot = 'Bu e-postayı, paylaşımına ya da yorumuna yanıt geldiği veya etiketlendiğin için aldın. Almak istemiyorsan <a href="' + esc(p.unsubscribeUrl) + '" style="color:#5B6B62;">yorum ve etiket e-postalarını kapat</a>. Profil → Bildirimler bölümünden yeniden açabilirsin.';
  return {
    subject: (p.title || 'Yeni etkinlik') + ' · Mahallemiz',
    html: renderEmail({ badge: p.kind === 'mention' ? 'Etiket' : 'Yorum', badgeTone: 'info', title: p.title || 'Yeni etkinlik', preheader: quote.slice(0, 120), bodyHtml: body, footerNote: foot }),
    text: userText([p.title || 'Yeni etkinlik', '', kindLine, quote ? '“' + quote + '”' : null, '', 'Paylaşımı aç: ' + p.postUrl, '', 'Bu e-postaları kapat: ' + p.unsubscribeUrl])
  };
}
