/* Katman (Aralık 2026) — kapaktan sonraki tam ekran bölümler.
   Kaydırma konumu hangi bölümün etkin olduğunu belirler; arka plan çapraz geçişle değişir,
   içerik Orbit Engineers'taki gibi bulanıklıktan netleşerek girer, yukarı kayarak çıkar.
   Düğmeler (Sonraki / Başa dön / noktalar) sayfayı ilgili bölüme kaydırır. Kapağa dokunmaz. */
(function () {
  'use strict';
  var kok = document.documentElement; kok.classList.add('kt-js');
  var az = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dar = matchMedia('(max-width: 820px)');
  var b = document.getElementById('katman'); if (!b) return;
  var bolumler = [].slice.call(b.querySelectorAll('.kt-bolum'));
  var arkalar = [].slice.call(b.querySelectorAll('.kt-arka > *'));
  var N = bolumler.length; b.style.setProperty('--kt-n', N);
  var aktif = -1;

  /* sağ kenarda bölüm noktaları */
  var sira = document.createElement('ol'); sira.className = 'kt-sira'; sira.setAttribute('aria-label', b.dataset.siraAd || 'Bölümler');
  bolumler.forEach(function (x, i) {
    var li = document.createElement('li'), d = document.createElement('button');
    d.type = 'button'; d.setAttribute('aria-label', (x.dataset.ad || '') + ' (' + (i + 1) + '/' + N + ')');
    d.addEventListener('click', function () { git(i); }); li.appendChild(d); sira.appendChild(li);
  });
  b.querySelector('.kt-sahne').appendChild(sira);
  var noktalar = [].slice.call(sira.querySelectorAll('button'));

  /* arka plan kaynağı yalnız gerektiğinde yüklenir (etkin ve bir sonraki) */
  function yukle(i) {
    var a = arkalar[i]; if (!a || a.dataset.yuklendi) return; a.dataset.yuklendi = '1';
    if (a.tagName === 'VIDEO') {
      [].slice.call(a.querySelectorAll('source')).forEach(function (s) { var k = dar.matches && s.dataset.dar ? s.dataset.dar : s.dataset.src; if (k) s.src = k; });
      a.load();
    } else { var k = dar.matches && a.dataset.dar ? a.dataset.dar : a.dataset.src; if (k) a.src = k; }
  }
  function videoAyar() {
    arkalar.forEach(function (a, k) {
      if (a.tagName !== 'VIDEO') return;
      if (k === aktif && !az && gorunur) { var p = a.play(); if (p && p.catch) p.catch(function () {}); } else a.pause();
    });
  }

  function ilerleme() { var r = b.getBoundingClientRect(), yol = b.offsetHeight - innerHeight; return Math.min(1, Math.max(0, -r.top / Math.max(1, yol))); }
  function guncelle() {
    var i = Math.min(N - 1, Math.floor(ilerleme() * N * 0.9999));
    if (i === aktif) return;
    aktif = i;
    bolumler.forEach(function (x, k) {
      x.classList.toggle('kt-on', k === i); x.classList.toggle('kt-gecti', k < i); x.classList.toggle('kt-gelecek', k > i);
      x.toggleAttribute('inert', k !== i);
    });
    arkalar.forEach(function (a, k) { a.classList.toggle('kt-on', k === i); });
    noktalar.forEach(function (d, k) { d.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    yukle(i); yukle(i + 1); videoAyar();
  }
  function git(i) {
    i = Math.max(0, Math.min(N - 1, i));
    var yol = b.offsetHeight - innerHeight, y = b.getBoundingClientRect().top + scrollY + yol * (i + 0.5) / N;
    scrollTo({ top: y, behavior: az ? 'auto' : 'smooth' });
  }
  b.addEventListener('click', function (e) {
    var t = e.target.closest('[data-git]'); if (!t) return;
    e.preventDefault(); var h = t.dataset.git;
    git(h === 'sonraki' ? aktif + 1 : h === 'onceki' ? aktif - 1 : h === 'bas' ? 0 : +h);
  });

  var raf = 0, gorunur = false;
  addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; guncelle(); }); }, { passive: true });
  addEventListener('resize', guncelle, { passive: true });
  new IntersectionObserver(function (es) { gorunur = es[0].isIntersecting; if (gorunur) { yukle(Math.max(0, aktif)); } videoAyar(); }, { rootMargin: '50% 0px' }).observe(b);
  document.addEventListener('visibilitychange', function () { if (document.hidden) arkalar.forEach(function (a) { if (a.pause) a.pause(); }); else videoAyar(); });
  guncelle();

  /* klavyeyle bir bölüme gelinirse sayfa oraya kayar */
  bolumler.forEach(function (x, k) { x.addEventListener('focusin', function () { if (k !== aktif) git(k); }); });

  /* üst şerit aşağı inerken saklanır */
  (function () {
    var son = scrollY, r = 0, mob = document.getElementById('mobmenu');
    function bak() {
      r = 0; var y = scrollY, gizle = y > son + 4 && y > innerHeight * 0.6, goster = y < son - 4 || y < innerHeight * 0.6;
      var ara = document.getElementById('araKat');
      if ((mob && mob.classList.contains('open')) || (ara && !ara.hidden)) { gizle = false; goster = true; }
      if (gizle) kok.classList.add('kt-menu-gizli'); else if (goster) kok.classList.remove('kt-menu-gizli');
      son = y;
    }
    addEventListener('scroll', function () { if (!r) r = requestAnimationFrame(bak); }, { passive: true });
    document.addEventListener('focusin', function (e) { if (e.target.closest && e.target.closest('body>header')) kok.classList.remove('kt-menu-gizli'); });
  })();
})();
