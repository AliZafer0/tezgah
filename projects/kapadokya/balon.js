// Kapadokya Balonları: balon fiziği. Zarfın ısısı, kaldırma, sürükleme, paraşüt valfi, yakıt, otomatik pilot (DOM'suz).
import { G, RS, CP } from './hava.js';

/** Büyük yolcu balonu (~8500 m³, 20 kişilik sepet sınıfı). */
export const ZARF = {
  V: 8500,          // m³
  A: 2150,          // zarf yüzeyi, m²
  S: 520,           // kesit, m²
  Cd: 0.5,
  merkez: 24,       // sepet tabanından zarf merkezine, m
  guc: 8e6,         // çift yakıcı, W
  verim: 0.78,
  kalori: 46.3e6,   // propan, J/kg
  kizil: 393.15,    // 120 °C: kumaşın kırmızı çizgisi
  hasar: 400.15,
  valf: 2.8,        // tam açık paraşüt valfi, m²
};
export const KUTLE = { zarf: 290, sepet: 470, pilot: 80, yolcu: 78, tup: 42, tupSayisi: 5 };

export function kutle(b) { return KUTLE.zarf + KUTLE.sepet + KUTLE.pilot + b.yolcu * KUTLE.yolcu + b.yakit; }

/** Asılı durmak için gereken iç sıcaklık, K: (ρ_dış − ρ_iç)·V = m. */
export function dengeSicakligi(b, a) {
  const rhoI = a.rho - kutle(b) / ZARF.V;
  return rhoI > 0.3 ? a.P / (RS * rhoI) : 999;
}

export function yeniBalon(o) {
  return {
    x: o.x, y: o.y, z: o.z, vx: 0, vy: 0, vz: 0,
    Ti: o.Ti ?? 340, yakit: KUTLE.tup * KUTLE.tupSayisi, yolcu: o.yolcu ?? 12,
    yakici: false, parasut: false, otopilot: false, hedefZ: o.z + 300,
    yerde: true, isik: 0, asiri: 0, sure: 0, olaylar: [],
    yz: !!o.yz, desen: o.desen ?? 0, renk: o.renk ?? [[0.8, 0.2, 0.2], [0.95, 0.8, 0.3], [0.2, 0.3, 0.7]],
  };
}

/**
 * Pilot: iç sıcaklığı yönetir. Hedef irtifadan istenen dikey hızı, ondan denge sıcaklığına eklenecek payı bulur;
 * yakıcıyı gerçek pilotlar gibi kesik kesik yakar (histerezis), çok sıcaksa paraşütü aralar.
 */
export function pilot(b, a) {
  const e = b.hedefZ - b.z;
  let vzIst = Math.max(-2.2, Math.min(2.8, e * 0.022));
  if (b.agl != null) vzIst = Math.max(vzIst, -0.45 - b.agl * 0.02);   // yere yaklaşırken yavaşla
  const Tist = Math.min(ZARF.kizil - 2, dengeSicakligi(b, a) + 3.2 * (vzIst - b.vz) + (vzIst > 0 ? vzIst * vzIst * 0.55 : 0));
  if (b.yakici) { if (b.Ti > Tist + 0.5) b.yakici = false; }
  else if (b.Ti < Tist - 0.5) b.yakici = true;
  b.parasut = b.Ti > Tist + 4 && e < -15;
}

/**
 * Bir adım (dt ≤ 0,1 s). ortam: { atm(z), ruzgar(x, y, z, agl), dikey(x, y, agl), yer(x, y), gunes (0–1) }.
 * Açık ağızlı zarf sabit basınç ve hacimdedir: ısınan hava genleşip ağızdan taşar, içerideki ısıl
 * enerji (P·V·c_p/R) değişmez. Bu yüzden dT/dt = Q·R·T / (P·V·c_p).
 */
export function adim(b, dt, ortam) {
  const zc = b.z + ZARF.merkez;
  const a = ortam.atm(zc);
  const yer = ortam.yer(b.x, b.y);
  const agl = b.z - yer;
  b.agl = agl;
  if (b.otopilot || b.yz) pilot(b, a);

  // Isı
  const yakiyor = b.yakici && b.yakit > 0;
  if (yakiyor) b.yakit = Math.max(0, b.yakit - ZARF.guc / ZARF.kalori * dt);
  const rhoI = a.P / (RS * b.Ti);
  const dT = b.Ti - a.T;
  const Qy = yakiyor ? ZARF.guc * ZARF.verim : 0;
  const Qk = (4.2 + 0.9 * Math.abs(b.vz)) * ZARF.A * dT;                 // doğal + zorlanmış taşınım, ışınım
  let Qp = 0;
  if (b.parasut) {
    const dp = Math.max(0, (a.rho - rhoI) * G * 26);                      // tepedeki iç basınç farkı
    Qp = rhoI * ZARF.valf * 0.6 * Math.sqrt(2 * dp / rhoI) * CP * dT;     // valften kaçan sıcak hava
  }
  const Qg = 140 * ZARF.S * Math.max(0, ortam.gunes);                    // güneşin zarfı ısıtması
  b.Ti = Math.max(a.T, b.Ti + (Qy + Qg - Qk - Qp) * RS * b.Ti / (a.P * ZARF.V * CP) * dt);
  if (b.Ti > ZARF.kizil) b.asiri += dt;
  b.isik += ((yakiyor ? 1 : 0) - b.isik) * Math.min(1, dt * (yakiyor ? 14 : 5));

  // Kuvvetler: içerideki hava ve eklenmiş kütle de ivmelenir
  const m = kutle(b);
  const meff = m + rhoI * ZARF.V + 0.5 * a.rho * ZARF.V;
  const wz = ortam.dikey ? ortam.dikey(b.x, b.y, agl) : 0;
  const vr = b.vz - wz;
  const Fz = (a.rho - rhoI) * ZARF.V * G - m * G - 0.5 * a.rho * ZARF.Cd * ZARF.S * vr * Math.abs(vr);
  b.vz += Fz / meff * dt;

  const [wu, wv] = ortam.ruzgar(b.x, b.y, zc, agl + ZARF.merkez);
  const du = wu - b.vx, dv = wv - b.vy, dl = Math.hypot(du, dv);
  const kY = (0.5 * a.rho * 0.42 * ZARF.S * dl / meff + 0.004) * (b.yerde ? 0.25 : 1);
  b.vx += du * kY * dt; b.vy += dv * kY * dt;

  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  b.sure += dt;

  // Yer
  const yerYeni = ortam.yer(b.x, b.y);
  if (b.z <= yerYeni) {
    if (!b.yerde) b.olaylar.push({ tur: 'inis', vz: -b.vz, vh: Math.hypot(b.vx, b.vy), x: b.x, y: b.y });
    b.yerde = true;
    b.z = yerYeni;
    if (b.vz < 0) b.vz = 0;
    const f = Math.exp(-dt * 0.9);
    b.vx *= f; b.vy *= f;
  } else if (b.yerde && b.z > yerYeni + 0.4) {
    b.yerde = false;
    b.olaylar.push({ tur: 'kalkis' });
  }
  return a;
}
