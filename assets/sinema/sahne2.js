/* sahne2.js — "Rüzgârın içinde" sinema bölümünün üst sürümü (V41, 27 Kasım 2026). v1 (sahne.js) aynen durur.
 * v2'de eklenenler: alçak güneşin türbinlere düşürdüğü gölgeler, güneşten ve şimşekten süzülen ışık hüzmeleri,
 * sinema lensi gibi yatay parlama şeritleri ve kenar renk kayması, kendi ışığıyla şekillenen bulutlar, yağmurda ıslak
 * zemin ve kule, kule dibinde "vertigo" kamera hareketi, fareyle hafif bakış. Ses ayrı modülde (ses.js).
 *
 * v1 açıklaması:
 * Kapaktaki 3B sahneden bağımsız, sıfırdan kurulmuş bir film sahnesi: Ege sırtında gece fırtınası, şimşek ve yağmur,
 * bulutun içinden geçen kanat, şafak, nasel tepesi ve sırt boyunca türbinler. Kaydırma, film kurgusu gibi altı sahneyi
 * kararmayla keserek değiştirir.
 *
 * Makine: Nordex N175/6.X (Delta4000). Üreticinin yayımladığı ölçüler: 175 m rotor çapı; 179 m hibrit kule (tip onaylı);
 * 199 m'ye kadar göbek yüksekliği; 7,3 MW güç modu (Nisan 2026). Kanat kesiti, nasel biçimi, kule çapları ve dönüş hızı
 * yayımlanmış değildir: temsilîdir (görsel olarak inandırıcı, sayı olarak iddia edilmez).
 * Birim: metre. Gökyüzü, deniz, yağmur, bulut ve renk düzeltme bu dosyadaki kendi gölgelendiricilerimizdir. */
import * as THREE from '/assets/vendor/three.module.min.js?v=3eb31ec4';
import { EffectComposer } from '/assets/vendor/pp/EffectComposer.js';
import { RenderPass } from '/assets/vendor/pp/RenderPass.js';
import { UnrealBloomPass } from '/assets/vendor/pp/UnrealBloomPass.js';
import { ShaderPass } from '/assets/vendor/pp/ShaderPass.js';
import { OutputPass } from '/assets/vendor/pp/OutputPass.js';
import { Pass, FullScreenQuad } from '/assets/vendor/pp/Pass.js';

const ROTOR_CAP = 175, GOBEK = 179, KANAT = ROTOR_CAP / 2 - 2.2, CIKMA = 7.0, EGIM = 5 * Math.PI / 180;
const DEVIR = 9;   // d/dk, temsilî (yayımlanmış değil); 3 kanatla her ~2,2 sn'de bir kanat geçer
export const SINIRLAR = [0, 0.18, 0.36, 0.54, 0.72, 0.88, 1];

/* ---------------- yardımcılar ---------------- */
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
function egri(xs, ys, x) { if (x <= xs[0]) return ys[0]; for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return lerp(ys[i - 1], ys[i], (x - xs[i - 1]) / (xs[i] - xs[i - 1])); return ys[ys.length - 1]; }
function hash(x, y) { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
function gurultu(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, o = 5) { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * gurultu(x, y); x = x * 2.03 + 3.1; y = y * 2.03 - 1.7; a *= 0.5; } return s; }
const GLSL_GURULTU = `
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gur(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * gur(p); p = p * 2.03 + vec2(3.1, -1.7); a *= .5; } return s; }`;

/* ---------------- arazi: Ege sırtı, güneyde deniz ---------------- */
const sirtZ = x => 70 * Math.sin(x / 900);
const TURBIN_X = [-1680, -1260, -840, -420, 0, 420, 840, 1260, 1680];
function hamYukseklik(x, z) {
  const sirt = 175 * Math.exp(-Math.pow((z - sirtZ(x)) / 560, 2));
  const tepe = 85 * (fbm(x / 900 + 3.1, z / 900 - 1.7) - 0.5);
  const ince = 14 * (fbm(x / 110, z / 110, 3) - 0.5);
  const deniz = -260 * sm(450, 2600, z);
  const ic = 90 * sm(-700, -3200, z) * (0.6 + 0.8 * fbm(x / 1400, z / 1400, 3));
  return sirt + tepe + ince + deniz + ic + 28;
}
const PAD = TURBIN_X.map(x => { const z = sirtZ(x); return { x, z, y: hamYukseklik(x, z) + 1 }; });
function yukseklik(x, z) {
  let h = hamYukseklik(x, z);
  for (const p of PAD) { const d2 = (x - p.x) ** 2 + (z - p.z) ** 2; if (d2 < 3600) { const w = Math.exp(-Math.pow(Math.sqrt(d2) / 30, 4)); h = lerp(h, p.y, w); } }
  return h;
}

function araziYap(seg) {
  const g = new THREE.PlaneGeometry(2, 2, seg, seg); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, renk = new Float32Array(pos.count * 3), c = new THREE.Color();
  // merkeze yoğunlaşan ızgara: kule dibinde metre altı, kenarda ~60 m
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), v = pos.getZ(i);
    const x = Math.sign(u) * Math.pow(Math.abs(u), 2.0) * 4200, z = Math.sign(v) * Math.pow(Math.abs(v), 2.0) * (v > 0 ? 5200 : 3600);
    const y = yukseklik(x, z); pos.setXYZ(i, x, y, z);
    const egim = Math.min(1, Math.abs(yukseklik(x + 4, z) - y) / 4 + Math.abs(yukseklik(x, z + 4) - y) / 4);
    const n = fbm(x / 60, z / 60, 3), maki = sm(0.35, 0.62, n);
    c.setRGB(0.30, 0.27, 0.17);                                   // kuru ot
    c.lerp(new THREE.Color(0.075, 0.10, 0.05), maki * 0.85);      // maki
    c.lerp(new THREE.Color(0.34, 0.32, 0.29), sm(0.35, 0.8, egim) * 0.8); // kaya
    if (y < 4) c.lerp(new THREE.Color(0.42, 0.38, 0.30), sm(4, 0, y));
    for (const p of PAD) { const d = Math.hypot(x - p.x, z - p.z); if (d < 26) c.lerp(new THREE.Color(0.20, 0.20, 0.19), sm(26, 18, d)); }
    renk[i * 3] = c.r; renk[i * 3 + 1] = c.g; renk[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(renk, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 }));
}

