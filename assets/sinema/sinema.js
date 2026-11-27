/* sinema.js — "Rüzgârın içinde" bölümünün hafif yükleyicisi (V40).
 * Kaydırmayı ölçer, sahne yazılarını değiştirir; ağır 3B sahneyi (sahne.js) yalnız bölüm yaklaşınca indirir.
 * WebGL yoksa, hareket azaltılmışsa ya da cihaz yetişemezse sahnelerin durgun karelerine (kare-1..6.webp) döner. */
(function () {
  'use strict';
  var bolum = document.getElementById('sinema'); if (!bolum) return;
  var tuval = bolum.querySelector('.sn-tuval'), kartlar = [].slice.call(bolum.querySelectorAll('.sn-k')), cizgi = bolum.querySelector('.sn-ilerleme i');
  var SINIR = [0, 0.18, 0.36, 0.54, 0.72, 0.88, 1.0001];
  var az = matchMedia('(prefers-reduced-motion: reduce)').matches, dar = innerWidth < 821 || matchMedia('(pointer: coarse)').matches;
  var hedef = 0, p = 0, etkin = -1, sahne = null, gorunur = false, raf = 0, son = 0, yukleniyor = false, olcumler = [], ses = null, perde = false;
  // v2 (üst sürüm): ?sinema=2 ile ya da bölümün data-surum="2" özelliğiyle açılır; aksi hâlde v1
  var surum = /[?&]sinema=2\b/.test(location.search) ? 2 : /[?&]sinema=1\b/.test(location.search) ? 1 : +(bolum.getAttribute('data-surum') || 1);
  if (surum === 2) bolum.classList.add('sn-v2');

  function olc() { var r = bolum.getBoundingClientRect(), yol = r.height - innerHeight; hedef = yol > 0 ? Math.max(0, Math.min(1, -r.top / yol)) : 0; }
  function yaz(q) {
    var i = 0; while (i < 5 && q >= SINIR[i + 1]) i++;
    if (i !== etkin) { etkin = i; bolum.setAttribute('data-sahne', String(i + 1));
      kartlar.forEach(function (k, j) { k.classList.toggle('sn-acik', j === i); k.setAttribute('aria-hidden', j === i ? 'false' : 'true'); }); }
    if (cizgi) cizgi.style.transform = 'scaleX(' + q.toFixed(4) + ')';
    if (!perde && q > 0.004) { perde = true; bolum.classList.add('sn-perde-acik'); }
  }
  function statik(neden) { bolum.classList.add('sn-statik'); bolum.setAttribute('data-neden', neden || ''); if (sahne) { try { sahne.birak(); } catch (e) {} sahne = null; } }
  olc(); yaz(hedef);
  addEventListener('scroll', function () { olc(); if (!sahne) { p = hedef; yaz(p); } else iste(); }, { passive: true });
  addEventListener('resize', function () { olc(); if (sahne) sahne.boyut(); });

  var webgl = false; try { var c = document.createElement('canvas'); webgl = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) {}
  var zayif = false; try { var z = JSON.parse(localStorage.getItem('sn-zayif-v1') || 'null'); zayif = !!(z && Date.now() - z < 6048e5); } catch (e) {}
  if (az || !webgl || zayif || (navigator.connection && navigator.connection.saveData)) { statik(az ? 'hareket-az' : !webgl ? 'webgl-yok' : zayif ? 'zayif' : 'veri'); return; }

  function kare(t) {
    raf = 0; if (!sahne || !gorunur || document.hidden) { son = 0; return; }
    var dt = son ? Math.min(0.05, (t - son) / 1000) : 0.016;
    // ilk 90 karede ortalama kare süresi ölçülür; cihaz yetişemiyorsa durgun karelere geçilir (7 gün hatırlanır)
    if (son && olcumler.length < 90) { olcumler.push(t - son); if (olcumler.length === 90) { var o = olcumler.slice(20).reduce(function (a, b) { return a + b; }, 0) / 70;
      if (o > 48 && !/[?&]sinema=[12]\b/.test(location.search)) { try { localStorage.setItem('sn-zayif-v1', JSON.stringify(Date.now())); } catch (e) {} statik('yavas'); return; } } }
    son = t;
    var k = window.__sinemaAnlik ? 1 : 1 - Math.exp(-dt * 4.5); p += (hedef - p) * k; if (Math.abs(hedef - p) < 1e-5) p = hedef;
    yaz(p); var d = sahne.ciz(p, dt, t / 1000); if (ses) ses.guncelle(d); iste();
  }
  function iste() { if (!raf && sahne && gorunur) raf = requestAnimationFrame(kare); }
  function yukle() {
    if (yukleniyor) return; yukleniyor = true; bolum.classList.add('sn-yukleniyor');
    import(surum === 2 ? '/assets/sinema/sahne2.js?v=ff0de757' : '/assets/sinema/sahne.js?v=bd622a29').then(function (m) { return m.kur(tuval, { dar: dar }); })
      .then(function (s) { sahne = s; bolum.classList.remove('sn-yukleniyor'); bolum.classList.add('sn-canli'); window.__sinema = { get p() { return p; } }; olc(); p = hedef; iste(); })
      .catch(function (e) { if (window.console) console.warn('sinema:', e && e.message); statik('hata'); });
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { if (es[0].isIntersecting) yukle(); }, { rootMargin: '150% 0px' }).observe(bolum);
    new IntersectionObserver(function (es) { gorunur = es[0].isIntersecting; if (gorunur) { olc(); iste(); if (ses) ses.devam(); } else if (ses) ses.duraklat(); }, { rootMargin: '5% 0px' }).observe(bolum);
  } else { gorunur = true; yukle(); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { iste(); if (ses && gorunur) ses.devam(); } else if (ses) ses.duraklat(); });
  // v2: fareyle hafif bakış (dokunmatik ekranda yok)
  if (surum === 2 && !matchMedia('(pointer: coarse)').matches) addEventListener('pointermove', function (e) { if (sahne && sahne.isaretci) sahne.isaretci(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); }, { passive: true });
  // v2: ses yalnız ziyaretçi isteyince
  var sesDg = bolum.querySelector('.sn-ses');
  if (sesDg && surum === 2) sesDg.addEventListener('click', function () {
    var yap = function () { var on = !ses.acikMi(); ses.ac(on); sesDg.setAttribute('aria-pressed', on ? 'true' : 'false'); sesDg.querySelector('span').textContent = on ? 'Sesi kapat' : 'Sesi aç'; };
    if (ses) return yap();
    import('/assets/sinema/ses.js?v=dab3916f').then(function (m) { ses = m.sesKur(); if (ses) yap(); else sesDg.hidden = true; }).catch(function () { sesDg.hidden = true; });
  });
})();
