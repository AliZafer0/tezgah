// Sıcaklık ve nemden model parametrelerine: Nakaya diyagramının iki boyutlu bir okuması.
//
// Reiter modelinde sıcaklık yoktur; yalnız β (ortam buharı), γ (buz yüzeyine eklenen buhar) ve α (yayınım)
// vardır. Gerçek kar tanesinin biçimini ise sıcaklık ve aşırı doygunluk belirler (Nakaya 1954, Libbrecht):
//   0 … −4 °C     ince levhalar
//   −4 … −10 °C   sütun ve iğneler (düzlemde görünmez; burada küçük, dolgun altıgen olur)
//   −10 … −22 °C  levha; nem yüksekse sektörlü levha, −15 °C dolayında yıldız dendrit ve eğrelti
//   < −22 °C      levha ve sütun karışımı
// Burada bu bölgeler "dallanma" adlı tek bir sayıya çevrilir: 0 dolgun levha, 1 eğrelti dendrit. Dallanma
// küçükse γ büyük (yüzey her yerden beslenir, kenarlar dolar), büyükse γ küçük (yalnız uçlar büyür).
// Nem β'yı da yükseltir: daha çok buhar, daha hızlı büyüme.

export const SICAKLIK = { min: -25, max: -1 };

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));

/** Sıcaklık (°C) ve nem (0–1, buza göre aşırı doygunluk) → dallanma (0–1). */
export function dallanma(t, nem) {
  const d = 0.12 * bump(t, -2, 1.6)        // sıfıra yakın ince levhalar: az da olsa dallanır
    + 1.0 * bump(t, -15, 3.6)               // dendrit kuşağı
    + 0.25 * bump(t, -12, 6);               // geniş levha bölgesinin nemle sektörlenmesi
  return clamp(d * (0.25 + 0.85 * nem) * (0.35 + 0.65 * nem));
}

/** Biçim adı (gösterim için). */
export function bicimAdi(t, nem) {
  if (t > -4) return nem > 0.6 ? 'ince levha' : 'levha';
  if (t > -10) return 'sütun bölgesi (yandan bakışta iğne)';
  if (t < -22) return 'levha ve sütun';
  const d = dallanma(t, nem);
  if (d > 0.62) return 'eğrelti dendrit';
  if (d > 0.42) return 'yıldız dendrit';
  if (d > 0.22) return 'sektörlü levha';
  return 'levha';
}

/** Model parametreleri. */
export function parametre(t, nem) {
  const d = dallanma(t, nem);
  // γ: 0,16 (altıgen levha) … 0,0003 (eğrelti); logaritmik geçiş
  const gamma = 10 ** (-0.8 - 2.7 * d);
  // β: nemle 0,30 … 0,55; sütun bölgesinde büyüme yavaş, β düşük
  const sutun = bump(t, -7, 2.2);
  const beta = 0.3 + 0.25 * nem - 0.06 * sutun;
  return { alpha: 1, beta: clamp(beta, 0.25, 0.6), gamma, dallanma: d };
}

/** Tohumlu sözde rastgele (mulberry32). */
export function rastgele(tohum) {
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
 * Bulut yolculuğu: tane düşerken geçtiği hava katmanları. Tohumdan, durak durak sıcaklık ve nem. Bütün
 * kollar aynı yolculuğu yaşadığından altı kol birbirinin eşi olur; her tane başka yoldan geçtiği için
 * hiçbir tane ötekine benzemez.
 *
 * @returns {{ t: number, nem: number }[]} `adet` durak
 */
export function yolculuk(tohum, adet = 7) {
  const r = rastgele(tohum);
  const duraklar = [];
  // Kar taneleri çoğunlukla −10 … −20 °C'lik nemli bulut katmanlarında büyür; yolculuk oradan başlar.
  let t = -15 + (r() - 0.5) * 10;
  let nem = 0.5 + r() * 0.45;
  for (let i = 0; i < adet; i++) {
    duraklar.push({ t: Math.round(t * 10) / 10, nem: Math.round(nem * 100) / 100 });
    t = clamp(t + (r() - 0.5) * 8, SICAKLIK.min + 1, SICAKLIK.max - 1);
    nem = clamp(nem + (r() - 0.45) * 0.5, 0.08, 1);
  }
  return duraklar;
}

/** Yolculukta, büyümenin `oran` (0–1) noktasındaki koşul: duraklar arasında yumuşak geçiş. */
export function yoldaki(duraklar, oran) {
  const x = clamp(oran) * (duraklar.length - 1);
  const i = Math.min(duraklar.length - 2, Math.floor(x));
  const f = x - i;
  const g = f * f * (3 - 2 * f);
  const a = duraklar[i];
  const b = duraklar[i + 1];
  return { t: a.t + (b.t - a.t) * g, nem: a.nem + (b.nem - a.nem) * g };
}
