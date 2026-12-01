// Tavla Zarı: zarların katı cisim fiziği (DOM'suz).
// Her zar bir küp: konum, dönüş (kuaterniyon), doğrusal ve açısal hız. Tahta y = 0 düzlemi,
// kenarlar x = ±W ve z = ±D düzlemleri. Çarpışma köşe bazlı: tahtaya ya da kenara giren her köşeye
// sekme (restitution) ve sürtünme itmesi uygulanır. Küpün eylemsizliği her eksende aynıdır (m·s²/6),
// bu yüzden dünya ekseninde tek bir skalerle hesaplanır.

export const SIZE = 1;
const H = SIZE / 2;
const MASS = 1;
const INV_I = 6 / (MASS * SIZE * SIZE); // küp için ters eylemsizlik (skaler)
const G = -30; // birim/s² (zar 1 birim; görsel olarak gerçekçi bir düşüş hızı)
const E_FLOOR = 0.42, E_WALL = 0.55, MU = 0.45;
const CORNERS = [];
for (const x of [-H, H]) for (const y of [-H, H]) for (const z of [-H, H]) CORNERS.push([x, y, z]);

// Yüzler: yerel normal → değer. Karşılıklı yüzlerin toplamı 7.
export const FACES = [
  { n: [0, 1, 0], v: 1 }, { n: [0, -1, 0], v: 6 },
  { n: [1, 0, 0], v: 2 }, { n: [-1, 0, 0], v: 5 },
  { n: [0, 0, 1], v: 3 }, { n: [0, 0, -1], v: 4 },
];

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

// ---------- kuaterniyon ----------
export function rotate(q, v) {
  const [x, y, z, w] = q;
  const ix = w * v[0] + y * v[2] - z * v[1];
  const iy = w * v[1] + z * v[0] - x * v[2];
  const iz = w * v[2] + x * v[1] - y * v[0];
  const iw = -x * v[0] - y * v[1] - z * v[2];
  return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
}
function normalize(q) {
  const l = Math.hypot(...q) || 1;
  q[0] /= l; q[1] /= l; q[2] /= l; q[3] /= l;
}
function randomQuat(r) {
  const u1 = r(), u2 = r() * 2 * Math.PI, u3 = r() * 2 * Math.PI;
  const a = Math.sqrt(1 - u1), b = Math.sqrt(u1);
  return [a * Math.sin(u2), a * Math.cos(u2), b * Math.sin(u3), b * Math.cos(u3)];
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// ---------- dünya ----------
export function createWorld({ W = 6, D = 3.6, count = 2 } = {}) {
  return { W, D, dice: Array.from({ length: count }, () => ({ x: [0, H, 0], q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0], still: 0, asleep: true })), hits: [] };
}

/** Zarları sol kenardan, rastgele dönüş ve hızla tahtaya fırlatır. */
export function throwDice(world, r) {
  world.dice.forEach((d, i) => {
    d.x = [-world.W + 1.1, 2.2 + r() * 1.4, (i - (world.dice.length - 1) / 2) * 1.6 + (r() - 0.5) * 1.2];
    d.q = randomQuat(r);
    d.v = [9 + r() * 5, 1 + r() * 3, (r() - 0.5) * 4];
    const s = 14 + r() * 14;
    const ax = [r() - 0.5, r() - 0.5, r() - 0.5];
    const l = Math.hypot(...ax) || 1;
    d.w = ax.map((c) => (c / l) * s);
    d.still = 0;
    d.asleep = false;
  });
  world.hits.length = 0;
}

function impulse(d, p, n, e, hitList, kind) {
  const r = [p[0] - d.x[0], p[1] - d.x[1], p[2] - d.x[2]];
  const wr = cross(d.w, r);
  const vp = [d.v[0] + wr[0], d.v[1] + wr[1], d.v[2] + wr[2]];
  const vn = dot(vp, n);
  if (vn >= 0) return;
  const rn = cross(r, n);
  const j = (-(1 + (vn > -0.6 ? 0 : e)) * vn) / (1 / MASS + INV_I * dot(rn, rn));
  for (let k = 0; k < 3; k++) d.v[k] += (j * n[k]) / MASS;
  const tj = cross(r, n);
  for (let k = 0; k < 3; k++) d.w[k] += INV_I * j * tj[k];
  if (-vn > 1.2) hitList.push({ kind, speed: -vn });
  // sürtünme
  const wr2 = cross(d.w, r);
  const vp2 = [d.v[0] + wr2[0], d.v[1] + wr2[1], d.v[2] + wr2[2]];
  const vn2 = dot(vp2, n);
  const vt = [vp2[0] - vn2 * n[0], vp2[1] - vn2 * n[1], vp2[2] - vn2 * n[2]];
  const lt = Math.hypot(...vt);
  if (lt < 1e-6) return;
  const t = vt.map((c) => c / lt);
  const rt = cross(r, t);
  let jt = -lt / (1 / MASS + INV_I * dot(rt, rt));
  jt = Math.max(jt, -MU * j);
  for (let k = 0; k < 3; k++) d.v[k] += (jt * t[k]) / MASS;
  const tt = cross(r, t);
  for (let k = 0; k < 3; k++) d.w[k] += INV_I * jt * tt[k];
}

