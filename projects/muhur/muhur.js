// Mühür · mum ve mühür fiziği. DOM yok; app.js ve testler kullanır.
//
// Kâğıt 48 × 48 mm'lik bir ızgara. Her hücrede mum kalınlığı h (mm), sıcaklık T (°C), is payı ve çatlak tutulur.
// Erimiş mum kalınlık farkıyla yayılır (ince film: hareketlilik ∝ akışkanlık(T) · h²), ısısını taşır, kâğıda
// ve havaya ısı verip katılaşır. Mühür bastırılınca altındaki fazla mum kazınmış harflere dolar, artanı
// kenara itilir ve orada kabarır: sıcak mum uzağa yayılır, soğuyan mum dik bir sırt yapar.

export const N = 224;
export const ALAN = 48; // mm
export const H = ALAN / N; // hücre kenarı, mm
export const HA = H * H; // hücre alanı, mm²
export const ORTAM = 22; // °C
export const R = 13; // mühür yarıçapı, mm (26 mm'lik mühür)
export const DMAX = 0.55; // kazıma derinliği, mm
export const DT = 1 / 90; // alt adım, s
export const DOKUM_T = 104; // çubuktan damlayan mumun ısısı
export const Z_EN_AZ = 0.3; // mühür ile kâğıt arasında kalabilecek en ince mum, mm

const n2 = N * N;

/** Mum ne kadar akar: 52 °C altında katı, 100 °C üstünde tam akışkan. */
export function akiskanlik(T) {
  const t = Math.min(1, Math.max(0, (T - 52) / 48));
  return t * t * (3 - 2 * t);
}

export function ruh(t) {
  // mulberry32
  let a = t >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Soğuk mum kırılırsa çatlak nereden geçer: Voronoi hücre sınırları (0..1). */
function catlakAgi(tohum) {
  const r = ruh(tohum);
  const tohumlar = [];
  for (let k = 0; k < 70; k++) tohumlar.push([r() * ALAN, r() * ALAN]);
  const ag = new Float32Array(n2);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const px = (x + 0.5) * H, py = (y + 0.5) * H;
      let d1 = 1e9, d2 = 1e9;
      for (const [sx, sy] of tohumlar) {
        const d = Math.hypot(px - sx, py - sy);
        if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
      }
      const f = d2 - d1;
      ag[y * N + x] = f < 0.32 ? 1 - f / 0.32 : 0;
    }
  }
  return ag;
}

export function yeniSim(tohum = 7) {
  return {
    h: new Float32Array(n2),
    T: new Float32Array(n2).fill(ORTAM),
    is: new Float32Array(n2),
    catlak: new Float32Array(n2),
    yapis: new Float32Array(n2),
    ag: catlakAgi(tohum),
    ruh: ruh(tohum * 7919 + 1),
    kutu: [N, N, -1, -1],
    zaman: 0,
    dokulen: 0, // mm³
    bas: null,
    olaylar: [],
    surum: 0, // her değişiklikte artar; çizim önbelleği için
  };
}

function olay(s, tur, metin) {
  s.olaylar.push({ tur, metin, zaman: s.zaman });
}

function kutuGenislet(s, x0, y0, x1, y1) {
  const k = s.kutu;
  k[0] = Math.max(1, Math.min(k[0], x0 - 2));
  k[1] = Math.max(1, Math.min(k[1], y0 - 2));
  k[2] = Math.min(N - 2, Math.max(k[2], x1 + 2));
  k[3] = Math.min(N - 2, Math.max(k[3], y1 + 2));
}

