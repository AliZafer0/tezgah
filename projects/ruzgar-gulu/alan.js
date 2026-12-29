// Rüzgâr Gülü: izdüşüm, kara maskesi ve rüzgâr alanı (DOM'a dokunmaz).
//
// Alan basit bir modeldir, hava tahmini değildir: seçilen yönde düzgün bir akış, karada sürtünmeyle
// yavaşlar; kıyıya dik çarpan bileşeni kıyı boyunca sapar (boğazlarda ve körfezlerde kanal etkisi);
// üstüne zamanla değişen, kaynaksız (diverjansı sıfır) bir girdap alanı eklenir.

export const DERECE = Math.PI / 180;

/**
 * Eşdikdörtgen izdüşüm (enlem 39°'de boylam sıkıştırılır). Ekran oranına göre `sinir` içinden,
 * `cekirdek`i her zaman gösterecek bir pencere seçer.
 */
export function izdusum(w, h, sinir, cekirdek) {
  const kos = Math.cos(39 * DERECE);
  const cw = (cekirdek.dog - cekirdek.bat) * kos;
  const ch = cekirdek.kuzey - cekirdek.guney;
  // piksel / derece (enlem); pencere en geniş sınırdan büyük olamaz (yakınlaşır, kenarlar kesilir)
  const k = Math.max(Math.min(w / cw, h / ch), h / (sinir.kuzey - sinir.guney), w / ((sinir.dog - sinir.bat) * kos));
  const genis = w / k / kos;
  const yuksek = h / k;
  const ortaX = (cekirdek.bat + cekirdek.dog) / 2;
  const ortaY = (cekirdek.guney + cekirdek.kuzey) / 2;
  let bat = ortaX - genis / 2;
  let kuzey = ortaY + yuksek / 2;
  // Pencere en geniş sınırı aşmasın (aşarsa ortala)
  bat = Math.min(Math.max(bat, sinir.bat), Math.max(sinir.bat, sinir.dog - genis));
  kuzey = Math.max(Math.min(kuzey, sinir.kuzey), Math.min(sinir.kuzey, sinir.guney + yuksek));
  return {
    k,
    ekran: (lon, lat) => [(lon - bat) * kos * k, (kuzey - lat) * k],
    cografi: (x, y) => [bat + x / (kos * k), kuzey - y / k],
  };
}

/**
 * Kara maskesi ızgarası: 0 deniz, 1 kara, kıyıda yumuşak geçiş; gradyanı (kıyıya dik yön) ile.
 * `ham`: w×h Uint8Array/Float32Array (0/1 ya da 0–255).
 */
