/* Yolculuk — kaydırmayla ilerleyen tek yük hikâyesi (bkz. yol.css başı).
   Kaydırma oranı p (0–1) bütün sahneyi sürer; her şey transform/opacity ile, tek requestAnimationFrame. */
(function () {
  'use strict';
  var kok = document.documentElement, yl = document.getElementById('yolculuk');
  if (!yl) return;
  var sahne = yl.querySelector('.yl-sahne');
  var az = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mob = matchMedia('(max-width: 760px)');
  function $(s) { return yl.querySelector(s); }
  var yanK = $('.yl-yan-k'), yan = $('.yl-yan'), gece = $('.yl-gece'), devArka = $('.yl-dev-arka'), svg = $('.yl-yan-svg');
  var vinc = document.getElementById('ylVinc'), kanat = document.getElementById('ylKanat'), halat = document.getElementById('ylHalat'),
      travers = document.getElementById('ylTraversG'), sapan = document.getElementById('ylSapan');
  var ust = $('.yl-ust'), iz = $('.yl-iz'), yol = $('.yl-yol'), hava = $('.yl-hava'), havaImg = hava.querySelector('img'),
      bulut = $('.yl-bulut'), bulutlar = [].slice.call(bulut.children), son = $('.yl-son');
  var halka = $('.yl-halka circle.ilerle'), halkaAd = $('.yl-halka span'), hiz = $('.yl-hiz b');
  var paneller = [].slice.call(yl.querySelectorAll('.yl-panel'));
  var gorenler = [].slice.call(yl.querySelectorAll('[data-gor],[data-coz]'));

  function kis(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ar(p, a, b) { return kis((p - a) / (b - a)); }
  function yum(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  /* harf harf çözülen metin */
  var HARF = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ0123456789#/+–';
  function coz(el) {
    if (!el._asil) el._asil = el.textContent;
    var asil = el._asil;
    if (az) { el.textContent = asil; return; }
    var t0 = performance.now(), sure = Math.min(350, 220 + asil.length * 6);
    cancelAnimationFrame(el._raf);
    (function adim(t) {
      var k = (t - t0) / sure, s = '';
      for (var i = 0; i < asil.length; i++) {
        var c = asil[i];
        if (c === ' ' || c === '\n' || k * asil.length * 1.15 > i + 2) s += c;
        else s += HARF[(Math.random() * HARF.length) | 0];
      }
      el.textContent = s;
      if (k < 1) el._raf = requestAnimationFrame(adim); else el.textContent = asil;
    })(t0);
  }
  gorenler.forEach(function (el) {
    if (el.hasAttribute('data-coz')) el.querySelectorAll('[data-harf]').forEach(function (h) { h._asil = h.textContent; });
  });

  var SAHNE_AD = [[0, '01 · Yükleme'], [.14, '02 · Hizmetler'], [.42, '03 · Yol'], [.67, '04 · Saha'], [.84, '05 · İletişim']];
  var vw = 0, vh = 0, S = 0, ust0 = 0, uzun = 1;
  function olc() {
    vw = innerWidth; vh = sahne.clientHeight; S = Math.ceil(Math.hypot(vw, vh) * 1.08);
    yl.style.setProperty('--S', S + 'px');
    ust0 = yl.getBoundingClientRect().top + scrollY; uzun = yl.offsetHeight - vh;
  }

  var son_p = -1, teker = 0;
  function ciz() {
    rafVar = 0;
    var p = kis((scrollY - ust0) / uzun);
    if (Math.abs(p - son_p) < 1e-5) return;
    var dp = p - son_p; son_p = p;
    var m = mob.matches;

    /* --- A: kanat iner, kanca kalkar --- */
    var kaldir = 300 * (1 - yum(ar(p, 0, .085))), cik = 235 * yum(ar(p, .09, .14));
    kanat.setAttribute('transform', 'translate(0 ' + (-kaldir).toFixed(1) + ')');
    var tY = 404 - kaldir - cik;               // travers çubuğu
    travers.setAttribute('transform', 'translate(0 ' + tY.toFixed(1) + ')');
    var hy = (tY - 58).toFixed(1); halat.setAttribute('d', 'M996,92L996,' + hy + 'M1004,92L1004,' + hy);
    var kY = 596 - kaldir;                       // kanat taban çizgisi (yan koordinat)
    sapan.setAttribute('d', 'M872,8L884,' + (kY - 66 - tY).toFixed(1) + 'M1128,8L1144,' + (kY - 98 - tY).toFixed(1));
    sapan.style.opacity = p > .09 ? 1 - ar(p, .09, .11) : 1;

    /* --- B/C: tır yola çıkar, vinç geride kalır, gece yükselir --- */
    var git = yum(ar(p, .14, .24));
    vinc.setAttribute('transform', 'translate(' + (-1250 * git).toFixed(1) + ' 0)');
    document.getElementById('ylKanca').setAttribute('transform', 'translate(' + (-1250 * git).toFixed(1) + ' 0)');
    var vincGor = (1 - ar(p, .2, .235)).toFixed(3); vinc.style.opacity = vincGor; document.getElementById('ylKanca').style.opacity = vincGor;
    if (p > .13) teker += dp * 9000;
    svg.style.setProperty('--teker', teker.toFixed(1) + 'deg');
    var geceH = .46 * yum(ar(p, .17, .25));
    gece.style.height = (geceH * 100).toFixed(2) + '%';
    var zemin = 1 - Math.max(m ? .18 : .2, geceH);   // tekerlerin bastığı yer (ekran oranı)
    var gen = m ? vw * 1.3 : vw * .9, olcek = gen / 1640;
    var odak = 760 + 400 * git;                         // yatayda takip edilen nokta (svg birimi)
    var x = m ? vw / 2 - odak * olcek : (vw - gen) / 2 + (.04 - .12 * git) * vw;
    var y = -(1 - zemin) * vh;
    yan.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
    devArka.style.transform = 'translate3d(' + ((.35 - .9 * ar(p, .16, .42)) * vw).toFixed(1) + 'px,0,0)';
    devArka.style.opacity = ar(p, .16, .2) * (1 - ar(p, .41, .44));

    /* --- D: kamera tepeye döner --- */
    var don = yum(ar(p, .42, .49));
    yanK.style.opacity = 1 - ar(p, .418, .44);
    yanK.style.transform = 'scale(' + (1 + .12 * ar(p, .42, .47)).toFixed(3) + ')';
    var acil = 1 - .88 * yum(ar(p, .67, .76));
    ust.style.opacity = (ar(p, .432, .455) * (1 - ar(p, .72, .765))).toFixed(3);
    var kaydir = m ? don * (1 - yum(ar(p, .665, .72))) * 26 : 0;   // telefonda yol sağa kayar, metne yer açılır
    ust.style.transform = 'translateX(' + kaydir.toFixed(2) + 'vw) rotate(' + (90 * (1 - don)).toFixed(2) + 'deg) scale(' + ((1.25 - .25 * don) * acil).toFixed(3) + ')';
    /* --- E: yol akar, paneller aşağı süzülür --- */
    var adim = S * .4, kay = yum(ar(p, .49, .665)) * 3 * adim;
    iz.style.transform = 'translate3d(0,' + kay.toFixed(1) + 'px,0)';
    ust.style.setProperty('--kay', kay.toFixed(1) + 'px');
    paneller.forEach(function (pn) {
      var r = pn.getBoundingClientRect(), on = p > .47 && p < .72 && r.top < vh * .78 && r.bottom > vh * .22;
      pn.classList.toggle('on', on);
    });
    /* --- F: havadan görünüm --- */
    hava.style.opacity = (ar(p, .67, .735)).toFixed(3);
    havaImg.style.transform = 'scale(' + (1.35 - .35 * yum(ar(p, .67, .86)) + .25 * yum(ar(p, .84, .95))).toFixed(3) + ')';
    /* --- G: bulutlar, iletişim --- */
    var b = yum(ar(p, .83, .9));
    bulut.style.opacity = ar(p, .83, .86).toFixed(3);
    bulutlar.forEach(function (c, i) {
      var a = i / bulutlar.length * Math.PI * 2, uz = (1 - b) * 70;
      c.style.transform = 'translate3d(' + (Math.cos(a) * uz).toFixed(1) + 'vw,' + (Math.sin(a) * uz).toFixed(1) + 'vh,0) scale(' + (.6 + b * 1.1).toFixed(3) + ')';
    });
    son.style.opacity = ar(p, .885, .915).toFixed(3);
    son.style.pointerEvents = p > .9 ? 'auto' : 'none';
    if ((p > .88) !== sahne.hasAttribute('data-son')) sahne.toggleAttribute('data-son', p > .88);

    /* göstergeler */
    halka.style.strokeDashoffset = (119.4 * (1 - p)).toFixed(1);
    for (var i = SAHNE_AD.length - 1; i >= 0; i--) if (p >= SAHNE_AD[i][0]) { if (halkaAd.textContent !== SAHNE_AD[i][1]) halkaAd.textContent = SAHNE_AD[i][1]; break; }
    var acik = (p > .2 && p < .42) ? 'gece' : (p > .44 && p < .885) ? 'acik' : '';
    sahne.setAttribute('data-ton', acik === 'acik' ? 'acik' : '');

    /* zamanlı görünenler */
    gorenler.forEach(function (el) {
      var a = +el.getAttribute('data-a'), z = +(el.getAttribute('data-z') || 2), on = p >= a && p < z;
      if (on !== el.classList.contains('on')) {
        el.classList.toggle('on', on);
        if (on && el.hasAttribute('data-coz')) el.querySelectorAll('[data-harf]').forEach(coz);
      }
    });
  }
  var rafVar = 0;
  function iste() { if (!rafVar) rafVar = requestAnimationFrame(ciz); }
  olc(); son_p = -1; ciz();
  addEventListener('scroll', iste, { passive: true });
  addEventListener('resize', function () { olc(); son_p = -1; iste(); });
  addEventListener('load', function () { olc(); son_p = -1; iste(); });
  if (window.ResizeObserver) new ResizeObserver(function () { olc(); son_p = -1; iste(); }).observe(document.body);

  /* görseli yaklaşınca yükle */
  var tembel = [].slice.call(document.querySelectorAll('#yolculuk img[data-src]'));
  function hepsiniYukle() { tembel.forEach(function (im) { if (im.dataset.src) { im.src = im.dataset.src; im.removeAttribute('data-src'); } }); }
  if ('IntersectionObserver' in window) {
    var gozcu = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { hepsiniYukle(); gozcu.disconnect(); } }, { rootMargin: '150% 0px' });
    gozcu.observe(yl);
  } else hepsiniYukle();

  /* canlı rüzgâr göstergesi (ana sayfadaki rüzgâr betiği aynı tahmini yayınlar) */
  function hizYaz(d) { if (d && isFinite(d.v)) hiz.textContent = String(d.v.toFixed(1)).replace('.', ',') + ' m/s'; }
  hizYaz(window.__sonerRuzgar);
  addEventListener('ss:ruzgar', function (e) { hizYaz(e.detail); });

  /* hikâyeden sonraki bölümler süzülerek gelir */
  var altlar = document.querySelectorAll('.yl-alt [data-gor]');
  if ('IntersectionObserver' in window && !az) {
    var aio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; e.target.classList.add('on'); aio.unobserve(e.target);
        e.target.querySelectorAll('[data-harf]').forEach(coz);
        if (e.target.hasAttribute('data-harf')) coz(e.target);
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    altlar.forEach(function (el) { aio.observe(el); });
  } else altlar.forEach(function (el) { el.classList.add('on'); });

  /* hikâyeyi atla: hikâyenin sonundaki iletişim sahnesinden sonraki bölüme tek adımda iner */
  var atla = $('.yl-atla');
  if (atla) atla.addEventListener('click', function (e) {
    var h = document.getElementById(atla.getAttribute('href').slice(1)); if (!h) return;
    e.preventDefault(); scrollTo({ top: h.getBoundingClientRect().top + scrollY, behavior: 'instant' });
    var o = h.querySelector('h2,a'); if (o) { o.setAttribute('tabindex', '-1'); o.focus({ preventScroll: true }); }
  });

  /* üst şerit: aşağı inerken saklanır; hikâye ve sonrasında koyu zemin alır */
  (function () {
    var son = scrollY, r = 0, mm = document.getElementById('mobmenu');
    function bak() {
      r = 0; var y = scrollY, gizle = y > son + 4 && y > innerHeight * 0.6, goster = y < son - 4 || y < innerHeight * 0.6;
      var ara = document.getElementById('araKat');
      if ((mm && mm.classList.contains('open')) || (ara && !ara.hidden)) { gizle = false; goster = true; }
      if (gizle) kok.classList.add('yl-menu-gizli'); else if (goster) kok.classList.remove('yl-menu-gizli');
      kok.classList.toggle('yl-icinde', y > ust0 - 80);
      son = y;
    }
    addEventListener('scroll', function () { if (!r) r = requestAnimationFrame(bak); }, { passive: true });
    document.addEventListener('focusin', function (e) { if (e.target.closest && e.target.closest('body>header')) kok.classList.remove('yl-menu-gizli'); });
    bak();
  })();
})();

