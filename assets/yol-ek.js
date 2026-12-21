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

    /* v7 Apple dili: başlık bütün olarak yumuşakça yükselir (harf harf animasyon yok) */
    gsap.utils.toArray('[data-yazi]').forEach(function (el) {
      gsap.from(el, { y: 24, opacity: 0, duration: .8, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });

    /* kaydırdıkça paragraf griden beyaza aydınlanır (Apple ürün sayfalarındaki okuma efekti) */
    gsap.utils.toArray('[data-oku]').forEach(function (el) {
      var s = SplitText.create(el, { type: 'words' });
      gsap.fromTo(s.words, { opacity: .22 }, { opacity: 1, ease: 'none', stagger: .1,
        scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 50%', scrub: true } });
    });

    /* görseller hafif büyükten yerine oturur */
    gsap.utils.toArray('.yl-kolaj figure img').forEach(function (f) {
      gsap.fromTo(f, { scale: 1.06, opacity: .4 }, { scale: 1, opacity: 1, ease: 'power2.out', duration: .7,
        scrollTrigger: { trigger: f, start: 'top 92%', once: true } });
    });
    /* v7: mıknatıslı düğme, harf yakınlık efekti ve imleç ışığı kaldırıldı (Apple sade etkileşim: basınca .95 küçülme) */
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
