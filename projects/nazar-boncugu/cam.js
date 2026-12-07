// Nazar Boncuğu: camın fiziği (DOM'suz).
// Sıcaklık → akmazlık (Vogel–Fulcher–Tammann) → camın ne kadar hızlı biçim değiştirdiği.
// Biçim: birim kürenin B matrisiyle gerilmesi (det B = 1, hacim R'de) + yerçekimiyle sarkma.
// Damlalar: küre uzayında bir yön ve açısal yarıçap; sıcakken yayılır ve gövdeye gömülür.

export const ODA = 25;
export const GOVDE = {
  lacivert: { ad: 'Lacivert', renk: [0.05, 0.12, 0.62], opak: 0.25 },
  firuze: { ad: 'Firuze', renk: [0.08, 0.58, 0.64], opak: 0.4 },
  yesil: { ad: 'Şişe yeşili', renk: [0.08, 0.42, 0.18], opak: 0.25 },
  amber: { ad: 'Kehribar', renk: [0.88, 0.48, 0.08], opak: 0.12 },
};
export const DAMLA = {
  beyaz: { ad: 'Beyaz', renk: [0.93, 0.93, 0.89], opak: 1, aci: 0.58 },
  acik: { ad: 'Açık mavi', renk: [0.32, 0.7, 0.96], opak: 0.6, aci: 0.4 },
  siyah: { ad: 'Siyah', renk: [0.015, 0.015, 0.025], opak: 1, aci: 0.2 },
  lacivert: { ad: 'Lacivert', renk: [0.05, 0.12, 0.62], opak: 0.3, aci: 0.5 },
  sari: { ad: 'Sarı', renk: [0.96, 0.74, 0.12], opak: 0.92, aci: 0.3 },
  kirmizi: { ad: 'Kırmızı', renk: [0.74, 0.09, 0.07], opak: 0.88, aci: 0.3 },
};
export const EN_COK_DAMLA = 12;

// ── küçük 3×3 matris yardımcıları (satır öncelikli dizi) ──
export const birim = () => [1, 0, 0, 0, 1, 0, 0, 0, 1];
export function carp(a, b) {
  const r = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
  return r;
}
export const det = (m) => m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
export function ters(m) {
  const d = det(m), r = [
    m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4],
    m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5],
    m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3],
  ];
  return r.map((v) => v / d);
}
const normalle = (m) => { const k = Math.cbrt(det(m)); return m.map((v) => v / k); };
export const uzun = (v) => Math.hypot(v[0], v[1], v[2]);
export const birimle = (v) => { const l = uzun(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** Bᵀd: elipsoidin d yönündeki yarı kalınlığı (R = 1 için). */
const kalinlik = (B, d) => uzun([B[0] * d[0] + B[3] * d[1] + B[6] * d[2], B[1] * d[0] + B[4] * d[1] + B[7] * d[2], B[2] * d[0] + B[5] * d[1] + B[8] * d[2]]);

/** Dünya ↔ boncuk: boncuk maşanın (x ekseni) çevresinde θ kadar dönmüştür. */
export const yerele = (v, t) => { const c = Math.cos(t), s = Math.sin(t); return [v[0], c * v[1] + s * v[2], -s * v[1] + c * v[2]]; };
export const dunyaya = (v, t) => { const c = Math.cos(t), s = Math.sin(t); return [v[0], c * v[1] - s * v[2], s * v[1] + c * v[2]]; };

/** Soda-kireç camı için VFT: log10 η (Pa·s). Çalışma noktası ~10³, yumuşama ~10⁶·⁶, tavlama ~10¹². */
export function akmazlik(T) { return T <= 300 ? 20 : Math.min(20, -2.6 + 4500 / (T - 270)); }
/** Biçim değişim hızı: 1000 °C'de ~1, 900 °C'de ~0,1, 700 °C'de binde birin altında. */
export const akis = (T) => Math.min(3, 10 ** (3.5 - akmazlik(T)));

export function durumAdi(T, m) {
  if (m > 1) return 'akıyor';
  if (m > 0.05) return 'yumuşak';
  if (T > 520) return 'katılaşıyor';
  return 'katı';
}

export function yeniBoncuk(govde = 'lacivert') {
  return {
    T: 1080, B: birim(), R: 0.5, sark: [0, 0, 0], damlalar: [], govde,
    gerilim: 0, catlak: 0, catlakTohum: 1, sogut: 'hava', ates: false, bastir: null, sar: false, hazir: false,
  };
}

/**
 * Bir zaman adımı. dt saniye. teta: boncuğun maşa çevresindeki açısı.
 * bakis: kameraya bakan yön (dünya); bastırma bu yönde yapılır.
 * Dönüş: olaylar (çatladı, hazır…) dizisi.
 */
export function adim(b, dt, teta, bakis) {
  const olay = [];
  const boy = 0.5 / b.R;                                   // küçük boncuk çabuk ısınır, çabuk soğur
  const once = b.T;
  if (b.ates) b.T += (1240 - b.T) * (1 - Math.exp(-0.75 * boy * dt));
  else {
    const k = { hava: 1, kul: 0.22, su: 9 }[b.sogut];
    const kayip = (b.T - ODA) * 0.1 + 30 * ((b.T + 273) / 1273) ** 4;  // taşınım + ışınım
    b.T = Math.max(ODA, b.T - kayip * k * boy * dt);
  }
  const hiz = (once - b.T) / dt;                           // soğuma hızı (°C/s)

  const m = akis(b.T), md = m * dt;
  if (md > 1e-6) {
    // yüzey gerilimi: cam küreye dönmek ister
    const c = 1 - Math.exp(-0.18 * md);
    b.B = normalle(b.B.map((v, i) => v + ((i % 4 === 0 ? 1 : 0) - v) * c));
    // bastırma (mermere yaslamak): bakış yönünde incelt
    if (b.bastir) {
      const d = birimle(yerele(bakis, teta));
      if (kalinlik(b.B, d) > 0.5) {
        const f = Math.exp(-0.9 * md);
        const F = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => (i === j ? 1 : 0) + (f - 1) * d[i] * d[j]));
        b.B = normalle(carp(F, b.B));
      }
    }
    // cam sarma: potadan cam ekle
    if (b.sar && b.R < 0.85) b.R = Math.cbrt(b.R ** 3 + 0.05 * Math.min(1, m) * dt);
    // yerçekimi: dönmeyen boncuk aşağı sarkar, döndürülen sarkmayı dağıtır
    const g = yerele([0, -1, 0], teta);
    for (let i = 0; i < 3; i++) b.sark[i] = (b.sark[i] + g[i] * 0.3 * b.R * md) * Math.exp(-0.55 * md);
    const sl = uzun(b.sark);
    if (sl > 0.5 * b.R) b.sark = b.sark.map((v) => (v * 0.5 * b.R) / sl);
    // damlalar erir: açısı hedefe yayılır, kabarıklığı iner
    for (const d of b.damlalar) {
      d.aci += (d.hedef - d.aci) * (1 - Math.exp(-0.7 * md));
      d.kabarik *= Math.exp(-0.5 * md);
    }
    // eriyen cam çatlağı kapatır
    if (b.catlak > 0 && m > 0.3) b.catlak = Math.max(0, b.catlak - 0.5 * dt);
  }

  // ısıl gerilim: gerinim ile tavlama noktası arasında hızlı soğuma iz bırakır
  if (b.T > 560) b.gerilim *= Math.exp(-1.5 * dt);
  else if (b.T > 300 && hiz > 0) {
    const sinir = 70 * boy * boy;
    b.gerilim += Math.max(0, hiz - sinir) * 0.02 * dt;
  }
  if (b.gerilim >= 1 && b.catlak < 1) { b.catlak = 1; b.catlakTohum = Math.random() * 100; b.gerilim = 1; olay.push('catladi'); }

  const hazirMi = b.T < 70 && b.catlak < 0.05;
  if (hazirMi && !b.hazir) olay.push('hazir');
  b.hazir = hazirMi;
  return olay;
}

