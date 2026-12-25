// Arılar: nereye gider, hangi hücreyi ısıtır, hangisini örer. DOM'a dokunmaz.
//
// Doğal kip: arılar kendini düzenler. Yuvarlak kalmış hücreye birer arı konup kas titretir (ısıtır), hücre
// 46 °C'yi geçince kanat çırpıp serinletir. Boşta kalanlar cephede yeni hücre örer.
// Elle kip: arılar imlecin çevresinde küme olur ve frensiz ısıtır. İmleç durdukça küme sıkışır; aynı yerde
// uzun kalırsan ısı birikir ve mum erir.

import { cephe, or, AYAR, ALTIGEN_ESIK, AKMA } from './petek.js';

const KOK3_2 = Math.sqrt(3) / 2;

export function arilarKur(p, n, rnd = p.rnd) {
  const arilar = [];
  for (let i = 0; i < n; i++) {
    arilar.push({
      x: rnd() * (p.sutun - 1), y: -0.6 - rnd() * 0.4, vx: 0, vy: 0,
      hedef: -1, sure: rnd() * 1.5, is: 'gez', bekle: 0,
      aci: rnd() * Math.PI * 2, uzak: Math.sqrt(rnd()), faz: rnd() * Math.PI * 2,
      gx: rnd() * (p.sutun - 1), gy: rnd() * 2,
    });
  }
  return arilar;
}

/** Noktanın üstünde durduğu hücre (yoksa -1). */
export function hucreAt(p, x, y) {
  const s0 = Math.round(y / KOK3_2);
  let en = -1;
  let enD = 0.36; // hücre yarıçapının biraz altı
  for (let s = s0 - 1; s <= s0 + 1; s++) {
    if (s < 0 || s >= p.satir) continue;
    const c0 = Math.round(x - (s % 2 ? 0.5 : 0));
    for (let c = c0 - 1; c <= c0 + 1; c++) {
      if (c < 0 || c >= p.sutun) continue;
      const h = p.hucreler[s * p.sutun + c];
      const d = (h.x - x) ** 2 + (h.y - y) ** 2;
      if (d < enD) {
        enD = d;
        en = h.i;
      }
    }
  }
  return en;
}

// Yalnız dört yanı örülmüş hücre altıgene döner; kenar hücresini ısıtmak boşa (komşusu örülene kadar yuvarlak kalır).
// Yeterince aktıysa (biçimi oturduysa) bırak: düzensiz merkezli hücreler kusursuz altıgen olamaz.
const isiyorMu = (p, h) => h.durum === 'hucre' && h.T < AKMA - 1 && h.akmaSure < 8 && h.kapali && h.alt < ALTIGEN_ESIK + 0.1;

function hedefSec(p, ari, sayac, yapimda) {
  // 1) Isınmaya ihtiyacı olan, üstünde arı olmayan en yakın hücre.
  let en = -1;
  let enD = Infinity;
  for (const h of p.hucreler) {
    if (!isiyorMu(p, h) || sayac[h.i] >= 2) continue;
    const d = (h.x - ari.x) ** 2 + (h.y - ari.y) ** 2;
    if (d < enD) {
      enD = d;
      en = h.i;
    }
  }
  if (en >= 0) return { hedef: en, is: 'isit' };
  // 2) Örülecek hücre (aynı anda en çok üç yapım).
  if (yapimda < 3) {
    const c = cephe(p).filter((h) => sayac[h.i] === 0);
    if (c.length) {
      c.sort((a, b) => a.s - b.s || ((a.x - ari.x) ** 2 + (a.y - ari.y) ** 2) - ((b.x - ari.x) ** 2 + (b.y - ari.y) ** 2));
      return { hedef: c[0].i, is: 'or' };
    }
  }
  return { hedef: -1, is: 'gez' };
}

/**
 * Arıları bir adım ilerletir, hücre başına ısı dizisini döner (°C/s).
 * @param {{kip: 'dogal'|'elle', imlec: {x:number,y:number}|null, durgun: number}} o
 */
