// Kum saati: cam maskesi ve yerçekimi yönü değişebilen düşen kum hücresel otomatı (DOM'suz).
// Izgara kum saatinin kendi çerçevesindedir; saat dönünce yerçekimi bu çerçevede döner.

export const WALL = 255;
// Sekiz yön; açı = k·45°, y aşağı doğru artar.
const DX = [1, 1, 0, -1, -1, -1, 0, 1];
const DY = [0, 1, 1, 1, 0, -1, -1, -1];

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Camın yarı genişliği. `d`: boğazdan uzaklık (satır), `L`: haznenin boyu. Boğazdan dik bir huni
// açılır (satır başına 0,72 hücre, düşeyden ~36°): kum camın üstünde kalmasın, kayıp boğaza insin.
// Haznenin uzak yarısı elips bir kapakla kapanır.
export const FUNNEL = 0.72;
export function halfWidth(d, L, neck, R) {
  if (d >= L) return 0;
  const c = 0.5 * L, a = L - c;
  const cap = d < c ? R : R * Math.sqrt(Math.max(0, 1 - ((d - c) / a) ** 2));
  return Math.min(neck / 2 + FUNNEL * d, cap);
}

export function createGlass({ W = 101, H = 181, neck = 2, R = 46 } = {}) {
  const grid = new Uint8Array(W * H);
  const cx = W / 2, mid = H / 2;
  for (let y = 0; y < H; y++) {
    const r = halfWidth(Math.abs(y + 0.5 - mid), mid - 1, neck, R);
    for (let x = 0; x < W; x++) {
      const inside = Math.abs(x + 0.5 - cx) <= r;
      if (!inside) grid[y * W + x] = WALL;
    }
  }
  return { W, H, neck, R, grid, moved: new Uint32Array(W * H), stamp: 0, gate: 1, mid: Math.floor(mid), top: 0, bottom: 0, through: 0 };
}

// Kumu üst haznenin boğaza yakın kısmından başlayarak doldurur (dinlenmiş yığın gibi).
// `frac`: üst haznenin dolma oranı. Tane renkleri 1..6 arası tonlar.
export function fillTop(g, frac, rnd) {
  const { W, grid, mid } = g;
  let cap = 0;
  for (let y = 0; y < mid; y++) for (let x = 0; x < W; x++) if (grid[y * W + x] !== WALL) cap++;
  let n = Math.round(cap * frac);
  for (let y = mid - 1; y >= 0 && n > 0; y--) {
    for (let x = 0; x < W && n > 0; x++) {
      const i = y * W + x;
      if (grid[i] === 0) {
        grid[i] = 1 + Math.floor(rnd() * 6);
        n--;
      }
    }
  }
  count(g);
  return g;
}
export function count(g) {
  const { W, H, grid, mid } = g;
  let top = 0, bottom = 0;
  for (let i = 0; i < W * H; i++) {
    const v = grid[i];
    if (v && v !== WALL) (i / W < mid ? top++ : bottom++);
  }
  g.top = top;
  g.bottom = bottom;
  return g;
}

// Bir adım. (gx, gy): kum saati çerçevesinde yerçekimi. Her tane en çok bir kez yer değiştirir.
// Dönüş: boğazdan aşağı (+) ya da yukarı (−) geçen net tane sayısı.
export function step(g, gx, gy, rnd) {
  const { W, H, grid, moved, mid } = g;
  const st = ++g.stamp;
  const a = Math.atan2(gy, gx);
  const f = ((a / (Math.PI / 4)) % 8 + 8) % 8;
  const k0 = Math.floor(f), fr = f - k0;
  let net = 0;
  let pass = true; // bu tane bu adımda boğazdan geçebilir mi?
  const free = (x, y) => x >= 0 && y >= 0 && x < W && y < H && grid[y * W + x] === 0;
  const tryMove = (x, y, k) => {
    const d = (k + 8) % 8, nx = x + DX[d], ny = y + DY[d];
    if (!free(nx, ny)) return -1;
    if (!pass && y < mid !== ny < mid) return -1;
    // köşegen giderken iki yanı da duvarsa camın köşesinden sızma
    if (DX[d] && DY[d] && grid[y * W + nx] === WALL && grid[ny * W + x] === WALL) return -1;
    return ny * W + nx;
  };
  const visit = (x, y) => {
    const i = y * W + x;
    const v = grid[i];
    if (!v || v === WALL || moved[i] === st) return;
    // Boğaz kapısı: boğazdaki tane her adımda ancak `gate` olasılığıyla geçer. Gerçek kum boğazda
    // kemerlenir, takılır, çözülür; akış hızı yığının yüksekliğinden bağımsız kalır (Beverloo).
    pass = g.gate >= 1 || (y !== mid - 1 && y !== mid) || rnd() < g.gate;
    const k = rnd() < fr ? k0 + 1 : k0; // açıyı sekiz yöne olasılıkla yuvarla
    const s = rnd() < 0.5 ? 1 : -1;
    let j = tryMove(x, y, k);
    if (j < 0) j = tryMove(x, y, k + s);
    if (j < 0) j = tryMove(x, y, k - s);
    if (j < 0) {
      // kenardan kayma: yandaki hücre boş ve onun altı da boşsa yana geç (yığını yatırır)
      for (const t of [s, -s]) {
        const side = tryMove(x, y, k + 2 * t);
        if (side < 0) continue;
        const sx = side % W, sy = (side - sx) / W;
        if (tryMove(sx, sy, k) >= 0) {
          j = side;
          break;
        }
      }
    }
    if (j < 0) return;
    grid[j] = v;
    grid[i] = 0;
    moved[j] = st;
    const y2 = (j - (j % W)) / W;
    if (y < mid && y2 >= mid) net++;
    else if (y >= mid && y2 < mid) net--;
  };
  // Tarama sırası: yerçekiminin gösterdiği uçtan başla, böylece alttaki tane önce yer açar.
  const flip = st & 1;
  if (Math.abs(gy) >= Math.abs(gx)) {
    for (let r = 0; r < H; r++) {
      const y = gy > 0 ? H - 1 - r : r;
      const lr = (r + flip) & 1;
      for (let c = 0; c < W; c++) visit(lr ? c : W - 1 - c, y);
    }
  } else {
    for (let c = 0; c < W; c++) {
      const x = gx > 0 ? W - 1 - c : c;
      const ud = (c + flip) & 1;
      for (let r = 0; r < H; r++) visit(x, ud ? r : H - 1 - r);
    }
  }
  g.top -= net;
  g.bottom += net;
  g.through += net;
  return net;
}
