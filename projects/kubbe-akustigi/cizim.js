// Çizim: kubbe kesiti, ışın animasyonu, ekogram ve bant başına yankı süresi. Durum tutmaz.
import { carp, BANT_ADI, C } from './akustik.js';

const TAS = '#d9c7a3';
const TAS_KOYU = '#8c7a5b';
const KAYNAK = '#ffb347';
const DINLEYICI = '#7fd1c7';
const YAZI = '#cbbfa6';
const SOLUK = '#7d725f';

/** Kesit ölçeği: metreden piksele. Dönüş: {x(r), y(z), m (px/m), ters(px,py)}. */
export function kesitOlcek(a, w, h, pay = 28) {
  const gen = 2 * a.R;
  const yuk = a.H + a.D;
  const m = Math.min((w - 2 * pay) / gen, (h - 2 * pay) / yuk);
  const ox = w / 2;
  const oy = h - pay - (h - 2 * pay - yuk * m) / 2;
  return {
    m,
    x: (r) => ox + r * m,
    y: (z) => oy - z * m,
    ters: (px, py) => [(px - ox) / m, (oy - py) / m],
  };
}

/** Yapının kesit çizgisi (sol döşeme köşesinden saat yönünde). */
function kesitYolu(ctx, a, o) {
  ctx.beginPath();
  ctx.moveTo(o.x(-a.R), o.y(0));
  ctx.lineTo(o.x(-a.R), o.y(a.H));
  ctx.ellipse(o.x(0), o.y(a.H), a.R * o.m, a.D * o.m, 0, Math.PI, 2 * Math.PI);
  ctx.lineTo(o.x(a.R), o.y(0));
  ctx.closePath();
}

