/* Cam bölümü (Aralık 2026) — referans: MotionSites "Liquid Glass Agency" (MIT).
   Başlıklar kelime kelime bulanıktan netleşir (BlurText), diğer öğeler süzülerek gelir,
   medya bölümleri görününce yavaşça yakınlaşır, öne çıkan video tıklanınca yüklenir,
   üst şerit aşağı inerken saklanır. Hareket azaltılmışsa hiçbir şey gizlenmez. */
(function () {
  'use strict';
  var kok = document.documentElement, cm = document.getElementById('cam');
  if (!cm) return;
  var azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* başlıkları kelimelere böl (satır sonlarını koru) */
  function bol(el) {
    var i = 0;
    [].slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var parca = document.createDocumentFragment();
        n.nodeValue.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { parca.appendChild(document.createTextNode(' ')); return; }
          var s = document.createElement('span'); s.className = 'cm-k'; s.style.setProperty('--i', i++); s.textContent = w; parca.appendChild(s);
        });
        el.replaceChild(parca, n);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') {
        n.classList.add('cm-k'); n.style.setProperty('--i', i++);
      }
    });
  }

  if (!azHareket && 'IntersectionObserver' in window) {
    kok.classList.add('cm-js');
    cm.querySelectorAll('[data-bulanik]').forEach(bol);
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('gor'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    cm.querySelectorAll('[data-bulanik],[data-suz],.cm-medya').forEach(function (el) { io.observe(el); });
  }

  /* görseller: bölüm yaklaşınca yükle */
  var tembel = cm.querySelectorAll('img[data-src]');
  function yukle(img) { img.src = img.getAttribute('data-src'); img.removeAttribute('data-src'); }
  if ('IntersectionObserver' in window) {
    var yio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { yukle(e.target); yio.unobserve(e.target); } });
    }, { rootMargin: '600px 0px' });
    tembel.forEach(function (img) { yio.observe(img); });
  } else tembel.forEach(yukle);

  /* öne çıkan video: tıklanınca YouTube oynatıcısı yüklenir */
  cm.querySelectorAll('[data-yt]').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + b.getAttribute('data-yt') + '?autoplay=1&rel=0&playsinline=1';
      f.title = b.getAttribute('aria-label') || 'Video';
      f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      b.replaceWith(f);
    }, { once: true });
  });

  /* üst şerit aşağı inerken saklanır, yukarı çıkınca döner */
  (function () {
    var son = scrollY, r = 0, mob = document.getElementById('mobmenu');
    function bak() {
      r = 0; var y = scrollY, gizle = y > son + 4 && y > innerHeight * 0.6, goster = y < son - 4 || y < innerHeight * 0.6;
      var ara = document.getElementById('araKat');
      if ((mob && mob.classList.contains('open')) || (ara && !ara.hidden)) { gizle = false; goster = true; }
      if (gizle) kok.classList.add('cm-menu-gizli'); else if (goster) kok.classList.remove('cm-menu-gizli');
      son = y;
    }
    addEventListener('scroll', function () { if (!r) r = requestAnimationFrame(bak); }, { passive: true });
    document.addEventListener('focusin', function (e) { if (e.target.closest && e.target.closest('body>header')) kok.classList.remove('cm-menu-gizli'); });
  })();
})();