/** Sıcak cama damla bırak. yon: küre uzayında birim yön. */
export function damlaKoy(b, ad, yon) {
  const d = DAMLA[ad];
  if (b.damlalar.length >= EN_COK_DAMLA) b.damlalar.shift();
  b.damlalar.push({ ad, yon: birimle(yon), hedef: d.aci, aci: d.aci * 0.45, kabarik: 0.11 * b.R });
}

/** Dünya noktasını boncuğun küre uzayına taşır (gölgelendiricideki dönüşümün aynısı). */
export function kureYonu(b, p, teta) {
  let q = yerele(p, teta);
  const sl = uzun(b.sark);
  if (sl > 1e-4) {
    const sd = b.sark.map((v) => v / sl);
    let w = (q[0] * sd[0] + q[1] * sd[1] + q[2] * sd[2]) / (b.R * 2) + 0.5;
    w = Math.min(1, Math.max(0, w));
    q = q.map((v, i) => v - b.sark[i] * w * w);
  }
  const Bi = ters(b.B);
  return birimle([Bi[0] * q[0] + Bi[1] * q[1] + Bi[2] * q[2], Bi[3] * q[0] + Bi[4] * q[1] + Bi[5] * q[2], Bi[6] * q[0] + Bi[7] * q[1] + Bi[8] * q[2]]);
}

/** Klasik göz: basık lacivert gövde, beyaz, açık mavi ve siyah halkalar; külde tavlanıyor. */
export function hazirNazar() {
  const b = yeniBoncuk('lacivert');
  b.B = normalle([1.2, 0, 0, 0, 1.2, 0, 0, 0, 0.7]);
  b.R = 0.56; b.T = 540; b.sogut = 'kul';
  for (const ad of ['beyaz', 'acik', 'siyah']) {
    damlaKoy(b, ad, [0, 0, 1]);
    const d = b.damlalar.at(-1); d.aci = d.hedef; d.kabarik = 0.006;
  }
  return b;
}