/** Bir zaman adımı. Çarpışma sesleri için world.hits'e {kind, speed} eklenir. */
export function step(world, dt) {
  const { W, D, dice } = world;
  for (const d of dice) {
    if (d.asleep) continue;
    d.v[1] += G * dt;
    for (let k = 0; k < 3; k++) d.x[k] += d.v[k] * dt;
    const [wx, wy, wz] = d.w, q = d.q;
    q[0] += 0.5 * dt * (wx * q[3] + wy * q[2] - wz * q[1]);
    q[1] += 0.5 * dt * (wy * q[3] + wz * q[0] - wx * q[2]);
    q[2] += 0.5 * dt * (wz * q[3] + wx * q[1] - wy * q[0]);
    q[3] += 0.5 * dt * (-wx * q[0] - wy * q[1] - wz * q[2]);
    normalize(q);

    // köşe çarpışmaları: tahta ve dört kenar
    // Temas, en alt köşe tahtaya 0,01 birimden yakınsa sayılır: düz yatan zar karede bir değip
    // bir değmeyebilir; sayaç bu yüzden sıfırlanmasın.
    let floorContact = false;
    for (const c of CORNERS) {
      const rc = rotate(d.q, c);
      const p = [d.x[0] + rc[0], d.x[1] + rc[1], d.x[2] + rc[2]];
      if (p[1] < 0.01) floorContact = true;
      if (p[1] < 0) {
        d.x[1] -= p[1] * 0.9;
        impulse(d, p, [0, 1, 0], E_FLOOR, world.hits, 'floor');
      }
      if (p[0] > W) { d.x[0] -= (p[0] - W) * 0.9; impulse(d, p, [-1, 0, 0], E_WALL, world.hits, 'wall'); }
      if (p[0] < -W) { d.x[0] += (-W - p[0]) * 0.9; impulse(d, p, [1, 0, 0], E_WALL, world.hits, 'wall'); }
      if (p[2] > D) { d.x[2] -= (p[2] - D) * 0.9; impulse(d, p, [0, 0, -1], E_WALL, world.hits, 'wall'); }
      if (p[2] < -D) { d.x[2] += (-D - p[2]) * 0.9; impulse(d, p, [0, 0, 1], E_WALL, world.hits, 'wall'); }
    }
    // tahtada yuvarlanırken hafif sönüm (keçe yüzey)
    if (floorContact) {
      const k = Math.exp(-1.6 * dt);
      for (let i = 0; i < 3; i++) d.w[i] *= k;
      d.v[0] *= Math.exp(-0.6 * dt);
      d.v[2] *= Math.exp(-0.6 * dt);
    }
    // Durma ölçüsü: yatay hız + dönme. Düşey hız yerçekiminden her karede oluşur, sayılmaz.
    const sp = Math.hypot(d.v[0], d.v[2]) + Math.hypot(...d.w) * 0.35;
    d.still = floorContact && sp < 0.2 ? d.still + dt : 0;
    if (d.still > 0.35) {
      d.asleep = true;
      d.v = [0, 0, 0];
      d.w = [0, 0, 0];
    }
  }
  // zar–zar: yaklaşık küre itmesi (zarlar birbirinin içinden geçmesin)
  for (let i = 0; i < dice.length; i++) {
    for (let j = i + 1; j < dice.length; j++) {
      const a = dice[i], b = dice[j];
      const dx = [b.x[0] - a.x[0], b.x[1] - a.x[1], b.x[2] - a.x[2]];
      const dist = Math.hypot(...dx), R = SIZE * 1.08;
      if (dist >= R || dist < 1e-6) continue;
      const n = dx.map((c) => c / dist), push = (R - dist) / 2;
      for (let k = 0; k < 3; k++) { a.x[k] -= n[k] * push; b.x[k] += n[k] * push; }
      const rel = dot([b.v[0] - a.v[0], b.v[1] - a.v[1], b.v[2] - a.v[2]], n);
      // yalnız gerçek bir çarpışma zarları uyandırır; yan yana duran zarların küçük itişmesi uyandırmaz
      if (rel < -0.3) {
        const jn = -(1 + 0.4) * rel / 2;
        for (let k = 0; k < 3; k++) { a.v[k] -= jn * n[k]; b.v[k] += jn * n[k]; }
        if (-rel > 1.2) world.hits.push({ kind: 'dice', speed: -rel });
        a.asleep = b.asleep = false;
        a.still = b.still = 0;
      }
    }
  }
}

export const settled = (world) => world.dice.every((d) => d.asleep);

/** Üste bakan yüz ve ne kadar düz durduğu (1 = tam düz). up < 0.96 ise zar "kırık" sayılır. */
export function topFace(d) {
  let best = null;
  for (const f of FACES) {
    const up = rotate(d.q, f.n)[1];
    if (!best || up > best.up) best = { value: f.v, up };
  }
  return { value: best.value, flat: best.up, broken: best.up < 0.96 };
}

/** Atışı sonuna kadar simüle eder (hareket azaltma ve testler için). */
export function simulate(world, dt = 1 / 240, maxT = 12) {
  for (let t = 0; t < maxT && !settled(world); t += dt) step(world, dt);
  return world.dice.map(topFace);
}

// ---------- tavla adları ----------
const AD = { 1: 'yek', 2: 'dü', 3: 'se', 4: 'cihar', 5: 'beş', 6: 'şeş' };
const CIFT = { 1: 'hepyek', 2: 'dubara', 3: 'dü se', 4: 'dört cihar', 5: 'dü beş', 6: 'düşeş' };
/** İki zarın tavladaki adı: büyük önce (şeş beş), çiftlerin kendi adı (dubara, düşeş). */
export function rollName(a, b) {
  if (a === b) return CIFT[a];
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return `${AD[hi]} ${AD[lo]}`;
}
export const isCelebration = (a, b) => (a === 6 && b === 5) || (a === 5 && b === 6) || (a === 6 && b === 6);
