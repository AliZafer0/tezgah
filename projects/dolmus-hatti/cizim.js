// Çizim: halka hat (stadyum biçimli yol, duraklar, bekleyenler, araçlar), zaman–uzay çizelgesi (Marey) ve
// aralık şeridi. Yalnız Canvas 2D.
import { DURAKLAR, UZUNLUK, KAPASITE, ileri } from './hat.js';

export const RENKLER = ['#f2b705', '#4cc3d9', '#ef5b5b', '#7bd389', '#b08cf2', '#ff9f43', '#5b8def', '#f78fb3', '#c7d36f', '#4fd1b5', '#e0a96d', '#9aa5b1'];

/** Stadyum biçimli yol: konumdan (m) noktaya ve yöne. */
export function yolGeometrisi(w, h, k) {
  const payX = 104 * k; // yanlardaki durak adları için
  const payY = 66 * k;
  const r = Math.max(30, Math.min(h / 2 - payY, w * 0.22));
  const cx = w / 2;
  const cy = h / 2;
  const duz = Math.max(0, w - 2 * payX - 2 * r);
  const cevre = 2 * duz + 2 * Math.PI * r;
  /** u ∈ [0, cevre): üst düz kenarın solundan saat yönünde. */
  function nokta(x) {
    let u = ((x / UZUNLUK) * cevre) % cevre;
    const sol = cx - duz / 2;
    const sag = cx + duz / 2;
    if (u < duz) return { x: sol + u, y: cy - r, a: 0 };
    u -= duz;
    if (u < Math.PI * r) {
      const t = u / r - Math.PI / 2;
      return { x: sag + r * Math.cos(t), y: cy + r * Math.sin(t), a: t + Math.PI / 2 };
    }
    u -= Math.PI * r;
    if (u < duz) return { x: sag - u, y: cy + r, a: Math.PI };
    u -= duz;
    const t = u / r + Math.PI / 2;
    return { x: sol + r * Math.cos(t), y: cy + r * Math.sin(t), a: t + Math.PI / 2 };
  }
  return { r, cx, cy, duz, cevre, nokta };
}