/** (x, y) mm noktasına `hacim` mm³ mum dök. Mum çubuğun ucundan ince bir akıntı olarak düşer. */
export function dok(s, x, y, hacim, T = DOKUM_T, is = 0) {
  const sig = 1.05;
  const rc = Math.ceil((3 * sig) / H);
  const cx = Math.round(x / H - 0.5), cy = Math.round(y / H - 0.5);
  let top = 0;
  for (let j = -rc; j <= rc; j++) for (let i = -rc; i <= rc; i++) {
    const gx = cx + i, gy = cy + j;
    if (gx < 1 || gy < 1 || gx > N - 2 || gy > N - 2) continue;
    const d2 = ((gx + 0.5) * H - x) ** 2 + ((gy + 0.5) * H - y) ** 2;
    top += Math.exp(-d2 / (2 * sig * sig));
  }
  if (top <= 0) return;
  for (let j = -rc; j <= rc; j++) for (let i = -rc; i <= rc; i++) {
    const gx = cx + i, gy = cy + j;
    if (gx < 1 || gy < 1 || gx > N - 2 || gy > N - 2) continue;
    const d2 = ((gx + 0.5) * H - x) ** 2 + ((gy + 0.5) * H - y) ** 2;
    const dh = (hacim * Math.exp(-d2 / (2 * sig * sig))) / (top * HA);
    const k = gy * N + gx;
    const h0 = s.h[k], h1 = h0 + dh;
    s.T[k] = h0 > 0 ? (h0 * s.T[k] + dh * T) / h1 : T;
    s.is[k] = (h0 * s.is[k] + dh * is) / h1;
    s.h[k] = h1;
  }
  s.dokulen += hacim;
  kutuGenislet(s, cx - rc, cy - rc, cx + rc, cy + rc);
  s.surum++;
}

// akış için geçici diziler
const dH = new Float32Array(n2);
const dE = new Float32Array(n2);
const dS = new Float32Array(n2);

function akis(s, dt) {
  const { h, T, is } = s;
  const [x0, y0, x1, y1] = s.kutu;
  if (x1 < x0) return;
  const temas = s.bas && !s.bas.kalkti ? s.bas.temas : null;
  const D = 0.55; // mm²/s, h = 1 mm ve tam akışkan mumda
  for (let y = y0 - 1; y <= y1 + 1; y++) {
    const r = y * N;
    for (let x = x0 - 1; x <= x1 + 1; x++) { dH[r + x] = 0; dE[r + x] = 0; dS[r + x] = 0; }
  }
  let hareket = 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * N + x;
      const hi = h[i];
      for (let yon = 0; yon < 2; yon++) {
        const j = yon === 0 ? i + 1 : i + N;
        if (yon === 0 && x >= x1 + 1) continue;
        const hj = h[j];
        if (hi < 1e-4 && hj < 1e-4) continue;
        if (temas && (temas[i] || temas[j])) continue; // mühürün altı mühürle sınırlı
        const d = hi >= hj ? i : j;
        const phi = akiskanlik(T[d]);
        if (phi <= 0) continue;
        const hb = 0.5 * (hi + hj);
        const k = Math.min((D * phi * hb * hb * dt) / HA, 0.24);
        const q = k * (hi - hj);
        if (q === 0) continue;
        dH[i] -= q; dH[j] += q;
        dE[i] -= q * T[d]; dE[j] += q * T[d];
        dS[i] -= q * is[d]; dS[j] += q * is[d];
        hareket += Math.abs(q);
      }
    }
  }
  let nx0 = N, ny0 = N, nx1 = -1, ny1 = -1;
  for (let y = y0 - 1; y <= y1 + 1; y++) {
    for (let x = x0 - 1; x <= x1 + 1; x++) {
      const i = y * N + x;
      if (dH[i] !== 0) {
        const h0 = h[i], h1 = h0 + dH[i];
        if (h1 < 1e-4) { h[i] = 0; T[i] = ORTAM; is[i] = 0; continue; }
        T[i] = (h0 * T[i] + dE[i]) / h1;
        is[i] = Math.min(1, Math.max(0, (h0 * is[i] + dS[i]) / h1));
        h[i] = h1;
      }
      if (h[i] > 0) {
        if (x < nx0) nx0 = x; if (x > nx1) nx1 = x;
        if (y < ny0) ny0 = y; if (y > ny1) ny1 = y;
      }
    }
  }
  if (nx1 >= 0) { s.kutu = [N, N, -1, -1]; kutuGenislet(s, nx0, ny0, nx1, ny1); }
  return hareket;
}

