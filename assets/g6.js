/* G6 katmanı (Aralık 2026): 6G Studio tarzı hareket dili. Kapağa (#deneyim) ve 3B sahneye dokunmaz.
   1) Sarmal galeri: kaydırdıkça vida gibi döner ve yükselir, sürüklenebilir.
   2) Başlıklar iki yönlü: ekranın tepesine yaklaşınca üstten kaybolur, geri dönünce alttan doğar.
   3) Üst şerit aşağı inerken saklanır, yukarı dönünce gelir.
   4) Sıfır yerçekimi: sayfadaki parçalar süzülür, imleçten kaçar; tekrar basınca yay gibi yerine oturur.
   5) Mıknatıs düğmeler (yalnız fareli cihazlar).
   Dönüşümler translate/rotate özellikleriyle yazılır; var olan transform animasyonlarıyla çakışmaz. */
(function () {
  'use strict';
  var az = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fare = matchMedia('(pointer: fine)').matches;
  var kok = document.documentElement;

  /* ---------------- 1) sarmal galeri ---------------- */
  (function () {
    var bolum = document.getElementById('sarmal'); if (!bolum || az) return;
    var kuyu = bolum.querySelector('.g6-kuyu'), helis = bolum.querySelector('.g6-helis');
    var kartlar = [].slice.call(bolum.querySelectorAll('.g6-k'));
    var no = bolum.querySelector('.g6-durum-no'), ad = bolum.querySelector('.g6-durum-ad'), cizgi = bolum.querySelector('.g6-durum-cizgi i');
    var N = kartlar.length, aktif = -1, gorunur = false, raf = 0;
    var c = 0, hedef = 0, surukle = 0, surukleH = 0, hiz = 0;
    function olc() {
      var cs = getComputedStyle(helis);
      return { a: parseFloat(cs.getPropertyValue('--a')) || 45, dy: parseFloat(cs.getPropertyValue('--dy')) * (parseFloat(getComputedStyle(kok).fontSize) || 16) };
    }
    var g = olc(); addEventListener('resize', function () { g = olc(); }, { passive: true });
    function ilerleme() {
      var r = bolum.getBoundingClientRect(), yol = bolum.offsetHeight - innerHeight;
      return Math.min(1, Math.max(0, -r.top / Math.max(1, yol)));
    }
    function kare() {
      raf = 0;
      var p = ilerleme();
      surukleH += hiz; hiz *= 0.92;                       // bırakınca ataletle süzülür
      surukle += (surukleH - surukle) * 0.14;
      hedef = p * (N - 1) + surukle;
      c += (hedef - c) * 0.12;
      helis.style.transform = 'translate3d(0,' + (-c * g.dy).toFixed(1) + 'px,0) rotateY(' + (-c * g.a).toFixed(2) + 'deg)';
      var en = Math.round(Math.min(N - 1, Math.max(0, c)));
      for (var i = 0; i < N; i++) {
        var d = (i - c) * g.a * Math.PI / 180, on = (Math.cos(d) + 1) / 2, uz = Math.abs(i - c);
        var o = (0.05 + 0.95 * Math.pow(on, 2)) * Math.max(0, 1 - Math.max(0, uz - 3) * 0.35);
        kartlar[i].style.opacity = o.toFixed(3);
        kartlar[i].style.zIndex = Math.round(on * 100);
        kartlar[i].style.pointerEvents = on > 0.75 ? '' : 'none';
      }
      if (en !== aktif) {
        if (aktif >= 0) kartlar[aktif].classList.remove('g6-on');
        aktif = en; kartlar[en].classList.add('g6-on');
        no.textContent = (en < 9 ? '0' : '') + (en + 1);
        ad.textContent = kartlar[en].querySelector('.g6-k-ad').textContent;
      }
      cizgi.parentNode.style.setProperty('--g6p', (Math.min(N - 1, Math.max(0, c)) / (N - 1)).toFixed(3));
      if (gorunur && (Math.abs(hedef - c) > 0.001 || Math.abs(hiz) > 0.001 || Math.abs(surukleH - surukle) > 0.001)) iste();
    }
    function iste() { if (!raf) raf = requestAnimationFrame(kare); }
    new IntersectionObserver(function (es) { gorunur = es[0].isIntersecting; if (gorunur) iste(); }, { rootMargin: '200px 0px' }).observe(bolum);
    addEventListener('scroll', function () { if (gorunur) iste(); }, { passive: true });

    // sürükleme: yatay hareket sarmalı döndürür (dikey kaydırma tarayıcıda kalır)
    var basX = 0, sonX = 0, sonT = 0, tut = false, oynadi = false;
    kuyu.addEventListener('pointerdown', function (e) {
      if (e.button) return; tut = true; oynadi = false; basX = sonX = e.clientX; sonT = performance.now(); hiz = 0;
    });
    addEventListener('pointermove', function (e) {
      if (!tut) return;
      var dx = e.clientX - sonX, t = performance.now();
      if (!oynadi && Math.abs(e.clientX - basX) > 6) { oynadi = true; kuyu.classList.add('g6-tut'); try { kuyu.setPointerCapture(e.pointerId); } catch (_) {} }
      if (!oynadi) return;
      var k = -dx / (innerWidth < 820 ? 160 : 260);
      surukleH += k; hiz = k * 16 / Math.max(8, t - sonT) * 0.6; sonX = e.clientX; sonT = t; iste();
    }, { passive: true });
    function birak() { if (!tut) return; tut = false; kuyu.classList.remove('g6-tut'); iste(); }
    addEventListener('pointerup', birak); addEventListener('pointercancel', birak);
    kuyu.addEventListener('click', function (e) { if (oynadi) { e.preventDefault(); e.stopPropagation(); oynadi = false; } }, true);
    // klavye: kart odaklanınca sarmal onu öne getirir
    kartlar.forEach(function (k, i) { k.querySelector('a').addEventListener('focus', function () { surukleH = i - ilerleme() * (N - 1); iste(); }); });
    iste();
  })();

  /* ---------------- 2) iki yönlü maskeli başlıklar ---------------- */
  function bol(h) {
    if (h.dataset.evK) return; h.dataset.evK = '1';
    h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
    var sira = 0;
    (function yuru(n) {
      [].slice.call(n.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var d = document.createElement('span'), i = document.createElement('span');
            d.className = 'ev-k'; d.setAttribute('aria-hidden', 'true'); i.textContent = p; i.style.setProperty('--i', sira++);
            d.appendChild(i); frag.appendChild(d);
          });
          n.replaceChild(frag, c);
        } else if (c.nodeType === 1 && c.tagName !== 'BR') yuru(c);
      });
    })(h);
    h.classList.add('ev-kinetik');
  }
  function ikiYon() {
    if (az || !('IntersectionObserver' in window)) return;
    document.querySelectorAll('footer.son .son-soz').forEach(bol);
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var h = e.target;
        if (e.isIntersecting) { h.classList.remove('g6-ust'); h.classList.add('ev-acik'); }
        else if (e.boundingClientRect.top < 0) { h.classList.add('g6-ust'); h.classList.remove('ev-acik'); }
        else { h.classList.remove('g6-ust', 'ev-acik'); }
      });
    }, { rootMargin: '-9% 0px -12% 0px' });
    document.querySelectorAll('.ev-kinetik').forEach(function (h) { io.observe(h); });
  }
  // evren.js başlıkları böldükten sonra bağlan
  if (document.readyState === 'complete') setTimeout(ikiYon, 60); else addEventListener('load', function () { setTimeout(ikiYon, 60); });

  /* ---------------- 3) üst şerit ---------------- */
  (function () {
    var son = scrollY, raf = 0, mob = document.getElementById('mobmenu');
    function bak() {
      raf = 0;
      var y = scrollY, gizle = y > son + 4 && y > innerHeight * 0.6, goster = y < son - 4 || y < innerHeight * 0.6;
      if (mob && mob.classList.contains('open')) goster = true, gizle = false;
      if (document.getElementById('araKat') && !document.getElementById('araKat').hidden) goster = true, gizle = false;
      if (gizle) kok.classList.add('g6-menu-gizli'); else if (goster) kok.classList.remove('g6-menu-gizli');
      son = y;
    }
    addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(bak); }, { passive: true });
    document.addEventListener('focusin', function (e) { if (e.target.closest && e.target.closest('body>header')) kok.classList.remove('g6-menu-gizli'); });
  })();

  /* ---------------- 4) sıfır yerçekimi ---------------- */
  (function () {
    var dug = document.querySelector('.g6-sifir'); if (!dug) return;
    var yazi = dug.querySelector('.g6-sifir-y');
    var SEC = '.ana .el-bolum .el-etiket,.ana .el-bolum .el-baslik:not(.g6-baslik),.ana .el-giris-b,.ana .el-unvan,.ana .el-paragraf,' +
      '.ana .rakam.el-olcu>div,.ana .el-bolum .el-bag,.ana .el-proje,.ana .el-raf,.ana .el-kanal>div,.ana .el-not,' +
      '.ana .el-hikaye figure,.ana .el-hikaye blockquote,footer.son .son-soz,footer.son .son-koord span,footer.son .son-nav>div,footer.son .son-kimlik,footer.son .son-basa';
    var parca = [], acik = false, raf = 0, fx = -1e4, fy = -1e4, bil;
    function topla() {
      parca = [].slice.call(document.querySelectorAll(SEC)).map(function (el) {
        var r = Math.random;
        return { el: el, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, ax: (r() - .5) * 2, ay: -(0.4 + r()), ar: (r() - .5) * 18,
          f: 0.25 + r() * 0.5, ph: r() * 6.28, cx: 0, cy: 0 };
      });
      parca.forEach(function (p) { p.el.classList.add('g6-yuz'); });
    }
    function bildir(m) {
      if (!bil) { bil = document.createElement('p'); bil.className = 'g6-bildirim'; bil.setAttribute('role', 'status'); document.body.appendChild(bil); }
      bil.textContent = m; bil.classList.add('g6-goster'); clearTimeout(bil._t); bil._t = setTimeout(function () { bil.classList.remove('g6-goster'); }, 3200);
    }
    function kare(t) {
      raf = 0; var s = t / 1000, hareket = false, gorH = innerHeight;
      for (var i = 0; i < parca.length; i++) {
        var p = parca[i], hx = 0, hy = 0, hr = 0;
        if (acik) {
          hx = p.ax * 34 + Math.sin(s * p.f + p.ph) * 22;
          hy = p.ay * 46 + Math.cos(s * p.f * 0.8 + p.ph) * 18;
          hr = p.ar + Math.sin(s * p.f * 0.6 + p.ph) * 4;
          if (fare && fx > -1e3) {                       // imleçten kaçış
            var b = p.el.getBoundingClientRect();
            if (b.bottom > -50 && b.top < gorH + 50) {
              var mx = b.left + b.width / 2 + p.x, my = b.top + b.height / 2 + p.y, dx = mx - fx, dy = my - fy, d2 = dx * dx + dy * dy;
              if (d2 < 48000) { var k = (1 - d2 / 48000) * 90 / Math.sqrt(d2 + 1); hx += dx * k; hy += dy * k; }
            }
          }
        }
        // yay: hedefe yumuşakça ilerler, kapatınca yerine oturur
        p.vx = (p.vx + (hx - p.x) * 0.035) * 0.86; p.vy = (p.vy + (hy - p.y) * 0.035) * 0.86; p.vr = (p.vr + (hr - p.r) * 0.035) * 0.86;
        p.x += p.vx; p.y += p.vy; p.r += p.vr;
        if (Math.abs(p.x) + Math.abs(p.y) + Math.abs(p.r) > 0.05 || Math.abs(p.vx) + Math.abs(p.vy) > 0.02) hareket = true;
        p.el.style.translate = p.x.toFixed(1) + 'px ' + p.y.toFixed(1) + 'px';
        p.el.style.rotate = p.r.toFixed(2) + 'deg';
      }
      if (acik || hareket) raf = requestAnimationFrame(kare);
      else { parca.forEach(function (p) { p.el.style.translate = ''; p.el.style.rotate = ''; p.el.classList.remove('g6-yuz'); }); parca = []; kok.classList.remove('g6-sifir-acik'); }
    }
    dug.addEventListener('click', function () {
      acik = !acik;
      dug.setAttribute('aria-pressed', acik ? 'true' : 'false');
      yazi.textContent = acik ? 'Yerçekimini geri aç' : 'Sıfır yerçekimi';
      if (acik) { kok.classList.add('g6-sifir-acik'); if (!parca.length) topla(); bildir(az ? 'Hareket azaltma açık: parçalar yerinde kalır.' : 'Sıfır yerçekimi: sayfa süzülüyor. Tekrar bas, her şey yerine otursun.'); }
      if (az) { acik = false; dug.setAttribute('aria-pressed', 'false'); yazi.textContent = 'Sıfır yerçekimi'; return; }
      if (!raf) raf = requestAnimationFrame(kare);
    });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && acik) dug.click(); });
    if (fare) addEventListener('pointermove', function (e) { fx = e.clientX; fy = e.clientY; }, { passive: true });
  })();

  /* ---------------- 5) mıknatıs düğmeler ---------------- */
  if (fare && !az) {
    document.querySelectorAll('.sw-cta,.el-bag,.son-basa,.g6-sifir,.sn-dg,.kopya').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
        if (kok.classList.contains('g6-sifir-acik')) return;
        b.style.transition = 'all .35s cubic-bezier(.2,.75,.15,1), translate .2s ease-out'; b.style.translate = (x * 0.28).toFixed(1) + 'px ' + (y * 0.38).toFixed(1) + 'px';
      }, { passive: true });
      b.addEventListener('pointerleave', function () {
        if (kok.classList.contains('g6-sifir-acik')) return;
        b.style.transition = 'all .35s cubic-bezier(.2,.75,.15,1), translate .7s cubic-bezier(.2,.75,.15,1.4)'; b.style.translate = '';
      });
    });
  }
})();