export function arilarAdim(p, arilar, dt, o) {
  const H = p.hucreler;
  const isi = new Float64Array(H.length);
  const sayac = new Uint8Array(H.length);
  let yapimda = H.filter((h) => h.durum === 'yapim').length;
  for (const a of arilar) if (a.hedef >= 0) sayac[a.hedef]++;

  // Elle kipte küme yarıçapı: imleç durdukça daralır.
  const kume = 0.7 + 1.7 * Math.exp(-o.durgun / 2.5);

  for (const a of arilar) {
    let tx;
    let ty;
    if (o.kip === 'elle' && o.imlec) {
      tx = o.imlec.x + Math.cos(a.aci) * a.uzak * kume;
      ty = o.imlec.y + Math.sin(a.aci) * a.uzak * kume * 0.85;
      a.is = 'isit';
      a.hedef = -1;
    } else {
      a.sure -= dt;
      const h = a.hedef >= 0 ? H[a.hedef] : null;
      const gecersiz = !h
        || (a.is === 'isit' && (h.durum !== 'hucre' || h.T > AKMA + 1 || h.akmaSure >= 8 || (h.kapali && h.alt >= ALTIGEN_ESIK + 0.1)))
        || (a.is === 'or' && h.durum !== 'bos' && h.durum !== 'yapim')
        || (a.is === 'serinlet' && h.T < AKMA - 2);
      if (h && a.is === 'isit' && h.T > AKMA + 1) {
        a.is = 'serinlet'; // aşırı ısınan hücrede kanat çırp
      } else if (gecersiz || a.sure <= 0) {
        if (a.hedef >= 0) sayac[a.hedef]--;
        Object.assign(a, hedefSec(p, a, sayac, yapimda));
        if (a.hedef >= 0) sayac[a.hedef]++;
        a.sure = 2 + p.rnd() * 2;
        a.bekle = 0;
        if (a.hedef < 0) {
          a.gx = p.rnd() * (p.sutun - 1);
          a.gy = -0.5 - p.rnd() * 0.5;
        }
      }
      const t = a.hedef >= 0 ? H[a.hedef] : null;
      tx = t ? t.x + Math.cos(a.faz) * 0.12 : a.gx;
      ty = t ? t.y + Math.sin(a.faz) * 0.12 : a.gy;
    }

    // Yönelme: hedefe ivme, sürtünme, biraz titreşim.
    const dx = tx - a.x;
    const dy = ty - a.y;
    const d = Math.hypot(dx, dy);
    const ivme = 14;
    a.vx += (dx * ivme - a.vx * 5.5) * dt + (p.rnd() - 0.5) * 0.6 * dt * 10;
    a.vy += (dy * ivme - a.vy * 5.5) * dt + (p.rnd() - 0.5) * 0.6 * dt * 10;
    const v = Math.hypot(a.vx, a.vy);
    const enHiz = 4;
    if (v > enHiz) {
      a.vx *= enHiz / v;
      a.vy *= enHiz / v;
    }
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.faz += dt * (0.8 + (a.uzak || 0.5));

    // Isı: üstünde durduğu örülmüş hücreye.
    const alti = hucreAt(p, a.x, a.y);
    a.alti = alti;
    const altH = alti >= 0 ? H[alti] : null;
    if (altH && (altH.durum === 'hucre' || altH.durum === 'yapim')) {
      const yerinde = d < 0.3;
      if (a.is === 'isit' && yerinde) isi[alti] += AYAR.ariIsi;
      else if (a.is === 'serinlet') isi[alti] -= AYAR.ariIsi * 0.6;
      else isi[alti] += 0.25; // dinlenen arının gövde ısısı
    }

    // Örme: cephedeki boş hücrenin üstünde biraz bekleyince başlar.
    if (o.kip === 'elle') {
      if (altH && altH.durum === 'bos') altH.orme += dt; // üstünde arı olan boş hücre örülmeye başlar (aşağıda)
    } else if (a.is === 'or' && a.hedef >= 0 && d < 0.25) {
      const h = H[a.hedef];
      a.bekle += dt;
      if (h.durum === 'bos' && a.bekle > 0.6 && (h.s === 0 || h.komsu.some((j) => H[j].durum === 'hucre'))) {
        or(p, h);
        yapimda++;
      }
      if (h.durum === 'hucre') a.sure = 0;
    }
  }
  if (o.kip === 'elle') {
    const c = new Set(cephe(p));
    for (const h of H) {
      if (h.durum !== 'bos') continue;
      if (c.has(h) && h.orme > 0.9 && yapimda < 5) {
        or(p, h);
        yapimda++;
      } else h.orme = Math.max(0, h.orme - dt * 0.3);
    }
  }
  return isi;
}
