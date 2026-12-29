// Kemer sahnesinin çizimi: gökyüzü, zemin, ayaklar, kalıp, taşlar, boş yuvalar, yük, itki çizgisi. Durum tutmaz.
import { koseler } from './fizik.js';

/** Dünya → ekran ölçeği; sahne kutusunu tuvale sığdırır. */
export function olcek(k, a, w, h, ekYukseklik = 0) {
  const R = a.aciklik / 2 + a.kalinlik + 1.4;
  const x0 = -R;
  const x1 = R;
  const y0 = k.zemin - 0.5;
  const y1 = k.yukseklik + 1.4 + ekYukseklik;
  const m = Math.min(w / (x1 - x0), h / (y1 - y0));
  const ox = w / 2;
  const oy = h - (h - (y1 - y0) * m) / 2 + y0 * m;
  return { m, x: (x) => ox + x * m, y: (y) => oy - y * m, ters: (px, py) => [(px - ox) / m, (oy - py) / m] };
}

function yol(ctx, o, p) {
  ctx.beginPath();
  p.forEach(([x, y], i) => (i ? ctx.lineTo(o.x(x), o.y(y)) : ctx.moveTo(o.x(x), o.y(y))));
  ctx.closePath();
}

const TAS_RENK = ['#d8c6a4', '#d2bf9b', '#dccaa8', '#cfbb95', '#d5c3a0'];

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} s  sahne: { k, a, o, w, h, ayaklar, kalip, taslar: [{govde, i, dusus}], yuvalar: number[],
 *                     yuk, itki, itkiGoster, odak, zaman }
 */
