// Taş yüzeyi ve oyma: yükseklik alanı → eğik ışıkla gölgeleme. DOM'a dokunmaz.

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

/** Her hücrenin, `hedef(i)` doğru olan en yakın hücreye Öklid uzaklığı. */
export function mesafe(w, h, hedef) {
  const n = Math.max(w, h);
  const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const g = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = hedef(i) ? 0 : SONSUZ;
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

/** xorshift32: belirlenimli rastgele sayı üreteci, [0, 1). */
export function rastgele(tohum) {
  let s = tohum >>> 0 || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/** Değer gürültüsü, −1…1, düzgün aradeğerleme. */
export function gurultu(w, h, tohum, hucre) {
  const gw = Math.ceil(w / hucre) + 2, gh = Math.ceil(h / hucre) + 2;
  const k = new Float32Array(gw * gh);
  const r = rastgele(tohum);
  for (let i = 0; i < k.length; i++) k[i] = r() * 2 - 1;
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

/** Katmanlı gürültü: hücre her katta yarıya, genlik `kazanc` ile çarpılarak iner. */
export function fbm(w, h, tohum, hucre, kat = 4, kazanc = 0.5) {
  const out = new Float32Array(w * h);
  let a = 1, top = 0;
  for (let k = 0; k < kat; k++) {
    const g = gurultu(w, h, tohum + k * 7919, Math.max(1.5, hucre / 2 ** k));
    for (let i = 0; i < out.length; i++) out[i] += g[i] * a;
    top += a;
    a *= kazanc;
  }
  for (let i = 0; i < out.length; i++) out[i] /= top;
  return out;
}

/** Ayrılabilir 3×3 kutu bulanıklığı (yerinde). */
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

/**
 * Taş türleri. renk: ana renk (0..1), damar: ikinci renk, benek: [olasılık, renk] listesi,
 * puruz: yüzey pürüzü (piksel), parlak: cilalı yüzey parlaklığı.
 */
export const TASLAR = {
  granit: { ad: 'Granit', renk: [0.58, 0.55, 0.53], damar: [0.46, 0.43, 0.42], benek: [[0.05, [0.16, 0.15, 0.16]], [0.035, [0.82, 0.78, 0.74]], [0.02, [0.66, 0.5, 0.46]]], puruz: 0.55, parlak: 0.12 },
  kirec: { ad: 'Kireçtaşı', renk: [0.8, 0.73, 0.6], damar: [0.68, 0.6, 0.47], benek: [[0.012, [0.56, 0.49, 0.38]]], puruz: 0.75, parlak: 0.03 },
  bazalt: { ad: 'Bazalt', renk: [0.27, 0.27, 0.28], damar: [0.2, 0.2, 0.22], benek: [[0.02, [0.38, 0.37, 0.36]]], puruz: 0.4, parlak: 0.2 },
};

/**
 * Taşın yüzeyi: albedo (RGB) ve yükseklik pürüzü. Belirlenimli (tohum).
 * @returns {{ albedo: Float32Array, yuk: Float32Array }}
 */
export function yuzey(w, h, tur, tohum = 17) {
  const t = TASLAR[tur] ?? TASLAR.granit;
  const leke = fbm(w, h, tohum, Math.max(24, w / 6), 4, 0.55);
  const ince = gurultu(w, h, tohum + 3, 2.2);
  const r = rastgele(tohum + 11);
  const albedo = new Float32Array(w * h * 3);
  const yuk = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const m = Math.min(1, Math.max(0, 0.5 + leke[i] * 0.9));
    let c0 = t.renk[0] + (t.damar[0] - t.renk[0]) * m;
    let c1 = t.renk[1] + (t.damar[1] - t.renk[1]) * m;
    let c2 = t.renk[2] + (t.damar[2] - t.renk[2]) * m;
    const u = r();
    let birikim = 0;
    for (const [p, c] of t.benek) {
      birikim += p;
      if (u < birikim) { c0 = c[0]; c1 = c[1]; c2 = c[2]; break; }
    }
    const k = 1 + ince[i] * 0.05;
    albedo[i * 3] = c0 * k; albedo[i * 3 + 1] = c1 * k; albedo[i * 3 + 2] = c2 * k;
    yuk[i] = (leke[i] * 2.2 + ince[i] * 0.35) * t.puruz;
  }
  return { albedo, yuk };
}

/**
 * Oyma: yazı maskesinden (1 = harf) V kesitli oluk. Oluğun derinliği harf kenarından uzaklıkla
 * artar, `D` piksel içerde en dibe ulaşır. Aşınma kenarları gürültüyle kemirir ve dibi yumuşatır.
 * Taş maskesinin (1 = taş) kenarı da pahlanır.
 * @returns {{ yuk: Float32Array, oluk: Float32Array }} yükseklik ve 0..1 oluk derinliği (ortam kapatması için)
 */
export function kazi(yazi, tasMaske, yuzeyYuk, w, h, { D, derinlik, asinma, pah, tohum = 5 }) {
  // aşınma: kenarı gürültüyle bozulmuş maske
  let m = yazi;
  if (asinma > 0) {
    const g = gurultu(w, h, tohum, Math.max(2, D * 0.9));
    m = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) m[i] = yazi[i] + g[i] * 0.35 * asinma > 0.5 ? 1 : 0;
  }
  const ic = mesafe(w, h, (i) => m[i] < 0.5); // harfin içindeki noktanın kenara uzaklığı
  const oluk = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (m[i] < 0.5) continue;
    const t = Math.min(1, ic[i] / D);
    oluk[i] = t * (2 - t) * 0.85 + 0.15; // kenarda keskin bir basamak, sonra V
  }
  bulaniklastir(oluk, w, h, 1 + Math.round(asinma * 3));
  const kenar = mesafe(w, h, (i) => !tasMaske[i]);
  const yuk = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const p = Math.min(1, kenar[i] / pah);
    const pahY = -(1 - p) * (1 - p) * pah * 0.9;
    yuk[i] = yuzeyYuk[i] * (1 + asinma * 0.6) - oluk[i] * derinlik + pahY;
  }
  return { yuk, oluk };
}

