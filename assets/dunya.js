/* Dünya (Aralık 2026) — kapaktan sonra bütün sayfa tek bir 3B yolculuk.
 * Kaydırma kamerayı tek renkli, sisli, ışıklı bir rüzgâr santralinin içinden geçirir:
 *   01 Saha      dev bir türbin, kulesinde tarama halkası
 *   02 Makine    patlatılmış güç aktarma zinciri (göbek, mil, yatak, dişli kutusu, jeneratör)
 *   03 Teşhis    63 düğümlü arıza ağacı; kökten yapraklara akan darbeler
 *   04 Deneyim   kamera kulenin içine girer ve merdiven boyunca yukarı tırmanır
 *   05 Sahadan   Soner'in kendi kareleri, tek renkli ekranlar olarak
 *   06 Kütüphane dönen veri halkaları
 *   07 İletişim  ufuk ve güneş
 * Her şey yalnız kaydırma konumuna bağlıdır; geri gelince aynı yere oturur. Kapak (#deneyim) görünürken çizim durur.
 * WebGL kurulamazsa bölümler düz, okunur bir sayfa olarak kalır. Renk tek kaynaktan: ?renk=kirmizi ile kırmızı. */

const kok = document.documentElement;
kok.classList.add('dn-js');
const az = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobil = matchMedia('(max-width: 820px)').matches || matchMedia('(pointer: coarse)').matches;
try { const r = new URLSearchParams(location.search).get('renk'); if (r === 'kirmizi' || r === 'mavi') kok.dataset.renk = r; } catch (e) {}

const bolum = document.getElementById('dunya');
const sahne = bolum && bolum.querySelector('.dn-sahne');
const paneller = bolum ? [...bolum.querySelectorAll('.dn-bolum')] : [];
const N = paneller.length || 7;
const sayacNo = bolum && bolum.querySelector('.dn-sayac b');
const sayacAd = bolum && bolum.querySelector('.dn-sayac em');
const sinir = (x, a, b) => Math.min(b, Math.max(a, x));
const yumusak = (a, b, x) => { const t = sinir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------------- kapak başlığı harf harf ---------------- */
(function () {
  const m = document.querySelector('.sw-manset'); if (!m || az || m.dataset.dnh) return; m.dataset.dnh = '1';
  const metin = m.textContent.trim(); let i = 0;
  const gizli = document.createElement('span'), gor = document.createElement('span');
  gizli.className = 'gizli'; gizli.textContent = metin; gor.setAttribute('aria-hidden', 'true');
  metin.split(' ').forEach((k, ki) => {
    const kel = document.createElement('span'); kel.style.whiteSpace = 'nowrap';
    [...k].forEach(h => { const d = document.createElement('span'), ic = document.createElement('span'); d.className = 'dn-harf'; ic.textContent = h; ic.style.setProperty('--i', i++); d.appendChild(ic); kel.appendChild(d); });
    if (ki) gor.appendChild(document.createTextNode(' '));
    gor.appendChild(kel);
  });
  m.textContent = ''; m.append(gizli, gor);
  requestAnimationFrame(() => requestAnimationFrame(() => m.classList.add('dn-harf-hazir')));
})();

/* ---------------- üst şerit ---------------- */
(function () {
  let son = scrollY, r = 0; const mob = document.getElementById('mobmenu');
  function bak() {
    r = 0; const y = scrollY; let gizle = y > son + 4 && y > innerHeight * 0.6, goster = y < son - 4 || y < innerHeight * 0.6;
    const ara = document.getElementById('araKat');
    if ((mob && mob.classList.contains('open')) || (ara && !ara.hidden)) { gizle = false; goster = true; }
    if (gizle) kok.classList.add('dn-menu-gizli'); else if (goster) kok.classList.remove('dn-menu-gizli');
    son = y;
  }
  addEventListener('scroll', () => { if (!r) r = requestAnimationFrame(bak); }, { passive: true });
  document.addEventListener('focusin', e => { if (e.target.closest && e.target.closest('body>header')) kok.classList.remove('dn-menu-gizli'); });
})();

/* ---------------- bölüm denetimi (WebGL olmasa da çalışır) ---------------- */
let P = 0, aktif = -1;
function ilerleme() {
  if (!bolum) return 0;
  const r = bolum.getBoundingClientRect(), yol = bolum.offsetHeight - innerHeight;
  return sinir(-r.top / Math.max(1, yol), 0, 1);
}
function bolumGuncelle() {
  P = ilerleme();
  const i = Math.min(N - 1, Math.floor(P * N * 0.9999));
  if (i !== aktif) {
    paneller.forEach((x, k) => { x.classList.toggle('dn-on', k === i); x.toggleAttribute('inert', k !== i); });
    aktif = i;
    if (sayacNo) sayacNo.textContent = String(i + 1).padStart(2, '0');
    if (sayacAd) sayacAd.textContent = paneller[i] ? paneller[i].dataset.ad || '' : '';
  }
  if (sahne) { sahne.style.setProperty('--dn-p', P.toFixed(4)); sahne.classList.toggle('dn-son', P > (N - 1) / N); }
}
if (bolum) {
  addEventListener('scroll', bolumGuncelle, { passive: true });
  addEventListener('resize', bolumGuncelle, { passive: true });
  bolumGuncelle();
  // klavyeyle bir panele gelinirse sayfa o bölüme kayar
  paneller.forEach((x, k) => x.addEventListener('focusin', () => {
    if (k === aktif) return;
    const yol = bolum.offsetHeight - innerHeight, y = bolum.getBoundingClientRect().top + scrollY + yol * (k + 0.5) / N;
    scrollTo({ top: y, behavior: az ? 'auto' : 'smooth' });
  }));
}

/* ---------------- 3B dünya ---------------- */
function webglVar() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}
if (bolum && sahne) {
  if (!webglVar()) kok.classList.add('dn-duz');
  else {
    const io = new IntersectionObserver(es => {
      if (es[0].isIntersecting) { io.disconnect(); kur().catch(e => { console.warn('dunya:', e); }); }
    }, { rootMargin: '150% 0px' });
    io.observe(bolum);
  }
}