function sogu(s, dt) {
  const { h, T } = s;
  const [x0, y0, x1, y1] = s.kutu;
  const temas = s.bas && !s.bas.kalkti ? s.bas.temas : null;
  let enSicak = ORTAM;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * N + x;
      const hi = h[i];
      if (hi <= 0) continue;
      // ince mum hızlı soğur; pirinç mühür değdiği yerden ısı çeker
      // 0,25 mm'den ince mum kâğıda ısısını hemen verir: kenar donar, keskin kalır
      const k = 0.025 + 0.085 / (hi + 0.4) + (hi < 0.25 ? 0.9 * (1 - hi / 0.25) : 0) + (temas && temas[i] ? 0.22 : 0);
      T[i] += (ORTAM - T[i]) * Math.min(1, k * dt);
      if (T[i] > enSicak) enSicak = T[i];
    }
  }
  return enSicak;
}

// ——— Mühür ———

/**
 * Basmaya başla. `desen`: { S, derinlik: Float32Array(S*S), mmPx } izin göründüğü yönde (mühür yüzünün aynası),
 * -1 = mühür dışı, 0..DMAX = kazıma derinliği (izde kabartma yüksekliği).
 */
export function basBasla(s, cx, cy, desen, yagli = false) {
  const der = new Float32Array(n2).fill(-1);
  const hucreler = [];
  const uzaklik = [];
  const halka = [];
  const { S, derinlik, mmPx } = desen;
  const rc = Math.ceil((R + 9) / H);
  const gx = Math.round(cx / H - 0.5), gy = Math.round(cy / H - 0.5);
  let ust = 0;
  for (let j = -rc; j <= rc; j++) for (let i = -rc; i <= rc; i++) {
    const x = gx + i, y = gy + j;
    if (x < 1 || y < 1 || x > N - 2 || y > N - 2) continue;
    const px = (x + 0.5) * H - cx, py = (y + 0.5) * H - cy;
    const r = Math.hypot(px, py);
    const k = y * N + x;
    if (r < R) {
      // desenden çift doğrusal örnek
      const u = px / mmPx + S / 2 - 0.5, v = py / mmPx + S / 2 - 0.5;
      const u0 = Math.max(0, Math.min(S - 2, Math.floor(u))), v0 = Math.max(0, Math.min(S - 2, Math.floor(v)));
      const fu = Math.min(1, Math.max(0, u - u0)), fv = Math.min(1, Math.max(0, v - v0));
      const a = derinlik[v0 * S + u0], b = derinlik[v0 * S + u0 + 1], c = derinlik[(v0 + 1) * S + u0], d = derinlik[(v0 + 1) * S + u0 + 1];
      der[k] = Math.max(0, (a * (1 - fu) + b * fu) * (1 - fv) + (c * (1 - fu) + d * fu) * fv);
      hucreler.push(k);
      uzaklik.push(r);
      if (s.h[k] > ust) ust = s.h[k];
    } else if (r < R + 9) {
      halka.push(k, r - R, Math.atan2(py, px));
    }
  }
  // merkezden dışa sıralı: sıkışan mum mühürün altında içten dışa yayılır
  const sira = hucreler.map((k, i) => i).sort((p, q) => uzaklik[p] - uzaklik[q]);
  const sirali = Int32Array.from(sira, (i) => hucreler[i]);
  s.bas = {
    sirali,
    cx, cy, z: ust + 1.5, kuvvet: 0, basili: true, kalkti: false,
    der, hucreler, halka, temas: new Uint8Array(n2), yagli,
    V: 0, VE: 0, VS: 0, Tbas: null, zSon: null, sure: 0, temasSure: 0, yapisma: 0, TKalk: null, kabarma: 0,
    // kenardaki taşma düz bir daire olmasın: açıya göre biraz değişsin
    dalga: [s.ruh() * 6.283, s.ruh() * 6.283, s.ruh() * 6.283],
  };
  olay(s, 'bas', 'Mühür iniyor.');
  s.surum++;
}

