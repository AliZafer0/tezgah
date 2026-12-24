// Kule saati mekanizması: saniye sarkacı, Graham (ölü vuruşlu) çapa eşapmanı, dişli takımı ve ağırlık.
// DOM'a dokunmaz; app.js çizer, Node'da da çalışır.

export const G = 9.80665;

/** Dişli takımı. Kaçış çarkı dakikada bir, merkez çark saatte bir, büyük çark (tambur) 12 saatte bir döner. */
export const DISLER = {
  kacis: 30, // kaçış çarkı dişi: her diş iki vuruş, 30 diş × 2 s = 60 s
  ucuncuCark: 72, kacisPinyon: 12, // 72/12 = 6
  merkezCark: 80, ucuncuPinyon: 8, // 80/8 = 10  → kaçış/merkez = 60
  buyukCark: 96, merkezPinyon: 8, // 96/8 = 12  → merkez/tambur = 12
};
export const ORAN = (DISLER.ucuncuCark / DISLER.kacisPinyon) * (DISLER.merkezCark / DISLER.ucuncuPinyon) * (DISLER.buyukCark / DISLER.merkezPinyon); // 720

export const SABIT = {
  L0: G / (Math.PI * Math.PI), // saniye sarkacı (0,99362 m): yarım periyot 1 s, küçük salınımda
  M: 12, // sarkaç merceği (kg)
  Q: 2600, // sarkacın kalite çarpanı: hava ve askı yayı kayıpları
  tamburR: 0.05, // tambur yarıçapı (m)
  dusme: 0.86, // ağırlığın kurulu yüksekliği (m): yaklaşık 33 saat
  etaTakim: 0.72, // dişli takımı verimi
  etaDarbe: 0.8, // darbe yüzünden sarkaca geçen pay
  kilitAci: (1.1 * Math.PI) / 180, // sarkaç ±bu açıyı geçince diş kilit yüzünden darbe yüzüne kayar
  darbeAci: ((2 * Math.PI) / 60) * 0.82, // yarım diş adımının darbe sırasında dönülen kısmı; kalanı "düşme"
  surtunme: 6.5e-4, // kaçış çarkında aşılması gereken durgun sürtünme torku (N·m)
};

/** Darbe sırasında sarkaca etkiyen tork (N·m): çarkın verdiği iş darbe yayına yayılır. */
export function darbeTorku(kutle, dusuk = false) {
  if (dusuk) return 0;
  const tauCark = (kutle * G * SABIT.tamburR * SABIT.etaTakim) / ORAN;
  if (tauCark <= SABIT.surtunme) return 0;
  return ((tauCark - SABIT.surtunme) * SABIT.darbeAci * SABIT.etaDarbe) / (2 * SABIT.kilitAci);
}

/**
 * @param {{kutle?: number, ayarMm?: number, genlik?: number}} o
 *   ayarMm: merceğin altındaki somun; artı değer merceği indirir (sarkaç uzar, saat geri kalır).
 */
export function yeniSaat({ kutle = 9, ayarMm = 0, genlik = 2.6 } = {}) {
  return {
    kutle,
    ayarMm,
    phi: (genlik * Math.PI) / 180,
    omega: 0,
    kilit: 1, // +1: diş A paletinin kilit yüzünde; −1: B paletinde
    darbe: 0, // 0 değilse darbe sürüyor, yönü
    kacis: 0, // kaçış çarkı açısı (rad), saat yönünde artar
    taban: 0, // son düşmeden sonraki kaçış açısı
    onceki: 0,
    vurus: 0,
    h: SABIT.dusme * 0.92, // ağırlığın yerden yüksekliği
    sure: 0, // benzetim süresi (s)
    tikler: [], // son vuruş anları
    enBuyuk: 0, // bu yarım salınımdaki en büyük |phi|
    genlik: (genlik * Math.PI) / 180,
    durum: 'calisiyor',
  };
}

export const boy = (s) => SABIT.L0 + s.ayarMm / 1000;

/**
 * Sabit adımla ilerletir. `kur` doğruysa ağırlık yukarı çekilir; bu sırada tahrik sürer (dişli bekletme
 * düzeni: kurarken saat durmaz).
 * @returns {number} bu adımda olan vuruş sayısı (0 ya da 1)
 */