/* ---------------- dokular (kanvasla, dosya yok) ---------------- */
function betonDoku() {
  const k = document.createElement('canvas'); k.width = 256; k.height = 256; const c = k.getContext('2d');
  c.fillStyle = '#9e9b94'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) { const v = 140 + Math.random() * 40 | 0; c.fillStyle = `rgba(${v},${v - 2},${v - 6},.18)`; c.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 6, 1 + Math.random() * 8); }
  c.fillStyle = 'rgba(40,40,38,.55)'; c.fillRect(0, 0, 256, 3);           // segment derzi
  for (let x = 0; x < 256; x += 64) { c.fillStyle = 'rgba(40,40,38,.25)'; c.fillRect(x, 0, 2, 256); }
  const t = new THREE.CanvasTexture(k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function izgaraDoku() {
  const k = document.createElement('canvas'); k.width = 64; k.height = 64; const c = k.getContext('2d');
  c.fillStyle = '#5c6064'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#2a2d30'; for (let y = 0; y < 64; y += 8) c.fillRect(0, y, 64, 4);
  const t = new THREE.CanvasTexture(k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------------- N175 kanadı: profil kesitlerinden örülmüş gövde ---------------- */
function kanatGeo() {
  const S = [0, .012, .03, .06, .1, .15, .2, .26, .33, .4, .48, .56, .64, .72, .8, .86, .899, .9, .939, .94, .969, .97, .99, 1];
  const M = 28, L = KANAT, pos = [], renk = [], idx = [];
  const yt = (x, t) => 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
  for (const s of S) {
    const c = egri([0, .04, .2, .5, .8, 1], [3.1, 3.15, 4.5, 3.1, 1.75, 0.45], s);
    const tc = egri([0, .04, .2, .5, .8, 1], [1, 1, .42, .22, .16, .13], s);
    const burgu = egri([0, .05, .2, .5, .8, 1], [13, 13, 11, 4, 1, 0], s) * Math.PI / 180;
    const egik = 3.4 * Math.pow(s, 2.2);                     // ön eğim: uç rüzgâra doğru
    const f = sm(0.03, 0.2, s), r0 = 1.55;
    const kirmizi = (s >= 0.9 && s < 0.939) || s >= 0.97;    // havacılık için uç bantları
    for (let j = 0; j < M; j++) {
      const th = j / M * Math.PI * 2, xc = 0.5 * (1 - Math.cos(th)), ust = th < Math.PI ? 1 : -1;
      const ka = 0.025 * Math.sin(Math.PI * xc);               // hafif kamburluk
      let z = (0.3 - xc) * c, x = -(ust * yt(Math.max(xc, 1e-4), tc) + ka) * c;
      const zc = r0 * Math.cos(th), xcir = -r0 * Math.sin(th);
      z = lerp(zc, z, f); x = lerp(xcir, x, f);
      const cs = Math.cos(burgu), sn = Math.sin(burgu);
      pos.push(x * cs - z * sn + egik, s * L, -(x * sn + z * cs));   // hücum kenarı dönüş yönünde (önden bakınca saat yönü)
      if (kirmizi) renk.push(0.62, 0.05, 0.035); else renk.push(0.9, 0.91, 0.9);
    }
  }
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < M; j++) {
    const a = i * M + j, b = i * M + (j + 1) % M, c2 = a + M, d = b + M; idx.push(a, c2, b, b, c2, d);
  }
  const uc = pos.length / 3; pos.push(3.4, L + 0.05, 0); renk.push(0.62, 0.05, 0.035);
  for (let j = 0; j < M; j++) idx.push((S.length - 1) * M + j, uc, (S.length - 1) * M + (j + 1) % M);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(renk, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ---------------- türbin (paylaşılan geometri ve malzemeler) ---------------- */
function turbinParcalari() {
  const beyaz = new THREE.MeshStandardMaterial({ color: 0xe6e8e6, roughness: 0.42, metalness: 0.05 });
  const beton = new THREE.MeshStandardMaterial({ map: betonDoku(), color: 0xffffff, roughness: 0.92 });
  beton.map.repeat.set(3, 31);
  const kanatMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, side: THREE.DoubleSide });
  const koyu = new THREE.MeshStandardMaterial({ color: 0x2b2f33, roughness: 0.7 });
  const izgara = new THREE.MeshStandardMaterial({ map: izgaraDoku(), roughness: 0.6 });
  const ikaz = new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff1a0a, emissiveIntensity: 0 });
  const BETON_UST = 118, CELIK_ALT = 120, TEPE = GOBEK - 2.6;
  const geo = {
    beton: new THREE.CylinderGeometry(3.45, 6.6, BETON_UST, 56, 1, true).translate(0, BETON_UST / 2, 0),
    gecis: new THREE.CylinderGeometry(2.3, 3.45, CELIK_ALT - BETON_UST, 48, 1, false).translate(0, (BETON_UST + CELIK_ALT) / 2, 0),
    celik: new THREE.CylinderGeometry(2.05, 2.28, TEPE - CELIK_ALT, 40, 1, false).translate(0, (TEPE + CELIK_ALT) / 2, 0),
    flans: new THREE.TorusGeometry(2.3, 0.08, 6, 40).rotateX(Math.PI / 2),
    kanat: kanatGeo(),
  };
  // nasel: Delta4000'e benzer uzun, köşeleri yuvarlatılmış gövde (yan kesitten çekilmiş)
  const yan = new THREE.Shape([[-12.5, 0.4], [-12.5, 4.5], [3.8, 4.5], [5.0, 3.6], [5.0, 1.2], [3.0, 0.0], [-11.8, 0.0]].map(([x, y]) => new THREE.Vector2(x, y)));
  geo.nasel = new THREE.ExtrudeGeometry(yan, { depth: 4.0, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.3, bevelSegments: 3, curveSegments: 4 }).translate(0, 0, -2.0);
  geo.sogutucu = new THREE.BoxGeometry(3.2, 1.7, 4.2);
  const burun = [[2.95, 0], [2.92, 0.9], [2.7, 1.9], [2.2, 2.9], [1.4, 3.7], [0.55, 4.15], [0, 4.25]].map(([r, y]) => new THREE.Vector2(r, y));
  geo.burun = new THREE.LatheGeometry(burun, 40).rotateZ(-Math.PI / 2);
  geo.ikaz = new THREE.SphereGeometry(0.22, 12, 8);
  geo.direk = new THREE.CylinderGeometry(0.05, 0.05, 1.2, 6);
  return { beyaz, beton, kanatMat, koyu, izgara, ikaz, geo, TEPE };
}

