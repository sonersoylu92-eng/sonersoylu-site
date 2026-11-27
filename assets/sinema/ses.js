/* ses.js — "Rüzgârın içinde" bölümünün sesi (V41). Kayıt ya da hazır ses dosyası yok: hepsi tarayıcıda gürültüden üretilir.
 * Yağmur (yüksek geçiren pembe gürültü), sağanaklı rüzgâr (salınan alçak geçiren), kanat geçişi (her kanat geçtiğinde yükselen
 * bant geçiren "vuuş") ve gök gürültüsü. Gök gürültüsü şimşekten mesafe / 343 m/sn sonra gelir: sesin havadaki hızı.
 * Yalnız ziyaretçi "Sesi aç" dediğinde başlar; bölüm ekrandan çıkınca susar. */
export function sesKur() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  const ac = new AC(), usta = ac.createGain(); usta.gain.value = 0;
  const sik = ac.createDynamicsCompressor(); sik.threshold.value = -14; sik.ratio.value = 4; usta.connect(sik).connect(ac.destination);
  // iki saniyelik pembe gürültü (Paul Kellet süzgeci)
  const n = ac.sampleRate * 2, tampon = ac.createBuffer(1, n, ac.sampleRate), d = tampon.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1;
    b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856;
    b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926; }
  const dongu = () => { const s = ac.createBufferSource(); s.buffer = tampon; s.loop = true; s.start(0, Math.random() * 2); return s; };
  const suzgec = (tur, f, q) => { const b = ac.createBiquadFilter(); b.type = tur; b.frequency.value = f; if (q) b.Q.value = q; return b; };
  const kazanc = v => { const g = ac.createGain(); g.gain.value = v; return g; };

  const yagG = kazanc(0); dongu().connect(suzgec('highpass', 1400)).connect(suzgec('peaking', 4500, 0.7)).connect(yagG).connect(usta);
  const ruzF = suzgec('lowpass', 360, 0.9), ruzG = kazanc(0); dongu().connect(ruzF).connect(ruzG).connect(usta);
  const lfo = ac.createOscillator(), lfoG = kazanc(170); lfo.frequency.value = 0.08; lfo.connect(lfoG).connect(ruzF.frequency); lfo.start();
  const kanG = kazanc(0); dongu().connect(suzgec('bandpass', 480, 0.9)).connect(kanG).connect(usta);

  function gurle(mesafe) {
    const t0 = ac.currentTime + Math.min(9, mesafe / 343), yakin = Math.min(1, 1600 / mesafe);
    const s = ac.createBufferSource(); s.buffer = tampon; s.loop = true;
    const f = suzgec('lowpass', 180 + 700 * yakin); f.frequency.setValueAtTime(180 + 700 * yakin, t0); f.frequency.exponentialRampToValueAtTime(70, t0 + 4.5);
    const g = kazanc(0.0001), tepe = 0.35 + 0.65 * yakin;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(tepe, t0 + 0.06 + 0.3 * (1 - yakin));
    g.gain.exponentialRampToValueAtTime(tepe * 0.35, t0 + 0.7); g.gain.exponentialRampToValueAtTime(tepe * 0.75, t0 + 1.2);
    g.gain.exponentialRampToValueAtTime(tepe * 0.25, t0 + 2.4); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 6);
    s.connect(f).connect(g).connect(usta); s.start(t0, Math.random() * 1.5); s.stop(t0 + 6.2);
  }

  let acik = false, sonSayac = -1;
  return {
    ac(on) { acik = !!on; if (acik && ac.state === 'suspended') ac.resume(); usta.gain.setTargetAtTime(acik ? 0.85 : 0, ac.currentTime, 0.35); },
    acikMi() { return acik; },
    duraklat() { if (ac.state === 'running') ac.suspend(); },
    devam() { if (acik && ac.state === 'suspended') ac.resume(); },
    guncelle(d) {
      if (!acik || !d) return; const t = ac.currentTime, sus = 1 - (d.karart || 0) * 0.6;
      yagG.gain.setTargetAtTime(d.firtina * 0.55 * sus, t, 0.3);
      ruzG.gain.setTargetAtTime((0.22 + d.firtina * 0.4 + (d.sahne === 2 ? 0.3 : 0) - d.gun * 0.08) * sus, t, 0.5);
      const gecis = Math.pow(Math.max(0, Math.cos(d.kanatFaz)), 8);
      kanG.gain.setTargetAtTime(d.yakinlik * (0.04 + 0.75 * gecis) * sus, t, 0.04);
      if (d.simsekSayac !== sonSayac) { if (sonSayac >= 0 && d.simsekMesafe) gurle(d.simsekMesafe); sonSayac = d.simsekSayac; }
    },
  };
}
