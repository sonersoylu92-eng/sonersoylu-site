// ENERCON E-175 EP5 E2 — parametrik 3B model (1 birim = 1 metre)
// Ana ölçüler üretici belgelerinden: teknik veri sayfası D02881288/2.0 (E-175 EP5 E2, 2024-08-21),
// nasel ölçüleri D02766490/2.1 (2023-06-29), jeneratör haberi (13.01.2025: dış rotorlu, iki yarım, 9,50 m hava aralığı çapı).
// Kule taban/tepe çapları, kanat veter dağılımı ve nasel kabuk biçimi yaklaşıktır (belgelerde yok).
import * as THREE from '/assets/vendor/three.module.min.js?v=3eb31ec4';

export const OLCU = {
  guc: 7.0,                 // MW
  rotorCap: 175,            // m
  supurme: 23840.5,         // m²
  kanat: 85.98,             // m
  gobek: 112.42,            // m (çelik boru kule seçeneği; Türkiye Aydın–Denizli projesindeki 112 m)
  toplam: 199.9,            // m
  flansGobek: 1.85,         // kule üst flanşı → göbek merkezi (dikey)
  merkezGobek: 6.07,        // kule ekseni → göbek (yatay)
  naselBoy: 19.85, naselEn: 4.99, naselYuk: 6.31,
  flansNaselUst: 4.84, isaretTasiyici: 1.23,
  egim: 6, koni: -5,        // derece
  havaAraligi: 9.50,        // m (E2 jeneratörü)
  yarimKutle: 62,           // t (her yarım en fazla)
  durma: 25, baslama: 2.5,  // m/s
  omur: 25,                 // yıl
};

const RAD = Math.PI / 180;

/* --------------------------------------------------------------- malzemeler */
export function malzemeler() {
  return {
    govde: new THREE.MeshStandardMaterial({ color: 0xd9dcda, roughness: 0.42, metalness: 0.08 }),      // açık gri (RAL 7035 benzeri)
    kule: new THREE.MeshStandardMaterial({ color: 0xd3d6d4, roughness: 0.5, metalness: 0.12 }),
    kanat: new THREE.MeshStandardMaterial({ color: 0xe3e5e3, roughness: 0.34, metalness: 0.02, side: THREE.DoubleSide }),
    koyu: new THREE.MeshStandardMaterial({ color: 0x3b4246, roughness: 0.6, metalness: 0.5 }),
    jen: new THREE.MeshStandardMaterial({ color: 0xc9cdcc, roughness: 0.38, metalness: 0.35 }),
    bakir: new THREE.MeshStandardMaterial({ color: 0xb87333, roughness: 0.35, metalness: 0.85 }),
    beton: new THREE.MeshStandardMaterial({ color: 0xb9b5ab, roughness: 0.95 }),
    ikaz: new THREE.MeshStandardMaterial({ color: 0x5a0d08, emissive: 0xff2410, emissiveIntensity: 0.3, roughness: 0.3 }),
    cevirici: new THREE.MeshStandardMaterial({ color: 0x8fa3ad, roughness: 0.5, metalness: 0.4, emissive: 0xb8e986, emissiveIntensity: 0 }),
    trafo: new THREE.MeshStandardMaterial({ color: 0x6f7b80, roughness: 0.55, metalness: 0.5, emissive: 0xb8e986, emissiveIntensity: 0 }),
    kablo: new THREE.MeshBasicMaterial({ color: 0xb8e986, transparent: true, opacity: 0 }),
  };
}

/* ------------------------------------------------------------------ kanat */
// Kanat ekseni +y (kök 0, uç = boy). Kesit: ön kenar +z (rüzgâra), arka kenar -z.
// Veter (m) ve kalınlık oranı yaklaşık; kök silindirden profile geçer, uca doğru incelir.
function veter(s) {
  if (s < 0.03) return 4.2;
  if (s < 0.2) return THREE.MathUtils.lerp(4.2, 5.1, (s - 0.03) / 0.17);
  return THREE.MathUtils.lerp(5.1, 0.55, Math.pow((s - 0.2) / 0.8, 0.85));
}
function kalinlik(s) { // kesit kalınlığı / veter
  if (s < 0.03) return 1.0;
  if (s < 0.25) return THREE.MathUtils.lerp(1.0, 0.3, (s - 0.03) / 0.22);
  return THREE.MathUtils.lerp(0.3, 0.16, (s - 0.25) / 0.75);
}
function burgu(s) { return THREE.MathUtils.lerp(13, -1, Math.min(1, Math.max(0, (s - 0.18) / 0.82))) * RAD; }

