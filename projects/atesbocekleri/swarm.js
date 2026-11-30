// Ateşböcekleri · Kuramoto modeli (DOM'suz). Her böceğin bir evresi (θ) ve kendi doğal hızı (ω) var.
// Yalnız görebildiği komşuları onu etkiler:  dθᵢ/dt = ωᵢ + (K / nᵢ) · Σⱼ sin(θⱼ − θᵢ)   (|xⱼ − xᵢ| < görüş).
// Evre 0'dan geçerken böcek yanar. Eşzamanlılık ölçüsü r = |⟨e^{iθ}⟩| (0: dağınık, 1: hep birlikte).
export const TAU = Math.PI * 2;

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
// Normal dağılım (Box–Muller)
const gauss = (r) => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(TAU * r());

export function createSwarm({ n = 180, period = 1.6, spread = 0.12, seed = 1, w = 1, h = 1 } = {}) {
  const r = rng(seed);
  const flies = Array.from({ length: n }, () => ({
    x: r() * w,
    y: h * (0.25 + r() * 0.7),
    vx: 0,
    vy: 0,
    th: r() * TAU,
    om: (TAU / period) * (1 + gauss(r) * spread),
    hue: r(),
    wobble: r() * TAU,
  }));
  return { flies, r, w, h, t: 0 };
}

// Bir adım: evreler komşularla bağlanır, böcekler yavaşça süzülür. Dönen: bu adımda yananların sayısı.
export function stepSwarm(S, dt, K, sight) {
  const { flies } = S;
  const n = flies.length;
  const dth = new Float32Array(n);
  const s2 = sight * sight;
  for (let i = 0; i < n; i++) {
    const a = flies[i];
    let sum = 0, cnt = 0;
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const b = flies[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      if (dx * dx + dy * dy > s2) continue;
      sum += Math.sin(b.th - a.th);
      cnt++;
    }
    dth[i] = a.om + (cnt ? (K * sum) / cnt : 0);
  }
  let flashes = 0;
  for (let i = 0; i < n; i++) {
    const a = flies[i];
    const before = a.th;
    a.th += dth[i] * dt;
    if (a.th >= TAU) {
      a.th -= TAU;
      flashes++;
    }
    if (a.th < 0) a.th += TAU;
    void before;
    // süzülme: yumuşak rastgele ivme, kenarlardan uzaklaşma
    a.wobble += dt * 0.8;
    a.vx += (Math.cos(a.wobble * 1.3 + i) * 6 + (S.r() - 0.5) * 30) * dt;
    a.vy += (Math.sin(a.wobble + i * 0.7) * 4 + (S.r() - 0.5) * 30) * dt;
    a.vx *= 0.96;
    a.vy *= 0.96;
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    if (a.x < 0) a.vx += 20 * dt;
    if (a.x > S.w) a.vx -= 20 * dt;
    if (a.y < S.h * 0.2) a.vy += 20 * dt;
    if (a.y > S.h * 0.97) a.vy -= 20 * dt;
  }
  S.t += dt;
  return flashes;
}
export function order(S) {
  let c = 0, s = 0;
  for (const f of S.flies) {
    c += Math.cos(f.th);
    s += Math.sin(f.th);
  }
  return Math.hypot(c, s) / S.flies.length;
}
// Yanma parlaklığı: evre 0'ı geçince kısa, keskin bir ışık, sonra sönüm.
export const glow = (th) => {
  const x = th < 1.2 ? th : TAU - th < 0.15 ? th - TAU : 9;
  return x > 8 ? 0 : x < 0 ? Math.exp(-((x / 0.08) ** 2)) : Math.exp(-x / 0.22);
};
