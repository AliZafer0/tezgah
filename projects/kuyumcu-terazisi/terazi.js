// Kuyumcu terazisinin fiziği: mesnet bıçağı üstünde dönen kiriş, uçlarda asılı kefeler.
//
// Kirişin ağırlık merkezi mesnedin d kadar altındadır: kiriş eğildikçe bu ağırlık geri çeker.
// Dengede  m_fark · g · L · cos θ = M · g · d · sin θ   →   tan θ = m_fark · L / (M · d).
// Uç bıçakları mesnetle aynı çizgide olduğundan yük duyarlılığı değiştirmez, yalnız salınımı yavaşlatır.
// Hava sönümleyicisi salınımı birkaç kez sallanıp dursun diye keser. Kilit (askı) kirişi yatay tutar:
// gerçek terazide yük konurken bıçaklar körelmesin diye kiriş kaldırılır.

export const P = {
  g: 9.81,
  L: 0.13,          // kol uzunluğu (m)
  M: 0.25,          // kiriş kütlesi (kg)
  d: 0.0021,        // kirişin ağırlık merkezi mesnedin bu kadar altında (m)
  kefe: 0.06,       // bir kefe + askı (kg)
  ip: 0.17,         // askı boyu (m)
  sonum: 0.15,      // kiriş sönümü (L² ile çarpılır, N·m·s); boş terazide ζ ≈ 0,3
  kefeSonum: 0.9,   // kefelerin sallanma sönümü (1/s)
  dur: 0.21,        // dayanak: kiriş en çok bu kadar döner (rad, ≈ 12°)
  sekme: 0.25,      // dayanağa çarpınca geri sekme
  hiz: 2.4,         // gösterim hızı: gerçek terazi dakikalarca sallanır
};

/** Dengede durulacak açı (θ > 0: sol kol aşağıda), kütleler kilogram. */
export function dengeAcisi(mSol, mSag) {
  const t = Math.atan2((mSol - mSag) * P.L, P.M * P.d);
  return Math.max(-P.dur, Math.min(P.dur, t));
}

export function yeniTerazi() {
  return { t: 0, w: 0, fs: 0, fsw: 0, fg: 0, fgw: 0, kilit: true, yer: 0, mSol: 0, mSag: 0, dingin: 0 };
}

/**
 * Bir zaman adımı (s, gerçek zaman). Kilitliyken kiriş hızla yataya çekilir; açıkken serbestçe döner.
 * @returns {boolean} terazi durdu mu (yeniden çizmeye gerek yok)
 */
export function adim(s, dt) {
  const h = Math.min(dt, 0.05) * P.hiz;
  const n = Math.ceil(h / 0.004);
  const k = h / n;
  for (let i = 0; i < n; i++) {
    const once = s.w;
    if (s.kilit) {
      // askı kirişi kaldırır: kritik sönümlü yay ile 0'a
      const om = 9;
      s.w += (-om * om * s.t - 2 * om * s.w) * k;
    } else {
      const I = (P.M * P.L * P.L) / 3 + (2 * P.kefe + s.mSol + s.mSag) * P.L * P.L;
      const tork = (P.kefe + s.mSol) * P.g * P.L * Math.cos(s.t) - (P.kefe + s.mSag) * P.g * P.L * Math.cos(s.t)
        - P.M * P.g * P.d * Math.sin(s.t) - P.sonum * s.w * P.L * P.L;
      s.w += (tork / I) * k;
    }
    s.t += s.w * k;
    if (s.t > P.dur) { s.t = P.dur; s.w = -s.w * P.sekme; }
    if (s.t < -P.dur) { s.t = -P.dur; s.w = -s.w * P.sekme; }
    // kefeler: uçların yatay ivmesiyle sallanan sarkaçlar (sol uç x = −L cos θ, sağ uç x = L cos θ)
    const ivme = (s.w - once) / k;
    const ax = P.L * (ivme * Math.sin(s.t) + s.w * s.w * Math.cos(s.t));
    s.fsw += (-(P.g / P.ip) * Math.sin(s.fs) - P.kefeSonum * s.fsw - ax / P.ip) * k;
    s.fgw += (-(P.g / P.ip) * Math.sin(s.fg) - P.kefeSonum * s.fgw + ax / P.ip) * k;
    s.fs += s.fsw * k;
    s.fg += s.fgw * k;
  }
  const hedef = s.kilit ? 0 : dengeAcisi(s.mSol, s.mSag);
  const sakin = Math.abs(s.w) < 0.004 && Math.abs(s.t - hedef) < 0.004 && Math.abs(s.fsw) + Math.abs(s.fgw) < 0.01;
  s.dingin = sakin ? s.dingin + dt : 0;
  return s.dingin > 0.35;
}