export function kesitCiz(ctx, a, { w, h, secili = null, isinlar = null, zaman = 0 }) {
  const o = kesitOlcek(a, w, h);
  ctx.clearRect(0, 0, w, h);
  // iç hava
  const g = ctx.createRadialGradient(o.x(0), o.y(a.H), 0, o.x(0), o.y(a.H * 0.6), (a.R + a.D) * o.m);
  g.addColorStop(0, '#2a2419');
  g.addColorStop(1, '#16130e');
  kesitYolu(ctx, a, o);
  ctx.fillStyle = g;
  ctx.fill();

  // ışınlar (animasyon)
  if (isinlar) isinCiz(ctx, a, o, isinlar, zaman);

  // duvar ve kubbe: kalın taş çizgi, kasnakta pencereler
  ctx.lineWidth = Math.max(4, 0.5 * o.m);
  ctx.strokeStyle = TAS;
  ctx.lineJoin = 'round';
  kesitYolu(ctx, a, o);
  ctx.stroke();
  if (a.pencere > 0 && a.H > 1) {
    ctx.strokeStyle = '#6fa3c7';
    ctx.lineWidth = Math.max(3, 0.35 * o.m);
    const pz = a.H * 0.62;
    const ph = Math.min(a.H * 0.5, 3.5) * Math.min(1, a.pencere / 0.25);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(o.x(s * a.R), o.y(pz - ph / 2));
      ctx.lineTo(o.x(s * a.R), o.y(pz + ph / 2));
      ctx.stroke();
    }
  }
  // döşeme: halı ya da mermer, kalabalık
  ctx.fillStyle = a.zemin === 'hali' ? '#8e2f2a' : a.zemin === 'doseme' ? '#7a5634' : '#bdb6a6';
  ctx.fillRect(o.x(-a.R), o.y(0), 2 * a.R * o.m, Math.max(3, 0.25 * o.m));
  if (a.kisi > 0) {
    const f = Math.min(1, (a.kisi * 0.6) / (Math.PI * a.R * a.R));
    const adet = Math.round(f * 60);
    ctx.fillStyle = '#5f5546';
    for (let i = 0; i < adet; i++) {
      const r = -a.R + 0.6 + ((i + 0.5) / adet) * (2 * a.R - 1.2);
      ctx.beginPath();
      ctx.arc(o.x(r), o.y(0.5), Math.max(1.5, 0.22 * o.m), 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  // ölçü: tepe yüksekliği
  ctx.fillStyle = SOLUK;
  ctx.font = '11px system-ui, sans-serif';
  const ust = `${(a.H + a.D).toFixed(0)} m`;
  const sagda = o.x(a.R) + 8 + ctx.measureText(ust).width < w - 4;
  ctx.textAlign = sagda ? 'left' : 'right';
  ctx.fillText(ust, sagda ? o.x(a.R) + 8 : w - 6, o.y(a.H + a.D) + (sagda ? 4 : -8));
  ctx.textAlign = 'center';
  ctx.fillText(`${(2 * a.R).toFixed(0)} m`, o.x(0), o.y(0) + 18);

  // kaynak ve dinleyici
  isaret(ctx, o, a.kaynak, KAYNAK, 'Kaynak', secili === 'kaynak');
  isaret(ctx, o, a.dinleyici, DINLEYICI, 'Dinleyici', secili === 'dinleyici');
}

function isaret(ctx, o, [r, z], renk, ad, secili) {
  const x = o.x(r);
  const y = o.y(z);
  ctx.beginPath();
  ctx.arc(x, y, secili ? 9 : 7, 0, 2 * Math.PI);
  ctx.fillStyle = renk;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = secili ? '#fff' : '#0e0c09';
  ctx.stroke();
  ctx.fillStyle = renk;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(ad, x, y - 14);
}

/**
 * Kesit düzleminde (y = 0) yansıyan ışınlar: her biri {noktalar: [[r, z, t]…]}. Yalnız düz yansıma; dalga
 * cephesinin kubbede nasıl toplandığını göstermek için.
 */
export function kesitIsinlari(a, adet = 240, tMax = 0.35) {
  const out = [];
  for (let i = 0; i < adet; i++) {
    const aci = (2 * Math.PI * (i + 0.5)) / adet;
    let dx = Math.cos(aci);
    let dz = Math.sin(aci);
    let px = a.kaynak[0];
    let pz = a.kaynak[1];
    let t = 0;
    const nok = [[px, pz, 0]];
    for (let k = 0; k < 40 && t < tMax; k++) {
      const h = carp(a, px, 0, pz, dx, 0, dz);
      if (!h) break;
      px += dx * h[0];
      pz += dz * h[0];
      t += h[0] / C;
      nok.push([px, pz, t]);
      const dn = dx * h[1] + dz * h[3];
      dx -= 2 * dn * h[1];
      dz -= 2 * dn * h[3];
    }
    out.push(nok);
  }
  return out;
}

function isinCiz(ctx, a, o, isinlar, zaman) {
  ctx.save();
  ctx.lineWidth = 1;
  for (const nok of isinlar) {
    // iz: ışının şimdiye kadar aldığı yol, soluk
    ctx.beginPath();
    ctx.moveTo(o.x(nok[0][0]), o.y(nok[0][1]));
    let son = null;
    let yans = 0;
    for (let k = 1; k < nok.length; k++) {
      const [r1, z1, t1] = nok[k];
      const [r0, z0, t0] = nok[k - 1];
      if (t1 <= zaman) {
        ctx.lineTo(o.x(r1), o.y(z1));
        yans = k;
      } else {
        const f = (zaman - t0) / (t1 - t0);
        son = [r0 + (r1 - r0) * f, z0 + (z1 - z0) * f];
        ctx.lineTo(o.x(son[0]), o.y(son[1]));
        break;
      }
    }
    ctx.strokeStyle = 'rgba(255, 196, 120, 0.06)';
    ctx.stroke();
    if (son) {
      ctx.fillStyle = ['#ffd27a', '#ffb347', '#ff8c5a', '#e8617a', '#b06ad9'][Math.min(4, yans)];
      ctx.fillRect(o.x(son[0]) - 1.5, o.y(son[1]) - 1.5, 3, 3);
    }
  }
  ctx.restore();
}

/**
 * Ekogram: dinleyiciye varan enerji (500–1000 Hz, doğrudan sese göre dB), 0–`pencere` s; üstünde Schroeder
 * sönüm eğrisi ve bulunan yankılar.
 */
export function ekogramCiz(ctx, eko, olc, { w, h, pencere = 1 }) {
  ctx.clearRect(0, 0, w, h);
  const sol = 40;
  const sag = 10;
  const ust = 12;
  const alt = 22;
  const gw = w - sol - sag;
  const gh = h - ust - alt;
  const X = (t) => sol + (t / pencere) * gw;
  const ALT_DB = -60;
  const Y = (db) => ust + (Math.max(ALT_DB, Math.min(0, db)) / ALT_DB) * gh;
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillStyle = SOLUK;
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.lineWidth = 1;
  ctx.textAlign = 'right';
  for (let db = 0; db >= ALT_DB; db -= 20) {
    ctx.beginPath();
    ctx.moveTo(sol, Y(db));
    ctx.lineTo(w - sag, Y(db));
    ctx.stroke();
    ctx.fillText(`${db}`, sol - 5, Y(db) + 3);
  }
  ctx.textAlign = 'center';
  const adim = pencere <= 1 ? 0.1 : pencere <= 3 ? 0.5 : 1;
  for (let t = 0; X(t) < X(pencere) - 44; t += adim) {
    ctx.fillText(pencere <= 1 ? `${Math.round(t * 1000)}` : `${t.toFixed(1)}`, X(t), h - 6);
  }
  ctx.textAlign = 'right';
  ctx.fillText(pencere <= 1 ? `${Math.round(pencere * 1000)} ms` : `${pencere} s`, w - sag, h - 6);
  if (!eko) return;
  const { E, dt, dogrudan } = eko;
  const ref = dogrudan.I;
  // varışlar: 1 ms'lik çubuklar
  ctx.fillStyle = 'rgba(255, 179, 71, 0.75)';
  const n = Math.min(E[2].length, Math.ceil(pencere / dt));
  for (let i = 0; i < n; i++) {
    const v = (E[2][i] + E[3][i]) / 2;
    if (v <= 0) continue;
    const db = 10 * Math.log10(v / ref);
    if (db < ALT_DB) continue;
    const x = X(i * dt);
    ctx.fillRect(x, Y(db), Math.max(1, gw / n), Y(ALT_DB) - Y(db));
  }
  // doğrudan ses
  ctx.fillStyle = DINLEYICI;
  ctx.fillRect(X(dogrudan.t) - 1, Y(0), 2.5, Y(ALT_DB) - Y(0));
  // sönüm eğrisi
  if (olc?.edc) {
    ctx.strokeStyle = '#f5ecd8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < Math.min(olc.edc.length, n); i += 2) {
      const x = X(i * dt);
      const y = Y(olc.edc[i]);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // yankılar
  for (const y of olc?.yankilar ?? []) {
    const t = dogrudan.t + y.t;
    if (t > pencere) continue;
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath();
    ctx.moveTo(X(t), Y(y.duzey) - 4);
    ctx.lineTo(X(t) - 5, Y(y.duzey) - 13);
    ctx.lineTo(X(t) + 5, Y(y.duzey) - 13);
    ctx.fill();
    ctx.fillStyle = '#ffb0b0';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(y.t * 1000)} ms`, X(t), Y(y.duzey) - 16);
  }
}

/** Bant başına yankı süresi: Sabine (çerçeve) ve ışınlardan ölçülen T30 (dolu). */
export function rtCiz(ctx, sabine, olc, { w, h }) {
  ctx.clearRect(0, 0, w, h);
  const sol = 30;
  const alt = 18;
  const ust = 8;
  const gh = h - ust - alt;
  const tum = [...sabine, ...(olc?.bant ?? []).map((b) => b.t30 ?? 0)];
  const enUst = Math.max(2, Math.ceil(Math.max(...tum) / 2) * 2);
  const Y = (v) => ust + gh - (v / enUst) * gh;
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillStyle = SOLUK;
  ctx.textAlign = 'right';
  for (const v of [0, enUst / 2, enUst]) {
    ctx.fillText(`${v}`, sol - 5, Y(v) + 3);
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.beginPath();
    ctx.moveTo(sol, Y(v));
    ctx.lineTo(w - 4, Y(v));
    ctx.stroke();
  }
  const bw = (w - sol - 8) / sabine.length;
  ctx.textAlign = 'center';
  sabine.forEach((s, b) => {
    const x = sol + b * bw + bw * 0.2;
    const ww = bw * 0.6;
    const t30 = olc?.bant[b]?.t30;
    if (t30) {
      ctx.fillStyle = 'rgba(255, 179, 71, 0.8)';
      ctx.fillRect(x, Y(t30), ww, Y(0) - Y(t30));
    }
    ctx.strokeStyle = TAS;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 2, Y(s), ww + 4, Y(0) - Y(s));
    ctx.fillStyle = YAZI;
    ctx.fillText(BANT_ADI[b], x + ww / 2, h - 5);
  });
}

export { TAS_KOYU };
