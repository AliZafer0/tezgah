// Kapalıçarşı · çarşının örülmesi, görüş alanı ve yol bulma (DOM'suz; Node'da da çalışır).
// Izgara: tek sayılı hücreler sokak, aradakiler duvar. Önce özyinelemeli geri izlemeyle tek yollu bir
// labirent örülür, sonra bazı duvarlar delinerek çarşıya özgü döngüler (alternatif sokaklar) açılır.
export const WALL = 0, ROAD = 1, SHOP = 2, GATE = 3;

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function weave(seed, cols = 41, rows = 29) {
  const r = rng(seed);
  const W = cols, H = rows;
  const g = new Uint8Array(W * H);
  const at = (x, y) => y * W + x;
  // özyinelemeli geri izleme (yığınla)
  const sx = 1 + 2 * Math.floor(((W - 1) / 2) * 0.5), sy = 1 + 2 * Math.floor(((H - 1) / 2) * 0.5);
  const stack = [[sx, sy]];
  g[at(sx, sy)] = ROAD;
  const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const opts = dirs.filter(([dx, dy]) => {
      const nx = x + dx, ny = y + dy;
      return nx > 0 && ny > 0 && nx < W - 1 && ny < H - 1 && !g[at(nx, ny)];
    });
    if (!opts.length) {
      stack.pop();
      continue;
    }
    const [dx, dy] = opts[Math.floor(r() * opts.length)];
    g[at(x + dx / 2, y + dy / 2)] = ROAD;
    g[at(x + dx, y + dy)] = ROAD;
    stack.push([x + dx, y + dy]);
  }
  // döngüler: iç duvarların bir kısmı delinir (çarşıda bir yere birden çok yoldan varılır)
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      if (g[at(x, y)]) continue;
      const hor = g[at(x - 1, y)] && g[at(x + 1, y)] && !g[at(x, y - 1)] && !g[at(x, y + 1)];
      const ver = g[at(x, y - 1)] && g[at(x, y + 1)] && !g[at(x - 1, y)] && !g[at(x + 1, y)];
      if ((hor || ver) && r() < 0.07) g[at(x, y)] = ROAD;
    }
  // dükkânlar: çıkmaz sokakların ucu
  const shops = [];
  for (let y = 1; y < H - 1; y += 2)
    for (let x = 1; x < W - 1; x += 2) {
      if (x === sx && y === sy) continue;
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => g[at(x + dx, y + dy)]).length;
      if (n === 1) shops.push([x, y]);
    }
  // dükkânların bir kısmı (en çok 12): başlangıçtan uzak olanlara öncelik verilmez, karışık seçilir
  shops.sort(() => r() - 0.5);
  const chosen = shops.slice(0, Math.min(12, shops.length));
  for (const [x, y] of chosen) g[at(x, y)] = SHOP;
  // çıkış: kenardaki bir sokağın dışındaki duvar kapı olur; başlangıçtan en uzak (yol uzunluğu) olanlardan biri
  const dist = bfs(g, W, H, sx, sy);
  const edges = [];
  for (let x = 1; x < W - 1; x += 2) {
    edges.push([x, 0, x, 1]);
    edges.push([x, H - 1, x, H - 2]);
  }
  for (let y = 1; y < H - 1; y += 2) {
    edges.push([0, y, 1, y]);
    edges.push([W - 1, y, W - 2, y]);
  }
  edges.sort((a, b) => dist[at(b[2], b[3])] - dist[at(a[2], a[3])]);
  const far = edges.slice(0, Math.max(4, Math.floor(edges.length * 0.2)));
  const [gx, gy] = far[Math.floor(r() * far.length)];
  g[at(gx, gy)] = GATE;
  return { W, H, g, start: [sx, sy], gate: [gx, gy], shops: chosen, seed };
}

export function passable(m, x, y) {
  return x >= 0 && y >= 0 && x < m.W && y < m.H && m.g[y * m.W + x] !== WALL;
}
export function bfs(g, W, H, sx, sy) {
  const d = new Int32Array(W * H).fill(-1);
  const q = [sx + sy * W];
  d[sx + sy * W] = 0;
  for (let i = 0; i < q.length; i++) {
    const p = q[i];
    const x = p % W, y = (p / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const n = nx + ny * W;
      if (!g[n] || d[n] >= 0) continue;
      d[n] = d[p] + 1;
      q.push(n);
    }
  }
  return d;
}
// A*: Manhattan sezgisel; ok(x,y) geçilebilir hücreyi söyler. Yol [[x,y],...] (başlangıç hariç) ya da null.
export function astar(m, from, to, ok = (x, y) => passable(m, x, y)) {
  const { W } = m;
  const key = (x, y) => y * W + x;
  const h = (x, y) => Math.abs(x - to[0]) + Math.abs(y - to[1]);
  const open = [[h(...from), 0, from[0], from[1]]];
  const came = new Map();
  const cost = new Map([[key(...from), 0]]);
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
    const [, c, x, y] = open.splice(bi, 1)[0];
    if (x === to[0] && y === to[1]) {
      const path = [];
      let k = key(x, y);
      while (came.has(k)) {
        path.unshift([k % W, (k / W) | 0]);
        k = came.get(k);
      }
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!ok(nx, ny)) continue;
      const nk = key(nx, ny);
      if (cost.has(nk) && cost.get(nk) <= c + 1) continue;
      cost.set(nk, c + 1);
      came.set(nk, key(x, y));
      open.push([c + 1 + h(nx, ny), c + 1, nx, ny]);
    }
  }
  return null;
}
// Görüş alanı: fenerin yarıçapı içinde, aradaki duvarlara takılmayan hücreler (Bresenham ışınları).
export function fov(m, px, py, radius) {
  const seen = new Set();
  const R2 = radius * radius;
  for (let y = py - radius; y <= py + radius; y++)
    for (let x = px - radius; x <= px + radius; x++) {
      if (x < 0 || y < 0 || x >= m.W || y >= m.H) continue;
      if ((x - px) ** 2 + (y - py) ** 2 > R2) continue;
      // ışın: (px,py) → (x,y); hedef dışındaki duvar ışını keser
      let x0 = px, y0 = py;
      const dx = Math.abs(x - px), dy = -Math.abs(y - py);
      const sxn = px < x ? 1 : -1, syn = py < y ? 1 : -1;
      let err = dx + dy, clear = true;
      while (!(x0 === x && y0 === y)) {
        if (!(x0 === px && y0 === py) && m.g[y0 * m.W + x0] === WALL) {
          clear = false;
          break;
        }
        const e2 = 2 * err;
        if (e2 >= dy) ((err += dy), (x0 += sxn));
        if (e2 <= dx) ((err += dx), (y0 += syn));
      }
      if (clear) seen.add(y * m.W + x);
    }
  return seen;
}
export const compass = (dx, dy) => {
  const a = (Math.atan2(-dy, dx) * 180) / Math.PI;
  const names = ['doğuda', 'kuzeydoğuda', 'kuzeyde', 'kuzeybatıda', 'batıda', 'güneybatıda', 'güneyde', 'güneydoğuda'];
  return names[(Math.round(((a + 360) % 360) / 45)) % 8];
};
