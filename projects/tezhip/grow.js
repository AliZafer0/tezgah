// Tezhip · desen üreticisi (DOM'suz). Bir simetri diliminde (kama) sarmal dallar büyütülür; dal uçlarına
// rumi, hatayi, yaprak ve gonca konur. Çizimde dilim döndürülüp aynalanarak bütün yüzeye çoğaltılır.
// Çakışmalar kaba bir doluluk ızgarasıyla önlenir.

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// Alan: "semse" (n kollu, dilimli kenarlı madalyon) ya da "pafta" (dikdörtgen, dört katlı ayna).
export function domain(layout, n, R) {
  if (layout === 'pafta') {
    const W = R * 1.5, H = R;
    return {
      n: 2,
      copies: [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => ({ rot: 0, sx, sy })),
      inside: (x, y) => Math.abs(x) < W - R * 0.08 && Math.abs(y) < H - R * 0.08,
      inWedge: (x, y) => x >= 0 && y >= 0,
      W,
      H,
    };
  }
  const lobe = (a) => 1 - 0.06 * (0.5 + 0.5 * Math.cos(a * n * 2));
  const copies = [];
  for (let k = 0; k < n; k++) for (const sy of [1, -1]) copies.push({ rot: (k * 2 * Math.PI) / n, sx: 1, sy });
  return {
    n,
    copies,
    lobe,
    inside: (x, y) => Math.hypot(x, y) < R * 0.9 * lobe(Math.atan2(y, x)),
    // aynanın çevresinde küçük pay: dallar eksende kendi aynasıyla buluşur (tezhipte olduğu gibi)
    inWedge: (x, y) => {
      const a = Math.atan2(y, x);
      return a >= -0.04 && a <= Math.PI / n + 0.04;
    },
  };
}

export function grow({ layout = 'semse', n = 8, density = 0.6, seed = 1, R = 300 } = {}) {
  const r = rng(seed);
  const D = domain(layout, n, R);
  const cell = R * 0.032;
  const occ = new Map();
  const key = (x, y) => `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
  const free = (x, y, id, rad = 0) => {
    for (let dx = -rad; dx <= rad; dx += cell)
      for (let dy = -rad; dy <= rad; dy += cell) {
        const o = occ.get(key(x + dx, y + dy));
        if (o !== undefined && o !== id) return false;
      }
    return true;
  };
  const mark = (x, y, id, rad = 0) => {
    for (let dx = -rad; dx <= rad; dx += cell) for (let dy = -rad; dy <= rad; dy += cell) occ.set(key(x + dx, y + dy), id);
  };
  const ok = (x, y) => D.inside(x, y) && D.inWedge(x, y);
  // merkez gülü için yer ayır
  mark(0, 0, -1, R * 0.12);
  const stems = [];
  const motifs = [];
  let nextId = 0;
  const kinds = ['rumi', 'hatayi', 'yaprak', 'gonca'];
  // Bir sarmal dal: eğrilik adım adım artar (helezon), ara sıra ters yönde yan dal verir.
  function spiral(x, y, h, kappa, len, depth) {
    const id = nextId++;
    const pts = [[x, y]];
    const ds = R * 0.012;
    let k = kappa;
    let steps = Math.round(len / ds);
    let branchAt = 6 + Math.floor(r() * 6);
    for (let i = 0; i < steps; i++) {
      h += k * ds;
      k *= 1.028;
      const nx = x + Math.cos(h) * ds, ny = y + Math.sin(h) * ds;
      if (!ok(nx, ny) || !free(nx, ny, id)) break;
      x = nx;
      y = ny;
      pts.push([x, y]);
      if (i > 2) mark(x, y, id);
      if (depth < 3 && i === branchAt && density > r() * 0.9) {
        // yan dal: ters kıvrım, daha kısa
        const side = h + (k > 0 ? -1 : 1) * (0.6 + r() * 0.4);
        spiral(x, y, side, -Math.sign(k) * (0.012 + r() * 0.01) * (300 / R), len * (0.45 + r() * 0.2), depth + 1);
        branchAt += 8 + Math.floor(r() * 8);
      }
      if (Math.abs(k) * R > 22) break;
    }
    if (pts.length < 4) return;
    stems.push({ pts, w: Math.max(1.2, (3 - depth) * 0.9) * (R / 300) });
    // uçta motif
    const kind = depth === 0 ? (r() < 0.6 ? 'hatayi' : 'rumi') : kinds[Math.floor(r() * (depth === 1 ? 2 : 4))];
    const size = R * (kind === 'hatayi' ? 0.075 : kind === 'rumi' ? 0.065 : 0.045) * (1 - depth * 0.12);
    if (free(x, y, id, size * 0.6) && D.inside(x + Math.cos(h) * size, y + Math.sin(h) * size)) {
      mark(x, y, id, size * 0.6);
      motifs.push({ kind, x, y, a: h, s: size, flip: kappa > 0 ? 1 : -1 });
    }
  }
  const seeds = Math.round((3 + density * 6) * (layout === 'pafta' ? 1.8 : 1));
  const span = layout === 'pafta' ? Math.PI / 2 : Math.PI / n;
  for (let i = 0; i < seeds; i++) {
    const a = span * (0.15 + 0.7 * r());
    const rr = R * (0.16 + r() * (layout === 'pafta' ? 0.7 : 0.35));
    const x = Math.cos(a) * rr * (layout === 'pafta' ? 1.4 : 1), y = Math.sin(a) * rr;
    if (!ok(x, y)) continue;
    spiral(x, y, a + (r() - 0.5) * 1.6, (r() < 0.5 ? -1 : 1) * (0.008 + r() * 0.008) * (300 / R), R * (0.55 + r() * 0.45), 0);
  }
  // boşluklara küçük goncalar (halkâr serpintisi)
  for (let i = 0; i < 18 * density; i++) {
    const a = span * r();
    const rr = R * (0.15 + r() * 0.8);
    const x = Math.cos(a) * rr * (layout === 'pafta' ? 1.5 : 1), y = Math.sin(a) * rr;
    if (ok(x, y) && free(x, y, -2, R * 0.06)) {
      mark(x, y, -2, R * 0.02);
      motifs.push({ kind: 'nokta', x, y, a: r() * 6.28, s: R * 0.012, flip: 1 });
    }
  }
  return { D, stems, motifs, R, layout, n };
}