export function maske(ham, w, h, hucre, yaricap = 3) {
  const m = new Float32Array(w * h);
  const olcek = ham instanceof Uint8ClampedArray || ham instanceof Uint8Array ? 1 / 255 : 1;
  for (let i = 0; i < m.length; i++) m[i] = ham[i] * olcek;
  // iki geçişli kutu bulanıklığı, iki kez (yaklaşık Gauss)
  const t = new Float32Array(w * h);
  const kutu = (kaynak, hedef, yatay) => {
    const n = yatay ? w : h;
    const sayi = yatay ? h : w;
    for (let s = 0; s < sayi; s++) {
      let top = 0;
      const at = (i) => (yatay ? s * w + Math.min(n - 1, Math.max(0, i)) : Math.min(n - 1, Math.max(0, i)) * w + s);
      for (let i = -yaricap; i <= yaricap; i++) top += kaynak[at(i)];
      for (let i = 0; i < n; i++) {
        hedef[yatay ? s * w + i : i * w + s] = top / (2 * yaricap + 1);
        top += kaynak[at(i + yaricap + 1)] - kaynak[at(i - yaricap)];
      }
    }
  };
  for (let g = 0; g < 2; g++) {
    kutu(m, t, true);
    kutu(t, m, false);
  }
  const gx = new Float32Array(w * h);
  const gy = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      gx[i] = (m[y * w + Math.min(w - 1, x + 1)] - m[y * w + Math.max(0, x - 1)]) / (2 * hucre);
      gy[i] = (m[Math.min(h - 1, y + 1) * w + x] - m[Math.max(0, y - 1) * w + x]) / (2 * hucre);
    }
  }
  /** (x, y) piksel → [kara, gx, gy] çift doğrusal örnek */
  const ornek = (x, y, out) => {
    const fx = Math.min(w - 1.001, Math.max(0, x / hucre - 0.5));
    const fy = Math.min(h - 1.001, Math.max(0, y / hucre - 0.5));
    const x0 = fx | 0;
    const y0 = fy | 0;
    const ax = fx - x0;
    const ay = fy - y0;
    const i = y0 * w + x0;
    const b00 = (1 - ax) * (1 - ay);
    const b10 = ax * (1 - ay);
    const b01 = (1 - ax) * ay;
    const b11 = ax * ay;
    out[0] = m[i] * b00 + m[i + 1] * b10 + m[i + w] * b01 + m[i + w + 1] * b11;
    out[1] = gx[i] * b00 + gx[i + 1] * b10 + gx[i + w] * b01 + gx[i + w + 1] * b11;
    out[2] = gy[i] * b00 + gy[i + 1] * b10 + gy[i + w] * b01 + gy[i + w + 1] * b11;
    return out;
  };
  let gmax = 1e-9;
  for (let i = 0; i < gx.length; i++) gmax = Math.max(gmax, Math.hypot(gx[i], gy[i]));
  return { m, gx, gy, w, h, hucre, ornek, gmax };
}