function turbinYap(P, yon, ana) {
  const g = new THREE.Group();
  const govde = new THREE.Group(); g.add(govde);
  govde.add(new THREE.Mesh(P.geo.beton, P.beton));
  govde.add(new THREE.Mesh(P.geo.gecis, P.beyaz));
  govde.add(new THREE.Mesh(P.geo.celik, P.beyaz));
  for (const y of [138, 158]) { const f = new THREE.Mesh(P.geo.flans, P.beyaz); f.position.y = y; govde.add(f); }
  // yaw: rotor yönü (yerel +X) rüzgâra döner
  const yaw = new THREE.Group(); yaw.position.y = P.TEPE; yaw.rotation.y = Math.atan2(-yon.z, yon.x); g.add(yaw);
  yaw.add(new THREE.Mesh(P.geo.nasel, P.beyaz));
  const sog = new THREE.Mesh(P.geo.sogutucu, P.izgara); sog.position.set(-10.6, 4.5 + 0.85, 0); yaw.add(sog);
  const ikazlar = [];
  for (const z of [-1.3, 1.3]) {
    const d = new THREE.Mesh(P.geo.direk, P.koyu); d.position.set(-11.6, 5.4, z); yaw.add(d);
    const l = new THREE.Mesh(P.geo.ikaz, P.ikaz); l.position.set(-11.6, 6.05, z); yaw.add(l); ikazlar.push(l);
  }
  // rotor: göbek ekseni yerel +X, 5° yukarı eğik
  const rotorKok = new THREE.Group(); rotorKok.position.set(CIKMA, 2.6, 0); rotorKok.rotation.z = EGIM; yaw.add(rotorKok);
  const rotor = new THREE.Group(); rotorKok.add(rotor);
  const burun = new THREE.Mesh(P.geo.burun, P.beyaz); burun.position.x = -1.3; rotor.add(burun);
  for (let k = 0; k < 3; k++) {
    const kol = new THREE.Group(); kol.rotation.x = k * Math.PI * 2 / 3; rotor.add(kol);
    const kanat = new THREE.Mesh(P.geo.kanat, P.kanatMat); kanat.position.y = 2.2; kanat.rotation.y = 0.02; kol.add(kanat);
  }
  return { g, yaw, rotor, ikazlar, ana };
}

/* ---------------- gökyüzü ---------------- */
function gokYap() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uGunes: { value: new THREE.Vector3() }, uGun: { value: 0 }, uFirtina: { value: 1 }, uSimsek: { value: 0 }, uSimsekYon: { value: new THREE.Vector3(0, .3, -1) }, uT: { value: 0 } },
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `uniform vec3 uGunes, uSimsekYon; uniform float uGun, uFirtina, uSimsek, uT; varying vec3 vD; ${GLSL_GURULTU}
      void main(){
        vec3 d = normalize(vD); float y = d.y, sd = max(dot(d, uGunes), 0.);
        vec3 ufGece = vec3(.040, .050, .066), zenGece = vec3(.008, .011, .018);
        vec3 ufGun = mix(vec3(.50, .52, .58), vec3(1.05, .58, .30), pow(sd, 2.5)), zenGun = vec3(.13, .23, .42);
        vec3 uf = mix(ufGece, ufGun, uGun), zen = mix(zenGece, zenGun, uGun);
        vec3 col = mix(uf, zen, pow(clamp(y, 0., 1.), .5));
        if (y < 0.) col = uf * mix(1., .35, clamp(-y * 5., 0., 1.));
        col += uGun * (vec3(1., .78, .5) * pow(sd, 900.) * 40. + vec3(1., .55, .25) * pow(sd, 10.) * .55);
        vec2 uv = d.xz / (max(y, 0.015) + 0.1) * .55 + vec2(uT * .004, uT * .0015);
        float c = fbm(uv * 1.4), esik = mix(.42, .30, uFirtina);
        float bulut = smoothstep(esik, esik + .28, c) * smoothstep(-.03, .12, y);
        bulut = max(bulut, uFirtina * .82 * smoothstep(-.02, .25, y));
        vec3 br = mix(vec3(.020, .024, .032), mix(vec3(.62, .55, .52), vec3(1.15, .62, .34), pow(sd, 1.6)), uGun);
        br *= mix(1.05, .5, smoothstep(.45, .95, c));
        vec2 gy = normalize(uGunes.xz + vec2(1e-4)) * .07;
        float c2 = fbm((uv + gy) * 1.4), isk = clamp(.5 + (c - c2) * 3.2, 0., 1.);
        br *= mix(1., mix(.6, 1.35, isk), uGun);
        br += vec3(1., .68, .42) * pow(sd, 5.) * (1. - smoothstep(.35, .85, c)) * uGun * .9;
        float sl = pow(max(dot(d, uSimsekYon), 0.), 4.);
        br += vec3(.50, .58, .85) * uSimsek * (.15 + 2.2 * sl) * (.35 + c);
        col = mix(col, br, bulut);
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, depthTest: false,
  });
  const k = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m); k.renderOrder = -1000; k.frustumCulled = false; return k;
}

/* ---------------- deniz ---------------- */
function denizYap() {
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uGunes: { value: new THREE.Vector3() }, uGunesRenk: { value: new THREE.Color() }, uUfuk: { value: new THREE.Color() }, uZenit: { value: new THREE.Color() }, uT: { value: 0 }, uSimsek: { value: 0 }, uFirtina: { value: 1 } }]),
    vertexShader: `varying vec3 vW;
      #include <fog_pars_vertex>
      void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec3 uGunes, uGunesRenk, uUfuk, uZenit; uniform float uT, uSimsek, uFirtina; varying vec3 vW; ${GLSL_GURULTU}
      #include <fog_pars_fragment>
      float dalga(vec2 p){ float a = mix(.35, 1.3, uFirtina);
        return a * (gur(p * .018 + vec2(uT * .05, uT * .03)) * 1.6 + gur(p * .05 - vec2(uT * .09, -uT * .04)) * .7 + gur(p * .13 + vec2(-uT * .16, uT * .1)) * .3); }
      void main(){
        vec2 p = vW.xz; float uz = length(cameraPosition - vW), e = 1.5 + uz * .004;
        float w0 = dalga(p), wx = dalga(p + vec2(e, 0.)), wz = dalga(p + vec2(0., e));
        float k = 6. / (1. + uz * .002);
        vec3 n = normalize(vec3(-(wx - w0) / e * k, 1., -(wz - w0) / e * k));
        vec3 v = normalize(cameraPosition - vW), r = reflect(-v, n);
        float fr = .02 + .98 * pow(1. - max(dot(n, v), 0.), 5.);
        vec3 gok = mix(uUfuk, uZenit, clamp(r.y * 2.5, 0., 1.));
        vec3 col = mix(vec3(.006, .018, .028), gok, fr);
        float sp = max(dot(r, uGunes), 0.);
        col += uGunesRenk * (pow(sp, 500.) * 6. + pow(sp, 30.) * .12);
        col += vec3(.45, .52, .8) * uSimsek * fr * .7;
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    fog: true,
  });
  const d = new THREE.Mesh(new THREE.PlaneGeometry(30000, 30000, 1, 1).rotateX(-Math.PI / 2), m); d.position.y = 0.0; return d;
}