async function kur() {
  const THREE = await import('/assets/vendor/three.module.min.js?v=3eb31ec4');
  let EffectComposer, RenderPass, UnrealBloomPass, OutputPass;
  if (!mobil) {
    try {
      ({ EffectComposer } = await import('/assets/vendor/pp/EffectComposer.js'));
      ({ RenderPass } = await import('/assets/vendor/pp/RenderPass.js'));
      ({ UnrealBloomPass } = await import('/assets/vendor/pp/UnrealBloomPass.js'));
      ({ OutputPass } = await import('/assets/vendor/pp/OutputPass.js'));
    } catch (e) { EffectComposer = null; }
  }
  const tuval = sahne.querySelector('.dn-tuval');
  const cs = getComputedStyle(document.body);
  const TINT = new THREE.Color(cs.getPropertyValue('--dn-renk').trim() || '#2a8cff');
  const ACIK = new THREE.Color(cs.getPropertyValue('--dn-acik').trim() || '#bfe0ff');
  const KOYU = new THREE.Color(cs.getPropertyValue('--dn-koyu').trim() || '#020812');
  const hdr = (c, k) => c.clone().multiplyScalar(k);

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: tuval, antialias: !mobil, powerPreference: 'high-performance', alpha: false }); }
  catch (e) { kok.classList.add('dn-duz'); return; }
  let dpr = Math.min(devicePixelRatio || 1, mobil ? 1.5 : 1.5);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(KOYU, 1);

  const scene = new THREE.Scene();
  scene.background = KOYU.clone();
  const sisRenk = KOYU.clone().lerp(TINT, 0.16);
  scene.fog = new THREE.FogExp2(sisRenk, mobil ? 0.0034 : 0.0028);
  const kamera = new THREE.PerspectiveCamera(mobil ? 62 : 50, 1, 0.5, 4200);

  scene.add(new THREE.HemisphereLight(ACIK, KOYU, 0.55));
  const gunes = new THREE.DirectionalLight(ACIK, 1.4); gunes.position.set(-0.6, 1, 0.4); scene.add(gunes);
  const arka = new THREE.DirectionalLight(TINT, 2.2); arka.position.set(0.4, 0.5, -1); scene.add(arka);

  const R = (() => { let s = 20261220; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  /* ---------- dokular ---------- */
  function halkaDoku() {   // kule flanşları ve tek bir merdiven ışığı
    const c = document.createElement('canvas'); c.width = 64; c.height = 512; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 64, 512);
    for (let y = 0; y < 512; y += 64) { g.fillStyle = '#fff'; g.fillRect(0, y, 64, 3); g.fillStyle = '#555'; g.fillRect(0, y + 3, 64, 2); }
    g.fillStyle = '#888'; g.fillRect(30, 0, 2, 512);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  const halka = halkaDoku();

  /* ---------- malzemeler ---------- */
  const mKule = new THREE.MeshStandardMaterial({ color: KOYU.clone().lerp(TINT, 0.28), roughness: 0.45, metalness: 0.55, emissive: TINT, emissiveIntensity: 0.55, emissiveMap: halka });
  const mKanat = new THREE.MeshStandardMaterial({ color: KOYU.clone().lerp(ACIK, 0.55), roughness: 0.35, metalness: 0.3, emissive: TINT, emissiveIntensity: 0.12 });
  const mNasel = new THREE.MeshStandardMaterial({ color: KOYU.clone().lerp(TINT, 0.4), roughness: 0.4, metalness: 0.6, emissive: TINT, emissiveIntensity: 0.25 });
  const mKenar = new THREE.LineBasicMaterial({ color: hdr(ACIK, 2.2), transparent: true, opacity: 0.85, toneMapped: false });
  const mParla = new THREE.MeshBasicMaterial({ color: hdr(TINT, 3), toneMapped: false });
  const mParlaAcik = new THREE.MeshBasicMaterial({ color: hdr(ACIK, 2.4), toneMapped: false });

  /* ---------- geometriler (türbin: kule 1 birim, ölçekle boy verilir) ---------- */
  const gKule = new THREE.CylinderGeometry(1.25, 2.3, 1, 12, 1, true); gKule.translate(0, 0.5, 0);
  const gNasel = new THREE.BoxGeometry(3.6, 3.8, 11); gNasel.translate(0, 0, -2.5);
  const gGobek = new THREE.SphereGeometry(2.1, 14, 10);
  const gKanat = (() => {        // kökü merkezde, ucu +y'de, sivrilen ince kanat
    const sek = new THREE.Shape();
    sek.moveTo(-0.9, 0); sek.bezierCurveTo(-1.4, 8, -0.9, 28, -0.15, 44); sek.lineTo(0.15, 44); sek.bezierCurveTo(0.6, 26, 1.2, 8, 0.9, 0); sek.lineTo(-0.9, 0);
    const g = new THREE.ExtrudeGeometry(sek, { depth: 0.35, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 1.6, -0.17); return g;
  })();

  /* ---------- kamera yolu ---------- */
  const W = [
    [0, 80, 170], [10, 40, -120], [-6, 34, -380], [6, 28, -620], [0, 7, -846], [0, 46, -860], [0, 118, -862],
    [-4, 72, -1040], [4, 60, -1270], [0, 86, -1480], [0, 96, -1580]
  ].map(a => new THREE.Vector3(...a));
  const yol = new THREE.CatmullRomCurve3(W, false, 'centripetal');
  const AN = W.length - 1;
  // anahtarlar: kaydırma oranı → yol noktası (bölüm ortaları yol noktalarına oturur)
  const ANAHTAR = [[0, 0], [0.5 / 7, 1], [1.5 / 7, 2], [2.5 / 7, 3], [3.08 / 7, 4], [3.5 / 7, 5], [3.95 / 7, 6], [4.5 / 7, 7], [5.5 / 7, 8], [6.5 / 7, 9], [1, 10]];
  function yolT(p) {
    for (let i = 1; i < ANAHTAR.length; i++) {
      const [p0, w0] = ANAHTAR[i - 1], [p1, w1] = ANAHTAR[i];
      if (p <= p1) { const k = yumusak(0, 1, (p - p0) / (p1 - p0)) * 0.6 + ((p - p0) / (p1 - p0)) * 0.4; return (w0 + (w1 - w0) * k) / AN; }
    }
    return 1;
  }

  /* ---------- türbin ormanı ---------- */
  const KULE_Z = -860, KULE_R = 7;
  const kahramanlar = [new THREE.Vector3(46, 0, -215), new THREE.Vector3(-30, 36, -440), new THREE.Vector3(34, 30, -690), new THREE.Vector3(0, 60, KULE_Z), new THREE.Vector3(-12, 66, -1110), new THREE.Vector3(26, 55, -1330)];
  const ornek = [];
  const adim = mobil ? 92 : 64;
  for (let z = 260; z > -2100; z -= adim) for (let x = -520; x <= 520; x += adim) {
    const px = x + (R() - 0.5) * adim * 0.7, pz = z + (R() - 0.5) * adim * 0.7;
    if (Math.abs(px) < 52) continue;
    let yakin = false; for (const h of kahramanlar) if (Math.hypot(px - h.x, pz - h.z) < 60) yakin = true;
    if (yakin) continue;
    ornek.push({ x: px, z: pz, h: 70 + R() * 40, yaw: (R() - 0.5) * 0.5, a: R() * 6.28, hiz: 0.25 + R() * 0.25 });
  }
  const T = ornek.length;
  const iKule = new THREE.InstancedMesh(gKule, mKule, T), iNasel = new THREE.InstancedMesh(gNasel, mNasel, T), iGobek = new THREE.InstancedMesh(gGobek, mNasel, T);
  const iKanat = new THREE.InstancedMesh(gKanat, mKanat, T * 3);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), E = new THREE.Euler();
  const gobekM = [];
  const isik = new Float32Array(T * 3);
  ornek.forEach((o, i) => {
    M.compose(V.set(o.x, 0, o.z), Q.identity(), S.set(1, o.h, 1)); iKule.setMatrixAt(i, M);
    Q.setFromEuler(E.set(0, o.yaw, 0));
    M.compose(V.set(o.x, o.h + 1.2, o.z), Q, S.set(1, 1, 1)); iNasel.setMatrixAt(i, M);
    const g = new THREE.Matrix4().compose(new THREE.Vector3(o.x, o.h + 1.2, o.z).add(new THREE.Vector3(0, 0, 3.4).applyQuaternion(Q)), Q.clone(), new THREE.Vector3(1, 1, 1));
    iGobek.setMatrixAt(i, g); gobekM.push(g);
    isik[i * 3] = o.x; isik[i * 3 + 1] = o.h + 3.4; isik[i * 3 + 2] = o.z;
  });
  [iKule, iNasel, iGobek, iKanat].forEach(m => { m.frustumCulled = false; scene.add(m); });
  const D = new THREE.Matrix4();
  function kanatlar(t) {
    for (let i = 0; i < T; i++) {
      const o = ornek[i], a = o.a + t * o.hiz;
      for (let k = 0; k < 3; k++) { D.makeRotationZ(a + k * 2.0944); M.multiplyMatrices(gobekM[i], D); iKanat.setMatrixAt(i * 3 + k, M); }
    }
    iKanat.instanceMatrix.needsUpdate = true;
  }
  kanatlar(0);

  // uçak ikaz ışıkları: nasel üstünde, yanıp söner
  const uIsik = { uZaman: { value: 0 }, uRenk: { value: hdr(ACIK, 3) }, uOlcek: { value: 1 } };
  const ikaz = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(isik, 3)), new THREE.ShaderMaterial({
    uniforms: uIsik, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'uniform float uZaman;uniform float uOlcek;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float b=step(.55,fract(uZaman*.5+position.x*.013));vA=.25+.75*b;gl_PointSize=uOlcek*(10.+18.*b)*(120./-mv.z);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform vec3 uRenk;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);gl_FragColor=vec4(uRenk*a*vA,a*vA);}'
  }));
  ikaz.frustumCulled = false; scene.add(ikaz);

  /* ---------- zemin: ızgara, kablo kanalları ve akan darbeler ---------- */
  const uZemin = { uZaman: { value: 0 }, uRenk: { value: TINT.clone() }, uAcik: { value: ACIK.clone() }, uSis: { value: sisRenk.clone() }, uYog: { value: scene.fog.density } };
  const zemin = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: uZemin,
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uZaman;uniform vec3 uRenk;uniform vec3 uAcik;uniform vec3 uSis;uniform float uYog;varying vec3 vW;
      float cizgi(float x,float w){float d=abs(fract(x)-.5);return smoothstep(w,0.,.5-d);}
      float hash(float n){return fract(sin(n)*43758.5453);}
      void main(){
        vec2 p=vW.xz;
        float g1=max(cizgi(p.x/24.,fwidth(p.x/24.)*1.2),cizgi(p.y/24.,fwidth(p.y/24.)*1.2));
        float g2=max(cizgi(p.x/6.,fwidth(p.x/6.)),cizgi(p.y/6.,fwidth(p.y/6.)))*.25;
        // kablo kanalları: yolun iki yanında boylu boyunca ve rastgele enine kollar
        float kx=min(abs(abs(p.x)-52.),abs(abs(p.x)-140.));
        float kanal=smoothstep(1.2,0.,kx);
        float sira=floor(p.y/64.);float kol=step(.55,hash(sira+floor(p.x/120.)*7.))*smoothstep(1.,0.,abs(fract(p.y/64.)-.5)*64.)*step(52.,abs(p.x));
        float darbe=smoothstep(.0,.06,fract(p.y/180.+uZaman*.12+step(0.,p.x)*.5))*smoothstep(.16,.06,fract(p.y/180.+uZaman*.12+step(0.,p.x)*.5));
        vec3 c=uRenk*(g1*.55+g2)+uRenk*kanal*1.6+uAcik*kanal*darbe*4.+uRenk*kol*.9;
        float d=length(vW-cameraPosition);float f=1.-exp(-uYog*uYog*d*d);
        gl_FragColor=vec4(mix(c,uSis,f),1.);
      }`
  }));
  scene.add(zemin);

  /* ---------- rüzgâr izleri ve lazer hatları ---------- */
  const SN = mobil ? 90 : 240;
  const gIz = new THREE.BoxGeometry(1, 1, 1);
  const iIz = new THREE.InstancedMesh(gIz, new THREE.MeshBasicMaterial({ color: hdr(ACIK, 2.6), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), SN);
  const izler = []; for (let i = 0; i < SN; i++) izler.push({ x: (R() - 0.5) * 1200, y: 6 + R() * 140, z: 200 - R() * 1900, L: 12 + R() * 60, h: 40 + R() * 90 });
  iIz.frustumCulled = false; scene.add(iIz);
  function izGuncelle(dt) {
    for (let i = 0; i < SN; i++) {
      const s = izler[i]; s.x += s.h * dt; if (s.x > 600) s.x -= 1200;
      M.compose(V.set(s.x, s.y, s.z), Q.identity(), S.set(s.L, 0.14, 0.14)); iIz.setMatrixAt(i, M);
    }
    iIz.instanceMatrix.needsUpdate = true;
  }
  izGuncelle(0);
  const lazer = new THREE.Group();
  for (let i = 0; i < (mobil ? 6 : 12); i++) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(900, 0.35, 0.35), new THREE.MeshBasicMaterial({ color: hdr(TINT, 4), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    l.position.set((R() - 0.5) * 200, 20 + R() * 90, -100 - R() * 1500); l.rotation.set(0, (R() - 0.5) * 1.2, (R() - 0.5) * 0.35); lazer.add(l);
  }
  scene.add(lazer);

  /* ---------- toz parçacıkları ---------- */
  const PN = mobil ? 1400 : 4200, pp = new Float32Array(PN * 3);
  for (let i = 0; i < PN; i++) { pp[i * 3] = (R() - 0.5) * 800; pp[i * 3 + 1] = R() * 170; pp[i * 3 + 2] = 220 - R() * 1950; }
  const uToz = { uZaman: { value: 0 }, uRenk: { value: hdr(ACIK, 1.6) }, uOlcek: { value: renderer.getPixelRatio() } };
  const toz = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pp, 3)), new THREE.ShaderMaterial({
    uniforms: uToz, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'uniform float uZaman;uniform float uOlcek;varying float vA;void main(){vec3 p=position;p.x=mod(p.x+uZaman*14.+400.,800.)-400.;p.y+=sin(uZaman*.6+position.z*.05)*1.5;vec4 mv=modelViewMatrix*vec4(p,1.);vA=smoothstep(900.,60.,-mv.z);gl_PointSize=uOlcek*2.2*(140./-mv.z);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform vec3 uRenk;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.1,d)*vA;gl_FragColor=vec4(uRenk*a,a);}'
  }));
  toz.frustumCulled = false; scene.add(toz);

  /* ---------- tek türbin (kahramanlar için) ---------- */
  function turbin(boy, olcek) {
    const g = new THREE.Group();
    const k = new THREE.Mesh(gKule, mKule); k.scale.set(1, boy, 1); g.add(k);
    const n = new THREE.Mesh(gNasel, mNasel); n.position.set(0, boy + 1.2, 0); g.add(n);
    const kn = new THREE.LineSegments(new THREE.EdgesGeometry(gNasel), mKenar); kn.position.copy(n.position); g.add(kn);
    const rotor = new THREE.Group(); rotor.position.set(0, boy + 1.2, 3.4); g.add(rotor);
    rotor.add(new THREE.Mesh(gGobek, mNasel));
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(gKanat, mKanat); b.rotation.z = i * 2.0944; rotor.add(b); }
    const lamba = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), mParlaAcik); lamba.position.set(0, boy + 3.4, -6); g.add(lamba);
    g.scale.setScalar(olcek); g.userData.rotor = rotor; return g;
  }

  /* 01 · dev türbin ve tarama halkası */
  const k1 = turbin(92, 1.6); k1.position.copy(kahramanlar[0]); k1.rotation.y = -0.45; scene.add(k1);
  const tarama = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.08, 6, 48).rotateX(Math.PI / 2), mParla); k1.add(tarama);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(47, 0.06, 6, 96), new THREE.MeshBasicMaterial({ color: hdr(TINT, 1.6), toneMapped: false })); halo.position.set(0, 93.2, 3.6); k1.add(halo);

  /* 02 · patlatılmış güç aktarma zinciri */
  const zincir = new THREE.Group(); zincir.position.copy(kahramanlar[1]); scene.add(zincir);
  const parca = [];
  function parcaEkle(geo, x, ayr) {
    const m = new THREE.Mesh(geo, mNasel), e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), mKenar);
    const g = new THREE.Group(); g.add(m, e); g.position.x = x; zincir.add(g); parca.push({ g, x, ayr }); return g;
  }
  const yatay = g => g.rotateZ(Math.PI / 2);
  parcaEkle(new THREE.SphereGeometry(3.2, 16, 12), -20, -10);                                  // göbek
  parcaEkle(yatay(new THREE.CylinderGeometry(1.1, 1.1, 12, 16)), -10, -5);                    // ana mil
  parcaEkle(new THREE.BoxGeometry(4, 6, 6), -2.5, -1.5);                                       // ana yatak
  const dk = parcaEkle(yatay(new THREE.CylinderGeometry(4.2, 4.6, 7, 24)), 6, 3);             // dişli kutusu
  for (let i = 0; i < 3; i++) { const pl = new THREE.Mesh(yatay(new THREE.CylinderGeometry(1.3, 1.3, 7.4, 12)), mParla); const a = i * 2.0944; pl.position.set(0, Math.cos(a) * 2.4, Math.sin(a) * 2.4); pl.scale.setScalar(0.35); dk.add(pl); }
  parcaEkle(yatay(new THREE.CylinderGeometry(0.7, 0.7, 5, 12)), 13, 6);                       // kavrama
  parcaEkle(yatay(new THREE.CylinderGeometry(3.6, 3.6, 9, 24)), 21, 10);                      // jeneratör
  const yorunge = []; for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(14 + i * 4, 0.06, 4, 96), mParla); t.rotation.set(Math.PI / 2 + i * 0.4, i * 0.7, 0); zincir.add(t); yorunge.push(t); }

  /* 03 · arıza ağacı: 1 kök, 10 belirti, 20 ara neden, 32 kök neden = 63 düğüm */
  const agac = new THREE.Group(); agac.position.copy(kahramanlar[2]); agac.rotation.y = -0.5; scene.add(agac);
  const KAT = [1, 10, 20, 32], dugum = [], kenar = [];
  KAT.forEach((n, k) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (k === 3 ? 2.1 : k === 2 ? 3.3 : 6.2); dugum.push({ v: new THREE.Vector3(x, 30 - k * 11, Math.sin(i * 1.7) * 3), k, i }); } });
  let bas = 0; const kBas = KAT.map(n => { const b = bas; bas += n; return b; });
  for (let k = 1; k < KAT.length; k++) for (let i = 0; i < KAT[k]; i++) { const ebeveyn = kBas[k - 1] + Math.min(KAT[k - 1] - 1, Math.floor(i * KAT[k - 1] / KAT[k])); kenar.push([ebeveyn, kBas[k] + i]); }
  const mDugum = new THREE.MeshBasicMaterial({ color: hdr(ACIK, 1.35), toneMapped: false });
  const iDugum = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.6, 1), mDugum, dugum.length);
  dugum.forEach((d, i) => { M.compose(d.v, Q.identity(), S.setScalar(d.k === 0 ? 2.4 : d.k === 1 ? 1.3 : 0.9)); iDugum.setMatrixAt(i, M); });
  agac.add(iDugum);
  const kp = new Float32Array(kenar.length * 6); kenar.forEach(([a, b], i) => { dugum[a].v.toArray(kp, i * 6); dugum[b].v.toArray(kp, i * 6 + 3); });
  agac.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(kp, 3)), new THREE.LineBasicMaterial({ color: hdr(TINT, 2.2), transparent: true, opacity: 0.7, toneMapped: false })));
  const DN = 36, dp = new Float32Array(DN * 3), darbeler = [];
  for (let i = 0; i < DN; i++) darbeler.push({ yolK: 32 - 1 - (i % 32), t: R() });
  const darbe = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dp, 3)), new THREE.PointsMaterial({ color: hdr(ACIK, 3), size: 1.4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  agac.add(darbe);
  const yapragaYol = j => { const yol = []; let n = kBas[3] + j; yol.unshift(n); for (let k = 3; k > 0; k--) { const e = kenar.find(x => x[1] === n); n = e[0]; yol.unshift(n); } return yol; };
  const yollar = []; for (let j = 0; j < 32; j++) yollar.push(yapragaYol(j));
  function darbeGuncelle(dt) {
    for (let i = 0; i < DN; i++) {
      const d = darbeler[i]; d.t += dt * 0.35; if (d.t >= 1) { d.t = 0; d.yolK = Math.floor(R() * 32); }
      const y = yollar[d.yolK], s = d.t * 3, a = Math.floor(s), f = s - a;
      V.copy(dugum[y[a]].v).lerp(dugum[y[Math.min(3, a + 1)]].v, f).toArray(dp, i * 3);
    }
    darbe.geometry.attributes.position.needsUpdate = true;
  }

  /* 04 · kulenin içi: flanşlar, merdiven, platformlar */
  const kule = new THREE.Group(); kule.position.set(0, 0, KULE_Z); scene.add(kule);
  const ic = halka.clone(); ic.repeat.set(6, 14); ic.needsUpdate = true;
  const icDuvar = new THREE.Mesh(new THREE.CylinderGeometry(KULE_R, KULE_R + 1.5, 130, 32, 1, true).translate(0, 65, 0),
    new THREE.MeshStandardMaterial({ color: KOYU.clone().lerp(TINT, 0.22), emissive: TINT, emissiveIntensity: 0.9, emissiveMap: ic, side: THREE.BackSide, roughness: 0.6, metalness: 0.4 }));
  kule.add(icDuvar);
  const dis = new THREE.MeshStandardMaterial({ color: KOYU.clone().lerp(TINT, 0.3), emissive: TINT, emissiveIntensity: 0.45, emissiveMap: halka, roughness: 0.45, metalness: 0.55, transparent: true });
  const disDuvar = new THREE.Mesh(new THREE.CylinderGeometry(KULE_R + 0.2, KULE_R + 1.8, 130, 32, 1, true).translate(0, 65, 0), dis); kule.add(disDuvar);
  for (let y = 18; y < 130; y += 25) { const p = new THREE.Mesh(new THREE.RingGeometry(KULE_R - 2.6, KULE_R, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: hdr(TINT, 1.6), side: THREE.DoubleSide, transparent: true, opacity: 0.55, toneMapped: false })); p.position.y = y; kule.add(p); }
  const merdiven = new THREE.Group(); merdiven.position.set(0, 0, -(KULE_R - 1.4)); kule.add(merdiven);
  [-0.45, 0.45].forEach(x => { const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 130, 0.1).translate(0, 65, 0), mParlaAcik); r.position.x = x; merdiven.add(r); });
  const basamak = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.06, 0.06), mParla, 400);
  for (let i = 0; i < 400; i++) { M.makeTranslation(0, i * 0.32, 0); basamak.setMatrixAt(i, M); } merdiven.add(basamak);
  const tepe = turbin(0, 1); tepe.position.y = 130; kule.add(tepe);

  /* 05 · sahadan kareler, tek renkli ekranlar */
  const kareler = new THREE.Group(); kareler.position.copy(kahramanlar[4]); scene.add(kareler);
  const yukleyici = new THREE.TextureLoader();
  const uKare = () => ({ uDoku: { value: null }, uRenk: { value: TINT.clone() }, uAcik: { value: ACIK.clone() }, uKoyu: { value: KOYU.clone() }, uZaman: { value: 0 }, uVar: { value: 0 } });
  const kareMat = [];
  [['/assets/g6/maki.webp', 0.75, [-26, 2, 6], 0.35], ['/assets/g6/yildiz.webp', 0.75, [0, 6, 0], 0], ['/assets/saha/sahada.webp', 0.75, [26, 0, 6], -0.35]].forEach(([src, oran, pos, ry]) => {
    const u = uKare();
    const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true,
      vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D uDoku;uniform vec3 uRenk;uniform vec3 uAcik;uniform vec3 uKoyu;uniform float uZaman;uniform float uVar;varying vec2 vU;
        void main(){vec3 t=uVar>.5?texture2D(uDoku,vU).rgb:vec3(.1);float l=dot(t,vec3(.299,.587,.114));
          vec3 c=mix(uKoyu,uRenk*1.4,smoothstep(.05,.6,l));c=mix(c,uAcik*1.6,smoothstep(.6,1.,l));
          c*=.85+.15*sin(vU.y*500.);c+=uAcik*smoothstep(.02,0.,abs(fract(vU.y-uZaman*.15)-.5)-.48)*.8;
          float k=smoothstep(0.,.012,vU.x)*smoothstep(0.,.012,1.-vU.x)*smoothstep(0.,.012,vU.y)*smoothstep(0.,.012,1.-vU.y);
          gl_FragColor=vec4(c,k*.96);}` });
    const g = new THREE.PlaneGeometry(18, 18 / oran);
    const p = new THREE.Mesh(g, m); p.position.set(...pos); p.rotation.y = ry; kareler.add(p);
    const kc = new THREE.LineSegments(new THREE.EdgesGeometry(g), mKenar); kc.position.copy(p.position); kc.rotation.copy(p.rotation); kc.scale.setScalar(1.04); kareler.add(kc);
    kareMat.push(u);
    yukleyici.load(src, t => { t.colorSpace = THREE.SRGBColorSpace; u.uDoku.value = t; u.uVar.value = 1; });
  });

  /* 06 · veri halkaları */
  const cekirdek = new THREE.Group(); cekirdek.position.copy(kahramanlar[5]); scene.add(cekirdek);
  const halkalar = [];
  for (let i = 0; i < 5; i++) {
    const r = 6 + i * 4.5, t = new THREE.Mesh(new THREE.TorusGeometry(r, i % 2 ? 0.08 : 0.18, 4, 120), i % 2 ? mParlaAcik : mParla);
    t.rotation.set(Math.PI / 2 + (R() - 0.5) * 0.6, (R() - 0.5) * 0.6, 0); cekirdek.add(t); halkalar.push(t);
    const ct = new THREE.InstancedMesh(new THREE.BoxGeometry(0.15, 1.4, 0.15), mParlaAcik, 24);
    for (let j = 0; j < 24; j++) { const a = j / 24 * 6.283; M.compose(V.set(Math.cos(a) * r, Math.sin(a) * r, 0), Q.setFromEuler(E.set(0, 0, a)), S.set(1, 1, 1)); ct.setMatrixAt(j, M); }
    t.add(ct);
  }
  const huzme = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 220, 8).translate(0, 60, 0), new THREE.MeshBasicMaterial({ color: hdr(TINT, 3), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  cekirdek.add(huzme);

  /* 07 · ufuk ve güneş */
  const gunesDisk = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.ShaderMaterial({
    uniforms: { uRenk: { value: hdr(TINT, 1.8) }, uAcik: { value: hdr(ACIK, 2.2) }, uGor: { value: 0 } }, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 uRenk;uniform vec3 uAcik;uniform float uGor;varying vec2 vU;void main(){float d=length(vU-.5)*2.;float cekir=smoothstep(.36,.34,d);float hale=pow(smoothstep(1.,.3,d),2.)*.6;float serit=step(.5,fract(vU.y*18.))*step(vU.y,.48);vec3 c=mix(uRenk,uAcik,smoothstep(.0,.5,vU.y))*cekir*(1.-serit*.85)+uRenk*hale;gl_FragColor=vec4(c*uGor,max(cekir*(1.-serit*.85),hale)*uGor);}'
  }));
  gunesDisk.position.set(0, 110, -2600); gunesDisk.scale.setScalar(900); scene.add(gunesDisk);
  const gunesHedef = new THREE.Vector3(0, 95, -2600);

  /* ---------- son işleme ---------- */
  let composer = null, bloom = null;
  if (EffectComposer) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, kamera));
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.78, 0.5, 0.28); composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  function boyut() {
    const w = sahne.clientWidth, h = sahne.clientHeight;
    renderer.setSize(w, h, false); kamera.aspect = w / h; kamera.updateProjectionMatrix();
    if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
    uIsik.uOlcek.value = renderer.getPixelRatio(); uToz.uOlcek.value = renderer.getPixelRatio();
  }
  boyut(); addEventListener('resize', boyut, { passive: true });

  /* ---------- çizim döngüsü ---------- */
  let pYumusak = P, zaman = 0, son = performance.now(), calis = false, raf = 0;
  const fare = { x: 0, y: 0, hx: 0, hy: 0 };
  if (!mobil) addEventListener('pointermove', e => { fare.hx = e.clientX / innerWidth - 0.5; fare.hy = e.clientY / innerHeight - 0.5; }, { passive: true });
  const kPos = new THREE.Vector3(), kOn = new THREE.Vector3(), bak = new THREE.Vector3(), bakY = new THREE.Vector3();
  let ilkBak = true, sureler = [], dusuk = false;

  function agirlik(k) { return yumusak(0, 1, 1 - Math.abs(pYumusak * N - (k + 0.5)) / 0.75); }

  function kare(an) {
    raf = 0; if (!calis) return;
    const dt = Math.min(0.05, (an - son) / 1000); son = an;
    if (!az) zaman += dt;
    pYumusak += (P - pYumusak) * (az ? 1 : 1 - Math.exp(-dt * 4.5));
    const t = yolT(pYumusak);
    yol.getPoint(t, kPos); yol.getPoint(Math.min(1, t + 0.012), kOn);
    const fk = 1 - Math.exp(-dt * 3); fare.x += (fare.hx - fare.x) * fk; fare.y += (fare.hy - fare.y) * fk;
    kamera.position.copy(kPos); kamera.position.x += fare.x * 6; kamera.position.y -= fare.y * 3;
    // bakış: önündeki yol, bölüm ortasında o bölümün kahramanına döner
    bak.copy(kOn);
    const odak = [[0, kahramanlar[0].clone().setY(120)], [1, kahramanlar[1]], [2, kahramanlar[2].clone().setY(48)], [4, kahramanlar[4]], [5, kahramanlar[5]], [6, gunesHedef]];
    for (const [k, h] of odak) { const w = agirlik(k) * 0.8; if (w > 0) bak.lerp(h, w); }
    if (ilkBak) { bakY.copy(bak); ilkBak = false; } else bakY.lerp(bak, az ? 1 : 1 - Math.exp(-dt * 5));
    kamera.lookAt(bakY);

    // canlı parçalar
    kanatlar(zaman);
    k1.userData.rotor.rotation.z = zaman * 0.5;
    tarama.position.y = (zaman * 14) % 92; tarama.scale.setScalar(1 - tarama.position.y / 92 * 0.42);
    halo.rotation.z = zaman * 0.1;
    const ayr = agirlik(1);
    parca.forEach(p => { p.g.position.x = p.x + p.ayr * ayr; p.g.rotation.x = zaman * 0.6; });
    zincir.rotation.y = zaman * 0.15 - 0.4; yorunge.forEach((t, i) => t.rotation.z = zaman * (0.2 + i * 0.1));
    darbeGuncelle(dt);
    tepe.userData.rotor.rotation.z = zaman * 0.4;
    const kUz = Math.hypot(kamera.position.x, kamera.position.z - KULE_Z);
    dis.opacity = sinir((kUz - 12) / 40, 0, 1); disDuvar.visible = dis.opacity > 0.01;
    kareler.children.forEach((c, i) => { c.position.y += Math.sin(zaman * 0.8 + i) * 0.004; });
    kareMat.forEach(u => u.uZaman.value = zaman);
    cekirdek.rotation.y = zaman * 0.12; halkalar.forEach((h, i) => h.rotation.z = zaman * (i % 2 ? -0.3 : 0.22) * (1 + i * 0.1));
    izGuncelle(dt);
    gunesDisk.material.uniforms.uGor.value = yumusak(0.6, 0.84, pYumusak); gunesDisk.visible = gunesDisk.material.uniforms.uGor.value > 0.001;
    lazer.children.forEach((l, i) => l.material.opacity = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(zaman * 1.3 + i * 1.7)));
    uIsik.uZaman.value = zaman; uToz.uZaman.value = zaman; uZemin.uZaman.value = zaman;

    const t0 = performance.now();
    if (composer && !dusuk) composer.render(); else renderer.render(scene, kamera);
    // yavaş cihaz: iki saniye boyunca ağırsa çözünürlük ve parlama düşer
    sureler.push(an); if (sureler.length > 120) sureler.shift();
    if (!dusuk && sureler.length === 120 && (sureler[119] - sureler[0]) / 119 > 30) {
      dusuk = true; renderer.setPixelRatio(1); boyut(); sureler = [];
    }
    void t0;
    raf = requestAnimationFrame(kare);
  }
  function baslat() { if (calis) return; calis = true; son = performance.now(); raf = requestAnimationFrame(kare); }
  function durdur() { calis = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  new IntersectionObserver(es => { es[0].isIntersecting && !document.hidden ? baslat() : durdur(); }, { rootMargin: '0px' }).observe(bolum);
  document.addEventListener('visibilitychange', () => { if (document.hidden) durdur(); else if (bolum.getBoundingClientRect().top < innerHeight && bolum.getBoundingClientRect().bottom > 0) baslat(); });

  // ilk kare hazır olunca tuval görünür (shader derlemesi bir kez burada olur)
  renderer.compile(scene, kamera);
  requestAnimationFrame(() => sahne.classList.add('dn-hazir'));
  if (bolum.getBoundingClientRect().top < innerHeight && bolum.getBoundingClientRect().bottom > 0) baslat();
}