/** Tohumlu rastgele sayı üreteci (mulberry32). */
export function rastgele(tohum = 1) {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Girdap: ψ = Σ a·sin(kx·x + ky·y + ω·t + φ) akım fonksiyonunun rotasyoneli (∂ψ/∂y, −∂ψ/∂x).
 * Kaynaksızdır: parçacıklar bir yerde toplanmaz, bir yerde seyrelmez.
 */
export function girdap(tohum = 7, olcek = 1) {
  const r = rastgele(tohum);
  const dalgalar = [];
  for (let i = 0; i < 6; i++) {
    const boy = (90 + r() * 260) * olcek; // dalga boyu (piksel)
    const a = r() * Math.PI * 2;
    const k = (Math.PI * 2) / boy;
    dalgalar.push({ kx: Math.cos(a) * k, ky: Math.sin(a) * k, w: 0.15 + r() * 0.35, f: r() * Math.PI * 2, g: 1 / (k * 6) });
  }
  return (x, y, t, out) => {
    let u = 0;
    let v = 0;
    for (const d of dalgalar) {
      const c = Math.cos(d.kx * x + d.ky * y + d.w * t + d.f) * d.g;
      u += c * d.ky;
      v -= c * d.kx;
    }
    out[0] = u;
    out[1] = v;
    return out;
  };
}

/**
 * Rüzgâr alanı. `yon`: rüzgârın GELDİĞİ yön (derece); akış ters yöne gider. `hiz`: px/sn.
 * @returns {(x: number, y: number, t: number, out: Float64Array|number[]) => number[]} [vx, vy, kara]
 */
export function alan({ yon, hiz, maske: mk, girdap: gd, sapma = 0.5, surtunme = 0.5, calkanti = 0.4 }) {
  // ekranda y aşağı: kuzeyden gelen rüzgâr (yon 0) aşağı (+y) akar
  const ux = -Math.sin(yon * DERECE);
  const uy = Math.cos(yon * DERECE);
  const m = [0, 0, 0];
  const g = [0, 0];
  return (x, y, t, out) => {
    mk.ornek(x, y, m);
    const kara = m[0];
    const f = 1 - surtunme * kara;
    let vx = ux * hiz * f;
    let vy = uy * hiz * f;
    // Kıyıya doğru (karanın arttığı yöne) giden bileşen kıyı boyunca döndürülür; hız korunur.
    // Boğazlarda ve körfezlerde akış kıyıya koşut hâle gelir (kanal etkisi).
    const gn = Math.hypot(m[1], m[2]);
    if (gn > 1e-9) {
      const nx = m[1] / gn;
      const ny = m[2] / gn;
      const vn = vx * nx + vy * ny;
      if (vn > 0 && kara < 0.6) {
        // yalnız deniz tarafında ve kıyıya yaklaştıkça artan sapma; karada akış kendi yönüne döner
        const s = sapma * Math.min(1, gn / (mk.gmax * 0.6)) * (1 - kara / 0.6);
        let vt = -vx * ny + vy * nx;
        const vn2 = vn * (1 - s);
        const ek = vn * vn - vn2 * vn2;
        vt = (vt >= 0 ? 1 : -1) * Math.sqrt(vt * vt + ek);
        vx = vn2 * nx - vt * ny;
        vy = vn2 * ny + vt * nx;
      }
    }
    if (gd) {
      gd(x, y, t, g);
      const a = calkanti * hiz * (0.6 + 0.8 * kara);
      vx += g[0] * a;
      vy += g[1] * a;
    }
    out[0] = vx;
    out[1] = vy;
    out[2] = kara;
    return out;
  };
}

/** Beaufort derecesi → ekranda hız (px/sn), haritanın ölçeğine göre. */
export function ekranHizi(bofor, k) {
  // 1 derece enlem ≈ 111 km; görünürlük için zaman ~4000 kat hızlandırılmış
  const kmsa = [0.5, 3, 8, 15, 24, 33, 44, 55, 68, 81, 95, 110, 125][bofor] ?? 30;
  return Math.max(6, (kmsa / 111) * k * (4000 / 3600) * 3.2);
}

/** Parçacık kümesi: konum, yaş, ömür. Rüzgârın geldiği kenardan değil her yerden doğar (alan sürekli). */
export function parcaciklar(n, w, h, tohum = 3) {
  const r = rastgele(tohum);
  const p = { n, x: new Float32Array(n), y: new Float32Array(n), yas: new Float32Array(n), omur: new Float32Array(n), r };
  for (let i = 0; i < n; i++) dogur(p, i, w, h, true);
  return p;
}

export function dogur(p, i, w, h, ilk = false) {
  p.x[i] = p.r() * w;
  p.y[i] = p.r() * h;
  p.omur[i] = 1.5 + p.r() * 3.5;
  p.yas[i] = ilk ? p.r() * p.omur[i] : 0;
}

/**
 * Parçacıkları dt kadar ilerletir; her biri için eski ve yeni konumu `ciz(x0, y0, x1, y1, hiz, kara)` ile verir.
 * Ömrü dolan ya da pencereden çıkan yeniden doğar (çizgi çizilmez).
 */
export function ilerle(p, f, t, dt, w, h, ciz) {
  const v = [0, 0, 0];
  for (let i = 0; i < p.n; i++) {
    const x0 = p.x[i];
    const y0 = p.y[i];
    f(x0, y0, t, v);
    // orta nokta yöntemi: kıvrımlarda daha düzgün
    const mx = x0 + v[0] * dt * 0.5;
    const my = y0 + v[1] * dt * 0.5;
    f(mx, my, t, v);
    const x1 = x0 + v[0] * dt;
    const y1 = y0 + v[1] * dt;
    p.yas[i] += dt;
    if (p.yas[i] > p.omur[i] || x1 < -2 || y1 < -2 || x1 > w + 2 || y1 > h + 2) {
      dogur(p, i, w, h);
      continue;
    }
    p.x[i] = x1;
    p.y[i] = y1;
    if (ciz) ciz(x0, y0, x1, y1, Math.hypot(v[0], v[1]), v[2], p.yas[i] / p.omur[i]);
  }
}