function yolCiz(ctx, g) {
  ctx.beginPath();
  for (let i = 0; i <= 240; i++) {
    const p = g.nokta((UZUNLUK * i) / 240);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
}

/**
 * Halka görünüm.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} h benzetim
 * @param {{w: number, h: number, secili: number|null, olcek: number}} o
 */
export function halkaCiz(ctx, h, o) {
  const { w, h: yuk } = o;
  const k = o.olcek;
  ctx.clearRect(0, 0, w, yuk);
  const g = yolGeometrisi(w, yuk, k);
  // asfalt
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#2b3138';
  ctx.lineWidth = 22 * k;
  yolCiz(ctx, g);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(242, 183, 5, 0.45)';
  ctx.lineWidth = 1.2 * k;
  ctx.setLineDash([7 * k, 9 * k]);
  yolCiz(ctx, g);
  ctx.stroke();
  ctx.setLineDash([]);

  // duraklar ve bekleyenler
  ctx.font = `${11.5 * k}px system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  for (const [i, d] of h.duraklar.entries()) {
    const p = g.nokta(d.x);
    const nx = Math.cos(p.a - Math.PI / 2);
    const ny = Math.sin(p.a - Math.PI / 2);
    // dışa doğru birim vektör (yolun solu = dış)
    const ox = p.x + nx * 17 * k;
    const oy = p.y + ny * 17 * k;
    ctx.fillStyle = i === 0 ? '#f2b705' : '#e8edf2';
    ctx.fillRect(ox - 4 * k, oy - 4 * k, 8 * k, 8 * k);
    // bekleyen yolcular: dışa doğru nokta sütunu
    const n = d.bekleyen.length;
    const goster = Math.min(n, 10);
    ctx.fillStyle = n > 8 ? '#ef5b5b' : '#c9d3dc';
    for (let j = 0; j < goster; j++) {
      const sira = Math.floor(j / 2);
      const yan = (j % 2) * 2 - 1;
      const px = ox + nx * (10 + sira * 5.5) * k + -ny * yan * 3 * k;
      const py = oy + ny * (10 + sira * 5.5) * k + nx * yan * 3 * k;
      ctx.beginPath();
      ctx.arc(px, py, 1.9 * k, 0, Math.PI * 2);
      ctx.fill();
    }
    // ad
    const lx = ox + nx * (24 + Math.ceil(goster / 2) * 5.5) * k;
    const ly = oy + ny * (24 + Math.ceil(goster / 2) * 5.5) * k;
    ctx.fillStyle = '#9fb0bf';
    const metin = n > 10 ? `${d.ad} · ${n}` : d.ad;
    const gen = ctx.measureText(metin).width;
    // sola, sağa ya da ortaya yaslı; tuvalin dışına taşmasın
    let sx = nx > 0.35 ? lx : nx < -0.35 ? lx - gen : lx - gen / 2;
    sx = Math.max(3, Math.min(w - gen - 3, sx));
    const sy = Math.max(8 * k, Math.min(yuk - 8 * k, ly));
    ctx.textAlign = 'left';
    ctx.fillText(metin, sx, sy);
  }

  // araçlar
  for (const v of h.araclar) {
    const p = g.nokta(v.x);
    const renk = RENKLER[v.no % RENKLER.length];
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.a);
    const sec = o.secili === v.no;
    if (sec) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2 * k;
      ctx.strokeRect(-13 * k, -8 * k, 26 * k, 16 * k);
    }
    ctx.fillStyle = renk;
    yuvarlak(ctx, -11 * k, -6 * k, 22 * k, 12 * k, 3 * k);
    ctx.fill();
    // doluluk: koltuk şeridi
    const dol = v.yolcular.length / KAPASITE;
    ctx.fillStyle = 'rgba(15, 20, 25, 0.75)';
    ctx.fillRect(-8 * k, -2.5 * k, 16 * k, 5 * k);
    ctx.fillStyle = dol >= 1 ? '#ef5b5b' : '#f4f7fa';
    ctx.fillRect(-8 * k, -2.5 * k, 16 * k * dol, 5 * k);
    // ön far
    ctx.fillStyle = '#fff6c8';
    ctx.fillRect(9 * k, -5 * k, 2 * k, 3 * k);
    ctx.fillRect(9 * k, 2 * k, 2 * k, 3 * k);
    ctx.restore();
    // numara ve durum
    const nx = Math.cos(p.a + Math.PI / 2);
    const ny = Math.sin(p.a + Math.PI / 2);
    ctx.fillStyle = renk;
    ctx.font = `600 ${11 * k}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    const ek = v.gecikme > 0 ? ' ⚠' : v.durum === 'tutma' ? ' ⏸' : '';
    ctx.fillText(`${v.no + 1}${ek}`, p.x + nx * 20 * k, p.y + ny * 20 * k);
  }

  // ortada aralık şeridi
  araSeritCiz(ctx, h, g.cx - g.duz / 2 - g.r * 0.35, g.cy - 10 * k, g.duz + g.r * 0.7, 20 * k, k);
}

