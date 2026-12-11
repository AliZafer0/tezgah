// Bakır tepsinin titreşim kipleri, çekiç darbesi ve modal sentez. DOM'suz; Node'da da çalışır.
//
// Tepsi birim diskte (u, v ∈ [-1, 1]) düşünülür. Her kip bir frekans oranı ve bir biçim taşır:
//   düz tepsi (sini, oval): serbest kenarlı ince levha, ψ = J_m(λ·r) · cos(mθ) ya da sin(mθ)
//   derin kap (lenger):     çan gibi titreşen ağız, ψ = r^1.6 · cos(mθ) ya da sin(mθ)
// m > 0 olan her kip bir çifttir (cos ve sin yönelimi). Kusursuz yuvarlak bir tepside ikisi aynı
// frekanstadır. Çekiç izleri simetriyi bozar: iz, kipin o noktadaki genliğinin karesi oranında
// frekansı yükseltir (yerel sertleşme). Çiftin iki üyesi izden farklı etkilenir, frekansları ayrılır
// ve kulak iki yakın sesin girişimini "vuruş" (dalgalanma) olarak duyar. Dövüldükçe tepsinin sesi
// değişir: her tepsi kendi izleriyle kendi sesini bulur.

// ---------- Bessel ----------
/** Birinci tür Bessel işlevi J_m(x), seri açılımı (x ≤ 12 için yeterince doğru). */
export function besselJ(m, x) {
  let term = 1;
  for (let i = 1; i <= m; i++) term *= x / 2 / i; // (x/2)^m / m!
  let sum = term;
  const q = -(x * x) / 4;
  for (let k = 1; k < 60; k++) {
    term *= q / (k * (k + m));
    sum += term;
    if (Math.abs(term) < 1e-12 * Math.abs(sum)) break;
  }
  return sum;
}

// ---------- Biçimler ----------
// Serbest kenarlı dairesel levhanın kip oranları (Leissa, ν ≈ 0,3) ve radyal dalga sayıları λ.
// λ, J_m'nin türevinin sıfırlarından: kenarda eğim sıfır (serbest kenara yakın bir yaklaşım).
const PLATE = [
  { m: 2, n: 0, ratio: 1.0, lam: 3.054 },
  { m: 0, n: 1, ratio: 1.73, lam: 3.832 },
  { m: 3, n: 0, ratio: 2.33, lam: 4.201 },
  { m: 1, n: 1, ratio: 3.91, lam: 5.331 },
  { m: 4, n: 0, ratio: 4.11, lam: 5.318 },
  { m: 5, n: 0, ratio: 6.3, lam: 6.416 },
  { m: 2, n: 1, ratio: 6.71, lam: 6.706 },
  { m: 0, n: 2, ratio: 7.34, lam: 7.016 },
  { m: 6, n: 0, ratio: 8.95, lam: 7.501 },
  { m: 3, n: 1, ratio: 10.0, lam: 8.015 },
  { m: 7, n: 0, ratio: 12.0, lam: 8.578 },
  { m: 1, n: 2, ratio: 12.4, lam: 8.536 },
  { m: 4, n: 1, ratio: 13.5, lam: 9.282 },
];

/** Halka/çan kipleri (Rayleigh): f_m ∝ m(m²−1)/√(m²+1), m = 2'ye göre. Şarkı söyleyen kâselerin oranları. */
const bowlRatio = (m) => (m * (m * m - 1)) / Math.sqrt(m * m + 1) / ((2 * 3) / Math.sqrt(5));
const BOWL = [2, 3, 4, 5, 6, 7, 8].map((m) => ({ m, n: 0, ratio: bowlRatio(m), lam: 0 }));

export const SHAPES = {
  sini: { ad: 'Sini', aciklama: 'yassı yuvarlak tepsi', f0: 174, t60: 3.4, kind: 'plate', aspect: 1, modes: PLATE },
  lenger: { ad: 'Lenger', aciklama: 'derin bakır kap', f0: 212, t60: 7.5, kind: 'bowl', aspect: 1, modes: BOWL },
  oval: { ad: 'Oval tepsi', aciklama: 'uzunlamasına tepsi', f0: 205, t60: 2.8, kind: 'plate', aspect: 0.7, modes: PLATE },
};

export const TOOLS = {
  tokmak: { ad: 'Tokmak', aciklama: 'ahşap tokmak: yumuşak, iz bırakmaz', fc: 900, contact: 0.0022, dent: 0, click: 0.05 },
  cekic: { ad: 'Çekiç', aciklama: 'yuvarlak başlı bakırcı çekici: düzeltme izi', fc: 3200, contact: 0.0006, dent: 1, click: 0.22 },
  murc: { ad: 'Murç', aciklama: 'sivri uçlu murç: parlak, küçük derin iz', fc: 7500, contact: 0.00025, dent: 0.55, click: 0.35 },
};

