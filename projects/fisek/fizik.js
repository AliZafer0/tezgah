// Fişek fiziği: kabuğun yükselişi, yıldızların saçılması ve sesin gecikmesi.
// Birimler SI: metre, saniye, kilogram. y yukarı pozitif, yer y = 0.

export const G = 9.81; // m/s²
export const SES_HIZI = 343; // m/s, 20 °C kuru hava
const HAVA = 1.2; // kg/m³
const CD_KURE = 0.47;

// Kalibre (inç) → kabuğun çapı, kütlesi, patlama yüksekliği ve yıldız küresinin yarıçapı.
// Piroteknikçilerin kaba kuralı: inç başına ~33 m yükselme, ~30 m çap.
export const KALIBRELER = Object.freeze({
  3: Object.freeze({ cap: 0.075, kutle: 0.2, yukseklik: 100, yaricap: 45 }),
  4: Object.freeze({ cap: 0.1, kutle: 0.45, yukseklik: 130, yaricap: 60 }),
  6: Object.freeze({ cap: 0.15, kutle: 1.4, yukseklik: 200, yaricap: 90 }),
  8: Object.freeze({ cap: 0.2, kutle: 3.2, yukseklik: 260, yaricap: 120 }),
});

// Karesel sürükleme katsayısı k = ½·ρ·Cd·A / m  (ivme = −k·|v|·v), birimi 1/m.
export function surukleme(cap, kutle, cd = CD_KURE) {
  return (0.5 * HAVA * cd * Math.PI * (cap / 2) ** 2) / kutle;
}

// Bir parçacığı dt kadar ilerletir: yerçekimi + karesel hava direnci (yarı örtük Euler).
export function adim(p, k, dt, g = G) {
  const d = k * Math.hypot(p.vx, p.vy);
  p.vx -= d * p.vx * dt;
  p.vy -= (g + d * p.vy) * dt;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
}

// v0 ile dik atılan kabuk: tepe yüksekliği ve oraya varış süresi.
export function tepe(v0, k, dt = 1 / 480) {
  const p = { x: 0, y: 0, vx: 0, vy: v0 };
  let t = 0;
  while (p.vy > 0 && t < 60) {
    adim(p, k, dt);
    t += dt;
  }
  return { h: p.y, t };
}

// İstenen tepe yüksekliği için gereken çıkış hızı (ikiye bölme). Sürüklemesiz durumda √(2gH).
export function cikisHizi(H, k) {
  let a = Math.sqrt(2 * G * H) * 0.99;
  let b = a * 4;
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (tepe(m, k, 1 / 240).h < H) a = m;
    else b = m;
  }
  const v0 = (a + b) / 2;
  return { v0, t: tepe(v0, k).t };
}

// Yalnız karesel sürüklemeyle (yerçekimsiz) T saniyede R yol alan yıldızın ilk hızı:
// x(t) = ln(1 + k·v0·t) / k  ⇒  v0 = (e^{kR} − 1) / (k·T).
export function patlamaHizi(R, k, T) {
  return k > 0 ? Math.expm1(k * R) / (k * T) : R / T;
}

// Gözlemci yerde, fişek düzleminden D metre uzakta; olay (dx, h) noktasında.
export function uzaklik(dx, h, D) {
  return Math.hypot(dx, h, D);
}
export function sesGecikmesi(dx, h, D) {
  return uzaklik(dx, h, D) / SES_HIZI;
}
// Uzaklıkla ses: küresel yayılma (1/r) ve havanın tizleri yutması (kaba üstel kesim).
export function sesDuzeyi(r) {
  return Math.min(1, 250 / Math.max(r, 1));
}
export function sesKesim(r) {
  return 180 + 5200 * Math.exp(-r / 900);
}

// Birim kürede düzgün dağılmış yön (Archimedes: z düzgün, açı düzgün).
export function kureYonu(rng) {
  const z = 2 * rng() - 1;
  const a = 2 * Math.PI * rng();
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(a), r * Math.sin(a), z];
}

// Rastgele eğik bir düzlemde çember: n yön, gözlemciye elips olarak görünür.
export function halkaYonleri(n, rng) {
  const [nx, ny, nz] = kureYonu(rng);
  // normal'e dik iki birim vektör
  const t = Math.abs(nx) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  let u = [ny * t[2] - nz * t[1], nz * t[0] - nx * t[2], nx * t[1] - ny * t[0]];
  const ul = Math.hypot(...u);
  u = u.map((c) => c / ul);
  const w = [ny * u[2] - nz * u[1], nz * u[0] - nx * u[2], nx * u[1] - ny * u[0]];
  const ac = rng() * Math.PI * 2;
  const yonler = [];
  for (let i = 0; i < n; i++) {
    const a = ac + (i / n) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    yonler.push([c * u[0] + s * w[0], c * u[1] + s * w[1], c * u[2] + s * w[2]]);
  }
  return yonler;
}

export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
