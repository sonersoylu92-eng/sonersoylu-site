/* Yolculuk ekleri (Aralık 2026) — Soner'in paylaştığı "site skill'leri" videosundaki dokuz araçtan uyarlama:
   GSAP (ScrollTrigger + SplitText): kaydırdıkça kelime kelime aydınlanan metin, farklı hızlarda kayan kareler,
   maskeden yükselen başlık harfleri. React Bits'ten uyarlama: imlece yaklaşınca kalınlaşan harfler (değişken
   yazı tipi eksenleri), mıknatıslı düğmeler. Magic UI'dan uyarlama: sayaç ve kayan şerit (CSS). 21st.dev tarzı
   imleci izleyen kart ışığı. Hepsi kendi yazdığım sade JS; hareket azaltılmışsa hiçbiri çalışmaz. */
/* v6 kariyer zaman çizelgesi: kaydırdıkça yeşil çizgi dolar, ekranın ortasındaki görev öne çıkar (GSAP gerekmez) */
(function () {
  var ol = document.querySelector('#kariyer .yl-liste'); if (!ol) return;
  var li = [].slice.call(ol.children), r = 0;
  function bak() {
    r = 0; var b = ol.getBoundingClientRect(), orta = innerHeight * .55;
    var d = Math.max(0, Math.min(1, (orta - b.top) / Math.max(1, b.height)));
    ol.style.setProperty('--dolu', d.toFixed(3));
    var akt = -1;
    li.forEach(function (x, i) { var t = x.getBoundingClientRect().top + 20; x.classList.toggle('gecti', t < orta); if (t < orta) akt = i; });
    li.forEach(function (x, i) { x.classList.toggle('aktif', i === akt); });
  }
  addEventListener('scroll', function () { if (!r) r = requestAnimationFrame(bak); }, { passive: true });
  addEventListener('resize', bak); bak();
})();

(function () {
  'use strict';
  if (!window.gsap || !window.ScrollTrigger || !window.SplitText) return;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  var mm = gsap.matchMedia();

  mm.add({ az: '(prefers-reduced-motion: reduce)', masa: '(min-width: 761px) and (pointer: fine)' }, function (ctx) {
    var az = ctx.conditions.az, masa = ctx.conditions.masa;
    if (az) return;

    /* 1 — başlık harfleri maskeden yükselir (sayfa sırasıyla, yukarıdan aşağı) */
    gsap.utils.toArray('[data-yazi]').forEach(function (el) {
      var s = SplitText.create(el, { type: 'lines, words, chars', mask: 'lines', linesClass: 'yl-satir' });
      el._split = s;
      gsap.from(s.chars, { yPercent: 110, duration: .9, ease: 'expo.out', stagger: .018,
        scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
    });

    /* 2 — kaydır, yazı belirsin: paragraf kelime kelime aydınlanır (kaydırmaya bağlı) */
    gsap.utils.toArray('[data-oku]').forEach(function (el) {
      var s = SplitText.create(el, { type: 'words' });
      gsap.fromTo(s.words, { opacity: .14 }, { opacity: 1, ease: 'none', stagger: .1,
        scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 48%', scrub: true } });
    });

    /* 3 — kareler kırpma maskesinden açılır (v6: paralaks kaldırıldı; brief "gereksiz paralaks yok") */
    gsap.utils.toArray('.yl-kolaj figure').forEach(function (f) {
      gsap.fromTo(f, { clipPath: 'inset(8% 6% 8% 6% round 12px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 12px)', ease: 'expo.out', duration: 1.1,
          scrollTrigger: { trigger: f, start: 'top 90%', once: true } });
    });

    if (!masa) return;

    /* 4 — mıknatıslı düğmeler (gsap.quickTo: sık güncellenen değerler için tek tween) */
    gsap.utils.toArray('[data-miknatis]').forEach(function (b) {
      var xTo = gsap.quickTo(b, 'x', { duration: .5, ease: 'power3' }), yTo = gsap.quickTo(b, 'y', { duration: .5, ease: 'power3' });
      function git(e) { var r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * .32); yTo((e.clientY - r.top - r.height / 2) * .4); }
      function don() { xTo(0); yTo(0); }
      b.addEventListener('pointermove', git); b.addEventListener('pointerleave', don);
      ctx.add(function () { b.removeEventListener('pointermove', git); b.removeEventListener('pointerleave', don); gsap.set(b, { x: 0, y: 0 }); });
    });

    /* 5 — imlece yaklaşan harfler kalınlaşır ve genişler (Archivo'nun ağırlık ve genişlik eksenleri) */
    gsap.utils.toArray('[data-yakin]').forEach(function (el) {
      var harfler = el._split ? el._split.chars : SplitText.create(el, { type: 'chars' }).chars;
      var R = 170, imlec = { x: -9999, y: -9999 }, seviye = harfler.map(function () { return 0; }), raf = 0;
      function ciz() {
        raf = 0; var hareket = false;
        harfler.forEach(function (h, i) {
          var r = h.getBoundingClientRect(), dx = imlec.x - (r.left + r.width / 2), dy = imlec.y - (r.top + r.height / 2);
          var d = Math.sqrt(dx * dx + dy * dy), hedef = d >= R ? 0 : 1 - d / R;
          seviye[i] += (hedef - seviye[i]) * .2;
          if (Math.abs(hedef - seviye[i]) > .002) hareket = true;
          var k = seviye[i];
          h.style.fontVariationSettings = "'wght' " + Math.round(500 + 200 * k);
        });
        if (hareket) raf = requestAnimationFrame(ciz);
      }
      function iz(e) { imlec.x = e.clientX; imlec.y = e.clientY; if (!raf) raf = requestAnimationFrame(ciz); }
      function birak() { imlec.x = imlec.y = -9999; if (!raf) raf = requestAnimationFrame(ciz); }
      el.classList.add('yl-yakin-hazir');
      addEventListener('pointermove', iz, { passive: true }); el.addEventListener('pointerleave', birak);
      ctx.add(function () { removeEventListener('pointermove', iz); el.removeEventListener('pointerleave', birak); });
    });

    /* 6 — kartlarda imleci izleyen ışık */
    gsap.utils.toArray('.yl-kaynaklar a,.yl-lab-kart').forEach(function (a) {
      function iz(e) { var r = a.getBoundingClientRect(); a.style.setProperty('--mx', (e.clientX - r.left) + 'px'); a.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
      a.addEventListener('pointermove', iz);
      ctx.add(function () { a.removeEventListener('pointermove', iz); });
    });
  });

  /* havadan sahnedeki rakamlar görünür olunca sıfırdan sayar (Magic UI NumberTicker uyarlaması) */
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'MutationObserver' in window) {
    document.querySelectorAll('.yl-not b').forEach(function (b) {
      var asil = b.textContent, m = asil.match(/^(\d+)(.*)$/); if (!m) return;
      var hedef = +m[1], ek = m[2], not = b.closest('.yl-not'), sayac = { v: 0 }, tw = null;
      new MutationObserver(function () {
        if (not.classList.contains('on')) {
          if (tw) tw.kill(); sayac.v = 0;
          tw = gsap.to(sayac, { v: hedef, duration: 1.6, ease: 'expo.out', onUpdate: function () { b.textContent = Math.round(sayac.v) + ek; } });
        } else { if (tw) tw.kill(); b.textContent = asil; }
      }).observe(not, { attributes: true, attributeFilter: ['class'] });
    });
  }

  /* yazı tipleri yüklenince ölçümler yenilensin */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