export function adim(s, dt, kur = false) {
  const L = boy(s);
  const w0 = Math.sqrt(G / L);
  const I = SABIT.M * L * L;
  const yerde = s.h <= 0;
  const tau = darbeTorku(s.kutle, yerde);
  let tik = 0;

  // darbe durumu: kilitli paletten kurtulma
  if (!s.darbe && tau > 0) {
    if (s.kilit === 1 && s.phi < SABIT.kilitAci && s.phi > -SABIT.kilitAci) s.darbe = -1;
    else if (s.kilit === -1 && s.phi > -SABIT.kilitAci && s.phi < SABIT.kilitAci) s.darbe = 1;
  }
  const torkP = s.darbe ? s.darbe * tau : 0;

  // yarı örtük Euler (enerjiyi uzun sürede korur)
  const alfa = -(G / L) * Math.sin(s.phi) - (w0 / SABIT.Q) * s.omega + torkP / I;
  const onceki = s.phi;
  s.omega += alfa * dt;
  s.phi += s.omega * dt;
  s.sure += dt;
  const a = Math.abs(s.phi);
  if (a > s.enBuyuk) s.enBuyuk = a;

  if (s.darbe) {
    const ilerleme = Math.min(1, Math.max(0, (SABIT.kilitAci + s.darbe * s.phi) / (2 * SABIT.kilitAci)));
    const yeni = s.taban + ilerleme * SABIT.darbeAci;
    if (yeni > s.kacis) s.kacis = yeni; // diş geri itilmez (ölü vuruş)
    const bitti = s.darbe === -1 ? s.phi <= -SABIT.kilitAci : s.phi >= SABIT.kilitAci;
    if (bitti) {
      // düşme: çark serbest kalır, sonraki diş öbür paletin kilit yüzüne vurur — "tik"
      s.taban += (2 * Math.PI) / 60;
      s.kacis = s.taban;
      s.kilit = s.darbe;
      s.darbe = 0;
      s.vurus++;
      tik = 1;
      // vuruş anı adımın içinde: eşiği geçiş anı doğrusal aradeğerle (ölçüm adım boyuna takılmasın)
      const esik = s.kilit * SABIT.kilitAci;
      const k = s.phi === onceki ? 1 : Math.min(1, Math.max(0, (esik - onceki) / (s.phi - onceki)));
      s.tikler.push(s.sure - dt + k * dt);
      if (s.tikler.length > 61) s.tikler.shift();
      s.genlik = s.genlik * 0.7 + s.enBuyuk * 0.3;
      s.enBuyuk = 0;
    }
  }

  const dusus = (SABIT.tamburR * (s.kacis - s.onceki)) / ORAN;
  s.onceki = s.kacis;
  if (dusus > 0) s.h = Math.max(0, s.h - dusus);
  if (kur) s.h = Math.min(SABIT.dusme, s.h + 0.06 * dt);

  s.durum = s.h <= 0 ? 'yerde' : tau === 0 ? 'hafif' : s.sure - (s.tikler.at(-1) ?? 0) > 2.5 ? 'durdu' : 'calisiyor';
  return tik;
}

/** Son vuruşlardan ölçülen yarım periyot (s) ve günlük sapma (s/gün; artı = ileri gider). */
export function olcum(s) {
  const t = s.tikler;
  if (t.length < 5) return null;
  const yarim = (t.at(-1) - t[0]) / (t.length - 1);
  return { yarim, gunluk: (1 / yarim - 1) * 86400 };
}

/** Kuramsal yarım periyot: dairesel hata dahil (büyük salınım yavaşlar). */
export function kuramsalYarim(L, genlik) {
  return Math.PI * Math.sqrt(L / G) * (1 + (genlik * genlik) / 16);
}

/** Akrep, yelkovan ve saniye açıları (rad, 12 yönünden saat yönünde) — çark açılarından. */
export function kollar(s, baslangicSn) {
  const saniyeMekanik = (s.kacis / (2 * Math.PI)) * 60;
  const t = baslangicSn + saniyeMekanik;
  return {
    sn: t,
    saniye: ((t % 60) / 60) * Math.PI * 2,
    dakika: ((t % 3600) / 3600) * Math.PI * 2,
    saat: ((t % 43200) / 43200) * Math.PI * 2,
  };
}

/** Ağırlığın kalan çalışma süresi (s). */
export function kalanSure(s) {
  return (s.h / (2 * Math.PI * SABIT.tamburR)) * ORAN * 60;
}