function basAdim(s, dt) {
  const b = s.bas;
  if (!b || b.kalkti) return;
  const { h, T, is } = s;
  b.kuvvet += ((b.basili ? 1 : 0) - b.kuvvet) * Math.min(1, dt * 5);
  b.sure += dt;

  let nTemas = 0, phiTop = 0, Ttop = 0;
  for (const k of b.hucreler) {
    const lim = b.z + b.der[k];
    if (h[k] > 0.02 && h[k] >= lim - 0.03) {
      b.temas[k] = 1; nTemas++; phiTop += akiskanlik(T[k]); Ttop += T[k];
    } else b.temas[k] = 0;
  }
  if (nTemas === 0) {
    if (b.basili) b.z = Math.max(Z_EN_AZ, b.z - 30 * dt);
    return;
  }
  const phi = phiTop / nTemas;
  if (b.Tbas === null) {
    b.Tbas = Ttop / nTemas;
    b.phiBas = phi;
    olay(s, 'temas', `Mühür muma değdi: ${Math.round(b.Tbas)} °C.`);
  }
  b.temasSure += dt;
  const alan = nTemas / b.hucreler.length;
  // ince film sıkıştıkça direnç hızla artar (sıkışan film: kuvvet ∝ 1/h³)
  const ince = Math.min(1, Math.max(0, (b.z - Z_EN_AZ) / 1.1));
  // Katı topağa bastırmak onu ezer (yavaş ama durmadan iner, çatlatır). Mühürün altında soğuyup sertleşen mum
  // ise yerinden oynamaz: mühür orada durur.
  const sertBasildi = b.phiBas < 0.12;
  const hiz = sertBasildi ? 0.18 : 0.004 + 9 * phi;
  const v = (b.kuvvet * hiz * (0.12 + 0.88 * ince * ince)) / (0.45 + 0.55 * alan);
  b.z = Math.max(Z_EN_AZ, b.z - v * dt);

  // fazla mum havuzda toplanır
  let V = b.V, VE = b.VE, VS = b.VS;
  for (const k of b.hucreler) {
    const lim = b.z + b.der[k];
    if (h[k] > lim) {
      const ex = h[k] - lim;
      V += ex * HA; VE += ex * HA * T[k]; VS += ex * HA * is[k];
      h[k] = lim;
      // katılaşmış mumu zorla ezmek çatlatır
      if (sertBasildi && b.kuvvet > 0.3) s.catlak[k] = Math.min(1, s.catlak[k] + ex * 5 * (0.15 + s.ag[k]));
    }
  }
  // kazınmış harflere dolar: akışkan mum hızlı, katılaşan mum hiç dolmaz
  const Tv = V > 0 ? VE / V : ORTAM;
  const dolum = Math.min(1, (0.1 + 12 * akiskanlik(Tv)) * b.kuvvet * dt * 4);
  if (V > 0 && dolum > 0) {
    const Sv0 = VS / V;
    for (const k of b.sirali) {
      // kuru hücreye mum ancak ıslak komşusundan gelir: cephe ilerleyerek yayılır
      if (h[k] < 0.02 && h[k - 1] < 0.02 && h[k + 1] < 0.02 && h[k - N] < 0.02 && h[k + N] < 0.02) continue;
      const lim = b.z + b.der[k];
      const bos = lim - h[k];
      if (bos <= 0) continue;
      const ek = Math.min(bos * dolum, V / HA);
      if (ek <= 0) break;
      const h1 = h[k] + ek;
      T[k] = (h[k] * T[k] + ek * Tv) / h1;
      is[k] = (h[k] * is[k] + ek * Sv0) / h1;
      h[k] = h1;
      V -= ek * HA; VE -= ek * HA * Tv; VS = Math.max(0, VS - ek * HA * Sv0);
    }
  }
  // kalan kenara itilir: kabarma
  if (V > 1e-6) {
    const L = 0.55 + 3.2 * akiskanlik(Tv);
    const { halka, dalga } = b;
    let top = 0;
    const w = halkaAgirlik.length >= halka.length / 3 ? halkaAgirlik : (halkaAgirlik = new Float32Array(halka.length / 3 + 64));
    for (let m = 0, q = 0; m < halka.length; m += 3, q++) {
      const k = halka[m], dr = halka[m + 1], a = halka[m + 2];
      const dlg = 1 + 0.18 * Math.sin(3 * a + dalga[0]) + 0.12 * Math.sin(5 * a + dalga[1]) + 0.08 * Math.sin(8 * a + dalga[2]);
      const ww = Math.exp(-dr / (L * dlg)) * (h[k] > 0.05 || dr < 0.5 ? 1 : 0.4);
      w[q] = ww; top += ww;
    }
    if (top > 0) {
      const Sv = VS / V;
      for (let m = 0, q = 0; m < halka.length; m += 3, q++) {
        const k = halka[m];
        const ek = (V * w[q]) / (top * HA);
        if (ek <= 0) continue;
        const h1 = h[k] + ek;
        T[k] = (h[k] * T[k] + ek * Tv) / h1;
        is[k] = (h[k] * is[k] + ek * Sv) / h1;
        h[k] = h1;
      }
      b.kabarma += V;
      const x = Math.round(b.cx / H), y = Math.round(b.cy / H), rr = Math.ceil((R + 9) / H);
      kutuGenislet(s, x - rr, y - rr, x + rr, y + rr);
      V = 0; VE = 0; VS = 0;
    }
  }
  b.V = V; b.VE = VE; b.VS = VS;
  s.surum++;
}
let halkaAgirlik = new Float32Array(0);