/**
 * Biçimin kip listesi: m > 0 kipler cos ve sin üyeli çiftlere açılır.
 * Oval tepside çiftin üyeleri baştan ayrıktır (uzun eksen boyunca daha pes).
 */
export function modeList(shapeKey) {
  const shape = SHAPES[shapeKey];
  const out = [];
  for (const md of shape.modes) {
    const split = shape.aspect < 1 && md.m > 0 ? (1 - shape.aspect) * 0.09 * Math.min(md.m, 4) : 0;
    if (md.m === 0) out.push({ ...md, p: 'c', pair: -1, base: md.ratio });
    else {
      const i = out.length;
      out.push({ ...md, p: 'c', pair: i + 1, base: md.ratio * (1 - split) });
      out.push({ ...md, p: 's', pair: i, base: md.ratio * (1 + split) });
    }
  }
  return out;
}

/** Tepsi kenarının içinde mi? (u, v) birim diske göre; ovalde v ekseni basıktır. */
export function inside(shapeKey, u, v) {
  const a = SHAPES[shapeKey].aspect;
  return u * u + (v / a) * (v / a) <= 1;
}

/** Kipin (u, v) noktasındaki biçim değeri, yaklaşık [-1, 1]. */
export function modeShape(shapeKey, mode, u, v) {
  const shape = SHAPES[shapeKey];
  const y = v / shape.aspect;
  const r = Math.min(1, Math.hypot(u, y));
  const th = Math.atan2(y, u);
  const ang = mode.m === 0 ? 1 : mode.p === 'c' ? Math.cos(mode.m * th) : Math.sin(mode.m * th);
  // Kâsenin dibi de az da olsa titreşir; asıl çınlayan ağızdır.
  if (shape.kind === 'bowl') return (0.1 + 0.9 * Math.pow(r, 1.6)) * ang;
  return (besselJ(mode.m, mode.lam * r) / radialMax(mode)) * ang;
}

const maxCache = new Map();
function radialMax(mode) {
  const key = `${mode.m}:${mode.lam}`;
  if (!maxCache.has(key)) {
    let mx = 0;
    for (let i = 0; i <= 200; i++) mx = Math.max(mx, Math.abs(besselJ(mode.m, (mode.lam * i) / 200)));
    maxCache.set(key, mx || 1);
  }
  return maxCache.get(key);
}

// ---------- Tepsi durumu ----------
/** Küçük, tohumlu rastgele sayı üreteci (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Sertleşmenin üst sınırı: bir kipin frekansı izlerle en çok bu oranda yükselir. */
export const MAX_SHIFT = 0.1;
/** Tek bir tam boy izin, kip biçimi 1 olan noktada yaptığı ham kayma. */
const DENT_SHIFT = 0.0011;

export function createTray(shapeKey, seed = 1) {
  const modes = modeList(shapeKey);
  const rand = rng(seed);
  // Dökümden kalan küçük kusurlar: çiftler baştan binde birkaç ayrıktır (mükemmel tepsi yoktur).
  const flaw = modes.map(() => (rand() - 0.5) * 0.003);
  return { shape: shapeKey, seed, modes, flaw, acc: new Float64Array(modes.length), dents: [], strikes: 0 };
}

/** Kipin şu anki frekansı (Hz). */
export function modeFreq(tray, k) {
  const md = tray.modes[k];
  const shift = MAX_SHIFT * (1 - Math.exp(-tray.acc[k] / MAX_SHIFT));
  return SHAPES[tray.shape].f0 * md.base * (1 + tray.flaw[k] + shift);
}

/** Bütün kiplerin ortalama sertleşmesi, 0–1. */
export function hardness(tray) {
  let s = 0;
  for (let k = 0; k < tray.acc.length; k++) s += 1 - Math.exp(-tray.acc[k] / MAX_SHIFT);
  return s / tray.acc.length;
}

/**
 * Çekiç darbesi. İz bırakan aletlerde tepsiyi değiştirir; her durumda sentez için kip listesini döner.
 * @param {number} strength 0–1
 * @returns {{ freqs: number[], amps: number[], decays: number[], tool: object }}
 */
