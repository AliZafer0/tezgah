// Dikiş çizgileri: düzleştirme, simetri, hazır yorgan desenleri ve adres satırı kodlaması.
// Koordinatlar kumaşa göre 0..1'dir (x genişlik, y yükseklik); kumaşın en/boy oranı ORAN'dır.

export const ORAN = 1.5;

/** Chaikin köşe kesme: elle çizilmiş titrek çizgiyi yumuşatır, uçları korur. */
export function yumusat(nokta, tur = 2) {
  let p = nokta;
  for (let t = 0; t < tur && p.length > 2; t++) {
    const q = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, ay] = p[i], [bx, by] = p[i + 1];
      q.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
    }
    q.push(p[p.length - 1]);
    p = q;
  }
  return p;
}

/** Çok yakın noktaları atar (kodlamayı kısaltır, çizimi değiştirmez). */
export function seyrelt(nokta, enAz = 0.004) {
  if (nokta.length < 3) return nokta.slice();
  const q = [nokta[0]];
  for (let i = 1; i < nokta.length - 1; i++) {
    const [x, y] = q[q.length - 1];
    if (Math.hypot((nokta[i][0] - x) * ORAN, nokta[i][1] - y) >= enAz) q.push(nokta[i]);
  }
  q.push(nokta[nokta.length - 1]);
  return q;
}

export const SIMETRILER = ['yok', 'ayna', 'dort'];

/** Bir çizginin simetri kopyalarını (kendisi dahil) döner. */
export function simetrik(cizgi, tur) {
  const ayna = (f) => cizgi.map(([x, y]) => f(x, y));
  if (tur === 'ayna') return [cizgi, ayna((x, y) => [1 - x, y])];
  if (tur === 'dort') return [cizgi, ayna((x, y) => [1 - x, y]), ayna((x, y) => [x, 1 - y]), ayna((x, y) => [1 - x, 1 - y])];
  return [cizgi];
}

// --- hazır desenler (yükseklik birimiyle çizilir: X ∈ [0, ORAN], Y ∈ [0, 1]) ---

const normal = (c) => c.map(([X, Y]) => [X / ORAN, Y]);

function dikdortgen(m) {
  return [[m, m], [ORAN - m, m], [ORAN - m, 1 - m], [m, 1 - m], [m, m]];
}

function elips(cx, cy, rx, ry, n = 96, r = () => 1) {
  const c = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    c.push([cx + Math.cos(a) * rx * r(a), cy + Math.sin(a) * ry * r(a)]);
  }
  return c;
}

function yay(cx, cy, r, a0, a1, n = 32) {
  const c = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    c.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return c;
}

/** Liang–Barsky: doğru parçasını dikdörtgene kırpar; dışarıdaysa null. */
export function kirp(x0, y0, x1, y1, [minX, minY, maxX, maxY]) {
  let t0 = 0, t1 = 1;
  const dx = x1 - x0, dy = y1 - y0;
  for (const [p, q] of [[-dx, x0 - minX], [dx, maxX - x0], [-dy, y0 - minY], [dy, maxY - y0]]) {
    if (p === 0) { if (q < 0) return null; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return null; if (r > t0) t0 = r; }
    else { if (r < t0) return null; if (r < t1) t1 = r; }
  }
  return [[x0 + t0 * dx, y0 + t0 * dy], [x0 + t1 * dx, y0 + t1 * dy]];
}

function baklavaIzgara(kutu, aralik) {
  const c = [];
  const [minX, minY, maxX, maxY] = kutu;
  const uz = maxX - minX + maxY - minY;
  for (let k = -uz; k <= uz; k += aralik) {
    for (const yon of [1, -1]) {
      // X = minX + k + yon·(Y - minY)
      const p = kirp(minX + k - yon * 2, minY - 2, minX + k + yon * 2, minY + 2, kutu);
      if (p) c.push(p);
    }
  }
  return c;
}

export const DESENLER = {
  bos: { ad: 'Boş kumaş', uret: () => [] },
  baklava: {
    ad: 'Baklava',
    uret() {
      const m = 0.07, m2 = 0.105;
      return [dikdortgen(m), dikdortgen(m2), ...baklavaIzgara([m2, m2, ORAN - m2, 1 - m2], 0.13)].map(normal);
    },
  },
  gobek: {
    ad: 'Göbek',
    uret() {
      const m = 0.06, m2 = 0.09, cx = ORAN / 2, cy = 0.5;
      const c = [dikdortgen(m), dikdortgen(m2)];
      // göbeği saran baklava
      c.push([[cx - 0.6, cy], [cx, cy - 0.37], [cx + 0.6, cy], [cx, cy + 0.37], [cx - 0.6, cy]]);
      c.push(elips(cx, cy, 0.3, 0.22, 160, (a) => 1 + 0.12 * Math.cos(8 * a)));
      c.push(elips(cx, cy, 0.17, 0.13));
      c.push(elips(cx, cy, 0.07, 0.07, 64, (a) => 1 + 0.25 * Math.cos(6 * a)));
      // köşebentler
      for (const [x, y, a0] of [[m2, m2, 0], [ORAN - m2, m2, Math.PI / 2], [ORAN - m2, 1 - m2, Math.PI], [m2, 1 - m2, -Math.PI / 2]]) {
        for (const r of [0.1, 0.16, 0.22]) c.push(yay(x, y, r, a0, a0 + Math.PI / 2));
      }
      return c.map(normal);
    },
  },
  dalga: {
    ad: 'Dalga',
    uret() {
      const m = 0.07;
      const c = [dikdortgen(m)];
      for (let y0 = m + 0.08; y0 < 1 - m - 0.04; y0 += 0.085) {
        const d = [];
        for (let X = m; X <= ORAN - m + 1e-9; X += 0.01) d.push([X, y0 + 0.028 * Math.sin(((X - m) / 0.2) * Math.PI * 2)]);
        c.push(d);
      }
      return c.map(normal);
    },
  },
};

// --- adres satırı: her koordinat 12 bit → 2 karakter ---

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export function kodla(cizgiler) {
  return cizgiler.map((c) => c.map(([x, y]) => {
    let s = '';
    for (const v of [x, y]) {
      const q = Math.max(0, Math.min(4095, Math.round(v * 4095)));
      s += ABC[q >> 6] + ABC[q & 63];
    }
    return s;
  }).join('')).join('.');
}

export function coz(metin) {
  if (!metin) return [];
  const cizgiler = [];
  for (const parca of metin.split('.')) {
    if (parca.length < 8 || parca.length % 4 !== 0) continue;
    const c = [];
    for (let i = 0; i < parca.length; i += 4) {
      const v = [0, 2].map((k) => (ABC.indexOf(parca[i + k]) << 6) | ABC.indexOf(parca[i + k + 1]));
      if (v.some((n) => n < 0)) { c.length = 0; break; }
      c.push([v[0] / 4095, v[1] / 4095]);
    }
    if (c.length >= 2) cizgiler.push(c);
  }
  return cizgiler;
}