/** Mühürü kaldır. Mum hâlâ çok sıcaksa mühüre yapışır ve yüzeyi yırtılır. */
export function kaldir(s) {
  const b = s.bas;
  if (!b || b.kalkti) return;
  b.basili = false;
  b.kalkti = true;
  b.zSon = b.z;
  if (b.Tbas === null) { olay(s, 'kaldir', 'Mühür muma hiç değmedi.'); s.surum++; return; }
  let st = 0, nT = 0, Tt = 0;
  for (const k of b.hucreler) {
    if (!b.temas[k]) continue;
    nT++; Tt += s.T[k];
    let y = Math.min(1, Math.max(0, (s.T[k] - 70) / 22));
    y = y * y * (3 - 2 * y) * (b.yagli ? 0.22 : 1);
    if (y <= 0.01) continue;
    // yapışan mum yüzeyden kopar: kabartmanın tepesi gider, yüzey pürüzlenir
    const kopan = y * (0.08 + 0.32 * s.ruh()) * (0.35 + b.der[k] / DMAX);
    s.h[k] = Math.max(0.02, s.h[k] - kopan);
    s.yapis[k] = Math.max(s.yapis[k], y);
    st += y;
  }
  // mühürün kenarı ızgara hücrelerinde basamaklıdır: kalkınca kenar bandını hafifçe yumuşat (mum kenarda gevşer)
  const band = [];
  for (const k of b.hucreler) {
    const x = (k % N + 0.5) * H - b.cx, y = (Math.floor(k / N) + 0.5) * H - b.cy;
    if (Math.hypot(x, y) > R - 0.6) band.push(k);
  }
  for (let m = 0; m < b.halka.length; m += 3) if (b.halka[m + 1] < 0.6) band.push(b.halka[m]);
  for (let tur = 0; tur < 2; tur++) {
    const yeni = band.map((k) => (s.h[k] * 4 + s.h[k - 1] + s.h[k + 1] + s.h[k - N] + s.h[k + N]) / 8);
    band.forEach((k, i) => { s.h[k] = yeni[i]; });
  }
  b.TKalk = nT ? Tt / nT : null;
  b.yapisma = nT ? st / nT : 0;
  b.temas.fill(0);
  if (b.yapisma > 0.12) olay(s, 'yapisti', 'Mum mühüre yapıştı; yüzey koptu.');
  else olay(s, 'kaldir', `Mühür kalktı: ${Math.round(b.TKalk)} °C.`);
  s.surum++;
}

/** Simülasyonu `sure` saniye ilerlet. Mumun en sıcak noktasını döndürür. */
export function ilerle(s, sure) {
  let enSicak = ORTAM;
  const adim = Math.max(1, Math.round(sure / DT));
  for (let a = 0; a < adim; a++) {
    basAdim(s, DT);
    if (akis(s, DT) > 1e-7) s.surum++;
    enSicak = sogu(s, DT);
    s.zaman += DT;
  }
  return enSicak;
}

/** Mum var olan bölgede ortalama ve en yüksek sıcaklık, toplam hacim. */
export function ozet(s) {
  const { h, T } = s;
  const [x0, y0, x1, y1] = s.kutu;
  let V = 0, E = 0, enSicak = ORTAM, alan = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * N + x;
    if (h[i] <= 0.01) continue;
    V += h[i] * HA; E += h[i] * HA * T[i]; alan += HA;
    if (T[i] > enSicak) enSicak = T[i];
  }
  return { hacim: V, ort: V > 0 ? E / V : ORTAM, enSicak, alan };
}

