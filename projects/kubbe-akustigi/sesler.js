// Kuru (yankısız) kaynak sesleri: hepsi burada sentezlenir, kayıt yok. Her işlev tek kanallı Float32Array döner.
import { biquad, suz, rastgele } from './akustik.js';

function olcekle(x, tepe = 0.9) {
  let m = 0;
  for (const v of x) m = Math.max(m, Math.abs(v));
  const k = m > 0 ? tepe / m : 0;
  for (let i = 0; i < x.length; i++) x[i] *= k;
  return x;
}

/** El çırpma: 10 ms içinde üç kısa patlama, 1–2 kHz'de süzülmüş gürültü, hızlı sönüm. */
export function alkis(fs, tohum = 3) {
  const r = rastgele(tohum);
  const n = Math.round(0.18 * fs);
  const x = new Float32Array(n);
  for (const [t0, g] of [[0, 0.6], [0.004, 1], [0.009, 0.7]]) {
    const i0 = Math.round(t0 * fs);
    for (let i = i0; i < n; i++) {
      const t = (i - i0) / fs;
      x[i] += g * (r() * 2 - 1) * Math.exp(-t / (t0 === 0.004 ? 0.03 : 0.006));
    }
  }
  return olcekle(suz(suz(x, biquad('bp', 1400, 0.9, fs)), biquad('hp', 400, 0.7, fs)));
}

/** Tık: kısa, geniş bantlı bir darbe (oda yanıtını en açık duyuran ses). */
export function tik(fs) {
  const n = Math.round(0.05 * fs);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = Math.exp(-i / (0.0004 * fs)) * (i % 2 ? -1 : 1) * 0.5 + (i === 0 ? 1 : 0);
  return olcekle(suz(x, biquad('hp', 300, 0.7, fs)));
}

/** Darbuka: düm (pesleşen alçak ton) ve tek (tiz, kısa) vuruşlar. */
export function darbuka(fs, tohum = 5) {
  const r = rastgele(tohum);
  const vurus = [[0, 'd'], [0.36, 't'], [0.54, 't'], [0.9, 'd'], [1.26, 't'], [1.44, 'k'], [1.62, 't']];
  const n = Math.round(2.2 * fs);
  const x = new Float32Array(n);
  for (const [t0, tur] of vurus) {
    const i0 = Math.round(t0 * fs);
    let faz = 0;
    for (let i = i0; i < Math.min(n, i0 + 0.5 * fs); i++) {
      const t = (i - i0) / fs;
      if (tur === 'd') {
        const f = 70 + 60 * Math.exp(-t / 0.03);
        faz += (2 * Math.PI * f) / fs;
        x[i] += Math.sin(faz) * Math.exp(-t / 0.18) + 0.15 * (r() * 2 - 1) * Math.exp(-t / 0.01);
      } else {
        const g = tur === 'k' ? 0.5 : 0.8;
        x[i] += g * ((r() * 2 - 1) * 0.6 * Math.exp(-t / 0.012) + Math.sin(2 * Math.PI * 820 * t) * Math.exp(-t / 0.05) * 0.5);
      }
    }
  }
  return olcekle(x);
}

/** Ezgi: ney benzeri üflemeli bir ses; kısa bir perde dizisi, titreşim ve nefes gürültüsü. */
export function ezgi(fs, tohum = 9) {
  const r = rastgele(tohum);
  // [başlangıç (s), süre (s), frekans (Hz)]
  const notalar = [[0, 0.7, 293.7], [0.7, 0.45, 330], [1.15, 0.45, 349.2], [1.6, 0.9, 392], [2.5, 0.4, 349.2], [2.9, 0.4, 330], [3.3, 1.3, 293.7]];
  const n = Math.round(4.8 * fs);
  const x = new Float32Array(n);
  const nefes = new Float32Array(n);
  for (let i = 0; i < n; i++) nefes[i] = r() * 2 - 1;
  const ns = suz(nefes, biquad('bp', 1800, 0.8, fs));
  let faz = 0;
  for (const [t0, d, f] of notalar) {
    const i0 = Math.round(t0 * fs);
    const i1 = Math.min(n, Math.round((t0 + d) * fs));
    for (let i = i0; i < i1; i++) {
      const t = (i - i0) / fs;
      const zarf = Math.min(1, t / 0.06) * Math.min(1, (i1 - i) / fs / 0.08);
      const ff = f * (1 + 0.006 * Math.sin(2 * Math.PI * 5.2 * t) * Math.min(1, t / 0.3));
      faz += (2 * Math.PI * ff) / fs;
      x[i] += zarf * (Math.sin(faz) + 0.25 * Math.sin(2 * faz) + 0.08 * Math.sin(3 * faz) + 0.35 * ns[i]);
    }
  }
  return olcekle(x);
}

/**
 * İnsan sesi: "Huuu… aaa" diye uzatılan bir ses. Gırtlak darbe dizisi (Rosenberg) üç biçimlendiriciden
 * (formant) geçer; ünlü u'dan a'ya kayar.
 */
export function insan(fs) {
  const n = Math.round(2.6 * fs);
  const g = new Float32Array(n);
  let faz = 0;
  for (let i = 0; i < n; i++) {
    const t = i / fs;
    const f0 = 138 * (1 + 0.012 * Math.sin(2 * Math.PI * 5.5 * t)) * (1 - 0.04 * t / 2.6);
    faz += f0 / fs;
    const p = faz % 1;
    // Rosenberg darbesi: %40 açılma, %16 kapanma
    g[i] = p < 0.4 ? 0.5 * (1 - Math.cos((Math.PI * p) / 0.4)) : p < 0.56 ? Math.cos((Math.PI * (p - 0.4)) / 0.32) : 0;
  }
  // türev (dudak yayılımı)
  for (let i = n - 1; i > 0; i--) g[i] -= g[i - 1];
  const u = [300, 870, 2240];
  const a = [730, 1090, 2440];
  const y = new Float32Array(n);
  const blok = Math.round(0.01 * fs);
  const durum = [0, 1, 2].map(() => [0, 0, 0, 0]);
  for (let i0 = 0; i0 < n; i0 += blok) {
    const t = i0 / fs;
    const k = Math.min(1, Math.max(0, (t - 0.9) / 0.5)); // u → a
    for (let f = 0; f < 3; f++) {
      const fr = u[f] + (a[f] - u[f]) * k;
      const [b0, , b2, a1, a2] = biquad('bp', fr, fr / [80, 90, 120][f], fs);
      const s = durum[f];
      for (let i = i0; i < Math.min(n, i0 + blok); i++) {
        const v = b0 * g[i] + b2 * s[1] - a1 * s[2] - a2 * s[3];
        s[1] = s[0];
        s[0] = g[i];
        s[3] = s[2];
        s[2] = v;
        y[i] += v * [1, 0.6, 0.25][f];
      }
    }
  }
  for (let i = 0; i < n; i++) {
    const t = i / fs;
    y[i] *= Math.min(1, t / 0.12) * Math.min(1, (2.6 - t) / 0.3);
  }
  return olcekle(y);
}

export const SESLER = {
  alkis: { ad: 'El çırp', yap: alkis },
  tik: { ad: 'Tık', yap: tik },
  insan: { ad: 'Ses: "Huuu… aaa"', yap: insan },
  ezgi: { ad: 'Ezgi', yap: ezgi },
  darbuka: { ad: 'Darbuka', yap: darbuka },
};
