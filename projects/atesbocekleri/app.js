// Ateşböcekleri: karanlık bir bahçede kendiliğinden eşzamanlanan ışıklar. Model swarm.js'te.
import { createSwarm, stepSwarm, order, glow, TAU } from './swarm.js';

const $ = (s) => document.querySelector(s);
const cv = $('#bahce');
const ctx = cv.getContext('2d');
const status = $('#status');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const say = (t) => (status.textContent = t);

const S = { K: 1.5, sight: 220, spread: 0.12, n: 180 };
(() => {
  if (!location.hash.slice(1)) return;
  const [k, s, sp, n] = location.hash.slice(1).split('.').map(Number);
  if (k >= 0 && k <= 30) S.K = k / 10;
  if (s >= 40 && s <= 600) S.sight = s;
  if (sp >= 0 && sp <= 30) S.spread = sp / 100;
  if (n >= 40 && n <= 320) S.n = n;
})();
const writeHash = () => history.replaceState(null, '', `#${Math.round(S.K * 10)}.${S.sight}.${Math.round(S.spread * 100)}.${S.n}`);

let w = 0, h = 0, dpr = 1, swarm = null, scene = null, sprite = null;
function layout() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  w = cv.clientWidth;
  h = cv.clientHeight;
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  scene = null;
  if (swarm) ((swarm.w = w), (swarm.h = h));
  else reset();
}
function reset(seed = (Math.random() * 1e9) | 0) {
  swarm = createSwarm({ n: S.n, spread: S.spread, seed, w, h });
  hist.fill(0);
}
// Işık lekesi: yumuşak hale + parlak çekirdek (bir kez çizilir, "lighter" ile üst üste eklenir)
function makeSprite() {
  const r = 48;
  const c = document.createElement('canvas');
  c.width = c.height = r * 2;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, 'rgba(255,255,210,1)');
  grad.addColorStop(0.08, 'rgba(230,255,120,0.9)');
  grad.addColorStop(0.25, 'rgba(170,240,60,0.32)');
  grad.addColorStop(0.6, 'rgba(110,200,40,0.08)');
  grad.addColorStop(1, 'rgba(90,180,30,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, r * 2, r * 2);
  sprite = c;
}
// Bahçe: gece göğü, yıldızlar, ay, uzak tepe, ağaç ve çimen siluetleri (bir kez çizilir)
function makeScene() {
  const c = document.createElement('canvas');
  c.width = cv.width;
  c.height = cv.height;
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#060b1c');
  sky.addColorStop(0.6, '#0b1a2a');
  sky.addColorStop(1, '#0a1712');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  let s = 11;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(220,230,255,${0.15 + r() * 0.6})`;
    g.fillRect(r() * w, r() * h * 0.55, r() < 0.1 ? 1.6 : 1, r() < 0.1 ? 1.6 : 1);
  }
  const mx = w * 0.78, my = h * 0.16;
  const moon = g.createRadialGradient(mx, my, 6, mx, my, 90);
  moon.addColorStop(0, 'rgba(255,248,220,0.9)');
  moon.addColorStop(0.25, 'rgba(255,248,220,0.15)');
  moon.addColorStop(1, 'rgba(255,248,220,0)');
  g.fillStyle = moon;
  g.fillRect(mx - 100, my - 100, 200, 200);
  g.fillStyle = '#f5ecd0';
  g.beginPath();
  g.arc(mx, my, 18, 0, TAU);
  g.fill();
  g.fillStyle = '#0b1a2a';
  g.beginPath();
  g.arc(mx + 8, my - 4, 16, 0, TAU);
  g.fill();
  // uzak tepeler
  g.fillStyle = '#0a1620';
  g.beginPath();
  g.moveTo(0, h * 0.62);
  for (let x = 0; x <= w; x += 10) g.lineTo(x, h * 0.6 - Math.sin(x * 0.004) * 30 - Math.sin(x * 0.013) * 10);
  g.lineTo(w, h);
  g.lineTo(0, h);
  g.fill();
  // ağaçlar: dallanan siluetler
  const tree = (x, y, len, ang, depth, width) => {
    if (depth === 0 || len < 4) {
      g.fillStyle = '#04080a';
      g.beginPath();
      g.arc(x, y, 5 + r() * 9, 0, TAU);
      g.fill();
      return;
    }
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    g.strokeStyle = '#04080a';
    g.lineWidth = width;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x2, y2);
    g.stroke();
    tree(x2, y2, len * (0.7 + r() * 0.1), ang - 0.35 - r() * 0.3, depth - 1, width * 0.7);
    tree(x2, y2, len * (0.7 + r() * 0.1), ang + 0.3 + r() * 0.3, depth - 1, width * 0.7);
  };
  tree(w * 0.08, h, h * 0.2, -Math.PI / 2 + 0.08, 8, 16);
  tree(w * 0.93, h, h * 0.16, -Math.PI / 2 - 0.1, 7, 12);
  // çimen
  g.fillStyle = '#03070a';
  g.fillRect(0, h - 26, w, 26);
  g.strokeStyle = '#03070a';
  g.lineWidth = 2;
  for (let x = 0; x < w; x += 3) {
    const hh = 14 + r() * 30;
    g.beginPath();
    g.moveTo(x, h - 20);
    g.quadraticCurveTo(x + (r() - 0.5) * 10, h - 20 - hh * 0.6, x + (r() - 0.5) * 16, h - 20 - hh);
    g.stroke();
  }
  scene = c;
}

/* -------------------------------------------------- eşzaman grafiği */
const hist = new Float32Array(240);
let histT = 0;
const spark = $('#iz');
const sctx = spark.getContext('2d');
function drawSpark() {
  const W = spark.width, H = spark.height;
  sctx.clearRect(0, 0, W, H);
  sctx.strokeStyle = 'rgba(60,80,40,0.25)';
  sctx.beginPath();
  sctx.moveTo(0, H * 0.5);
  sctx.lineTo(W, H * 0.5);
  sctx.stroke();
  sctx.strokeStyle = '#6f9a1f';
  sctx.lineWidth = 2;
  sctx.beginPath();
  hist.forEach((v, i) => sctx[i ? 'lineTo' : 'moveTo']((i / (hist.length - 1)) * W, H - 2 - v * (H - 4)));
  sctx.stroke();
}

/* -------------------------------------------------- çizim ve döngü */
let flashRate = 0, last = performance.now(), lantern = null, paused = false;
function frame(now) {
  const real = paused ? 0 : Math.min(0.1, (now - last) / 1000);
  last = now;
  const steps = paused ? 0 : Math.ceil(real / 0.02);
  let fl = 0;
  for (let i = 0; i < steps; i++) fl += stepSwarm(swarm, real / steps, S.K, S.sight);
  if (!paused) flashRate += (fl / Math.max(real, 1e-3) - flashRate) * 0.05;
  if (!scene) makeScene();
  if (!sprite) makeSprite();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(scene, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  const sz = 90 * dpr;
  for (const f of swarm.flies) {
    const b = glow(f.th);
    // sönükken de çok hafif bir iz (gövde)
    const a = 0.05 + b * 0.95;
    ctx.globalAlpha = a;
    const s = sz * (0.35 + b * 0.75);
    ctx.drawImage(sprite, f.x * dpr - s / 2, f.y * dpr - s / 2, s, s);
  }
  // fener çakması
  if (lantern) {
    const age = (now - lantern.t) / 1000;
    if (age > 1) lantern = null;
    else {
      ctx.globalAlpha = 1 - age;
      const s = 260 * dpr;
      ctx.drawImage(sprite, lantern.x * dpr - s / 2, lantern.y * dpr - s / 2, s, s);
    }
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  const r = order(swarm);
  if (now - histT > 250) {
    histT = now;
    hist.copyWithin(0, 1);
    hist[hist.length - 1] = r;
    drawSpark();
    readouts(r);
  }
  requestAnimationFrame(frame);
}
let lastSaid = -1;
function readouts(r) {
  $('#o-r').textContent = r.toFixed(2);
  $('#o-bar').style.width = `${Math.round(r * 100)}%`;
  $('#o-hiz').textContent = `${flashRate.toFixed(0)}/sn`;
  $('#o-sure').textContent = `${Math.floor(swarm.t / 60)}:${String(Math.floor(swarm.t % 60)).padStart(2, '0')}`;
  const level = r > 0.85 ? 3 : r > 0.6 ? 2 : r > 0.3 ? 1 : 0;
  if (level !== lastSaid) {
    lastSaid = level;
    say(['Işıklar dağınık, herkes kendi ritminde.', 'Komşular birbirine uymaya başladı; küçük ışık kümeleri birlikte yanıyor.', 'Bahçenin büyük kısmı aynı anda yanıp sönüyor.', 'Bütün bahçe tek bir nefesle yanıp sönüyor.'][level] + ` Eşzaman ${r.toFixed(2)}.`);
  }
}

/* -------------------------------------------------- denetimler */
const bind = (id, key, toS, fromS, apply) => {
  const el = $('#' + id), out = $('#' + id + '-out');
  el.value = fromS(S[key]);
  out.textContent = el.value;
  el.addEventListener('input', () => {
    S[key] = toS(+el.value);
    out.textContent = el.value;
    apply?.();
    writeHash();
  });
};
bind('bag', 'K', (v) => v / 10, (v) => Math.round(v * 10));
bind('gorus', 'sight', (v) => v, (v) => v);
bind('fark', 'spread', (v) => v / 100, (v) => Math.round(v * 100), () => {
  for (const f of swarm.flies) f.om = (TAU / 1.6) * (1 + (f.om / (TAU / 1.6) - 1) * (S.spread / Math.max(0.001, S.spreadOld ?? S.spread)));
  S.spreadOld = S.spread;
});
bind('sayi', 'n', (v) => v, (v) => v, () => reset());
S.spreadOld = S.spread;
$('#dagit').addEventListener('click', () => {
  for (const f of swarm.flies) f.th = swarm.r() * TAU;
  say('Işıklar yeniden dağıtıldı; eşzamanlanmayı baştan izle.');
});
// tıkla: fener çak, çevredeki böceklerin evresi sıfırlanır (hep birlikte yanarlar)
cv.addEventListener('pointerdown', (e) => {
  lantern = { x: e.offsetX, y: e.offsetY, t: performance.now() };
  for (const f of swarm.flies) if (Math.hypot(f.x - e.offsetX, f.y - e.offsetY) < 160) f.th = 0.01;
});
const pause = () => {
  paused = !paused;
  $('#durdur').textContent = paused ? 'Sürdür' : 'Duraklat';
  $('#durdur').setAttribute('aria-pressed', String(paused));
  say(paused ? 'Bahçe duraklatıldı.' : 'Bahçe sürüyor.');
};
$('#durdur').addEventListener('click', pause);
addEventListener('keydown', (e) => {
  if (e.key === ' ' && !e.target.closest?.('button, input')) (e.preventDefault(), pause());
  if (e.key === 'f' || e.key === 'F') {
    lantern = { x: w / 2, y: h * 0.6, t: performance.now() };
    for (const f of swarm.flies) if (Math.hypot(f.x - w / 2, f.y - h * 0.6) < 200) f.th = 0.01;
  }
});
addEventListener('resize', layout);
layout();
if (reduce) S.n = Math.min(S.n, 120);
requestAnimationFrame(frame);
