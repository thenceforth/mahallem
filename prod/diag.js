/* Mahallemiz — görünür hata yakalayıcı
   Beyaz ekran yerine hatanın metnini, dosyasını ve satırını gösterir. */
(function () {
  'use strict';
  var pending = null;
  var lastShown = '';

  function esc(v) { return String(v == null ? '' : v); }

  function locationOf(source, line, col) {
    var s = String(source || '');
    try { s = new URL(s, location.href).pathname; } catch (e) {}
    var out = s || 'bilinmeyen dosya';
    if (line != null) out += ':' + line + (col != null ? ':' + col : '');
    return out;
  }

  function copyText(text, button) {
    var done = function () {
      var old = button.textContent;
      button.textContent = 'Kopyalandı';
      setTimeout(function () { button.textContent = old; }, 1400);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallback(); });
    } else fallback();
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done();
      } catch (e) {}
    }
  }

  function show(info) {
    if (!document.body) { pending = info; return; }
    var signature = info.message + '|' + info.source + '|' + info.line;
    if (signature === lastShown && document.getElementById('mh-diag-overlay')) return;
    lastShown = signature;
    var old = document.getElementById('mh-diag-overlay');
    if (old) old.remove();

    var wrap = document.createElement('div');
    wrap.id = 'mh-diag-overlay';
    wrap.setAttribute('role', 'alertdialog');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(18,30,22,.45);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Segoe UI,Arial,sans-serif';
    var card = document.createElement('div');
    card.style.cssText = 'width:min(720px,100%);max-height:88vh;overflow:auto;background:#fff;border:1px solid #E1D8C8;border-radius:16px;box-shadow:0 24px 70px -18px rgba(0,0,0,.45);padding:18px 20px 16px;color:#1d2b22';
    var head = document.createElement('div');
    head.style.cssText = 'display:flex;align-items:flex-start;gap:12px;justify-content:space-between';
    var titleWrap = document.createElement('div');
    var eyebrow = document.createElement('div');
    eyebrow.textContent = 'Beklenmeyen hata';
    eyebrow.style.cssText = 'font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#8A5A2B';
    var title = document.createElement('h2');
    title.textContent = 'Sayfa yüklenirken bir hata oluştu';
    title.style.cssText = 'margin:5px 0 0;font-size:19px;line-height:1.25;color:#173F32';
    var sub = document.createElement('p');
    sub.textContent = 'Beyaz ekran yerine hatanın ayrıntısı aşağıda gösteriliyor. Bu bilgiyi kopyalayıp destek ekibine iletebilirsin.';
    sub.style.cssText = 'margin:7px 0 0;font-size:12px;line-height:1.5;color:#647269';
    titleWrap.appendChild(eyebrow); titleWrap.appendChild(title); titleWrap.appendChild(sub);
    var x = document.createElement('button');
    x.type = 'button'; x.setAttribute('aria-label', 'Kapat'); x.textContent = '×';
    x.style.cssText = 'border:1px solid #E6E0D3;background:#FBF8F1;border-radius:8px;width:30px;height:30px;font-size:20px;line-height:1;color:#6f8174;cursor:pointer;flex:none;padding:0';
    x.onclick = function () { wrap.remove(); };
    head.appendChild(titleWrap); head.appendChild(x);

    var meta = document.createElement('div');
    meta.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:13px 0 10px';
    var chip = document.createElement('span');
    chip.textContent = info.type || 'Hata';
    chip.style.cssText = 'background:#FBF1DE;color:#8A5A2B;border-radius:999px;padding:4px 8px;font-size:10px;font-weight:700';
    var where = document.createElement('span');
    where.textContent = locationOf(info.source, info.line, info.col);
    where.style.cssText = 'background:#F8F4EA;color:#5D6A61;border-radius:999px;padding:4px 8px;font-size:10px;font-weight:650';
    meta.appendChild(chip); meta.appendChild(where);

    var msg = document.createElement('div');
    msg.textContent = info.message || 'Bilinmeyen hata';
    msg.style.cssText = 'background:#FFF4F4;border:1px solid #F0CDCD;border-radius:10px;padding:11px 13px;font-size:13px;line-height:1.5;color:#7b2f2f;font-weight:650;overflow-wrap:anywhere';
    var pre = document.createElement('pre');
    pre.textContent = info.stack || '(stack trace yok)';
    pre.style.cssText = 'margin:10px 0 0;padding:11px 13px;background:#F7F4ED;border:1px solid #E7E0D3;border-radius:10px;font-size:10.5px;line-height:1.5;color:#3c4a43;white-space:pre-wrap;word-break:break-word;max-height:38vh;overflow:auto';

    var actions = document.createElement('div');
    actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:13px';
    var close = document.createElement('button');
    close.type = 'button'; close.textContent = 'Kapat';
    close.style.cssText = 'border:1px solid #E6E0D3;background:#FBF8F1;border-radius:9px;padding:8px 13px;font-size:11px;font-weight:700;color:#526257;cursor:pointer';
    close.onclick = function () { wrap.remove(); };
    var copy = document.createElement('button');
    copy.type = 'button'; copy.textContent = 'Hatayı kopyala';
    copy.style.cssText = 'border:1px solid #CFE1D4;background:#F1F7F2;border-radius:9px;padding:8px 13px;font-size:11px;font-weight:700;color:#1B6C50;cursor:pointer';
    copy.onclick = function () { copyText('Mahallemiz hata raporu\n' + info.message + '\n' + locationOf(info.source, info.line, info.col) + '\n\n' + (info.stack || ''), copy); };
    var reload = document.createElement('button');
    reload.type = 'button'; reload.textContent = 'Yenile';
    reload.style.cssText = 'border:1px solid #1B6C50;background:#1B6C50;border-radius:9px;padding:8px 13px;font-size:11px;font-weight:700;color:#fff;cursor:pointer';
    reload.onclick = function () { location.reload(); };
    actions.appendChild(close); actions.appendChild(copy); actions.appendChild(reload);

    card.appendChild(head); card.appendChild(meta); card.appendChild(msg); card.appendChild(pre); card.appendChild(actions);
    wrap.appendChild(card);
    document.body.appendChild(wrap);
    try { console.error('[Mahallemiz diag]', info.message, info.source, info.line, info.stack || ''); } catch (e) {}
  }

  function fromError(err, type) {
    var message = err && (err.message || err.reason && err.reason.message) || String(err || 'Bilinmeyen hata');
    var stack = (err && err.stack) || (err && err.reason && err.reason.stack) || '';
    var source = '', line = null, col = null;
    if (err && err.filename) source = err.filename;
    if (err && err.lineno) line = err.lineno;
    if (err && err.colno) col = err.colno;
    return { type: type || 'Hata', message: message, stack: stack, source: source, line: line, col: col };
  }

  function isExternalNoise(source) {
    return /^(chrome|moz|safari-web)-extension:\/\//i.test(String(source || ''));
  }

  // Zararsız gürültü: başka kökenden gelen "Script error." ve ResizeObserver uyarısı.
  var NOISE_MESSAGE = /ResizeObserver loop|^Script error\.?$/i;
  function isNoise(message, source) {
    return NOISE_MESSAGE.test(String(message || '').trim()) || isExternalNoise(source);
  }

  // Yalnızca kendi sitemizin betik dosyaları için kaynak hatası göster
  // (Turnstile, Google vb. üçüncü taraf betikleri uygulama tarafından zaten ele alınıyor).
  function isOwnScript(src) {
    try { return new URL(src, location.href).origin === location.origin; } catch (e) { return false; }
  }

  // capture = true: <script> yükleme hataları sayfaya kabarmaz, yalnızca bu şekilde yakalanır.
  window.addEventListener('error', function (event) {
    var target = event && event.target;
    if (target && target !== window && target.tagName) {
      if (String(target.tagName).toUpperCase() !== 'SCRIPT') return;
      var src = target.src || '';
      if (!isOwnScript(src)) return;
      show({ type: 'Kaynak yüklenemedi', message: src + ' yüklenemedi', stack: '', source: src, line: null, col: null });
      return;
    }
    if (isNoise(event.message, event.filename)) return;
    show({ type: 'Çalışma hatası', message: event.message || 'Bilinmeyen hata', stack: event.error && event.error.stack || '', source: event.filename, line: event.lineno, col: event.colno });
  }, true);

  window.addEventListener('unhandledrejection', function (event) {
    var info = fromError(event.reason, 'Yakalanmamış Promise hatası');
    if (isNoise(info.message, info.source)) return;
    show(info);
  });

  document.addEventListener('DOMContentLoaded', function () {
    if (pending) { var p = pending; pending = null; show(p); }
  });
})();
