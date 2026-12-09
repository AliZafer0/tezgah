// Çay Ocağı fiziği: bardak profili, katmanlı sıvı sütunu, renk (Beer–Lambert), şeker, soğuma, demlenme.
// Birimler: santimetre, mililitre, saniye, °C. DOM'a dokunmaz.

export const sinirla = (v, a, b) => (v < a ? a : v > b ? b : v);
export const yumusak = (t) => t * t * (3 - 2 * t);

// ── İnce belli bardak ──
// İç profil: u = 0 iç taban, u = 1 ağız. Değerler iç yarıçap (cm). Alttaki şişkinlik, belde daralma, ağızda açılma.
export const BARDAK = { yukseklik: 8.4, taban: 0.95, cidar: 0.15, dudakPayi: 0.9 };
const PROFIL = [[0, 1.55], [0.07, 2.02], [0.19, 2.24], [0.33, 2.08], [0.5, 1.72], [0.66, 1.84], [0.84, 2.2], [1, 2.55]];

export function yaricap(u) {
  u = sinirla(u, 0, 1);
  let i = 0;
  while (i < PROFIL.length - 2 && u > PROFIL[i + 1][0]) i++;
  const p0 = PROFIL[Math.max(0, i - 1)], p1 = PROFIL[i], p2 = PROFIL[i + 1], p3 = PROFIL[Math.min(PROFIL.length - 1, i + 2)];
  const t = (u - p1[0]) / (p2[0] - p1[0]);
  // Catmull–Rom; komşu aralık boyları farklı olduğundan teğetler aralık oranıyla ölçeklenir
  const h = p2[0] - p1[0];
  const m1 = ((p2[1] - p0[1]) / Math.max(1e-6, p2[0] - p0[0])) * h;
  const m2 = ((p3[1] - p1[1]) / Math.max(1e-6, p3[0] - p1[0])) * h;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
}

// ── Renk: çayın ışığı soğurması ──
// Geçirgenlik T = exp(−k · c · d). c: tam demin oranı (0–1), d: ışığın sıvıda aldığı yol (cm).
// Mavi en çok, kırmızı en az soğrulur; ince yerde kehribar, kalın yerde kızıl görünür.
export const SONUM = [0.17, 0.84, 1.8];
const SONUM_LIMON = [0.14, 0.56, 1.45];  // asit teaflavinleri açar: daha sarı, daha açık

export function sonum(limon) {
  const l = sinirla(limon, 0, 1);
  return [0, 1, 2].map((i) => SONUM[i] + (SONUM_LIMON[i] - SONUM[i]) * l);
}

// Renk adı: belde (d ≈ 3,5 cm) görünen koyuluk
export function renkAdi(cOrt) {
  if (cOrt < 0.04) return 'Sıcak su';
  if (cOrt < 0.13) return 'Su gibi';
  if (cOrt < 0.25) return 'Açık';
  if (cOrt < 0.42) return 'Tavşan kanı';
  if (cOrt < 0.6) return 'Koyu';
  return 'Zehir gibi';
}

// ── Sıvı sütunu ──
// Bardak yükseklik boyunca N dilime bölünür; her dilimin hacmi o yükseklikteki yarıçaptan gelir.
// Dilimler kendi çay derişimini (c) ve çözünmüş şekerini (s) taşır: yavaş dökülen demlik katman katman kalır,
// sert dökülen su dibe kadar dalıp karıştırır, kaşık hepsini eşitler.
export const N = 96;

export class Sutun {
  constructor() {
    this.dh = BARDAK.yukseklik / N;
    this.hacim = new Float64Array(N);
    this.alt = new Float64Array(N + 1);
    for (let i = 0; i < N; i++) {
      const r = yaricap((i + 0.5) / N);
      this.hacim[i] = Math.PI * r * r * this.dh;
      this.alt[i + 1] = this.alt[i] + this.hacim[i];
    }
    this.kapasite = this.alt[N];
    this.c = new Float64Array(N);
    this.s = new Float64Array(N);
    this.bos();
  }

  bos() {
    this.V = 0; this.T = 22; this.limon = 0; this.bayat = 0; this.seker = 0;
    this.c.fill(0); this.s.fill(0);
    this.omega = 0;        // kaşığın döndürdüğü girdabın açısal hızı (rad/s)
    this.kabarcik = 0;     // sıvıdaki hava oranı (sesin hızını düşürür)
  }

