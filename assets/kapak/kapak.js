/* Kapak (Aralık 2026) — ENERCON E-175 EP5 E2 ile kaydırmalı 3B yolculuk.
 * Ege'de bir sırtın tepesinde tek türbin; kaydırdıkça kamera yedi durakta gezer:
 *   0 giriş · 1 rotor (175 m) · 2 kule (112,4 m) · 3 dişlisiz jeneratör (iki yarıma ayrılır)
 *   4 E-nasel (kabuk saydamlaşır, çevirici ve trafo görünür) · 5 kanat (85,98 m) · 6 güç (7 MW)
 * Her şey yalnız kaydırma konumuna bağlıdır. Kapak ekranda değilken çizim durur.
 * WebGL yoksa duraklar düz metin olarak okunur. Ölçüler e175.js'teki kaynaklı OLCU nesnesinden. */
import * as THREE from '/assets/vendor/three.module.min.js?v=3eb31ec4';
import { e175Kur, OLCU } from '/assets/kapak/e175.js?v=8ecf498d';

const kok = document.documentElement; kok.classList.add('kp-js');
const yukle = v => { const s = document.querySelector('#kapak .kp-sahne'); if (s) s.style.setProperty('--kp-yuk', v); };
yukle(0.55);
const az = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobil = matchMedia('(max-width: 820px)').matches || matchMedia('(pointer: coarse)').matches;
const bolum = document.getElementById('kapak');
const sahne = bolum && bolum.querySelector('.kp-sahne');
const duraklar = bolum ? [...bolum.querySelectorAll('.kp-durak')] : [];
const N = duraklar.length || 7;
const etiket = bolum && bolum.querySelector('.kp-etiket');
const sinir = (x, a, b) => Math.min(b, Math.max(a, x));
const yumusak = (a, b, x) => { const t = sinir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------------- durak denetimi (WebGL olmasa da çalışır) ---------------- */
let P = 0, aktif = -1;
function ilerleme() { const r = bolum.getBoundingClientRect(), yol = bolum.offsetHeight - innerHeight; return sinir(-r.top / Math.max(1, yol), 0, 1); }
function durakGuncelle() {
  P = ilerleme();
  const i = Math.min(N - 1, Math.floor(P * N * 0.9999));
  if (i !== aktif) {
    duraklar.forEach((d, k) => { d.classList.toggle('kp-on', k === i); d.toggleAttribute('inert', k !== i); });
    aktif = i; sahne.dataset.durak = i;
  }
  sahne.style.setProperty('--kp-p', P.toFixed(4));
}
if (bolum) {
  addEventListener('scroll', durakGuncelle, { passive: true });
  addEventListener('resize', durakGuncelle, { passive: true });
  durakGuncelle();
  bolum.addEventListener('click', e => {
    const t = e.target.closest('[data-kp-git]'); if (!t) return;
    e.preventDefault(); const k = +t.dataset.kpGit;
    const yol = bolum.offsetHeight - innerHeight, y = bolum.getBoundingClientRect().top + scrollY + yol * (k + 0.5) / N;
    scrollTo({ top: y, behavior: az ? 'auto' : 'smooth' });
  });
  duraklar.forEach((d, k) => d.addEventListener('focusin', () => {
    if (k === aktif) return;
    const yol = bolum.offsetHeight - innerHeight; scrollTo({ top: bolum.getBoundingClientRect().top + scrollY + yol * (k + 0.5) / N, behavior: 'auto' });
  }));
}

function webglVar() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }

