// Karplus–Strong telli çalgı sentezi (Jaffe–Smith genişletmesiyle).
//
// Tel bir gecikme hattıdır: içine bir periyotluk gürültü (tezenenin vuruşu) konur, her turda bir kayıp
// süzgecinden ve kesirli gecikme için bir tüm-geçiren süzgeçten geçip başa döner. Yüksek harmonikler
// her turda daha çok söner; ses tel gibi parlak başlar, yumuşayarak biter.
//
//   gecikme = N (tamsayı) + s (kayıp süzgecinin gecikmesi) + d (tüm-geçirenin kesirli gecikmesi) = sr / f
//
// Tezenenin teli vurduğu yer (köprüden uzaklık / tel boyu = β) bazı harmonikleri susturur: uyarım
// e[n] − e[n − βN] tarağından geçirilir. Köprüye yakın vuruş ince ve parlak, ortaya doğru yuvarlak.

/** Küçük, tohumlu bir sözde rastgele üreteç (her çalış aynı tınıyı versin diye değil, testler için). */
export function tohumlu(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296 * 2 - 1;
  };
}

/**
 * Tek bir telin sesini üretir.
 * @param {number} f temel frekans (Hz)
 * @param {number} sr örnekleme hızı
 * @param {object} o
 *   sure    saniye
 *   t60     sesin 60 dB sönme süresi (s), temel frekansta
 *   parlak  0..1: kayıp süzgecinin parlaklığı (1 = hemen hiç kayıp yok)
 *   tezene  0..0.5: vuruş yeri (köprüden uzaklık / tel boyu)
 *   guc     0..1: vuruş gücü (yumuşak vuruş daha karanlık uyarım)
 *   rnd     rastgele üreteç (−1..1)
 * @returns {Float32Array}
 */
export function tel(f, sr, o = {}) {
  const sure = o.sure ?? 3;
  const t60 = o.t60 ?? 3;
  const parlak = Math.min(1, Math.max(0, o.parlak ?? 0.6));
  const beta = Math.min(0.5, Math.max(0.02, o.tezene ?? 0.13));
  const guc = Math.min(1, Math.max(0.05, o.guc ?? 0.8));
  const rnd = o.rnd ?? Math.random;

  const n = Math.max(1, Math.round(sure * sr));
  const out = new Float32Array(n);
  const P = sr / f;
  // kayıp süzgeci: y = (1 − s)·x[n] + s·x[n−1], düşük frekanslarda gecikmesi s örnek
  const s = 0.5 - 0.47 * parlak;
  const D = P - s;
  const N = Math.max(2, Math.floor(D - 0.1));
  const d = D - N; // 0.1 ≤ d < 1.1: tüm-geçiren burada kararlı ve düzgün
  const C = (1 - d) / (1 + d);
  // tur başına kazanç: t60 saniyede 60 dB (1000 kat) sönme
  const g = 10 ** (-3 / (t60 * f));

  // uyarım: gürültü → vuruş gücüne göre tek kutuplu alçak geçiren → tezene tarağı → DC'siz
  const e = new Float32Array(N);
  const a = 0.15 + 0.85 * guc; // 1 = süzgeçsiz
  let lp = 0;
  for (let i = 0; i < N; i++) {
    lp += a * (rnd() - lp);
    e[i] = lp;
  }
  const M = Math.max(1, Math.round(beta * N));
  const buf = new Float32Array(N);
  let ort = 0;
  for (let i = 0; i < N; i++) {
    buf[i] = e[i] - (i >= M ? e[i - M] : 0);
    ort += buf[i];
  }
  ort /= N;
  let tepe = 1e-9;
  for (let i = 0; i < N; i++) {
    buf[i] -= ort;
    tepe = Math.max(tepe, Math.abs(buf[i]));
  }
  const olcek = guc / tepe;
  for (let i = 0; i < N; i++) buf[i] *= olcek;

  let idx = 0;
  let onceki = 0;
  let apX = 0;
  let apY = 0;
  for (let i = 0; i < n; i++) {
    const x = buf[idx];
    out[i] = x;
    const l = (1 - s) * x + s * onceki;
    onceki = x;
    const y = C * l + apX - C * apY;
    apX = l;
    apY = y;
    buf[idx] = y * g;
    idx = idx + 1 === N ? 0 : idx + 1;
  }
  return out;
}

/**
 * Bir tel çiftinin (bağlamada her tel iki ya da üç teldir) sesi: hafif akort farkı koro etkisi verir,
 * bam teli bir oktav pes çalar. Sonuna kısa bir sönüm eklenir ki tıklama olmasın.
 */
export function cift(f, sr, o = {}, tur = 'es') {
  const rnd = o.rnd ?? Math.random;
  const sapma = 2 ** (1.6 / 1200);
  const a = tel(f * sapma, sr, { ...o, rnd });
  const b = tur === 'bam'
    ? tel(f / 2, sr, { ...o, rnd, t60: (o.t60 ?? 3) * 1.25, guc: (o.guc ?? 0.8) * 0.9 })
    : tel(f / sapma, sr, { ...o, rnd, tezene: (o.tezene ?? 0.13) * 1.07 });
  const out = new Float32Array(a.length);
  const kb = tur === 'bam' ? 0.75 : 0.5;
  for (let i = 0; i < a.length; i++) out[i] = 0.5 * a[i] + kb * b[i];
  const son = Math.min(out.length, Math.round(0.03 * sr));
  for (let i = 0; i < son; i++) out[out.length - 1 - i] *= i / son;
  return out;
}

/** Sinyalin temel frekansını öz-ilinti ile kestirir (testler için). */
export function temelFrekans(x, sr, enAz = 50, enCok = 1200) {
  const lo = Math.floor(sr / enCok);
  const hi = Math.ceil(sr / enAz);
  const w = Math.min(x.length - hi, 8192);
  let enIyi = lo;
  let enIyiR = -Infinity;
  const r = new Float64Array(hi + 2);
  for (let L = lo; L <= hi + 1; L++) {
    let t = 0;
    for (let i = 0; i < w; i++) t += x[i] * x[i + L];
    r[L] = t;
  }
  // ilk büyük tepe (en büyüğün %90'ını geçen ilk yerel tepe): oktav hatasından kaçınır
  let max = -Infinity;
  for (let L = lo; L <= hi; L++) max = Math.max(max, r[L]);
  for (let L = lo + 1; L <= hi; L++) {
    if (r[L] > r[L - 1] && r[L] >= r[L + 1] && r[L] > 0.9 * max) { enIyi = L; enIyiR = r[L]; break; }
  }
  if (enIyiR === -Infinity) return NaN;
  // parabolik ara değer
  const a = r[enIyi - 1];
  const b = r[enIyi];
  const c = r[enIyi + 1];
  const k = (a - c) / (2 * (a - 2 * b + c));
  return sr / (enIyi + (Number.isFinite(k) ? k : 0));
}
