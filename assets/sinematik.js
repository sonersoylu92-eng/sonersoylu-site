/* Sinematik karanlık (Aralık 2026) — ana sayfa hareketleri. 3B kapağa (#deneyim) dokunmaz.
   Perde (rakamlar sırayla), büyüyen pencere, yatay film şeridi, sistem turu, maskeli başlıklar,
   sayan rakamlar, saklanan üst şerit, harf harf kapak başlığı. Hepsi yalnız kaydırma konumuna bağlıdır:
   geri gelince her şey aynı yere oturur. Hareket azaltılmışsa sahneler düz okunur (CSS). */
(function () {
  'use strict';
  var az = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var kok = document.documentElement;
  function sinir(x, a, b) { return Math.min(b, Math.max(a, x)); }
  function ilerleme(el) { var r = el.getBoundingClientRect(), yol = el.offsetHeight - innerHeight; return sinir(-r.top / Math.max(1, yol), 0, 1); }
  function yakin(el) { var r = el.getBoundingClientRect(); return r.bottom > -innerHeight * 0.5 && r.top < innerHeight * 1.5; }

  /* tek kaydırma döngüsü: her sahne kendi çizim işlevini kaydeder */
  var sahneler = [], raf = 0;
  function kare() { raf = 0; for (var i = 0; i < sahneler.length; i++) if (yakin(sahneler[i].el)) sahneler[i].ciz(); }
  function iste() { if (!raf) raf = requestAnimationFrame(kare); }
  addEventListener('scroll', iste, { passive: true });
  addEventListener('resize', function () { sahneler.forEach(function (s) { if (s.olc) s.olc(); }); iste(); }, { passive: true });
  function ekle(el, ciz, olc) { if (!el) return; sahneler.push({ el: el, ciz: ciz, olc: olc }); if (olc) olc(); iste(); }

  /* ---------- kapak başlığı harf harf ---------- */
  (function () {
    var m = document.querySelector('.sw-manset'); if (!m || az || m.dataset.snh) return; m.dataset.snh = '1';
    var metin = m.textContent.trim(), i = 0, gizli = document.createElement('span'), gor = document.createElement('span');
    gizli.className = 'gizli'; gizli.textContent = metin; gor.setAttribute('aria-hidden', 'true');
    metin.split(' ').forEach(function (k, ki) {
      var kel = document.createElement('span'); kel.style.whiteSpace = 'nowrap';
      k.split('').forEach(function (h) { var d = document.createElement('span'), ic = document.createElement('span'); d.className = 'sn-harf'; ic.textContent = h; ic.style.setProperty('--i', i++); d.appendChild(ic); kel.appendChild(d); });
      if (ki) gor.appendChild(document.createTextNode(' '));
      gor.appendChild(kel);
    });
    m.textContent = ''; m.appendChild(gizli); m.appendChild(gor);
    requestAnimationFrame(function () { requestAnimationFrame(function () { m.classList.add('sn-harf-hazir'); }); });
  })();

  /* ---------- 1) perde ---------- */
  (function () {
    var b = document.querySelector('.sn-perde'); if (!b || az) return;
    var satir = [].slice.call(b.querySelectorAll('.sn-satir')), N = satir.length;
    ekle(b, function () {
      var p = ilerleme(b) * N;                       // her satıra eşit pay
      satir.forEach(function (s, i) {
        var t = p - i, son = i === N - 1, o, sc, bl;
        if (t < 0) { o = 0; sc = .9; bl = 12; }
        else if (t < .3) { var g = t / .3; o = g; sc = .9 + .1 * g; bl = 12 * (1 - g); }
        else if (t < .7 || son) { o = 1; sc = 1; bl = 0; }
        else if (t < 1) { var c = (t - .7) / .3; o = 1 - c; sc = 1 + .12 * c; bl = 10 * c; }
        else { o = 0; sc = 1.12; bl = 10; }
        s.style.opacity = o.toFixed(3); s.style.transform = 'scale(' + sc.toFixed(3) + ')'; s.style.filter = bl > .2 ? 'blur(' + bl.toFixed(1) + 'px)' : 'none';
      });
    });
  })();

  /* ---------- 2) büyüyen pencere ---------- */
  (function () {
    var b = document.querySelector('.sn-pencere'); if (!b || az) return;
    var st = b.querySelector('.sn-pencere-sahne');
    ekle(b, function () {
      var p = ilerleme(b), g = sinir(p / .62, 0, 1), e = 1 - Math.pow(1 - g, 3);
      var dar = innerWidth < 820;
      st.style.setProperty('--sn-iy', ((dar ? 26 : 22) * (1 - e)).toFixed(2) + '%');
      st.style.setProperty('--sn-ix', ((dar ? 10 : 28) * (1 - e)).toFixed(2) + '%');
      st.style.setProperty('--sn-r', (28 * (1 - e)).toFixed(1) + 'px');
      st.style.setProperty('--sn-s', (1.25 - .25 * e).toFixed(3));
      var y = sinir((p - .5) / .3, 0, 1);
      st.style.setProperty('--sn-ko', y.toFixed(3));
      st.style.setProperty('--sn-yo', y.toFixed(3));
      st.style.setProperty('--sn-yy', (40 * (1 - y)).toFixed(1) + 'px');
    });
  })();

  /* ---------- 3) yatay film şeridi (masaüstü) ---------- */
  (function () {
    var b = document.querySelector('.g6-yatay'); if (!b) return;
    var ray = b.querySelector('.g6-ray'), panolar = [].slice.call(b.querySelectorAll('.g6-pano')), sayac = b.querySelector('.g6-yatay-sayac b');
    var genis = 0, acik = false;
    function olc() {
      acik = !az && innerWidth > 820;
      if (!acik) { b.style.removeProperty('--g6-uz'); ray.style.transform = ''; return; }
      genis = Math.max(0, ray.scrollWidth - innerWidth);
      b.style.setProperty('--g6-uz', (genis + innerHeight * 1.15) + 'px');
    }
    ekle(b, function () {
      if (!acik) return;
      var p = ilerleme(b);
      ray.style.transform = 'translate3d(' + (-p * genis).toFixed(1) + 'px,0,0)';
      var en = 0, enU = 1e9, orta = innerWidth / 2;
      panolar.forEach(function (pn, i) {
        var pr = pn.getBoundingClientRect(), c = pr.left + pr.width / 2, u = Math.abs(c - orta);
        pn.style.setProperty('--g6x', ((c - orta) / innerWidth * -6).toFixed(2) + '%');
        if (u < enU && i < panolar.length - 1) { enU = u; en = i; }
      });
      if (sayac) sayac.textContent = '0' + (en + 1);
    }, olc);
    addEventListener('load', function () { olc(); iste(); });
  })();

  /* ---------- 4) sistem turu ---------- */
  (function () {
    var b = document.querySelector('.sn-sistem'); if (!b) return;
    var m = [].slice.call(b.querySelectorAll('.sn-sis-madde')), g = [].slice.call(b.querySelectorAll('.sn-sis-gorsel')), aktif = -1;
    function sec(i) {
      if (i === aktif) return; aktif = i;
      m.forEach(function (x, k) { x.classList.toggle('sn-on', k === i); });
      g.forEach(function (x, k) { x.classList.toggle('sn-on', k === i); });
    }
    sec(0);
    if (az) return;
    ekle(b, function () { sec(Math.min(m.length - 1, Math.floor(ilerleme(b) * m.length * 0.999))); });
    m.forEach(function (x, i) { x.querySelector('a').addEventListener('focus', function () { sec(i); }); });
  })();

  /* ---------- maskeli başlıklar (iki yönlü) ---------- */
  function bol(h) {
    if (h.dataset.snK) return; h.dataset.snK = '1';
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
            d.className = 'sn-k'; d.setAttribute('aria-hidden', 'true'); i.textContent = p; i.style.setProperty('--i', sira++);
            d.appendChild(i); frag.appendChild(d);
          });
          n.replaceChild(frag, c);
        } else if (c.nodeType === 1 && c.tagName !== 'BR') yuru(c);
      });
    })(h);
  }
  if (!az && 'IntersectionObserver' in window) {
    var bas = [].slice.call(document.querySelectorAll('.ana .el-baslik:not(.g6-cagri), .ana .sn-sistem-sol h2, footer.son .son-soz'));
    bas.forEach(bol);
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var h = e.target;
        if (e.isIntersecting) { h.classList.remove('sn-ust'); h.classList.add('sn-acik'); }
        else if (e.boundingClientRect.top < 0) { h.classList.add('sn-ust'); h.classList.remove('sn-acik'); }
        else h.classList.remove('sn-ust', 'sn-acik');
      });
    }, { rootMargin: '-8% 0px -10% 0px' });
    bas.forEach(function (h) { io.observe(h); });

    /* rakamlar ekrana girince sayar */
    var dd = [].slice.call(document.querySelectorAll('.ana .rakam.el-olcu > div > dd:not(.el-olcu-a)'));
    var say = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; say.unobserve(e.target);
        var tn = e.target.firstChild, hedef = parseInt(tn.textContent, 10), t0 = performance.now(), sure = 1500 + Math.min(900, hedef * 3);
        (function adim(t) { var x = Math.min(1, (t - t0) / sure); tn.textContent = String(Math.round(hedef * (1 - Math.pow(1 - x, 4)))); if (x < 1) requestAnimationFrame(adim); })(t0);
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    dd.forEach(function (d) { var tn = d.firstChild; if (tn && tn.nodeType === 3 && parseInt(tn.textContent, 10)) say.observe(d); });
  }

  /* ---------- üst şerit ---------- */
  (function () {
    var son = scrollY, r = 0, mob = document.getElementById('mobmenu');
    function bak() {
      r = 0;
      var y = scrollY, gizle = y > son + 4 && y > innerHeight * 0.6, goster = y < son - 4 || y < innerHeight * 0.6;
      var ara = document.getElementById('araKat');
      if ((mob && mob.classList.contains('open')) || (ara && !ara.hidden)) { gizle = false; goster = true; }
      if (gizle) kok.classList.add('sn-menu-gizli'); else if (goster) kok.classList.remove('sn-menu-gizli');
      son = y;
    }
    addEventListener('scroll', function () { if (!r) r = requestAnimationFrame(bak); }, { passive: true });
    document.addEventListener('focusin', function (e) { if (e.target.closest && e.target.closest('body>header')) kok.classList.remove('sn-menu-gizli'); });
  })();

  /* ---------- kütüphane: geniş ekranda bütün raflar açık ---------- */
  (function () {
    var mq = matchMedia('(min-width: 1024px)');
    function ayar() { if (mq.matches) document.querySelectorAll('.g6-fihrist .el-raf').forEach(function (d) { d.open = true; }); }
    ayar(); if (mq.addEventListener) mq.addEventListener('change', ayar);
  })();
})();