/* v6.1: telefonda sağ panel metni sol kartın altına taşınır (eskiden HTML'de iki kopya vardı;
   ekran okuyucu ve arama motoru aynı adımı iki kez görüyordu). Masaüstüne dönünce yerine geri gider. */
(function () {
  var sag = [].slice.call(document.querySelectorAll('#yolculuk .yl-panel.sag > .yl-panel-ic.yl-adim'));
  if (!sag.length) return;
  var ciftler = sag.map(function (ic) {
    var ev = ic.parentNode, sol = ev.previousElementSibling;
    var hedef = sol && sol.querySelector('.yl-panel-ic');
    return hedef ? { ic: ic, ev: ev, hedef: hedef, kap: null } : null;
  }).filter(Boolean);
  var mq = matchMedia('(max-width:760px)'), durum = null;
  function uygula() {
    var mob = mq.matches; if (mob === durum) return; durum = mob;
    ciftler.forEach(function (c) {
      if (mob) {
        c.kap = document.createElement('div'); c.kap.className = 'yl-mob yl-adim';
        while (c.ic.firstChild) c.kap.appendChild(c.ic.firstChild);
        c.hedef.appendChild(c.kap);
      } else if (c.kap) {
        while (c.kap.firstChild) c.ic.appendChild(c.kap.firstChild);
        c.kap.remove(); c.kap = null;
      }
    });
  }
  (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(uygula);
  uygula();
})();