/* ---------------- yağmur: kamerayı saran çizgi parçacıkları ---------------- */
function yagmurYap(n) {
  const pos = new Float32Array(n * 6), uc = new Float32Array(n * 2), r = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(), rr = Math.random();
    pos.set([x, y, z, x, y, z], i * 6); uc.set([0, 1], i * 2); r.set([rr, rr], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aUc', new THREE.BufferAttribute(uc, 1)); g.setAttribute('aR', new THREE.BufferAttribute(r, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uYogun: { value: 1 }, uKam: { value: new THREE.Vector3() }, uSimsek: { value: 0 }, uBoyut: { value: new THREE.Vector3(70, 60, 70) }, uHiz: { value: new THREE.Vector3(5.5, -11, 3.5) } },
    vertexShader: `uniform float uT, uYogun; uniform vec3 uKam, uBoyut, uHiz; attribute float aUc, aR; varying float vA;
      void main(){ vec3 p = position * uBoyut + uHiz * uT * (.85 + .3 * aR);
        p = mod(p - uKam, uBoyut) - uBoyut * .5 + uKam;
        p -= normalize(uHiz) * (1.1 + aR * .9) * aUc;
        vA = (1. - aUc * .9) * step(aR, uYogun);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform float uSimsek; varying float vA; void main(){ gl_FragColor = vec4(vec3(.55, .62, .74) * (.32 + uSimsek * 2.2), vA * .32); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const y = new THREE.LineSegments(g, m); y.frustumCulled = false; return y;
}

/* ---------------- alçak bulut tabanı: kule bulutun içinde kaybolur ---------------- */
function bulutYap(n, merkez) {
  const pos = new Float32Array(n * 3), boy = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, rr = Math.pow(Math.random(), .6) * 900;
    pos.set([merkez.x + Math.cos(a) * rr, merkez.y + 120 + Math.random() * 150, merkez.z + Math.sin(a) * rr * .8], i * 3); boy[i] = 55 + Math.random() * 110; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aBoy', new THREE.BufferAttribute(boy, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { uRenk: { value: new THREE.Color() }, uYog: { value: 1 }, uOlcek: { value: 500 }, uT: { value: 0 } },
    vertexShader: `uniform float uOlcek, uT; attribute float aBoy; varying float vS;
      void main(){ vec3 p = position + vec3(uT * 2.2, 0., uT * 1.1); vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_PointSize = min(aBoy * uOlcek / max(-mv.z, 1.), 900.); vS = fract(aBoy * 1.37); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uRenk; uniform float uYog; varying float vS;
      void main(){ vec2 q = gl_PointCoord - .5; float d = length(q); float a = smoothstep(.5, .05, d) * (.75 + .25 * sin(q.x * 9. + vS * 6.));
        gl_FragColor = vec4(uRenk, a * .12 * uYog); }`,
    transparent: true, depthWrite: false,
  });
  const b = new THREE.Points(g, m); b.frustumCulled = false; return b;
}

/* ---------------- yıldırım çizgisi ---------------- */
function yildirimYap() {
  const N = 96, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const m = new THREE.LineBasicMaterial({ color: new THREE.Color(7, 7.5, 9), transparent: true, opacity: 0, toneMapped: false });
  const l = new THREE.Line(g, m); l.frustumCulled = false;
  l.userData.yeni = (bas, son) => {
    const p = [bas.clone(), son.clone()];
    for (let k = 0; k < 5; k++) { const yeni = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], o = a.clone().lerp(b, .5); const u = a.distanceTo(b) * .18;
      o.x += (Math.random() - .5) * u; o.z += (Math.random() - .5) * u; o.y += (Math.random() - .5) * u * .3; yeni.push(o, b); } p.splice(0, p.length, ...yeni); }
    const a = g.attributes.position; for (let i = 0; i < N; i++) { const q = p[Math.min(p.length - 1, Math.round(i / (N - 1) * (p.length - 1)))]; a.setXYZ(i, q.x, q.y, q.z); } a.needsUpdate = true;
  };
  return l;
}

/* ---------------- renk düzeltme: soğuk gölge, sıcak ışık, vinyet, gren, kesme kararması ---------------- */
const RenkSader = {
  uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uKarart: { value: 0 }, uR: { value: new THREE.Vector2(1, 1) }, uSicak: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uT, uKarart, uSicak; uniform vec2 uR; varying vec2 vUv;
    void main(){ vec2 m = vUv - .5; float ka = dot(m, m) * .014;
      vec3 c = vec3(texture2D(tDiffuse, vUv + m * ka).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - m * ka).b); float l = dot(c, vec3(.299, .587, .114));
      c += vec3(-.01, .045, .07) * (1. - smoothstep(0., .5, l)) * .7;            
      c += vec3(.07, .03, -.03) * smoothstep(.4, 1., l) * (.5 + uSicak * .6);     
      c = mix(vec3(l), c, 1.06);
      vec2 q = (vUv - .5) * vec2(1.2, 1.); c *= 1. - dot(q, q) * .85;
      float g = fract(sin(dot(floor(vUv * uR) + fract(uT * 7.) * 91.7, vec2(12.9898, 78.233))) * 43758.5453); c += (g - .5) * .04;
      c *= 1. - uKarart; gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }`,
};

/* ---------------- ışık hüzmesi ve anamorfik şerit (HDR, ton eşlemeden önce) ---------------- */
const HuzmeSader = {
  uniforms: { tDiffuse: { value: null }, uKaynak: { value: new THREE.Vector2(.5, .5) }, uGuc: { value: 0 }, uRenk: { value: new THREE.Color(1, .8, .6) }, uSerit: { value: 1 }, uEn: { value: 1.7 }, uN: { value: 40 }, uEsik: { value: 6 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uKaynak; uniform float uGuc, uSerit, uEn, uN, uEsik; uniform vec3 uRenk; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb, top = vec3(0.);
      if (uGuc > .002) {
        vec2 d = (uKaynak - vUv) * (.92 / uN), p = vUv + d * h(vUv * 917.);
        float w = 1.;
        for (int i = 0; i < 48; i++) { if (float(i) >= uN) break; vec3 s = texture2D(tDiffuse, p).rgb; float l = dot(s, vec3(.2126, .7152, .0722));
          top += s / max(l, 1e-3) * clamp(l - uEsik, 0., 1.) * w; w *= .962; p += d; }
        top *= uGuc * uRenk * (2.4 / uN);
      }
      vec3 ser = vec3(0.);
      if (uSerit > .002) for (int i = -14; i <= 14; i++) { float o = float(i); vec3 s = texture2D(tDiffuse, vUv + vec2(o * .011 / uEn, 0.)).rgb;
        float l = dot(s, vec3(.2126, .7152, .0722)); ser += s * max(l - 2.6, 0.) * exp(-abs(o) * .22); }   
      gl_FragColor = vec4(top + ser * vec3(.45, .6, 1.) * .055 * uSerit, 1.);   
    }`,
};

/* hüzme ve şerit yarım çözünürlükte hesaplanır, sonra görüntüye eklenir (tam çözünürlükte 4 kat pahalıydı) */
class HuzmeGecisi extends Pass {
  constructor() {
    super();
    this.uniforms = THREE.UniformsUtils.clone(HuzmeSader.uniforms);
    this.hesap = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: HuzmeSader.vertexShader, fragmentShader: HuzmeSader.fragmentShader, depthTest: false, depthWrite: false });
    this.birles = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, tEk: { value: null } }, vertexShader: HuzmeSader.vertexShader, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tDiffuse, tEk; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tDiffuse, vUv).rgb + texture2D(tEk, vUv).rgb, 1.); }` });
    this.hedef = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    this.kare = new FullScreenQuad(this.hesap);
  }
  setSize(w, h) { this.hedef.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1)); }
  render(renderer, writeBuffer, readBuffer) {
    this.uniforms.tDiffuse.value = readBuffer.texture; this.kare.material = this.hesap; renderer.setRenderTarget(this.hedef); this.kare.render(renderer);
    this.birles.uniforms.tDiffuse.value = readBuffer.texture; this.birles.uniforms.tEk.value = this.hedef.texture; this.kare.material = this.birles;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.kare.render(renderer);
  }
  dispose() { this.hedef.dispose(); this.hesap.dispose(); this.birles.dispose(); this.kare.dispose(); }
}

