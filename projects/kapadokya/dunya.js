// Kapadokya Balonları: arazi. Tüf platosu, suyun oyduğu vadiler, yamaçlarda peri bacaları (DOM'suz).
// Koordinatlar metre: x doğu, y kuzey; yükseklik deniz seviyesinden.

export const TABAN = 1050;          // vadi tabanı (Göreme çevresi ~1000–1100 m)
export const BACA_HUCRE = 24;       // peri bacası ızgarası, m
const S = 7;                        // arazi tohumu: yer hep aynı, rüzgâr her gün değişir

export const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Tamsayı karması → [0, 1). */
export function karma(ix, iy, s) {
  let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263) ^ Math.imul(s | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Değer gürültüsü, [0, 1]. */
export function gurultu(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = karma(ix, iy, s), b = karma(ix + 1, iy, s), c = karma(ix, iy + 1, s), d = karma(ix + 1, iy + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(x, y, s, oktav = 4) {
  let t = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < oktav; i++) { t += a * gurultu(x * f, y * f, s + i * 17); n += a; a *= 0.5; f *= 2.03; }
  return t / n;
}

/**
 * Vadi ölçüsü: 0 plato, 1 vadi ekseni. Ana vadiler bir gürültünün eş-yükselti çizgisidir (|n − ½| küçük),
 * yan kollar daha ince ölçekte aynı yolla oyulur ve yalnız ana vadiye yakın yerde açılır.
 */
export function vadi(x, y) {
  const wx = x + 700 * (fbm(x / 3200, y / 3200, S + 3, 3) - 0.5);
  const wy = y + 700 * (fbm(x / 3200 + 9.1, y / 3200, S + 4, 3) - 0.5);
  const n1 = Math.abs(fbm(wx / 2600, wy / 2600, S, 4) - 0.5);
  const n2 = Math.abs(fbm(wx / 760 + 3.3, wy / 760, S + 1, 3) - 0.5);
  const v1 = 1 - sstep(0, 0.075, n1);
  const v2 = (1 - sstep(0, 0.05, n2)) * (1 - sstep(0.07, 0.2, n1));
  return Math.max(v1, v2 * 0.8);
}

/** Yükseklik ve vadi ölçüsü. Yamaçta tüf katmanları basamak basamak aşınır. */
export function arazi(x, y) {
  const v = vadi(x, y);
  const plato = TABAN + 95 + 120 * (fbm(x / 6500, y / 6500, S + 5, 3) - 0.5) + 24 * (fbm(x / 640, y / 640, S + 6, 3) - 0.5);
  const derin = (80 + 45 * fbm(x / 1500, y / 1500, S + 7, 2)) * Math.pow(v, 0.75);
  let h = plato - derin;
  const q = h / 7, f = q - Math.floor(q);
  const basamak = (Math.floor(q) + sstep(0.3, 0.7, f)) * 7;
  h += (basamak - h) * 0.65 * Math.min(1, v * (1 - v) * 4);
  return { h, v };
}

export const yukseklik = (x, y) => arazi(x, y).h;

/** Yokuş aşağı birim yön (soğuk hava akıntısı için) ve eğim. */
export function egim(x, y, e = 30) {
  const gx = (yukseklik(x + e, y) - yukseklik(x - e, y)) / (2 * e);
  const gy = (yukseklik(x, y + e) - yukseklik(x, y - e)) / (2 * e);
  const l = Math.hypot(gx, gy) || 1;
  return { dx: -gx / l, dy: -gy / l, m: Math.hypot(gx, gy) };
}

// ── Renk ──
const TUF = [[0.90, 0.84, 0.72], [0.86, 0.70, 0.62], [0.82, 0.68, 0.48], [0.93, 0.90, 0.83]];
const karis = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Tüf bandı rengi: yükseklikle değişen katmanlar; Güvercinlik/Kızılçukur gibi pembe kuşaklar. */
export function tufRengi(x, y, h) {
  const b = h / 13 + 0.6 * fbm(x / 420, y / 420, S + 12, 2);
  const i = Math.floor(b), f = sstep(0.55, 0.9, b - i);
  let c = karis(TUF[((i % 4) + 4) % 4], TUF[(((i + 1) % 4) + 4) % 4], f);
  const pembe = sstep(0.56, 0.68, fbm(x / 3800, y / 3800, S + 11, 2));
  c = karis(c, [c[0] * 0.98, c[1] * 0.74, c[2] * 0.72], pembe * 0.8);
  return c;
}

/** Yüzey rengi: dik yerde tüf, düz platoda tarla ve bozkır, vadi tabanında bahçe. */
export function yuzeyRengi(x, y, h, v, ny) {
  const dik = sstep(0.93, 0.78, ny);
  let c = tufRengi(x, y, h);
  // Plato: döndürülmüş tarla parselleri
  const a = 0.5, ca = Math.cos(a), sa = Math.sin(a);
  const px = (x * ca - y * sa) / 140, py = (x * sa + y * ca) / 90;
  const k = karma(Math.floor(px), Math.floor(py), S + 20);
  const tarlalar = [[0.66, 0.57, 0.40], [0.74, 0.64, 0.42], [0.50, 0.52, 0.32], [0.58, 0.47, 0.36], [0.69, 0.62, 0.48]];
  let duz = tarlalar[Math.floor(k * tarlalar.length)];
  const bozkir = sstep(0.5, 0.7, fbm(x / 900, y / 900, S + 21, 2));
  duz = karis(duz, [0.68, 0.61, 0.46], bozkir);
  const sinir = Math.min(px - Math.floor(px), py - Math.floor(py));
  if (sinir < 0.04) duz = karis(duz, [0.55, 0.50, 0.38], 0.5);
  c = karis(duz, c, Math.max(dik, sstep(0.25, 0.5, v)));
  // Vadi tabanı: kayısı, üzüm, kavak
  const bahce = sstep(0.82, 0.96, v) * (1 - dik) * (0.55 + 0.45 * fbm(x / 60, y / 60, S + 22, 2));
  c = karis(c, [0.33, 0.42, 0.22], bahce);
  return c;
}

// ── Peri bacaları ──
const bacaBellek = new Map();

/** Izgara hücresindeki peri bacası ya da null. Taban arazinin 2 m içine gömülür. */
export function baca(ix, iy) {
  const anahtar = ix * 100003 + iy;
  if (bacaBellek.has(anahtar)) return bacaBellek.get(anahtar);
  if (bacaBellek.size > 300000) bacaBellek.clear();
  let sonuc = null;
  const x = (ix + 0.15 + 0.7 * karma(ix, iy, 102)) * BACA_HUCRE;
  const y = (iy + 0.15 + 0.7 * karma(ix, iy, 103)) * BACA_HUCRE;
  const r0 = karma(ix, iy, 101);
  if (r0 < 0.5) {
    const { h, v } = arazi(x, y);
    const yogun = sstep(0.22, 0.55, v) * (1 - 0.65 * sstep(0.88, 1, v)) * (0.3 + 0.7 * fbm(x / 1300, y / 1300, S + 9, 2));
    if (r0 < yogun * 0.5) {
      const k = karma(ix, iy, 104), k2 = karma(ix, iy, 105);
      const boy = 8 + 30 * k * k;
      sonuc = {
        x, y, taban: h - 2, boy,
        r: (2.2 + 4 * k2) * (0.6 + boy / 50),
        sapka: karma(ix, iy, 106) < 0.62 ? 0.55 + 0.4 * karma(ix, iy, 107) : 0,
        ton: karma(ix, iy, 108),
      };
    }
  }
  bacaBellek.set(anahtar, sonuc);
  return sonuc;
}

/** Bir dairenin içindeki bacalar. */
export function bacalar(cx, cy, yaricap, enCok = 4000) {
  const out = [];
  const a = Math.floor((cx - yaricap) / BACA_HUCRE), b = Math.floor((cx + yaricap) / BACA_HUCRE);
  const c = Math.floor((cy - yaricap) / BACA_HUCRE), d = Math.floor((cy + yaricap) / BACA_HUCRE);
  const r2 = yaricap * yaricap;
  for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) {
    const p = baca(i, j);
    if (p && (p.x - cx) ** 2 + (p.y - cy) ** 2 < r2) out.push(p);
  }
  if (out.length > enCok) { out.sort((p, q) => ((p.x - cx) ** 2 + (p.y - cy) ** 2) - ((q.x - cx) ** 2 + (q.y - cy) ** 2)); out.length = enCok; }
  return out;
}

/** Sepet (x, y, z yükseklikte, yarıçap rs) bir bacaya çarpıyorsa itme vektörü. */
export function bacaCarpma(x, y, z, rs = 2.6) {
  const i0 = Math.floor(x / BACA_HUCRE), j0 = Math.floor(y / BACA_HUCRE);
  let px = 0, py = 0, deg = false;
  for (let j = j0 - 2; j <= j0 + 2; j++) for (let i = i0 - 2; i <= i0 + 2; i++) {
    const p = baca(i, j);
    if (!p) continue;
    const tepe = p.taban + p.boy + (p.sapka ? p.r * p.sapka * 0.8 : 0);
    if (z > tepe || z < p.taban) continue;
    const t = (z - p.taban) / p.boy;
    const r = (p.sapka && t > 1 ? p.r * p.sapka : p.r * (1 - 0.7 * Math.min(1, t))) + rs;
    const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy);
    if (d < r) { const k = (r - d) / (d || 1); px += dx * k; py += dy * k; deg = true; }
  }
  return deg ? { px, py } : null;
}

/** Kalkış için düz, açık bir tarla (başlangıca yakın). */
export function kalkisYeri(x0 = 0, y0 = 0) {
  let en = null;
  for (let r = 0; r < 2400 && !en; r += 120) {
    for (let a = 0; a < 12; a++) {
      const x = x0 + r * Math.cos(a * 0.5236), y = y0 + r * Math.sin(a * 0.5236);
      const { v } = arazi(x, y);
      if (v < 0.05 && egim(x, y, 40).m < 0.04 && !bacaCarpma(x, y, yukseklik(x, y) + 1, 30)) { en = { x, y }; break; }
    }
  }
  return en || { x: x0, y: y0 };
}
