// Ney sesi: fiziksel model (dalga kılavuzu). Perry Cook'un STK "Flute" modelinin sade bir uyarlaması.
// Boru bir gecikme hattı; üflenen hava jeti ikinci, kısa bir gecikme hattı ve doğrusal olmayan bir "jet tablosu".
// Borunun ucundan dönen dalga, jetin önünde nefesle karışır; döngü borunun boyuna göre bir perdede kendini sürdürür.
// Nefes zayıfken ses hışırtılı ve kararsız, güçlenince dolgun; çok güçlü üflenince boru bir üst moda (oktav) atlar.
// DOM'suz ve AudioWorklet'siz: tarayıcıda ney-worklet.js içinde, testte doğrudan Node'da çalışır.

/** Rast'tan koma (53 eşit bölümlü oktav, Arel–Ezgi–Uzdilek) → perde adı */
export const PERDELER = [
  { k: 0, ad: 'Rast' }, { k: 9, ad: 'Dügâh' }, { k: 17, ad: 'Segâh' }, { k: 22, ad: 'Çârgâh' },
  { k: 31, ad: 'Nevâ' }, { k: 40, ad: 'Hüseynî' }, { k: 48, ad: 'Eviç' }, { k: 53, ad: 'Gerdaniye' },
];
/** Ney boyları: Rast perdesinin frekansı (Hz). Uzun ney pes, kısa ney tiz çalar. */
export const BOYLAR = { uzun: 196, orta: 220, kisa: 262 };

/**
 * Delik deseni → perde indeksi. Delikler alttan yukarı 0–6 (0 boruya en uzak, 6 = arkadaki başparmak deliği, ağza en yakın).
 * Akustikte borunun titreşen boyunu ağza en yakın açık delik belirler: en üstteki açık delik j ise perde j + 1.
 * Altındaki deliklerin açık ya da kapalı olması (bu sade modelde) perdeyi değiştirmez. Hepsi kapalıysa Rast (0).
 */
export function perdeIndeksi(acik) {
  return acik.lastIndexOf(true) + 1;
}
/** Bir perdeyi çalmak için olağan desen: parmaklar alttan yukarı kalkar; perdenin deliği ve altındakiler açık. */
export function desen(perde) {
  return Array.from({ length: 7 }, (_, i) => i < perde);
}
export const frekans = (perde, boy) => (BOYLAR[boy] || BOYLAR.orta) * Math.pow(2, PERDELER[perde].k / 53);

/** Kesirli (doğrusal aradeğerli) gecikme hattı */
class Gecikme {
  constructor(boy) { this.b = new Float32Array(boy); this.y = 0; this.d = 1; }
  ayarla(d) { this.d = Math.max(1, Math.min(this.b.length - 2, d)); }
  tick(x) {
    const n = this.b.length;
    this.b[this.y] = x;
    let r = this.y - this.d; if (r < 0) r += n;
    const i = Math.floor(r), f = r - i, j = (i + 1) % n;
    const o = this.b[i] * (1 - f) + this.b[j] * f;
    this.y = (this.y + 1) % n;
    return o;
  }
}

export class Ney {
  constructor(sr, tohum = 1) {
    this.sr = sr;
    const enUzun = Math.ceil(sr / 40);
    this.bore = new Gecikme(enUzun);
    this.jet = new Gecikme(enUzun);
    this.lp = 0; this.dcx = 0; this.dcy = 0; this.son = 0; this.hx = 0; this.hy = 0; this.cik = 0;
    this.jetOrani = 0.32; this.jetYansima = 0.5; this.ucYansima = 0.5; this.gurultu = 0.15;
    this.vibFaz = 0; this.vib = 0.03; this.basinc = 0; this.r = tohum >>> 0 || 1;
    this.ayarlaFrekans(220);
  }
  // Model bu ayarla temel frekansın 1,5 katında konuşmaya yatkın (STK'deki gibi): boru boyu buna göre kısaltılır.
  ayarlaFrekans(f) {
    this.f = f;
    const d = this.sr / (f * 0.66666 * 0.99) - 2; // 0,99: ölçümle bulunan küçük tizlik düzeltmesi
    this.bore.ayarla(d);
    this.jet.ayarla(d * this.jetOrani);
  }
  rastgele() { let x = this.r; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.r = x >>> 0; return this.r / 4294967296 * 2 - 1; }
  /** Bir örnek: hedef model basıncı (0 ya da 0,92–1,28; bkz. Ney.basinc) yumuşakça izlenir. */
  tick(hedef) {
    this.basinc += (hedef - this.basinc) * 0.0015;
    this.vibFaz += (2 * Math.PI * 5.2) / this.sr;
    const nefes = this.basinc * (1 + this.gurultu * this.rastgele()) + this.basinc * this.vib * Math.sin(this.vibFaz);
    // Borunun ucu: tek kutuplu alçak geçiren, işaret çevrilerek yansır
    this.lp = 0.3 * this.son + 0.7 * this.lp;
    let t = -this.lp;
    // DC engelleyici
    const dc = t - this.dcx + 0.995 * this.dcy; this.dcx = t; this.dcy = dc; t = dc;
    let pd = nefes - this.jetYansima * t;
    pd = this.jet.tick(pd);
    let j = pd * (pd * pd - 1);
    if (j > 1) j = 1; else if (j < -1) j = -1;
    pd = j + this.ucYansima * t;
    this.son = this.bore.tick(pd);
    // Neyin kendine has hışırtısı: nefesle orantılı, yüksek geçiren süzgeçten geçmiş gürültü
    const g = this.rastgele();
    this.hy = 0.6 * (this.hy + g - this.hx); this.hx = g;
    // Çıkış: sert kenarları törpüleyen hafif alçak geçiren
    this.cik += 0.55 * (0.3 * this.son + 0.035 * this.basinc * this.hy - this.cik);
    return this.cik;
  }
  /** Kullanıcı nefesi (0–1) → model basıncı. Model ~0,9'un altında konuşmaz; nefes eşiği aşınca konuşma bölgesine atlanır. */
  static basinc(nefes) { return nefes < 0.04 ? 0 : 0.92 + 0.36 * Math.min(1, nefes); }
}
