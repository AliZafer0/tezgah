// Dolgu ve kabartma: dikişlere uzaklık → yükseklik → ışıkla gölgeleme. DOM'a dokunmaz.

const SONSUZ = 1e20;

/** Felzenszwalb–Huttenlocher tek boyutlu karesel uzaklık dönüşümü. */
function dt1(f, n, d, v, z) {
  let k = 0;
  v[0] = 0; z[0] = -SONSUZ; z[1] = SONSUZ;
  for (let q = 1; q < n; q++) {
    let s;
    for (;;) {
      const p = v[k];
      s = (f[q] + q * q - (f[p] + p * p)) / (2 * q - 2 * p);
      if (s <= z[k]) k--; else break;
    }
    k++; v[k] = q; z[k] = s; z[k + 1] = SONSUZ;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const p = v[k];
    d[q] = (q - p) * (q - p) + f[p];
  }
}

/** Her hücrenin en yakın dikiş hücresine Öklid uzaklığı (maske 1 = dikiş). */
export function mesafe(maske, w, h) {
  const n = Math.max(w, h);
  const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const g = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = maske[i] ? 0 : SONSUZ;
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = g[y * w + x];
    dt1(f, h, d, v, z);
    for (let y = 0; y < h; y++) g[y * w + x] = d[y];
  }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const o = y * w;
    for (let x = 0; x < w; x++) f[x] = g[o + x];
    dt1(f, w, d, v, z);
    for (let x = 0; x < w; x++) out[o + x] = Math.sqrt(d[x]);
  }
  return out;
}

/** Değer gürültüsü (belirlenimli), kumaş kırışığı için. */
export function gurultu(w, h, tohum = 7, hucre = 9) {
  const gw = Math.ceil(w / hucre) + 2, gh = Math.ceil(h / hucre) + 2;
  const k = new Float32Array(gw * gh);
  let s = tohum >>> 0 || 1;
  for (let i = 0; i < k.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; k[i] = ((s >>> 0) / 4294967296) * 2 - 1; }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const gy = y / hucre, y0 = gy | 0, ty = gy - y0, sy = ty * ty * (3 - 2 * ty);
    for (let x = 0; x < w; x++) {
      const gx = x / hucre, x0 = gx | 0, tx = gx - x0, sx = tx * tx * (3 - 2 * tx);
      const a = k[y0 * gw + x0], b = k[y0 * gw + x0 + 1], c = k[(y0 + 1) * gw + x0], e = k[(y0 + 1) * gw + x0 + 1];
      out[y * w + x] = (a + (b - a) * sx) * (1 - sy) + (c + (e - c) * sx) * sy;
    }
  }
  return out;
}

/**
 * Yastık profili: dikişte 0, R uzaklıkta R yüksekliğe parabolle çıkar, sonra düzleşir.
 * Dar şeritlerde en büyük uzaklık küçük kaldığı için dolgu da az kabarır; dikişe yakın kumaş büzülür.
 */
export function kabart(uzak, R, kirisik, out = new Float32Array(uzak.length)) {
  for (let i = 0; i < uzak.length; i++) {
    const t = Math.min(uzak[i], R) / R;
    const tepe = R * (1 - (1 - t) * (1 - t));
    const buzgu = kirisik ? kirisik[i] * R * 0.035 * (1 - t) * t * 4 : 0;
    out[i] = tepe + buzgu;
  }
  return out;
}

/** Atlas dokusu: ince çözgü-atkı çizgileri, belirlenimli. 0.9 … 1.05 arası çarpan. */
export function doku(w, h) {
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = Math.sin(x * 1.9) * 0.5 + 0.5, a = Math.sin(y * 1.9 + (x % 7) * 0.3) * 0.5 + 0.5;
      out[y * w + x] = 0.93 + 0.08 * (0.6 * c + 0.4 * a) + ((x * 7 + y * 13) % 5) * 0.004;
    }
  }
  return out;
}

/**
 * Yükseklik alanını ışıkla boyar. Saten parlaklığı Blinn–Phong; dikiş dipleri ortam
 * kapatmasıyla koyulaşır.
 * @param {Uint8ClampedArray} px RGBA hedef
 * @param {Float32Array} yuk yükseklik
 * @param {number[]} renk kumaş rengi [r,g,b] 0..1
 * @param {{az:number, el:number, R:number, parlak:number}} isik
 */
export function golgele(px, yuk, dokuC, w, h, renk, isik) {
  const ce = Math.cos(isik.el);
  const L = [Math.cos(isik.az) * ce, Math.sin(isik.az) * ce, Math.sin(isik.el)];
  let hx = L[0], hy = L[1], hz = L[2] + 1;
  const hl = Math.hypot(hx, hy, hz); hx /= hl; hy /= hl; hz /= hl;
  const R = isik.R, parlak = isik.parlak;
  for (let y = 0; y < h; y++) {
    const yu = y > 0 ? -w : 0, ya = y < h - 1 ? w : 0;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const gx = (yuk[i + (x < w - 1 ? 1 : 0)] - yuk[i - (x > 0 ? 1 : 0)]) * 0.5;
      const gy = (yuk[i + ya] - yuk[i + yu]) * 0.5;
      const nl = Math.hypot(gx, gy, 1);
      const nx = -gx / nl, ny = -gy / nl, nz = 1 / nl;
      const dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
      const nh = Math.max(0, nx * hx + ny * hy + nz * hz);
      const n2 = nh * nh, n4 = n2 * n2, n8 = n4 * n4, n16 = n8 * n8, n32 = n16 * n16;
      const sp = n32 * parlak;
      const ao = 0.64 + 0.36 * Math.min(1, Math.max(0, yuk[i]) / (R * 0.55 + 1e-6));
      const k = (0.3 + 0.82 * dif) * ao * dokuC[i];
      const o = i * 4;
      px[o] = 255 * Math.min(1, renk[0] * k + sp);
      px[o + 1] = 255 * Math.min(1, renk[1] * k + sp * 0.92);
      px[o + 2] = 255 * Math.min(1, renk[2] * k + sp * 0.8);
      px[o + 3] = 255;
    }
  }
}

/** Ayrılabilir 3×3 kutu bulanıklığı (yerinde): ızgaraya oturmuş dikiş kenarlarını yumuşatır. */
export function bulaniklastir(a, w, h, tur = 1) {
  const b = new Float32Array(a.length);
  for (let t = 0; t < tur; t++) {
    for (let y = 0; y < h; y++) {
      const o = y * w;
      for (let x = 0; x < w; x++) b[o + x] = (a[o + Math.max(0, x - 1)] + a[o + x] + a[o + Math.min(w - 1, x + 1)]) / 3;
    }
    for (let y = 0; y < h; y++) {
      const u = Math.max(0, y - 1) * w, d = Math.min(h - 1, y + 1) * w, o = y * w;
      for (let x = 0; x < w; x++) a[o + x] = (b[u + x] + b[o + x] + b[d + x]) / 3;
    }
  }
  return a;
}