function yuvarlak(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Araçlar arası aralıkların şeridi: eşitse her parça aynı boyda. */
function araSeritCiz(ctx, h, x, y, w, yuk, k) {
  const sirali = [...h.araclar].sort((a, b) => b.x - a.x);
  const n = sirali.length;
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(x, y, w, yuk);
  let ux = x;
  for (let i = 0; i < n; i++) {
    const v = sirali[i];
    const arka = sirali[(i + 1) % n];
    const d = n === 1 ? UZUNLUK : ileri(arka.x, v.x) || (i === n - 1 ? UZUNLUK : 0);
    const pw = (d / UZUNLUK) * w;
    ctx.fillStyle = RENKLER[v.no % RENKLER.length];
    ctx.globalAlpha = 0.85;
    ctx.fillRect(ux + 0.5, y, Math.max(0, pw - 1), yuk);
    ctx.globalAlpha = 1;
    ux += pw;
  }
  // eşit aralık işaretleri
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  for (let i = 1; i < n; i++) {
    const px = x + (w * i) / n;
    ctx.beginPath();
    ctx.moveTo(px, y - 4 * k);
    ctx.lineTo(px, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#9fb0bf';
  ctx.font = `${11 * k}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(w > 420 ? 'araçlar arası uzaklık · eşit olsa her parça çentikler arasını doldurur' : 'araçlar arası uzaklık', x + w / 2, y + yuk + 6 * k);
  ctx.textBaseline = 'middle';
}

/**
 * Zaman–uzay çizelgesi: yatay eksen zaman (son `pencere` saniye), dikey eksen hattaki konum.
 * Araçların izleri birbirine yaklaşıp tek çizgide birleşiyorsa araçlar kümelenmiştir.
 */
export function mareyCiz(ctx, h, o) {
  const { w, h: yuk, secili, pencere } = o;
  const k = o.olcek;
  ctx.clearRect(0, 0, w, yuk);
  const sol = 92 * k;
  const sag = 12 * k;
  const ust = 10 * k;
  const alt = 24 * k;
  const gw = w - sol - sag;
  const gh = yuk - ust - alt;
  const t1 = Math.max(h.t, pencere);
  const t0 = t1 - pencere;
  const X = (t) => sol + ((t - t0) / pencere) * gw;
  const Y = (x) => ust + (x / UZUNLUK) * gh;
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  ctx.fillRect(sol, ust, gw, gh);
  // duraklar
  ctx.font = `${10.5 * k}px system-ui, sans-serif`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  // adlar sığmıyorsa (dar ekran) yalnız birer atlayarak yazılır
  const atla = gh / DURAKLAR.length < 13 * k ? 2 : 1;
  for (const [i, d] of DURAKLAR.entries()) {
    ctx.strokeStyle = i === 0 ? 'rgba(242,183,5,0.35)' : 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sol, Y(d.x));
    ctx.lineTo(sol + gw, Y(d.x));
    ctx.stroke();
    ctx.fillStyle = '#7f909f';
    if (i % atla === 0) ctx.fillText(d.ad, sol - 6 * k, Y(d.x));
  }
  // zaman çentikleri: 5 dakikada bir
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#7f909f';
  for (let t = Math.ceil(t0 / 300) * 300; t <= t1; t += 300) {
    const px = X(t);
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.moveTo(px, ust);
    ctx.lineTo(px, ust + gh);
    ctx.stroke();
    ctx.fillText(saat(t), px, ust + gh + 6 * k);
  }
  // izler
  ctx.save();
  ctx.beginPath();
  ctx.rect(sol, ust, gw, gh);
  ctx.clip();
  const sirala = [...h.araclar].sort((a, b) => (a.no === secili) - (b.no === secili));
  for (const v of sirala) {
    const iz = v.iz;
    ctx.strokeStyle = RENKLER[v.no % RENKLER.length];
    ctx.lineWidth = (v.no === secili ? 2.6 : 1.4) * k;
    ctx.globalAlpha = secili == null || v.no === secili ? 0.95 : 0.45;
    ctx.beginPath();
    let onceki = null;
    for (let i = 0; i < iz.length; i += 2) {
      const t = iz[i];
      if (t < t0 - 10) continue;
      const x = iz[i + 1];
      if (onceki === null || x < onceki - UZUNLUK / 2) ctx.moveTo(X(t), Y(x));
      else ctx.lineTo(X(t), Y(x));
      onceki = x;
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function saat(t) {
  // Benzetim 07:00'de başlar
  const dk = Math.floor(t / 60) + 7 * 60;
  return `${String(Math.floor(dk / 60) % 24).padStart(2, '0')}:${String(dk % 60).padStart(2, '0')}`;
}