/* ================= kurulum ================= */
export async function kur(tuval, ayar = {}) {
  const dar = !!ayar.dar;
  const renderer = new THREE.WebGLRenderer({ canvas: tuval, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const oran = Math.min(devicePixelRatio || 1, dar ? 1 : 1.5); renderer.setPixelRatio(oran);
  if (!dar) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; }
  const scene = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(35, 1, 0.4, 20000);
  scene.fog = new THREE.FogExp2(0x05070a, 0.001);

  const gok = gokYap(); scene.add(gok);
  const deniz = denizYap(); scene.add(deniz);
  const arazi = araziYap(dar ? 160 : 256); scene.add(arazi);

  // rotor yönü: rüzgâr denizden (güney-güneybatı); güneş doğu-kuzeydoğudan doğar
  const YON = new THREE.Vector3(-0.35, 0, 1).normalize(), YAN = new THREE.Vector3(YON.z, 0, -YON.x);
  const GUNES = new THREE.Vector3(0.9, 0.075, -0.45).normalize(), GUNES_Y = new THREE.Vector3(GUNES.x, 0, GUNES.z).normalize();
  const P = turbinParcalari(), turbinler = [];
  PAD.forEach((p, i) => { const t = turbinYap(P, YON, p.x === 0); t.g.position.set(p.x, p.y - 1, p.z); t.faz = i * 1.7; scene.add(t.g); turbinler.push(t); });
  const ana = turbinler.find(t => t.ana), B = ana.g.position.clone();
  const H = B.clone().add(new THREE.Vector3(0, GOBEK, 0)).addScaledVector(YON, CIKMA);

  // kapı, basamak, kapı lambası
  const kapiYon = YAN.clone(), kapiP = B.clone().addScaledVector(kapiYon, 6.55);
  const kapi = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.4, 0.3), new THREE.MeshStandardMaterial({ color: 0x3a3f44, roughness: 0.5, metalness: 0.3 }));
  kapi.position.copy(kapiP).add(new THREE.Vector3(0, 2.4, 0)); kapi.lookAt(kapiP.clone().addScaledVector(kapiYon, 5).setY(kapi.position.y)); scene.add(kapi);
  const basamak = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 2.2), P.izgara); basamak.position.copy(kapiP).addScaledVector(kapiYon, 1.0).add(new THREE.Vector3(0, 0.6, 0)); basamak.lookAt(kapi.position.clone().setY(basamak.position.y)); scene.add(basamak);
  const kapiLamba = new THREE.PointLight(0xffd7a0, 0, 26, 2); kapiLamba.position.copy(kapiP).addScaledVector(kapiYon, 0.6).add(new THREE.Vector3(0, 4.1, 0)); scene.add(kapiLamba);
  const kapiLambaG = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.2), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffe3b0, emissiveIntensity: 0 })); kapiLambaG.position.copy(kapiLamba.position); scene.add(kapiLambaG);

  const naselUst = H.clone().addScaledVector(YON, -CIKMA - 4.5).add(new THREE.Vector3(0, -2.6 + 4.5 + 0.3, 0)).addScaledVector(YAN, 1.1);   // zirve sahnesinde kameranın bastığı nokta

  const ikazIsik = new THREE.PointLight(0xff2010, 0, 70, 2); ikazIsik.position.copy(H).addScaledVector(YON, -CIKMA - 11.6).add(new THREE.Vector3(0, 3.6, 0)); scene.add(ikazIsik);

  // ışıklar (sayıları sabit: gölgelendiriciler bir kez derlenir, sonra yalnız şiddet değişir)
  const hemi = new THREE.HemisphereLight(0x1a2230, 0x050505, 0.6); scene.add(hemi);
  const gunes = new THREE.DirectionalLight(0xffb070, 0); scene.add(gunes); scene.add(gunes.target);
  const flas = new THREE.DirectionalLight(0xb8c8ff, 0); scene.add(flas); scene.add(flas.target);

  const yagmur = yagmurYap(dar ? 2600 : 7000); scene.add(yagmur);
  const bulut = bulutYap(dar ? 220 : 420, B); scene.add(bulut);
  const yildirim = yildirimYap(); scene.add(yildirim);

  // alçak güneşin gölgeleri: ana türbinin çevresinde ~1,9 km'lik kare
  if (!dar) {
    gunes.castShadow = true; gunes.shadow.mapSize.set(1536, 1536); gunes.shadow.bias = -0.0004; gunes.shadow.normalBias = 0.8;
    const sc = gunes.shadow.camera; sc.left = -950; sc.right = 950; sc.top = 950; sc.bottom = -950; sc.near = 200; sc.far = 4400; sc.updateProjectionMatrix();
    arazi.receiveShadow = true;
    scene.traverse(o => { if (o.isMesh && o !== arazi && o !== deniz && o !== gok) { o.castShadow = true; o.receiveShadow = true; } });
  }

  // efekt zinciri
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, kamera));
  const bloom = dar ? null : new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.5, 0.86); if (bloom) composer.addPass(bloom);
  const huzme = new HuzmeGecisi(); huzme.uniforms.uN.value = dar ? 24 : 40; composer.addPass(huzme);
  composer.addPass(new OutputPass());
  const renk = new ShaderPass(RenkSader); composer.addPass(renk);

  /* ---------- kamera kurgusu: altı sahne, her biri kendi başlangıç ve bitişiyle ---------- */
  const v = (x, y, z) => new THREE.Vector3(x, y, z), up = v(0, 1, 0);
  const at = (o, ...ek) => { const r = o.clone(); for (let i = 0; i < ek.length; i += 2) r.addScaledVector(ek[i], ek[i + 1]); return r; };
  const SAHNE = [
    // 01 Fırtına: denizin üstünden sırta yaklaşma, şimşek türbini aydınlatır
    f => ({ k: at(B, YON, lerp(1250, 640, f), YAN, lerp(-420, -230, f), up, lerp(240, 175, f)), h: at(B, up, lerp(120, 150, f), YAN, lerp(-30, 0, f)), fov: lerp(32, 28, f) }),
    // 02 Ölçek: kule dibinde yağmur altında ışığı yanan kapıya yavaş yaklaşma; sonra kamera kule boyunca bulutlara yükselir
    f => { const a = sm(0, 0.42, f), y = sm(0.42, 1, f); return { k: at(B, YAN, lerp(lerp(34, 23, a), 30, y), YON, lerp(lerp(15, 9, a), 15, y), up, lerp(lerp(1.4, 2.2, a), 92, y * y)), h: at(B, YAN, lerp(7, 2, y), up, lerp(lerp(3.5, 4.5, a), 200, y)), fov: lerp(lerp(34, 58, a), 46, y) }; },
    // 03 Kanat: bulutun içinde, rotor düzleminin önünde; kanat kameranın birkaç metre önünden geçer
    f => ({ k: at(H, YON, lerp(20, 14, f), YAN, lerp(62, 56, f), up, lerp(-14, 6, f)), h: at(H, YAN, lerp(18, 10, f), up, lerp(6, 12, f)), fov: 42 }),
    // 04 Şafak: fırtına diner; türbin doğan güneşin önünde siluet
    f => { const a = lerp(-0.55, 0.35, f), d = GUNES_Y.clone().applyAxisAngle(up, a).negate(); return { k: at(H, d, lerp(230, 175, f), up, lerp(-20, 30, f)), h: at(H, GUNES_Y, 60, up, lerp(-25, -10, f)), fov: 38 }; },
    // 05 Zirve: göbek yüksekliğinden, sırt boyunca dizilen türbinlere ve doğan güneşe süzülen plan
    f => ({ k: at(H, YAN, lerp(30, 70, f), YON, lerp(-70, -40, f), up, lerp(6, 16, f)), h: at(H, YAN, 360, up, -38, YON, lerp(-60, -25, f)), fov: lerp(40, 36, f) }),
    // 06 Final: geri çekilen geniş plan, sırt boyunca türbinler altın saatte
    f => ({ k: v(lerp(380, 900, f), B.y + lerp(60, 170, f), lerp(560, 1500, f)), h: v(lerp(120, 0, f), B.y + 125, lerp(0, -20, f)), fov: lerp(36, 32, f) }),
  ];

  let w = 1, h = 1;
  function boyut() {
    w = tuval.clientWidth || innerWidth; h = tuval.clientHeight || innerHeight;
    renderer.setSize(w, h, false); composer.setSize(w, h); kamera.aspect = w / h; kamera.updateProjectionMatrix();
    renk.uniforms.uR.value.set(w * oran / 1.5, h * oran / 1.5);
    if (bloom) bloom.resolution.set(w / 2, h / 2);
    huzme.uniforms.uEn.value = w / h;
    bulut.material.uniforms.uOlcek.value = h * oran * 0.9;
  }
  boyut();

  // şimşek zamanlayıcısı
  let simsek = 0, simsekT = -1, sonrakiSimsek = 1.2, kalip = [], simsekSayac = 0, simsekMesafe = 0;
  const KALIPLAR = [[[0, 1], [.06, .15], [.11, .85], [.19, .1], [.5, 0]], [[0, .9], [.09, .05], [.25, 0]], [[0, .6], [.05, 0], [.12, 1], [.2, .3], [.6, 0]]];
  function simsekGuncelle(t, firtina) {
    if (firtina > 0.35 && t > sonrakiSimsek) {
      simsekT = t; kalip = KALIPLAR[Math.floor(Math.random() * KALIPLAR.length)]; sonrakiSimsek = t + 3.2 + Math.random() * 5.5;
      const a = Math.random() * Math.PI * 2, r = 1400 + Math.random() * 1800;
      const yer = v(B.x + Math.cos(a) * r, 0, B.z + Math.sin(a) * r); yer.y = Math.max(0, yukseklik(yer.x, yer.z));
      yildirim.userData.yeni(yer.clone().add(v(Math.random() * 300 - 150, 900, Math.random() * 300 - 150)), yer);
      flas.position.copy(yer).add(v(0, 900, 0)); flas.target.position.copy(B);
      gok.material.uniforms.uSimsekYon.value.copy(flas.position.clone().sub(kamera.position).normalize());
      simsekSayac++; simsekMesafe = yer.distanceTo(kamera.position);
    }
    const dt = t - simsekT; simsek = 0;
    if (simsekT >= 0 && dt < 0.8) for (let i = 0; i < kalip.length - 1; i++) if (dt >= kalip[i][0] && dt < kalip[i + 1][0]) { simsek = lerp(kalip[i][1], kalip[i + 1][1], (dt - kalip[i][0]) / (kalip[i + 1][0] - kalip[i][0])); break; }
    simsek *= sm(0.3, 0.7, firtina);
    yildirim.material.opacity = simsek > 0.5 ? 1 : simsek * 1.2;
  }

  const sis = new THREE.Color(), cA = new THREE.Color(), cB = new THREE.Color(), hedefK = new THREE.Vector3();
  let aci = 0, sonCiz = 0, isX = 0, isY = 0, isXs = 0, isYs = 0;
  const ileri = new THREE.Vector3(), kaynak = new THREE.Vector3(), durum = {}; let golgeSay = 0;

  function ciz(p, dt, t) {
    // hangi sahne, sahne içi ilerleme ve kesme kararması
    let i = 0; while (i < 5 && p >= SINIRLAR[i + 1]) i++;
    const f = sm(0, 1, (p - SINIRLAR[i]) / (SINIRLAR[i + 1] - SINIRLAR[i])) * 0.85 + (p - SINIRLAR[i]) / (SINIRLAR[i + 1] - SINIRLAR[i]) * 0.15;
    let karart = 0; for (let k = 1; k < 6; k++) karart = Math.max(karart, 1 - sm(0, 0.016, Math.abs(p - SINIRLAR[k])));
    karart = Math.max(karart, 1 - sm(0, 0.025, p));   // bölüm karanlıktan açılır
    const S = SAHNE[i](f);
    kamera.position.copy(S.k);
    // kamera nefesi ve fırtınada hafif sarsıntı
    const firtina = 1 - sm(0.56, 0.7, p), gun = sm(0.55, 0.72, p);
    const titre = (i === 2 ? 0.35 : i < 2 ? 0.12 : 0.04) * firtina + 0.02;
    kamera.position.x += Math.sin(t * 1.3) * titre + Math.sin(t * 7.1) * titre * 0.25 * firtina;
    kamera.position.y += Math.sin(t * 1.7 + 1) * titre * 0.6;
    hedefK.copy(S.h);
    kamera.lookAt(hedefK);
    const yk = Math.min(1, dt * 2.5); isXs += (isX - isXs) * yk; isYs += (isY - isYs) * yk;
    kamera.rotateY(-isXs * 0.035); kamera.rotateX(-isYs * 0.022);
    // dikey ekranda yatay kadraj korunur
    const yatay = 2 * Math.atan(Math.tan(S.fov * Math.PI / 360) * 16 / 9), en = w / h;
    kamera.fov = Math.min(78, en >= 16 / 9 ? S.fov : 2 * Math.atan(Math.tan(yatay / 2) / en) * 180 / Math.PI);
    kamera.updateProjectionMatrix();

    simsekGuncelle(t, firtina);

    // gökyüzü ve atmosfer
    const gu = gok.material.uniforms; gu.uGunes.value.copy(GUNES); gu.uGun.value = gun; gu.uFirtina.value = firtina; gu.uSimsek.value = simsek; gu.uT.value = t;
    gok.position.copy(kamera.position); gok.scale.setScalar(10000);
    cA.setRGB(0.034, 0.042, 0.056); cB.setRGB(0.46, 0.38, 0.33); sis.copy(cA).lerp(cB, gun);
    sis.r += simsek * 0.12; sis.g += simsek * 0.13; sis.b += simsek * 0.18;
    scene.fog.color.copy(sis);
    const bulutIci = i === 2 ? 1 - sm(0.8, 1, f) * 0.3 : 0;
    scene.fog.density = (lerp(0.00045, 0.00017, gun) + bulutIci * 0.0035 + (i === 1 ? sm(0.55, 1, f) * 0.0022 : 0)) * (i === 5 ? 0.6 : 1);
    const du = deniz.material.uniforms; du.uGunes.value.copy(GUNES); du.uGunesRenk.value.setRGB(1, 0.62, 0.32).multiplyScalar(gun);
    du.uUfuk.value.copy(sis); du.uZenit.value.setRGB(0.004, 0.006, 0.01).lerp(cB.setRGB(0.13, 0.23, 0.42), gun); du.uT.value = t; du.uSimsek.value = simsek; du.uFirtina.value = firtina;

    hemi.color.setRGB(0.07, 0.09, 0.13).lerp(cA.setRGB(0.55, 0.6, 0.72), gun);
    hemi.groundColor.setRGB(0.012, 0.012, 0.014).lerp(cA.setRGB(0.24, 0.19, 0.14), gun);
    hemi.intensity = lerp(1.5, 1.1, gun) + simsek * 1.6;
    gunes.position.copy(B).addScaledVector(GUNES, 2000); gunes.target.position.copy(B); gunes.intensity = 3.4 * gun; gunes.color.setRGB(1, 0.72, 0.46);
    flas.intensity = simsek * 4.5;
    const kuru = sm(0, 0.3, gun);   // ıslaklık yalnız fırtınada: alçak güneşe karşı ıslak zemin göz alacak kadar parlıyordu
    arazi.material.roughness = lerp(0.58, 0.96, kuru); P.beyaz.roughness = lerp(0.24, 0.42, kuru); P.beton.roughness = lerp(0.62, 0.92, kuru);
    if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = gun > 0.02 && (++golgeSay % 3) === 0;   // gölge haritası üç karede bir (rotor yavaş döner, fark edilmez)
    renderer.toneMappingExposure = lerp(1.75, 0.95, gun);

    // yağmur ve bulut tabanı
    const yu = yagmur.material.uniforms; yu.uT.value = t; yu.uKam.value.copy(kamera.position); yu.uYogun.value = firtina; yu.uSimsek.value = simsek; yagmur.visible = firtina > 0.02;
    const bu = bulut.material.uniforms; bu.uT.value = t; bu.uYog.value = lerp(1, 0.35, gun) * (i === 5 ? 0.4 : 1);
    bu.uRenk.value.setRGB(0.05, 0.055, 0.065).lerp(cA.setRGB(1.0, 0.66, 0.45), gun); bu.uRenk.value.r += simsek * 0.5; bu.uRenk.value.g += simsek * 0.55; bu.uRenk.value.b += simsek * 0.7;

    // rotorlar, ikaz lambaları (gece yanıp söner), kapı ve kafa lambası
    aci += dt * DEVIR * Math.PI * 2 / 60;
    const ikaz = (1 - gun) * ((t % 1.5) < 0.75 ? 1 : 0.06);
    P.ikaz.emissiveIntensity = 4 * ikaz; ikazIsik.intensity = 220 * ikaz * (i === 2 ? 1 : 0.4);
    for (const tb of turbinler) tb.rotor.rotation.x = -(aci + tb.faz);
    const yakin = i === 1 ? 1 : 0;
    kapiLamba.intensity = 20 * yakin; kapiLambaG.material.emissiveIntensity = 3 * yakin;

    // renk düzeltme
    kamera.getWorldDirection(ileri);
    const hu = huzme.uniforms, gd = ileri.dot(GUNES), sy = gok.material.uniforms.uSimsekYon.value, fd = ileri.dot(sy);
    const gGuc = gun * sm(0.05, 0.6, gd) * (1 - karart), fGuc = simsek * 0.9 * sm(-0.1, 0.5, fd);
    if (gGuc >= fGuc) { kaynak.copy(kamera.position).addScaledVector(GUNES, 5000).project(kamera); hu.uRenk.value.setRGB(1, 0.78, 0.55); hu.uGuc.value = gGuc; hu.uEsik.value = 6; }
    else { kaynak.copy(kamera.position).addScaledVector(sy, 5000).project(kamera); hu.uRenk.value.setRGB(0.7, 0.8, 1); hu.uGuc.value = fGuc; hu.uEsik.value = 1.4; }
    hu.uKaynak.value.set(kaynak.x * 0.5 + 0.5, kaynak.y * 0.5 + 0.5);
    renk.uniforms.uT.value = t; renk.uniforms.uKarart.value = karart; renk.uniforms.uSicak.value = gun;
    composer.render(dt);
    durum.firtina = firtina; durum.gun = gun; durum.sahne = i; durum.simsekSayac = simsekSayac; durum.simsekMesafe = simsekMesafe; durum.karart = karart;
    durum.kanatFaz = aci * 3; durum.yakinlik = i === 2 ? 1 : i === 1 ? 0.25 : i === 4 ? 0.35 : 0.12;
    sonCiz = t;
    return durum;
  }
  function isaretci(x, y) { isX = Math.max(-1, Math.min(1, x)); isY = Math.max(-1, Math.min(1, y)); }

  // gölgelendiricileri baştan derle: sahne geçişlerinde takılma olmasın
  try { if (renderer.compileAsync) await renderer.compileAsync(scene, kamera); else renderer.compile(scene, kamera); } catch (e) {}
  for (const p of [0.05, 0.4, 0.6, 0.95]) ciz(p, 0.016, 0.5);

  if (/[?&]sinema=[12]\b/.test(location.search)) window.__snSahne = { scene, kamera, renderer, composer, bloom, renk, gok, huzme };   // yalnız tanı için
  function birak() { renderer.dispose(); composer.dispose && composer.dispose(); }
  return { ciz, boyut, birak, renderer, isaretci, surum: 2 };
}