/* ---------------- gürültü (arazi) ---------------- */
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function gurultu(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 5; i++) { s += a * gurultu(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }
// sırt doğu-batı uzanır; türbin tepede (0,0). Güneye (kameraya) doğru iner, uzakta başka sırtlar yükselir.
function yuk0(x, z) {
  const sirt = -Math.min(z * z / 2600, 140) * (z > 0 ? 1 : 0.75);
  const dalga = 10 * Math.sin(x * 0.0035) + 6 * Math.sin(x * 0.011 + 1.3);
  const uzak = z < -900 ? Math.min(1, (-z - 900) / 900) * 260 * fbm(x * 0.0012, z * 0.0012) : 0;
  return sirt + dalga + 26 * (fbm(x * 0.004, z * 0.004) - 0.5) + uzak;
}
const Y0 = yuk0(0, 0);
const yuk = (x, z) => yuk0(x, z) - Y0;

function kur() {
  const tuval = sahne.querySelector('.kp-tuval');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: tuval, antialias: !mobil, powerPreference: 'high-performance' }); }
  catch (e) { kok.classList.add('kp-duz'); return; }
  const zayif = mobil && (navigator.hardwareConcurrency || 4) <= 4;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobil ? (zayif ? 1.25 : 1.5) : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = !mobil; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const SIS = new THREE.Color(0xe9c9a0);
  scene.fog = new THREE.Fog(SIS, 700, 3600);
  const kamera = new THREE.PerspectiveCamera(mobil ? 52 : 40, 1, 0.5, 9000);

  /* gök: ufukta sıcak, tepede serin mavi; batıda alçak güneş */
  const GUNES = new THREE.Vector3(-0.62, 0.11, -0.78).normalize();
  const gok = new THREE.Mesh(new THREE.SphereGeometry(8000, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uGunes: { value: GUNES } },
    vertexShader: 'varying vec3 vY;void main(){vY=normalize(position);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `uniform vec3 uGunes;varying vec3 vY;
      void main(){float y=max(vY.y,-.05);
        vec3 ufuk=vec3(.98,.80,.58),orta=vec3(.86,.78,.72),tepe=vec3(.36,.52,.72);
        vec3 c=mix(ufuk,orta,smoothstep(0.,.18,y));c=mix(c,tepe,smoothstep(.12,.7,y));
        float g=max(dot(normalize(vY),uGunes),0.);c+=vec3(1.,.72,.42)*pow(g,8.)*.55+vec3(1.,.9,.7)*pow(g,900.)*4.;
        gl_FragColor=vec4(c,1.);}`
  }));
  gok.renderOrder = -10; scene.add(gok);
  /* v6: metal ve boya yansımaları için gökten ortam ışığı (PMREM, tek sefer). Kule ve kanatlar
     gün batımı tonunu yansıtır; ışık geçişleri daha sinematik olur. */
  try {
    const pm = new THREE.PMREMGenerator(renderer), gs = new THREE.Scene(); gs.add(new THREE.Mesh(gok.geometry, gok.material));
    scene.environment = pm.fromScene(gs, 0.035, 1, 20000).texture; scene.environmentIntensity = 0.5; pm.dispose();
  } catch (e) { /* ortam haritası yoksa yalnız ışıklarla devam */ }

  scene.add(new THREE.HemisphereLight(0xcfdcec, 0x6b5a3e, 0.72));
  const gunes = new THREE.DirectionalLight(0xffd2a0, 2.6); gunes.position.copy(GUNES).multiplyScalar(600); scene.add(gunes); scene.add(gunes.target);
  if (!mobil) {
    gunes.castShadow = true; gunes.shadow.mapSize.set(2048, 2048);
    const sc = gunes.shadow.camera; sc.left = -140; sc.right = 140; sc.top = 220; sc.bottom = -60; sc.near = 50; sc.far = 1400; gunes.shadow.bias = -0.0004; gunes.shadow.normalBias = 0.6;
  }
  const dolgu = new THREE.DirectionalLight(0x9fb8d6, 0.5); dolgu.position.set(400, 300, 500); scene.add(dolgu);

  /* arazi: maki yeşili, kuru otlar, kayalık; köşe renkleri gürültüyle */
  const SEG = mobil ? 140 : 220, BOY = 7000;
  const ag = new THREE.PlaneGeometry(BOY, BOY, SEG, SEG); ag.rotateX(-Math.PI / 2);
  const ap = ag.attributes.position, renk = new Float32Array(ap.count * 3);
  const maki = new THREE.Color(0x5d6b3a), kuru = new THREE.Color(0xa58f62), kaya = new THREE.Color(0x8b8274), koyuMaki = new THREE.Color(0x3f4a2a), c = new THREE.Color();
  for (let i = 0; i < ap.count; i++) {
    const x = ap.getX(i), z = ap.getZ(i), h = yuk(x, z); ap.setY(i, h);
    const n = fbm(x * 0.02, z * 0.02), m = fbm(x * 0.006 + 9, z * 0.006);
    c.copy(maki).lerp(kuru, sinir(m * 1.4 - 0.35, 0, 1)).lerp(koyuMaki, sinir(n * 1.6 - 0.8, 0, 0.7)).lerp(kaya, sinir((n - 0.62) * 3, 0, 0.6));
    renk[i * 3] = c.r; renk[i * 3 + 1] = c.g; renk[i * 3 + 2] = c.b;
  }
  ag.setAttribute('color', new THREE.BufferAttribute(renk, 3)); ag.computeVertexNormals();
  const arazi = new THREE.Mesh(ag, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 }));
  arazi.receiveShadow = true; scene.add(arazi);

  /* maki çalıları: alçak, yuvarlak kümeler (yakın planı zenginleştirir) */
  const CN = mobil ? 700 : 2200;
  const cali = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x4a5a30, roughness: 1, flatShading: true }), CN);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), E = new THREE.Euler();
  let ci = 0, deneme = 0; let tohum = 7;
  const R = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
  while (ci < CN && deneme < CN * 4) {
    deneme++;
    const x = (R() - 0.5) * 900, z = -120 + R() * 760;
    if (Math.hypot(x, z) < 22) continue;
    const s = 0.8 + R() * 2.4;
    M4.compose(V.set(x, yuk(x, z) + s * 0.3, z), Q.setFromEuler(E.set(R(), R() * 6, R())), S.set(s * (1 + R() * 0.6), s * 0.7, s));
    cali.setMatrixAt(ci, M4); cali.setColorAt(ci, new THREE.Color().setHSL(0.19 + R() * 0.07, 0.34, 0.27 + R() * 0.12)); ci++;
  }
  cali.count = ci; cali.instanceColor.needsUpdate = true; cali.castShadow = !mobil; scene.add(cali);
  // servis yolu: türbine çıkan toprak yol
  const yolNok = [];
  for (let i = 0; i <= 60; i++) { const t = i / 60, x = -30 + Math.sin(t * 3.2) * 60 - t * 40, z = 22 + t * 520; yolNok.push(new THREE.Vector3(x, yuk(x, z) + 0.25, z)); }
  const yolE = new THREE.CatmullRomCurve3(yolNok);
  const yolG = new THREE.TubeGeometry(yolE, 200, 2.6, 3, false); yolG.scale(1, 0.08, 1);
  const yolM = new THREE.Mesh(yolG, new THREE.MeshStandardMaterial({ color: 0xb8a27c, roughness: 1 })); yolM.receiveShadow = true;
  yolM.position.y = 0; scene.add(yolM);
  const meydan = new THREE.Mesh(new THREE.CircleGeometry(26, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb3a07c, roughness: 1 })); meydan.position.y = 0.05; meydan.receiveShadow = true; scene.add(meydan);

  /* ana türbin ve sırttaki diğerleri */
  const T = e175Kur({ ayrinti: mobil ? 0.7 : 1, golge: !mobil });
  T.yaw.rotation.y = 0; scene.add(T.grup);
  const digerYer = [[-430, -40], [420, -90], [-860, -200], [880, -260], [160, -720], [-300, -980], [620, -1150]];
  const digerler = digerYer.map(([x, z], k) => { const d = e175Kur({ sade: true, golge: false }); d.grup.position.set(x, yuk(x, z), z); d.yaw.rotation.y = 0.05 * k; scene.add(d.grup); d.ofset = k * 1.3; return d; });

  /* ölçü çizimleri: rotor dairesi, kule boyu, kanat boyu */
  const olcuMat = () => new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 3, gapSize: 2, transparent: true, opacity: 0, depthTest: false });
  const daire = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.EllipseCurve(0, 0, OLCU.rotorCap / 2, OLCU.rotorCap / 2, 0, Math.PI * 2).getPoints(160)), olcuMat());
  daire.computeLineDistances(); daire.position.copy(T.rotor.position).add(new THREE.Vector3(0, 0, 1.5)); T.egik.add(daire); daire.renderOrder = 5;
  const boyCizgi = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(9, 0, 0), new THREE.Vector3(9, OLCU.gobek, 0)]), olcuMat());
  boyCizgi.computeLineDistances(); scene.add(boyCizgi); boyCizgi.renderOrder = 5;
  const kanatCizgi = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1.9, 1.2), new THREE.Vector3(0, 1.9 + OLCU.kanat, 1.2 + OLCU.kanat * Math.sin(5 * Math.PI / 180))]), olcuMat());
  kanatCizgi.computeLineDistances(); T.kanatlar[0].parent.add(kanatCizgi); kanatCizgi.renderOrder = 5;

  /* kamera durakları (türbin tabanı = 0,0,0) */
  const K = [
    { p: [-78, 20, 138], t: [0, 98, 0], f: mobil ? 58 : 42 },        // 0 giriş: aşağıdan yukarı
    { p: [6, 112, 370], t: [0, 110, 0], f: mobil ? 60 : 40 },         // 1 rotor: karşıdan
    { p: [72, 26, 92], t: [0, 62, 0], f: mobil ? 60 : 42 },           // 2 kule: dibinden
    { p: [40, 121, 20], t: [0, 113.5, 2.5], f: mobil ? 58 : 40 },       // 3 jeneratör: yandan yakın
    { p: [30, 128, -34], t: [0, 112.5, -3], f: mobil ? 58 : 40 },     // 4 E-nasel: arkadan yukarıdan
    { p: [64, 118, 30], t: [80, 112, 6], f: mobil ? 58 : 42 },        // 5 kanat: uç bölgesi
    { p: [-240, 58, 430], t: [40, 88, -60], f: mobil ? 56 : 40 },     // 6 final: geniş
  ].map(k => ({ p: new THREE.Vector3(...k.p), t: new THREE.Vector3(...k.t), f: k.f }));

  /* çizim */
  let pY = P, zaman = 0, aci = 0, son = performance.now(), calis = false, raf = 0;
  const kp = new THREE.Vector3(), kt = new THREE.Vector3(), bakY = new THREE.Vector3(), fare = { x: 0, y: 0, hx: 0, hy: 0 };
  if (!mobil) addEventListener('pointermove', e => { fare.hx = e.clientX / innerWidth - 0.5; fare.hy = e.clientY / innerHeight - 0.5; }, { passive: true });
  let ilk = true;
  const agirlik = k => yumusak(0, 1, 1 - Math.abs(pY * N - (k + 0.5)) / 0.85);
  const etiketV = new THREE.Vector3();

  function boyut() { const w = sahne.clientWidth, h = sahne.clientHeight; renderer.setSize(w, h, false); kamera.aspect = w / h; kamera.updateProjectionMatrix(); }
  boyut(); addEventListener('resize', boyut, { passive: true });

  function kare(an) {
    raf = 0; if (!calis) return;
    const dt = Math.min(0.05, (an - son) / 1000); son = an;
    if (!az) zaman += dt;
    pY += (P - pY) * (az ? 1 : 1 - Math.exp(-dt * 4));
    // durak arası: en yakın iki durak arasında yumuşak geçiş
    const u = sinir(pY * N - 0.5, 0, N - 1), i0 = Math.floor(u), i1 = Math.min(N - 1, i0 + 1), f = yumusak(0, 1, u - i0);
    kp.lerpVectors(K[i0].p, K[i1].p, f); kt.lerpVectors(K[i0].t, K[i1].t, f);
    // geçişte kamera hafifçe yükselir (düz çizgi yerine kavis)
    kp.y += Math.sin(f * Math.PI) * (i0 !== i1 ? 18 : 0);
    const fk = 1 - Math.exp(-dt * 3); fare.x += (fare.hx - fare.x) * fk; fare.y += (fare.hy - fare.y) * fk;
    kamera.position.copy(kp); kamera.position.x += fare.x * 7; kamera.position.y -= fare.y * 4;
    kamera.fov = THREE.MathUtils.lerp(K[i0].f, K[i1].f, f); kamera.updateProjectionMatrix();
    if (ilk) { bakY.copy(kt); ilk = false; } else bakY.lerp(kt, az ? 1 : 1 - Math.exp(-dt * 6));
    kamera.lookAt(bakY);

    // rotor: dakikada ~6 devir; kanat durağında bir kanat yataya oturur
    const kanatW = agirlik(5);
    const hiz = (2 * Math.PI * 6 / 60) * (1 - kanatW);
    if (!az) aci += hiz * dt;
    const hedef = -Math.PI / 2, fark = ((hedef - aci) % (Math.PI * 2 / 3) + Math.PI * 2 / 3 * 1.5) % (Math.PI * 2 / 3) - Math.PI / 3;
    if (kanatW > 0.01) aci += fark * Math.min(1, dt * 3 * kanatW);
    T.dondur(az ? hedef : aci);
    digerler.forEach(d => d.dondur(aci * 0.97 + d.ofset));
    T.ikaz(zaman); digerler.forEach(d => d.ikaz(zaman + d.ofset));

    // durak efektleri
    const w1 = agirlik(1), w2 = agirlik(2), w3 = agirlik(3), w4 = agirlik(4);
    daire.material.opacity = 0.85 * w1; boyCizgi.material.opacity = 0.85 * w2; kanatCizgi.material.opacity = 0.9 * kanatW;
    T.ayristir(w3); T.rontgen(Math.max(w4, w3 * 0.55));

    // 3B'ye bağlı etiket: etkin durağın çapası ekrana yansıtılır
    if (etiket) {
      const d = aktif;
      let p = null;
      if (d === 1) p = T.capa.gobek().add(etiketV.set(0, 87.5 * 0.71, 0)).add(etiketV.set(87.5 * 0.71, 0, 0));
      else if (d === 2) p = etiketV.set(9, OLCU.gobek * 0.55, 0);
      else if (d === 3) p = T.capa.jen().add(new THREE.Vector3(0, 6.5, 0));
      else if (d === 4) p = T.capa.nasel();
      else if (d === 5) p = T.capa.gobek().add(etiketV.set(OLCU.kanat * 0.92, 4, 0));
      const w = [0, w1, w2, w3, w4, kanatW, 0][d] || 0;
      if (p && w > 0.05) {
        const v = p.clone().project(kamera);
        const ew = etiket.offsetWidth + 28, sw = sahne.clientWidth;
        const ex = Math.max(8, Math.min(sw - ew, (v.x + 1) / 2 * sw));
        etiket.style.transform = `translate3d(${ex.toFixed(1)}px,${((1 - v.y) / 2 * sahne.clientHeight).toFixed(1)}px,0)`;
        etiket.style.opacity = (w * (v.z < 1 ? 1 : 0)).toFixed(3);
        const metin = duraklar[d] && duraklar[d].dataset.etiket; if (metin && etiket.textContent !== metin) etiket.textContent = metin;
      } else etiket.style.opacity = 0;
    }

    renderer.render(scene, kamera);
    raf = requestAnimationFrame(kare);
  }
  function baslat() { if (calis) return; calis = true; son = performance.now(); raf = requestAnimationFrame(kare); }
  function durdur() { calis = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  new IntersectionObserver(es => { es[0].isIntersecting && !document.hidden ? baslat() : durdur(); }, { rootMargin: '10% 0px' }).observe(bolum);
  document.addEventListener('visibilitychange', () => { if (document.hidden) durdur(); else { const r = bolum.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) baslat(); } });

  yukle(0.85);
  renderer.compile(scene, kamera);
  yukle(1);
  requestAnimationFrame(() => sahne.classList.add('kp-hazir'));
  const r0 = bolum.getBoundingClientRect(); if (r0.top < innerHeight && r0.bottom > 0) baslat();
}

// başlat (arazi işlevleri yukarıda tanımlandıktan sonra)
if (bolum && sahne) { if (webglVar()) kur(); else kok.classList.add('kp-duz'); }