/** Mumun ağırlık merkezi (mm). */
export function merkez(s) {
  const { h } = s;
  const [x0, y0, x1, y1] = s.kutu;
  let m = 0, mx = 0, my = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const v = h[y * N + x];
    if (v <= 0) continue;
    m += v; mx += v * (x + 0.5) * H; my += v * (y + 0.5) * H;
  }
  return m > 0 ? [mx / m, my / m] : [ALAN / 2, ALAN / 2];
}

/** Mühür altındaki en sıcak nokta: karne mum katılaşınca yazılır. */
export function muhurAltiSicaklik(s) {
  const b = s.bas;
  if (!b) return ORTAM;
  let m = ORTAM;
  for (const k of b.hucreler) if (s.h[k] > 0 && s.T[k] > m) m = s.T[k];
  return m;
}

/**
 * Karne: izin desene benzerliği, derinliği, mühür alanının ne kadarının dolduğu, kenar taşması, çatlak, is, yapışma.
 */
export function karne(s) {
  const b = s.bas;
  if (!b || b.Tbas === null) return null;
  const { h } = s;
  const zf = b.zSon ?? b.z;
  // ölçüm alanı: kenardan 0,4 mm içerisi
  let n = 0, se = 0, sa = 0, see = 0, saa = 0, sea = 0, dolu = 0, yukDer = 0, yukAkt = 0, nYuk = 0, cat = 0, isT = 0, yap = 0;
  for (const k of b.hucreler) {
    const x = (k % N + 0.5) * H - b.cx, y = (Math.floor(k / N) + 0.5) * H - b.cy;
    if (Math.hypot(x, y) > R - 0.4) continue;
    const e = b.der[k];
    const a = Math.max(0, h[k] - zf);
    n++; se += e; sa += a; see += e * e; saa += a * a; sea += e * a;
    if (h[k] >= zf - 0.08) dolu++;
    if (e > DMAX * 0.6) { yukDer += e; yukAkt += a; nYuk++; }
    cat += s.catlak[k];
    isT += s.is[k];
    yap += s.yapis[k];
  }
  const kov = sea / n - (se / n) * (sa / n);
  const ve = see / n - (se / n) ** 2, va = saa / n - (sa / n) ** 2;
  const benzerlik = ve > 1e-9 && va > 1e-9 ? Math.max(0, kov / Math.sqrt(ve * va)) : 0;
  const derinlik = nYuk ? Math.min(1.2, yukAkt / yukDer) : 0;
  const doluluk = dolu / n;
  // kenar: 72 yönde mumun mühür kenarından ne kadar taştığı
  const tasma = [];
  for (let a = 0; a < 72; a++) {
    const t = (a / 72) * Math.PI * 2;
    let son = -1;
    for (let r = R - 1; r < R + 12; r += H * 0.7) {
      const x = Math.round((b.cx + Math.cos(t) * r) / H - 0.5), y = Math.round((b.cy + Math.sin(t) * r) / H - 0.5);
      if (x < 0 || y < 0 || x >= N || y >= N) break;
      if (h[y * N + x] > 0.04) son = r; else if (r > R) break;
    }
    tasma.push(son - R);
  }
  const kenarOrt = tasma.reduce((t, v) => t + v, 0) / tasma.length;
  const kenarAz = Math.min(...tasma);
  // kabarma sırtının yüksekliği: kenarın hemen dışındaki en kalın mum, izin tabanına göre
  let sirt = 0;
  for (let m = 0; m < b.halka.length; m += 3) if (b.halka[m + 1] < 3) sirt = Math.max(sirt, h[b.halka[m]] - zf);

  const catlak = Math.min(1, cat / n * 6);
  const is = isT / n;
  const yapisma = yap / n;
  const kusurlar = [];
  if (doluluk < 0.96) kusurlar.push(['eksik', `Mühürün ${Math.round((1 - doluluk) * 100)}%'ine mum yetmedi; iz eksik kaldı.`]);
  if (kenarAz < 0.25 && doluluk >= 0.96) kusurlar.push(['kenarsiz', 'Mum mühürün kenarına ancak yetti; çerçeve bir yerde kesik.']);
  if (kenarOrt > 6) kusurlar.push(['taskin', 'Mum çok taştı; iz geniş bir göletin ortasında kaldı.']);
  if (catlak > 0.08) kusurlar.push(['catlak', 'Katılaşmaya başlamış muma bastırıldı; çatladı.']);
  if (yapisma > 0.1) kusurlar.push(['yapisti', 'Mühür erken kalktı; sıcak mum yapışıp koptu.']);
  if (derinlik < 0.55 && catlak <= 0.08) kusurlar.push(['sig', 'Harfler sığ kaldı: mum dolamadan katılaştı ya da az bastırıldı.']);
  if (zf < 0.45) kusurlar.push(['ince', 'Mühürün altında çok ince mum kaldı; mektup açılırken kırılır.']);
  if (is > 0.12) kusurlar.push(['isli', 'Çubuk alev aldı; mumda is lekeleri var.']);
  const puan = Math.round(
    100 * Math.max(0, Math.min(1,
      benzerlik * 0.55 + Math.min(1, derinlik) * 0.25 + doluluk * 0.2
      - catlak * 0.6 - yapisma * 0.7 - Math.max(0, is - 0.05) * 0.6
      - (kenarOrt > 6 ? Math.min(0.2, (kenarOrt - 6) * 0.04) : 0)
      - (zf < 0.45 ? 0.08 : 0)
      - Math.max(0, 0.96 - doluluk) * 0.8,
    )),
  );
  let unvan = 'Usta işi';
  if (puan < 85) unvan = 'Temiz bir mühür';
  if (puan < 70) unvan = 'Okunur';
  if (puan < 50) unvan = 'Bulanık';
  if (puan < 30) unvan = 'Bozuk';
  return {
    puan, unvan, kusurlar,
    benzerlik, derinlik, doluluk, kenarOrt, kenarAz, sirt, catlak, is, yapisma,
    taban: zf, hacim: s.dokulen, Tbas: b.Tbas, TKalk: b.TKalk, temasSure: b.temasSure,
  };
}