export function ciz(ctx, s) {
  const { o, w, h, k } = s;
  // gökyüzü
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#24324a');
  g.addColorStop(0.55, '#c98d6a');
  g.addColorStop(1, '#e9c39a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // zemin
  ctx.fillStyle = '#5b4a37';
  ctx.fillRect(0, o.y(k.zemin), w, h - o.y(k.zemin));
  ctx.fillStyle = '#6d5941';
  ctx.fillRect(0, o.y(k.zemin), w, Math.max(2, 0.06 * o.m));

  // kalıp (ahşap iskele): parçalar ve altındaki dikmeler
  if (s.kalip.length) {
    ctx.save();
    for (const b of s.kalip) {
      const p = koseler(b);
      yol(ctx, o, p);
      ctx.fillStyle = '#8a5a32';
      ctx.fill();
      ctx.strokeStyle = '#5e3c1f';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // dikmeler
    const alt = Math.min(...s.kalip.map((b) => Math.min(...koseler(b).map((q) => q[1]))));
    ctx.strokeStyle = '#6e4826';
    ctx.lineWidth = Math.max(2, 0.12 * o.m);
    const sol = Math.min(...s.kalip.map((b) => b.x));
    const sag = Math.max(...s.kalip.map((b) => b.x));
    for (let x = sol; x <= sag + 1e-6; x += (sag - sol) / 4) {
      ctx.beginPath();
      ctx.moveTo(o.x(x), o.y(alt));
      ctx.lineTo(o.x(x), o.y(k.zemin));
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(o.x(sol), o.y(alt - 0.2));
    ctx.lineTo(o.x(sag), o.y(alt - 0.2));
    ctx.stroke();
    ctx.restore();
  }

  // ayaklar
  for (const b of s.ayaklar) {
    yol(ctx, o, koseler(b));
    ctx.fillStyle = '#b9a47f';
    ctx.fill();
    ctx.strokeStyle = '#6f5e44';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // taş sıraları
    const p = koseler(b);
    const ust = Math.max(...p.map((q) => q[1]));
    const sol = Math.min(...p.map((q) => q[0]));
    const sag = Math.max(...p.map((q) => q[0]));
    ctx.save();
    yol(ctx, o, p);
    ctx.clip();
    ctx.strokeStyle = 'rgba(80,64,44,0.45)';
    ctx.lineWidth = 1;
    let sira = 0;
    for (let y = k.zemin + 0.5; y < ust; y += 0.5, sira++) {
      ctx.beginPath();
      ctx.moveTo(o.x(sol), o.y(y));
      ctx.lineTo(o.x(sag), o.y(y));
      ctx.stroke();
      for (let x = sol + (sira % 2 ? 0.35 : 0.7); x < sag; x += 0.7) {
        ctx.beginPath();
        ctx.moveTo(o.x(x), o.y(y));
        ctx.lineTo(o.x(x), o.y(y - 0.5));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // boş yuvalar
  const orta = (k.taslar.length - 1) / 2;
  for (const i of s.yuvalar) {
    yol(ctx, o, k.taslar[i]);
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = i === orta ? 'rgba(255,236,190,0.95)' : 'rgba(255,240,220,0.6)';
    ctx.lineWidth = s.odak === i ? 3 : 1.5;
    ctx.stroke();
    ctx.setLineDash([]);
    if (s.odak === i) {
      ctx.fillStyle = 'rgba(255,240,210,0.18)';
      ctx.fill();
    }
    if (i === orta) {
      const c = merkez(k.taslar[i]);
      ctx.fillStyle = 'rgba(255,240,210,0.9)';
      ctx.font = `${Math.max(11, Math.min(14, 0.28 * o.m))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('kilit taşı', o.x(c[0]), o.y(c[1]) + 4);
    }
  }

  // taşlar
  for (const t of s.taslar) {
    const p = koseler(t.govde).map(([x, y]) => [x, y + (t.dusus || 0)]);
    yol(ctx, o, p);
    ctx.fillStyle = t.i === orta ? '#e6d4ae' : TAS_RENK[t.i % TAS_RENK.length];
    ctx.fill();
    ctx.strokeStyle = '#5c4b33';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // yüzeydeki ince keski izleri
    const c = merkez(p);
    ctx.strokeStyle = 'rgba(120,100,70,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(o.x(c[0]), o.y(c[1]), Math.max(2, 0.08 * o.m), 0, 2 * Math.PI);
    ctx.stroke();
  }

  // yük
  if (s.yuk) {
    const p = koseler(s.yuk.govde);
    yol(ctx, o, p);
    ctx.fillStyle = '#3b3f47';
    ctx.fill();
    ctx.strokeStyle = '#15171b';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const c = merkez(p);
    ctx.fillStyle = '#f2e6cf';
    ctx.font = `600 ${Math.max(11, Math.min(15, 0.3 * o.m))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(s.yuk.etiket, o.x(c[0]), o.y(c[1]) + 5);
  } else if (s.yukOnizleme) {
    yol(ctx, o, s.yukOnizleme);
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(30,33,40,0.85)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // itki çizgisi
  if (s.itki && s.itkiGoster) itkiCiz(ctx, o, k, s.itki);
}

function merkez(p) {
  let x = 0;
  let y = 0;
  for (const q of p) {
    x += q[0];
    y += q[1];
  }
  return [x / p.length, y / p.length];
}

function itkiCiz(ctx, o, k, it) {
  const guvenli = it.oran <= 1;
  ctx.save();
  ctx.lineWidth = Math.max(2.5, 0.07 * o.m);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = guvenli ? '#e8412f' : '#ff2d55';
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 4;
  ctx.beginPath();
  it.noktalar.forEach(([x, y], i) => (i ? ctx.lineTo(o.x(x), o.y(y)) : ctx.moveTo(o.x(x), o.y(y))));
  ctx.stroke();
  ctx.shadowBlur = 0;
  // derz noktaları
  ctx.fillStyle = '#fff4ea';
  for (const [x, y] of it.noktalar) {
    ctx.beginPath();
    ctx.arc(o.x(x), o.y(y), Math.max(2, 0.05 * o.m), 0, 2 * Math.PI);
    ctx.fill();
  }
  // mafsallar: çizginin derz kenarına en çok yaklaştığı yerler
  ctx.strokeStyle = guvenli ? '#ffd166' : '#ff2d55';
  ctx.lineWidth = 2.5;
  for (const j of it.mafsallar) {
    const [x, y] = it.noktalar[j];
    ctx.beginPath();
    ctx.arc(o.x(x), o.y(y), Math.max(6, 0.16 * o.m), 0, 2 * Math.PI);
    ctx.stroke();
  }
  // ayak tepkileri (kuvvet okları)
  const olc = (1.6 * o.m) / it.agirlik;
  // ok derz noktasından başlar, kuvvetin yönünde ayağın içine uzanır
  const ok = (x, y, fx, fy) => {
    const sx = o.x(x);
    const sy = o.y(y);
    const ex = sx + fx * olc;
    const ey = sy - fy * olc;
    ctx.strokeStyle = '#fff4ea';
    ctx.fillStyle = '#fff4ea';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    const aci = Math.atan2(ey - sy, ex - sx);
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - 9 * Math.cos(aci - 0.4), ey - 9 * Math.sin(aci - 0.4));
    ctx.lineTo(ex - 9 * Math.cos(aci + 0.4), ey - 9 * Math.sin(aci + 0.4));
    ctx.closePath();
    ctx.fill();
  };
  const [x0, y0] = it.noktalar[0];
  const [xn, yn] = it.noktalar[it.noktalar.length - 1];
  // kemerin ayağa uyguladığı kuvvet: sol ayakta (-H, -V), sağda (H, -(W-V))
  ok(x0, y0, -it.H, -it.V);
  ok(xn, yn, it.H, -(it.agirlik - it.V));
  ctx.restore();
}
