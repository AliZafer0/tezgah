// Taş Plak · ses: plağın "kaydı" tarayıcıda bir kez sentezlenir (telli çalgı, bas, bendir), sonra çalar kol
// hızına göre ileri ya da geri, yavaş ya da hızlı okunur. Cızırtı, kenar gürültüsü ve iğne düşüşü ayrı üretilir.
export const SR = 32000;

// Karplus–Strong telli ses: kısa gürültü patlaması, gecikme hattında ortalanarak söner (ud/saz benzeri).
function pluck(out, at, freq, dur, amp, rnd, bright = 0.5) {
  const n = Math.round(SR / freq);
  const buf = new Float32Array(n);
  for (let i = 0; i < n; i++) buf[i] = (rnd() * 2 - 1) * amp;
  const len = Math.min(out.length - at, Math.round(dur * SR));
  let p = 0;
  const decay = 0.996 - (1 - bright) * 0.004;
  for (let i = 0; i < len; i++) {
    const a = buf[p];
    const b = buf[(p + 1) % n];
    buf[p] = (a * (0.5 + bright * 0.15) + b * (0.5 - bright * 0.15)) * decay;
    // mızrap etkisi: başlangıçta hafif keskinlik
    out[at + i] += a * (i < 80 ? 1.2 : 1);
    p = (p + 1) % n;
  }
}
// Bendir: alçak, yumuşak bir vuruş (dum) ya da kenar (tek).
function drum(out, at, low, amp, rnd) {
  const len = Math.min(out.length - at, Math.round((low ? 0.45 : 0.12) * SR));
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const env = Math.exp(-t * (low ? 9 : 38));
    const f = low ? 70 + 40 * Math.exp(-t * 30) : 320;
    ph += (2 * Math.PI * f) / SR;
    const noise = (rnd() * 2 - 1) * (low ? 0.12 : 0.55);
    out[at + i] += (Math.sin(ph) * (low ? 1 : 0.25) + noise) * env * amp;
  }
}

// A hicaz dizisi (kabaca, 12 ton eşitine yuvarlanmış): La, Si♭, Do♯, Re, Mi, Fa, Sol, La.
const A = 220;
const DEG = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16, 17];
const hz = (d, oct = 0) => A * 2 ** ((DEG[d] + 12 * oct) / 12);
// Bu proje için bestelenmiş kısa bir hicaz havası: [derece, vuruş]. Seyir: durak La'dan başlar, Re'ye çıkar,
// Fa–Mi'de dolaşıp La'ya iner. Telif sorunu yoktur.
const TUNE = [
  [4, 1], [5, 0.5], [4, 0.5], [3, 1], [2, 1], [3, 1.5], [2, 0.5], [1, 1], [0, 2],
  [0, 0.5], [1, 0.5], [2, 1], [3, 1], [4, 1], [5, 1], [6, 0.5], [5, 0.5], [4, 2],
  [7, 1], [6, 0.5], [5, 0.5], [4, 1], [5, 1], [4, 0.5], [3, 0.5], [2, 1], [3, 2],
  [2, 0.5], [3, 0.5], [4, 1], [3, 0.5], [2, 0.5], [1, 1], [2, 0.5], [1, 0.5], [0, 3],
];
export function renderRecord(seed = 7) {
  let s = seed >>> 0;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const bpm = 92;
  const beat = 60 / bpm;
  const tuneBeats = TUNE.reduce((n, x) => n + x[1], 0);
  const intro = 2;
  const loops = 3;
  const totalBeats = intro + tuneBeats * loops + 2;
  const dur = totalBeats * beat + 2;
  const out = new Float32Array(Math.ceil(dur * SR));
  // usul: 8/8 düyek (dum . tek tek dum . tek .) bütün kayıt boyunca
  const pattern = [1, 0, 2, 2, 1, 0, 2, 0];
  for (let b = 0; b < totalBeats * 2; b++) {
    const k = pattern[b % 8];
    if (k) drum(out, Math.round((b * beat) / 2 * SR), k === 1, k === 1 ? 0.32 : 0.16, rnd);
  }
  // bas: her ölçünün başında durak ya da güçlü
  for (let b = 0; b < totalBeats; b += 4) pluck(out, Math.round(b * beat * SR), hz(b % 16 < 8 ? 0 : 3, -1), beat * 4, 0.35, rnd, 0.2);
  // ezgi (ikinci tur bir oktav tiz, süslemeli)
  let t = intro * beat;
  for (let l = 0; l < loops; l++)
    for (const [d, len] of TUNE) {
      const at = Math.round(t * SR);
      pluck(out, at, hz(d, l === 1 ? 1 : 0), len * beat + 0.4, 0.55, rnd, 0.6);
      // tremolo (uzun notalarda mızrap tekrarı)
      if (len >= 1.5) for (let r = 1; r < len * 4; r++) pluck(out, at + Math.round((r * beat) / 4 * SR), hz(d, l === 1 ? 1 : 0), beat / 2, 0.22, rnd, 0.55);
      t += len * beat;
    }
  // yumuşak sınır
  let peak = 0;
  for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]));
  const g = 0.85 / (peak || 1);
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * g * 1.3) * 0.8;
  return out;
}
// Plak gürültüsü: sürekli hışırtı + seyrek çıtırtılar (taş plağın kusurları, bir devirde tekrarlayan bir çizik).
export function renderCrackle(seconds = 3.2, seed = 3) {
  let s = seed >>> 0;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const n = Math.round(seconds * SR);
  const out = new Float32Array(n);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    lp += ((rnd() * 2 - 1) - lp) * 0.25;
    out[i] = lp * 0.08;
    if (rnd() < 0.0009) {
      const a = (rnd() * 0.6 + 0.2) * (rnd() < 0.5 ? -1 : 1);
      for (let k = 0; k < 24 && i + k < n; k++) out[i + k] += a * Math.exp(-k / 4);
    }
  }
  // 78 devirde bir tur ≈ 0,77 sn: aynı yerde tekrarlayan çizik
  const rev = Math.round((60 / 78) * SR);
  for (let i = rev / 3; i < n; i += rev) for (let k = 0; k < 40 && i + k < n; k++) out[Math.round(i) + k] += 0.5 * Math.exp(-k / 6) * (k % 2 ? -1 : 1);
  return out;
}
export const reversed = (a) => {
  const r = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) r[i] = a[a.length - 1 - i];
  return r;
};