// ——— Desen: harflerden kazıma derinliği ———

/**
 * Maske (1 = kazınacak) → V kesimli kazıma derinliği. Kalem çizgilerin ortasına kadar iner, kenarlara doğru eğimlidir;
 * bu yüzden mumdaki harflerin yanları ışığı yakalar. Chamfer (3-4) uzaklık dönüşümü.
 */
export function derinlikHesapla(maske, S, mmPx, egim = 0.85) {
  const INF = 1e9;
  const d = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) d[i] = maske[i] > 0.5 ? INF : 0;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x;
    if (d[i] === 0) continue;
    let m = d[i];
    if (x > 0) m = Math.min(m, d[i - 1] + 3);
    if (y > 0) {
      m = Math.min(m, d[i - S] + 3);
      if (x > 0) m = Math.min(m, d[i - S - 1] + 4);
      if (x < S - 1) m = Math.min(m, d[i - S + 1] + 4);
    }
    d[i] = m;
  }
  for (let y = S - 1; y >= 0; y--) for (let x = S - 1; x >= 0; x--) {
    const i = y * S + x;
    if (d[i] === 0) continue;
    let m = d[i];
    if (x < S - 1) m = Math.min(m, d[i + 1] + 3);
    if (y < S - 1) {
      m = Math.min(m, d[i + S] + 3);
      if (x < S - 1) m = Math.min(m, d[i + S + 1] + 4);
      if (x > 0) m = Math.min(m, d[i + S - 1] + 4);
    }
    d[i] = m;
  }
  const out = new Float32Array(S * S);
  const c = (S - 1) / 2, rMax = R / mmPx;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x;
    if (Math.hypot(x - c, y - c) > rMax) { out[i] = -1; continue; }
    if (d[i] === 0) continue;
    // maske kenarındaki kenar yumuşatması (0..1) yarım pikseli temsil eder
    const mm = (d[i] / 3 - 0.5 + maske[i] * 0.5) * mmPx;
    out[i] = Math.min(DMAX, Math.max(0, mm * egim + 0.04));
  }
  return out;
}