export function strike(tray, u, v, toolKey, strength = 0.8) {
  const shape = SHAPES[tray.shape];
  const tool = TOOLS[toolKey];
  const freqs = [];
  const amps = [];
  const decays = [];
  for (let k = 0; k < tray.modes.length; k++) {
    const f = modeFreq(tray, k);
    const psi = modeShape(tray.shape, tray.modes[k], u, v);
    // Çekicin değme süresi yüksek kipleri süzer: kısa değme (sert alet) parlak, uzun değme (tokmak) yumuşak.
    const contact = 1 / (1 + (f / tool.fc) ** 2);
    const amp = strength * psi * contact * tray.modes[k].ratio ** -0.35;
    freqs.push(f);
    amps.push(amp);
    // Yüksek kipler daha çabuk söner; T60'ı 6,91'e bölmek üstel sönüm süresini verir.
    decays.push((shape.t60 * tray.modes[k].ratio ** -0.55) / 6.91);
  }
  if (tool.dent > 0) {
    tray.strikes++;
    tray.dents.push({ u, v, size: tool.dent * (0.75 + 0.5 * strength), tool: toolKey });
    for (let k = 0; k < tray.modes.length; k++) {
      const psi = modeShape(tray.shape, tray.modes[k], u, v);
      tray.acc[k] += DENT_SHIFT * tool.dent * (0.6 + 0.6 * strength) * psi * psi;
    }
  }
  return { freqs, amps, decays, tool };
}

/**
 * Çiftler arası vuruşlar: { k, hz, amp } listesi, genliğe göre azalan.
 * @param {number[]} [amps] son darbenin genlikleri (yoksa hepsi eşit sayılır)
 */
export function beats(tray, amps) {
  const out = [];
  for (let k = 0; k < tray.modes.length; k++) {
    const md = tray.modes[k];
    if (md.p !== 'c' || md.pair < 0) continue;
    const hz = Math.abs(modeFreq(tray, md.pair) - modeFreq(tray, k));
    const amp = amps ? Math.min(Math.abs(amps[k]), Math.abs(amps[md.pair])) : 1;
    out.push({ k, m: md.m, hz, amp });
  }
  return out.sort((a, b) => b.amp - a.amp);
}

// ---------- Sentez ----------
/**
 * Darbenin sesini üretir: sönümlü sinüslerin toplamı ve kısa bir vuruş tıkırtısı.
 * Her kip, ikinci derece özyinelemeli bir salınıcıdır (y[n] = 2r·cos ω·y[n−1] − r²·y[n−2]).
 * @returns {Float32Array}
 */
export function render(hit, sampleRate, seconds = 4) {
  const n = Math.round(sampleRate * seconds);
  const out = new Float32Array(n);
  let total = 0;
  for (let k = 0; k < hit.freqs.length; k++) {
    const f = hit.freqs[k];
    const a = hit.amps[k];
    if (Math.abs(a) < 1e-4 || f >= sampleRate * 0.45) continue;
    total += Math.abs(a);
    const w = (2 * Math.PI * f) / sampleRate;
    const r = Math.exp(-1 / (hit.decays[k] * sampleRate));
    const c = 2 * r * Math.cos(w);
    const d = -r * r;
    let y2 = 0;
    let y1 = a * r * Math.sin(w);
    out[1] += y1;
    const len = Math.min(n, Math.ceil(hit.decays[k] * sampleRate * 9)); // ~ -78 dB'de dur
    for (let i = 2; i < len; i++) {
      const y = c * y1 + d * y2;
      out[i] += y;
      y2 = y1;
      y1 = y;
    }
  }
  // Vuruş tıkırtısı: aletin sertliğine göre süzülmüş kısa gürültü.
  const tool = hit.tool;
  const clickLen = Math.round(sampleRate * 0.012);
  const alpha = 1 - Math.exp((-2 * Math.PI * tool.fc) / sampleRate);
  const rand = rng(hit.freqs.length * 7919 + Math.round(total * 1e4));
  let lp = 0;
  const clickAmp = tool.click * Math.max(0.3, Math.min(1, total));
  for (let i = 0; i < clickLen && i < n; i++) {
    lp += alpha * (rand() * 2 - 1 - lp);
    out[i] += clickAmp * lp * Math.exp(-i / (sampleRate * 0.0025));
  }
  // Değme süresi kadar yumuşak başlangıç (tokmakta tıkırtı yerine "tok" bir giriş).
  const rise = Math.max(1, Math.round(sampleRate * tool.contact));
  for (let i = 0; i < rise && i < n; i++) out[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / rise);
  // Seviye: birçok kip birlikte çınlasa da kırpılmasın.
  const norm = 0.32 / Math.max(0.35, Math.sqrt(total));
  for (let i = 0; i < n; i++) out[i] *= norm;
  return out;
}

// ---------- Nota adı ----------
const NOTES = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
/** 440 Hz La'ya göre en yakın nota ve sent sapması: "Fa3 +12¢". */
export function noteName(f) {
  const midi = 69 + 12 * Math.log2(f / 440);
  const near = Math.round(midi);
  const cents = Math.round((midi - near) * 100);
  return `${NOTES[((near % 12) + 12) % 12]}${Math.floor(near / 12) - 1} ${cents >= 0 ? '+' : '−'}${Math.abs(cents)}¢`;
}