// Oynatıcı: plağın konumunu kendisi tutar; ses kaynağını bu konuma göre yönetir.
export function createPlayer() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const data = renderRecord();
  const toBuf = (arr) => {
    const b = ctx.createBuffer(1, arr.length, SR);
    b.copyToChannel(arr, 0);
    return b;
  };
  const fwd = toBuf(data);
  const rev = toBuf(reversed(data));
  const noise = toBuf(renderCrackle());
  const duration = data.length / SR;
  // Boru/ağız sesi: dar bant ve hafif doyum (akustik gramofon rengi)
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 220;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 3600;
  const peak = ctx.createBiquadFilter();
  peak.type = 'peaking';
  peak.frequency.value = 1400;
  peak.gain.value = 5;
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) curve[i] = Math.tanh(((i / 1023) * 2 - 1) * 1.6);
  shaper.curve = curve;
  const master = ctx.createGain();
  master.gain.value = 0.9;
  hp.connect(lp).connect(peak).connect(shaper).connect(master).connect(ctx.destination);
  const musicGain = ctx.createGain();
  musicGain.connect(hp);
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0;
  noiseGain.connect(hp);
  const ns = ctx.createBufferSource();
  ns.buffer = noise;
  ns.loop = true;
  ns.connect(noiseGain);
  ns.start();

  let src = null;
  let dir = 0;
  let srcPos = 0;
  let srcRate = 1;
  const stop = () => {
    if (src) {
      try {
        src.stop();
      } catch {}
      src.disconnect();
      src = null;
    }
    dir = 0;
  };
  const start = (pos, d, rate) => {
    stop();
    src = ctx.createBufferSource();
    src.buffer = d > 0 ? fwd : rev;
    src.playbackRate.value = rate;
    src.connect(musicGain);
    const off = d > 0 ? pos : duration - pos;
    src.start(ctx.currentTime, Math.max(0, Math.min(duration - 0.01, off)));
    dir = d;
    srcPos = pos;
    srcRate = rate;
  };
  return {
    ctx,
    duration,
    // Her karede: konum (sn), hız katsayısı (1 = doğru devir; eksi geri), iğne plakta mı.
    update(pos, vel, needle, dt) {
      const sp = Math.abs(vel);
      const t = ctx.currentTime;
      noiseGain.gain.setTargetAtTime(needle ? Math.min(1, sp) * 0.9 : 0, t, 0.03);
      ns.playbackRate.setTargetAtTime(Math.max(0.05, sp), t, 0.03);
      if (!needle || sp < 0.03 || pos >= duration - 0.05 || pos <= 0) {
        if (src) {
          musicGain.gain.setTargetAtTime(0, t, 0.02);
          stop();
        }
        return;
      }
      const d = vel > 0 ? 1 : -1;
      // kaynağın kendi tahmini konumu
      srcPos += srcRate * dt * dir;
      if (!src || d !== dir || Math.abs(srcPos - pos) > 0.09) {
        musicGain.gain.cancelScheduledValues(t);
        musicGain.gain.setValueAtTime(0, t);
        musicGain.gain.linearRampToValueAtTime(1, t + 0.015);
        start(pos, d, sp);
      } else {
        src.playbackRate.setTargetAtTime(sp, t, 0.015);
        srcRate = sp;
      }
    },
    // İğne düşüşü ya da kalkışı: kısa, boğuk bir "tok".
    thump(strength = 1) {
      const n = Math.round(0.12 * SR);
      const b = ctx.createBuffer(1, n, SR);
      const ch = b.getChannelData(0);
      for (let i = 0; i < n; i++) ch[i] = (Math.sin(i * 0.035) * 0.8 + (Math.random() * 2 - 1) * 0.4) * Math.exp(-i / 500) * strength;
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.connect(hp);
      s.start();
    },
    // Kurma kolu: zemberek tıkırtısı.
    ratchet() {
      const n = Math.round(0.03 * SR);
      const b = ctx.createBuffer(1, n, SR);
      const ch = b.getChannelData(0);
      for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / 60) * 0.5;
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.connect(master);
      s.start();
    },
  };
}