  // Dolu hacmin yüksekliği (cm, iç tabandan)
  seviye(V = this.V) {
    if (V <= 0) return 0;
    if (V >= this.kapasite) return BARDAK.yukseklik;
    let lo = 0, hi = N;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.alt[m] <= V) lo = m; else hi = m; }
    return (lo + (V - this.alt[lo]) / this.hacim[lo]) * this.dh;
  }

  dudakHacmi() {
    const h = BARDAK.yukseklik - BARDAK.dudakPayi;
    const i = Math.floor(h / this.dh);
    return this.alt[i] + (h / this.dh - i) * this.hacim[i];
  }

  // Bir dilimin içindeki sıvı hacmi
  dolu(i) { return sinirla(this.V - this.alt[i], 0, this.hacim[i]); }

  // Üstten hacim ekle. Taşan miktarı döndürür.
  ekle(dV, cIc, sicaklik) {
    if (dV <= 0) return 0;
    const yer = this.kapasite - this.V;
    const tas = Math.max(0, dV - yer);
    dV -= tas;
    const V0 = this.V;
    let kalan = dV;
    while (kalan > 1e-9 && this.V < this.kapasite - 1e-9) {
      const i = Math.min(N - 1, Math.floor(this.seviye() / this.dh + 1e-9));
      const f = this.dolu(i);
      const a = Math.min(this.hacim[i] - f, kalan);
      if (a <= 1e-12) { this.V = this.alt[i + 1]; continue; }
      this.c[i] = (this.c[i] * f + cIc * a) / (f + a);
      this.s[i] = (this.s[i] * f) / (f + a);
      this.V += a; kalan -= a;
    }
    if (this.V > 0) this.T = (this.T * V0 + sicaklik * dV) / this.V;
    return tas;
  }

  // Üstten hacim al (yudum). Alınanın ortalama derişimini döndürür.
  al(dV) {
    dV = Math.min(dV, this.V);
    let kalan = dV;
    while (kalan > 1e-9 && this.V > 1e-9) {
      const i = Math.min(N - 1, Math.floor((this.seviye() - 1e-9) / this.dh));
      const f = this.dolu(i);
      const a = Math.min(f, kalan);
      this.V -= a; kalan -= a;
      if (f - a < 1e-9) { this.c[i] = 0; this.s[i] = 0; }
    }
    if (this.V < 0.05) this.bos();
    return dV;
  }

  // [a, b] dilimlerini hacim ağırlıklı ortalamaya doğru çek (kütle korunur)
  karistir(a, b, oran, dizi = this.c) {
    let top = 0, w = 0;
    for (let i = a; i <= b; i++) { const v = this.dolu(i); top += dizi[i] * v; w += v; }
    if (w <= 0) return;
    const m = top / w;
    for (let i = a; i <= b; i++) dizi[i] += (m - dizi[i]) * oran;
  }

  ustDilim() { return Math.min(N - 1, Math.max(0, Math.ceil(this.seviye() / this.dh) - 1)); }

  // Ortalama derişim (görünen renk için)
  ortalama(dizi = this.c) {
    let top = 0, w = 0;
    const u = this.ustDilim();
    for (let i = 0; i <= u; i++) { const v = this.dolu(i); top += dizi[i] * v; w += v; }
    return w > 0 ? top / w : 0;
  }

  // Bir zaman adımı: akışın dalması, yayınım, şekerin çökmesi, girdap, soğuma
  adim(dt, akis) {
    if (this.V <= 0) { this.omega *= Math.exp(-dt * 1.2); return; }
    const u = this.ustDilim();
    const h = this.seviye();

    // Akış: debi ve düşüş yüksekliğiyle orantılı derinliğe dalar, oraya kadar karıştırır
    if (akis && akis.debi > 0) {
      const dalma = 0.8 + akis.debi * 0.16 * Math.sqrt(Math.max(0.5, akis.dusus)) * 0.55;
      const a = Math.max(0, Math.floor((h - dalma) / this.dh));
      const oran = 1 - Math.exp(-dt * (3 + akis.debi * 0.25));
      this.karistir(a, u, oran);
      this.karistir(a, u, oran * 0.6, this.s);
      this.kabarcik = Math.min(0.012, this.kabarcik + akis.debi * dt * 0.00012);
    }

    // Kaşık girdabı: her şeyi eşitler, yavaşça söner
    if (this.omega > 0.05) {
      const oran = 1 - Math.exp(-dt * this.omega * 0.55);
      this.karistir(0, u, oran);
      this.karistir(0, u, oran, this.s);
    }
    this.omega *= Math.exp(-dt * 0.85);

    // Yayınım + ısıl akımlar (yavaş)
    const k = sinirla(dt * 0.025 / (this.dh * this.dh), 0, 0.24);
    const ks = k * 0.3;
    yay(this.c, u, k, this);
    yay(this.s, u, ks, this);

    // Şekerli su ağırdır: aşağı süzülür
    for (let i = 1; i <= u; i++) {
      const akim = this.s[i] * dt * 0.35;
      if (akim > 0) {
        const vi = this.dolu(i), va = this.dolu(i - 1);
        if (vi <= 0 || va <= 0) continue;
        const m = Math.min(akim, this.s[i]) * vi;
        this.s[i] -= m / vi; this.s[i - 1] += m / va;
      }
    }

    // Soğuma (Newton). Saat hızlıdır: gerçekte 8–10 dakikada olan, burada bir buçuk dakikada olur
    this.T = 22 + (this.T - 22) * Math.exp(-dt * 0.0055 * (1 + this.omega * 0.15));
    this.kabarcik *= Math.exp(-dt * 0.55);

    // Çay kreması: koyu çay soğuyunca kafein–teaflavin bileşikleri çöker, çay bulanır
    const ort = this.ortalama();
    const krema = sinirla((48 - this.T) / 20, 0, 1) * sinirla((ort - 0.35) / 0.4, 0, 1);
    this.bulanik = Math.max(this.bayat * 0.35, krema * 0.45);
  }
}