export function kanatGeometri(boy = OLCU.kanat, ayrinti = 1) {
  const NS = Math.round(46 * ayrinti), NC = Math.round(22 * ayrinti);
  const pos = [], idx = [];
  for (let i = 0; i <= NS; i++) {
    const s = i / NS, y = s * boy, c = veter(s), t = kalinlik(s) * c, b = burgu(s);
    const yuvarlak = s < 0.03 ? 1 : Math.max(0, 1 - (s - 0.03) / 0.12);   // kökte daire
    for (let j = 0; j < NC; j++) {
      const a = (j / NC) * Math.PI * 2;
      // profil: ön kenar yuvarlak, arka kenar sivri (basit asimetrik kesit)
      let x = Math.cos(a) * c * 0.5, z = Math.sin(a) * t * 0.5;
      const prof = { x: x * (x < 0 ? 0.85 : 1.15) + c * 0.12, z: z * (1 + 0.25 * Math.max(0, -Math.cos(a))) };
      const dai = { x: Math.cos(a) * c * 0.5, z: Math.sin(a) * c * 0.5 };
      const px = THREE.MathUtils.lerp(prof.x, dai.x, yuvarlak), pz = THREE.MathUtils.lerp(prof.z, dai.z, yuvarlak);
      // ön kenar +z olacak şekilde: profil x ekseni veter → z'ye döndür ve burgu uygula
      const zz = px, xx = pz;
      pos.push(xx * Math.cos(b) - zz * Math.sin(b), y, xx * Math.sin(b) + zz * Math.cos(b));
    }
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NC; j++) {
    const a = i * NC + j, b = i * NC + (j + 1) % NC, c = (i + 1) * NC + j, d = (i + 1) * NC + (j + 1) % NC;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// arka kenar tırtılları (gürültü azaltma): kanadın dış %22'sinde ince testere dişleri
function tirtillar(boy, mat) {
  const sayi = 60, g = new THREE.BufferGeometry(), pos = [];
  for (let k = 0; k < sayi; k++) {
    const s0 = 0.76 + (k / sayi) * 0.22, s1 = s0 + 0.22 / sayi, sm = (s0 + s1) / 2;
    const p = s => { const c = veter(s), b = burgu(s); const zz = -(c * 0.5 * 0.85 - c * 0.12) - 0.02; return [ -zz * Math.sin(b), s * boy, zz * Math.cos(b) ]; };
    const a = p(s0), b = p(s1), m = p(sm), dl = veter(sm) * 0.09, bb = burgu(sm);
    pos.push(...a, ...b, m[0] + dl * Math.sin(bb), m[1], m[2] - dl * Math.cos(bb));
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}

/* -------------------------------------------------------------- türbin */
// Dönen parçalar: rotor (göbek + kanatlar + jeneratörün dış rotoru birlikte döner).
// Dönüş: döndür(açı). Jeneratör yarımları: jenUst / jenAlt (ayrıştırma animasyonu için).
export function e175Kur({ ayrinti = 1, golge = true, sade = false } = {}) {
  const M = malzemeler();
  const T = new THREE.Group(); T.name = 'E-175 EP5 E2';
  const flans = OLCU.gobek - OLCU.flansGobek;

  // temel ve kule (çelik boru; taban/tepe çapı yaklaşık)
  const temel = new THREE.Mesh(new THREE.CylinderGeometry(9, 10, 0.8, 40), M.beton); temel.position.y = 0.2; T.add(temel);
  const kuleG = new THREE.CylinderGeometry(2.05, 3.1, flans, sade ? 20 : 48, 1, false); kuleG.translate(0, flans / 2, 0);
  const kule = new THREE.Mesh(kuleG, M.kule); T.add(kule);
  if (!sade) {
    for (let i = 1; i < 5; i++) {   // flanş çizgileri
      const y = flans * i / 5, r = THREE.MathUtils.lerp(3.1, 2.05, y / flans) + 0.03;
      const f = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 6, 48).rotateX(Math.PI / 2), M.koyu); f.position.y = y; T.add(f);
    }
    const kapi = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.3, 0.2), M.koyu); kapi.position.set(0, 1.9, 3.05); T.add(kapi);
    const merdiven = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.15, 1.4), M.koyu); merdiven.position.set(0, 0.85, 3.6); T.add(merdiven);
  }

  // yaw: nasel + rotor bu grubun içinde; eğim 6° (burun yukarı)
  const yaw = new THREE.Group(); yaw.position.y = flans; T.add(yaw);
  const egik = new THREE.Group(); egik.rotation.x = -OLCU.egim * RAD; yaw.add(egik);

  // E-nasel kabuğu: arkada çevirici ve trafo bölümü, yuvarlatılmış çelik gövde
  const naselBoy = 14.2, naselYuk = OLCU.flansNaselUst, naselEn = OLCU.naselEn;
  const kabukG = new THREE.BoxGeometry(naselEn, naselYuk, naselBoy, 4, 4, 8);
  { const p = kabukG.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i);
      const uy = Math.min(1, Math.max(0, v.y / naselYuk + 0.5)), kx = Math.min(1, Math.abs(v.x) / (naselEn / 2));
      v.x *= 1 - 0.1 * Math.pow(uy, 2.2) * kx;           // üst köşeler içe
      v.y -= 0.35 * Math.pow(kx, 4) * uy;                // çatı kenarı yuvarlak
      p.setXYZ(i, v.x, v.y, v.z); }
    kabukG.computeVertexNormals(); }
  kabukG.translate(0, naselYuk / 2, -naselBoy / 2 + 2.4);
  const kabukMat = M.govde.clone(); kabukMat.transparent = true;
  const kabuk = new THREE.Mesh(kabukG, kabukMat); egik.add(kabuk);
  const kabukKenar = new THREE.LineSegments(new THREE.EdgesGeometry(kabukG, 30), new THREE.LineBasicMaterial({ color: 0xb8e986, transparent: true, opacity: 0 }));
  egik.add(kabukKenar);
  // ikaz ışığı taşıyıcısı ve iki kırmızı lamba
  const tasiyici = new THREE.Mesh(new THREE.BoxGeometry(0.12, OLCU.isaretTasiyici, 0.12), M.koyu); tasiyici.position.set(0, naselYuk + OLCU.isaretTasiyici / 2, -naselBoy + 3.6); egik.add(tasiyici);
  const lambalar = [];
  [-0.9, 0.9].forEach(x => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), M.ikaz); l.position.set(x, naselYuk + OLCU.isaretTasiyici, -naselBoy + 3.6); egik.add(l); lambalar.push(l); });
  const kol = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.08), M.koyu); kol.position.set(0, naselYuk + OLCU.isaretTasiyici, -naselBoy + 3.6); egik.add(kol);

  // nasel içi: çevirici dolapları ve trafo (E-nasel: güç dönüşümü göbek yüksekliğinde)
  const ic = new THREE.Group(); egik.add(ic);
  for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.3, 1.6), M.cevirici); d.position.set(i % 2 ? 1.2 : -1.2, 1.4, -4.6 - Math.floor(i / 2) * 2.0); ic.add(d); }
  const trafo = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 2.6), M.trafo); trafo.position.set(0, 1.5, -9.2); ic.add(trafo);
  for (let i = 0; i < 3; i++) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.9, 10), M.bakir); k.position.set(-0.8 + i * 0.8, 3.2, -9.2); ic.add(k); }
  // kuleden inen tek orta gerilim kablosu (vurgulanabilir)
  const kablo = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, flans, 8).translate(0, -flans / 2, 0), M.kablo); kablo.position.set(0.6, 0.2, -0.6); yaw.add(kablo);

  // jeneratör: dış rotorlu, büyük çaplı halka (hava aralığı çapı 9,50 m); iki yarım
  const jenR = OLCU.havaAraligi / 2 + 0.45, jenD = 1.7, jenZ = 3.2;
  const jenMerkezY = OLCU.flansGobek;            // göbek ekseni yüksekliği (flanştan)
  const yarim = (ust) => {
    const g = new THREE.Group();
    const dis = new THREE.Mesh(new THREE.CylinderGeometry(jenR, jenR, jenD, 64, 1, true, ust ? Math.PI / 2 : -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), M.jen);
    const yuz = new THREE.Mesh(new THREE.RingGeometry(1.6, jenR, 64, 1, ust ? 0 : Math.PI, Math.PI), M.jen); yuz.position.z = jenD / 2;
    const arka = yuz.clone(); arka.position.z = -jenD / 2; arka.rotation.y = Math.PI;
    // içte stator sargıları (bakır), ayrışınca görünür
    const sargi = new THREE.Mesh(new THREE.CylinderGeometry(jenR - 0.55, jenR - 0.55, jenD * 0.8, 64, 1, true, ust ? Math.PI / 2 : -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), M.bakir);
    const kenarG = new THREE.EdgesGeometry(new THREE.CylinderGeometry(jenR, jenR, jenD, 32, 1, false, ust ? Math.PI / 2 : -Math.PI / 2, Math.PI).rotateX(Math.PI / 2));
    const kenar = new THREE.LineSegments(kenarG, new THREE.LineBasicMaterial({ color: 0xb8e986, transparent: true, opacity: 0 }));
    g.add(dis, yuz, arka, sargi, kenar); g.userData.kenar = kenar;
    return g;
  };
  const jenGrup = new THREE.Group(); jenGrup.position.set(0, jenMerkezY, jenZ); egik.add(jenGrup);
  const jenUst = yarim(true), jenAlt = yarim(false); jenGrup.add(jenUst, jenAlt);

  // rotor: göbek + sivri burun + üç kanat (koni -5°: kanatlar rüzgâra doğru eğik)
  const rotor = new THREE.Group(); rotor.position.set(0, jenMerkezY, OLCU.merkezGobek); egik.add(rotor);
  const burunG = new THREE.SphereGeometry(2.9, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2); burunG.scale(1, 1, 0.82); burunG.rotateX(Math.PI / 2);
  const burun = new THREE.Mesh(burunG, M.govde); burun.scale.set(1, 1, 1.05); rotor.add(burun);
  const gobekKusak = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.05, 1.6, 32).rotateX(Math.PI / 2), M.govde); gobekKusak.position.z = -0.8; rotor.add(gobekKusak);
  const kG = kanatGeometri(OLCU.kanat, sade ? 0.55 : ayrinti);
  const kanatlar = [];
  for (let i = 0; i < 3; i++) {
    const kol = new THREE.Group(); kol.rotation.z = i * 2 * Math.PI / 3; rotor.add(kol);
    const kanat = new THREE.Group(); kanat.position.y = 1.9; kanat.rotation.x = -OLCU.koni * RAD; kol.add(kanat);   // rüzgâra doğru
    const m = new THREE.Mesh(kG, M.kanat); kanat.add(m);
    if (!sade) kanat.add(tirtillar(OLCU.kanat, M.koyu));
    kanatlar.push(kanat);
  }

  if (golge) T.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  kabuk.castShadow = true;

  // ölçü çapaları (dünya koordinatına çevrilerek etiketlerde kullanılır)
  const capa = {
    gobek: () => rotor.getWorldPosition(new THREE.Vector3()),
    nasel: () => kabuk.localToWorld(new THREE.Vector3(0, naselYuk, -4)),
    taban: () => T.localToWorld(new THREE.Vector3(0, 0, 0)),
    jen: () => jenGrup.getWorldPosition(new THREE.Vector3()),
  };

  return {
    grup: T, yaw, egik, rotor, kanatlar, jenUst, jenAlt, jenGrup, kabuk, kabukKenar, ic, kablo, lambalar, M, capa,
    dondur(a) { rotor.rotation.z = a; jenGrup.rotation.z = a; },         // dış rotor kanatlarla döner
    ayristir(k) {                                                         // 0: kapalı, 1: yarımlar ayrık
      jenUst.position.y = 3.4 * k; jenAlt.position.y = -3.4 * k;
      jenUst.userData.kenar.material.opacity = jenAlt.userData.kenar.material.opacity = 0.9 * k;
    },
    rontgen(k) {                                                          // nasel kabuğu saydamlaşır, içi parlar
      kabukMat.opacity = 1 - 0.82 * k; kabukMat.depthWrite = k < 0.5;
      kabukKenar.material.opacity = 0.8 * k;
      M.cevirici.emissiveIntensity = 0.9 * k; M.trafo.emissiveIntensity = 0.7 * k; M.kablo.opacity = 0.95 * k;
    },
    ikaz(t) { const on = (t % 2) < 1 ? 1 : 0.12; M.ikaz.emissiveIntensity = 0.3 + 2.6 * on; },
  };
}
