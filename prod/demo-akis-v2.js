(function () {
  var vp = document.getElementById('demo-viewport');
  if (!vp) return;
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-demo-scope]'));
  var dots = Array.prototype.slice.call(document.querySelectorAll('[data-demo-dot]'));
  var slides = Array.prototype.slice.call(vp.querySelectorAll('.demo-slide'));
  var hint = document.getElementById('demo-hint');
  var context = document.getElementById('demo-context');
  var scopes = [
    { label: 'Mahalle', context: 'Caferağa · 1 mahalle', hint: 'Kendi mahallen sabit · sağa/sola kaydır' },
    { label: 'İlçe', context: 'Kadıköy · 21 mahalle', hint: 'İlçendeki tüm mahalleler · sağa/sola kaydır' },
    { label: 'İl', context: 'İstanbul · 39 ilçe', hint: 'İlindeki tüm ilçeler · sağa/sola kaydır' }
  ];
  var current = 0, isDown = false, startX = 0, startScroll = 0;
  function setActive(index) {
    index = Math.max(0, Math.min(slides.length - 1, index));
    current = index;
    tabs.forEach(function (t, i) { var on = i === index; t.classList.toggle('on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); });
    dots.forEach(function (d, i) { d.classList.toggle('on', i === index); });
    if (hint) hint.textContent = scopes[index].hint;
    if (context) context.textContent = scopes[index].context;
  }
  function go(index, smooth) {
    index = Math.max(0, Math.min(slides.length - 1, index));
    vp.scrollTo({ left: slides[index].offsetLeft - vp.offsetLeft, behavior: smooth === false ? 'auto' : 'smooth' });
    setActive(index);
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { go(Number(t.getAttribute('data-demo-scope'))); }); });
  dots.forEach(function (d) { d.addEventListener('click', function () { go(Number(d.getAttribute('data-demo-dot'))); }); });
  var prev = document.getElementById('demo-prev'); var next = document.getElementById('demo-next');
  if (prev) prev.addEventListener('click', function () { go(current - 1); });
  if (next) next.addEventListener('click', function () { go(current + 1); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') go(current - 1);
    if (e.key === 'ArrowRight') go(current + 1);
  });
  vp.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    isDown = true; startX = e.clientX; startScroll = vp.scrollLeft; vp.classList.add('dragging');
    if (vp.setPointerCapture) { try { vp.setPointerCapture(e.pointerId); } catch (err) {} }
  });
  vp.addEventListener('pointermove', function (e) { if (!isDown) return; vp.scrollLeft = startScroll - (e.clientX - startX); });
  function endDrag() {
    if (!isDown) return;
    isDown = false; vp.classList.remove('dragging');
    go(Math.round(vp.scrollLeft / Math.max(1, vp.clientWidth)));
  }
  vp.addEventListener('pointerup', endDrag); vp.addEventListener('pointercancel', endDrag);
  vp.addEventListener('scroll', function () {
    window.clearTimeout(vp._demoTimer);
    vp._demoTimer = window.setTimeout(function () { if (!isDown) setActive(Math.round(vp.scrollLeft / Math.max(1, vp.clientWidth))); }, 80);
  });
  setActive(0);
})();