function yay(d, u, k, s) {
  if (u < 1) return;
  let onceki = d[0];
  for (let i = 0; i <= u; i++) {
    const alt = i > 0 ? onceki : d[i];
    const ust = i < u ? d[i + 1] : d[i];
    onceki = d[i];
    const w = s.dolu(i) / s.hacim[i];
    d[i] += k * w * (alt + ust - 2 * d[i]);
  }
}

// ── Demlik ──
// Kuru çay demliğe konur, alttaki çaydanlığın buharıyla demlenir.
// Derişim 1 − e^(−t/6): 12–15 dakikada tam. 35 dakikayı geçince demi kaçar (acılaşır, bulanır).
export class Demlik {
  constructor() { this.taze(14); }
  taze(dk = 0) { this.dakika = dk; this.hacim = 550; this.T = 92; }
  get c() { return (1 - Math.exp(-this.dakika / 6)) * (1 + this.bayat * 0.18); }
  get bayat() { return sinirla((this.dakika - 35) / 30, 0, 1); }
  adim(dtDk, altSicaklik) {
    if (altSicaklik > 80) this.dakika += dtDk;
    this.T += ((altSicaklik > 80 ? 92 : 22) - this.T) * (1 - Math.exp(-dtDk * 0.08));
  }
}

// Çaydanlığın altındaki su: ocak açıkken kaynamaya, kapalıyken oda sıcaklığına gider
export class Caydanlik {
  constructor() { this.hacim = 1600; this.T = 97; this.ocak = true; }
  adim(dtDk) {
    const hedef = this.ocak ? 98 : 22;
    this.T += (hedef - this.T) * (1 - Math.exp(-dtDk * (this.ocak ? 0.6 : 0.05)));
  }
}

// ── Kesme şeker ──
// Kütle m (1 = bir küp, ~4,5 g). Yüzey ~ m^(2/3); çözünme yüzeye, sıcaklığa ve karıştırmaya bağlı.
// Küp gözenekli: düşünce ve erirken içindeki hava kabarcık olarak çıkar.
export function sekerErit(m, dt, T, omega) {
  const hiz = 0.03 * Math.pow(Math.max(m, 0), 2 / 3) * (0.35 + T / 75) * (1 + omega * 1.5);
  return Math.min(m, hiz * dt);
}

// ── Sıcak çikolata etkisi ──
// Sıvıdaki küçük hava oranı sesin hızını (Wood denklemi) çok düşürür; kaşığın dipte çıkardığı ses
// sıvı sütununun çeyrek dalga kipidir. Şeker erirken çıkan kabarcıklarla ses kalınlaşır, köpük kaçtıkça incelir.
export function sivininSesHizi(phi) {
  const rw = 1000, cw = 1480, ra = 1.2, ca = 343;
  const kappa = phi / (ra * ca * ca) + (1 - phi) / (rw * cw * cw);
  const rho = rw * (1 - phi) + ra * phi;
  return 1 / Math.sqrt(rho * kappa);
}