/**
 * Eğik ışıkla gölgeleme: Lambert, hafif parlaklık, oluk dibinde ortam kapatması ve
 * yükseklik alanında ışığa doğru yürüyerek bulunan gölge (taşın kendi gölgesi).
 * @param {Uint8ClampedArray} px RGBA hedef
 * @param {{az: number, el: number, parlak: number}} isik az, el radyan
 */
export function golgele(px, yuk, oluk, albedo, tasMaske, w, h, isik) {
  const ce = Math.cos(isik.el);
  const L = [Math.cos(isik.az) * ce, Math.sin(isik.az) * ce, Math.sin(isik.el)];
  let hx = L[0], hy = L[1], hz = L[2] + 1;
  const hl = Math.hypot(hx, hy, hz); hx /= hl; hy /= hl; hz /= hl;
  // gölge yürüyüşü: ışığın yerdeki izdüşümü boyunca, her adımda ışık ışını yükselir
  const yer = Math.hypot(L[0], L[1]) || 1;
  const dx = L[0] / yer, dy = L[1] / yer;
  const egim = Math.tan(isik.el);
  const ADIM = 10;
  for (let y = 0; y < h; y++) {
    const yu = y > 0 ? -w : 0, ya = y < h - 1 ? w : 0;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const o = i * 4;
      if (!tasMaske[i]) { px[o + 3] = 0; continue; }
      const gx = (yuk[i + (x < w - 1 ? 1 : 0)] - yuk[i - (x > 0 ? 1 : 0)]) * 0.5;
      const gy = (yuk[i + ya] - yuk[i + yu]) * 0.5;
      const nl = Math.hypot(gx, gy, 1);
      const nx = -gx / nl, ny = -gy / nl, nz = 1 / nl;
      let dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
      if (dif > 0) {
        const h0 = yuk[i];
        for (let s = 1; s <= ADIM; s++) {
          const qx = Math.round(x + dx * s * 1.4), qy = Math.round(y + dy * s * 1.4);
          if (qx < 0 || qy < 0 || qx >= w || qy >= h) break;
          if (yuk[qy * w + qx] > h0 + egim * s * 1.4 + 0.15) { dif *= 0.35; break; }
        }
      }
      const nh = Math.max(0, nx * hx + ny * hy + nz * hz);
      const n2 = nh * nh, n4 = n2 * n2, n8 = n4 * n4, n16 = n8 * n8;
      const sp = n16 * isik.parlak * (1 - oluk[i]);
      const ao = 1 - 0.38 * oluk[i];
      const k = (0.22 + 0.95 * dif) * ao;
      const a = i * 3;
      px[o] = 255 * Math.min(1, albedo[a] * k + sp);
      px[o + 1] = 255 * Math.min(1, albedo[a + 1] * k + sp);
      px[o + 2] = 255 * Math.min(1, albedo[a + 2] * k + sp * 0.95);
      px[o + 3] = 255;
    }
  }
}
