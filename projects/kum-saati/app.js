// Kum Saati: çevir, taneler aksın, yığılsın; eğince kaysın. Süreyi gerçekten ölçer.
// Düşen kum otomatı ve cam biçimi sim.js'te.
import { createGlass, fillTop, step, halfWidth, mulberry, WALL } from './sim.js';

const $ = (s) => document.querySelector(s);
const cv = $('#sahne');
const ctx = cv.getContext('2d');
const status = $('#status');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const say = (t) => (status.textContent = t);

const SPS = 120; // saniyede otomat adımı
const RATE = 3.0; // 2 hücrelik boğazda kapı açıkken adım başına geçen tane (ölçüldü: 2,97–3,11)
const DURS = [30, 60, 120, 180, 300];
const S = { T: 60, deg: 0 };
(() => {
  if (!location.hash.slice(1)) return;
  const [t, d] = location.hash.slice(1).split('.').map(Number);
  if (DURS.includes(t)) S.T = t;
  if (Number.isFinite(d) && d >= -180 && d <= 180) S.deg = d;
})();
let angle = (S.deg * Math.PI) / 180;
const writeHash = () => {
  const d = Math.round(((((angle * 180) / Math.PI + 180) % 360) + 360) % 360 - 180);
  history.replaceState(null, '', `#${S.T}.${d}`);
};

// ---------- Simülasyon ----------
const rnd = mulberry((Math.random() * 1e9) | 0);
let g = null, N = 0, simT = 0, acc = 0;
let run = null, last = null, rate = 0, rateWin = [];
function build() {
  g = fillTop(createGlass({ W: 101, H: 181, neck: 2, R: 46 }), 0.6, rnd);
  N = g.top;
  setGate();
  simT = 0;
  run = null;
  rateWin = [];
}
function setGate() {
  g.gate = Math.min(1, N / (S.T * SPS * RATE));
}
// Yerçekimi kum saati çerçevesinde: dünya yerçekimi saatin açısı kadar ters döndürülür.
let worldG = [0, 1];
function localG() {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [c * worldG[0] + s * worldG[1], -s * worldG[0] + c * worldG[1]];
}
// Üst hazne: yerçekiminin boğazdan uzak tarafı.
const upper = (gy) => (gy >= 0 ? g.top : g.bottom);
function simulate(n) {
  for (let i = 0; i < n; i++) {
    const [gx, gy] = localG();
    const dir = Math.abs(gy) < 0.25 ? 0 : Math.sign(gy);
    if (!run || run.dir !== dir) run = { dir, n0: upper(gy), start: null, end: null };
    const net = step(g, gx, gy, rnd);
    simT += 1 / SPS;
    rateWin.push(Math.abs(net));
    if (rateWin.length > SPS * 3) rateWin.shift();
    if (run.dir && net * run.dir > 0 && run.start == null) run.start = simT;
    if (run.dir && run.start != null && run.end == null && upper(gy) === 0) {
      run.end = simT;
      last = run.end - run.start;
      say(`Son tane geçti: kum saati ${clock(last)} ölçtü (ayar ${clock(S.T)}).`);
    }
  }
  rate = rateWin.length ? (rateWin.reduce((a, b) => a + b, 0) / rateWin.length) * SPS : 0;
}
const clock = (t) => {
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
};

// ---------- Çizim ----------
const sandImg = document.createElement('canvas');
const sctx = sandImg.getContext('2d');
let img = null;
const TONES = [
  [0, 0, 0],
  [222, 186, 128],
  [206, 166, 106],
  [232, 204, 150],
  [190, 148, 92],
  [214, 178, 120],
  [176, 132, 80],
];
let w = 0, h = 0, dpr = 1, bg = null, cell = 3, cx = 0, cy = 0;
function layout() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  w = innerWidth;
  h = innerHeight;
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const mobile = matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)').matches;
  const x0 = mobile ? 0 : 340;
  const y1 = mobile ? $('.panel').getBoundingClientRect().top : h;
  const y0 = mobile ? 44 : 0;
  const availH = y1 - y0, availW = w - x0;
  cell = Math.min((availH * 0.84) / 205, (availW * (mobile ? 0.78 : 0.9)) / 150);
  cx = x0 + availW / 2;
  cy = y0 + availH / 2 + (mobile ? 0 : 10);
  bg = null;
}
function makeBg() {
  const c = document.createElement('canvas');
  c.width = cv.width;
  c.height = cv.height;
  const b = c.getContext('2d');
  b.scale(dpr, dpr);
  const gr = b.createRadialGradient(cx, cy - h * 0.1, 0, cx, cy, Math.max(w, h) * 0.75);
  gr.addColorStop(0, '#2c4048');
  gr.addColorStop(0.45, '#16252b');
  gr.addColorStop(1, '#090f12');
  b.fillStyle = gr;
  b.fillRect(0, 0, w, h);
  // ince toz zerreleri ışıkta
  const r = mulberry(3);
  for (let i = 0; i < 90; i++) {
    const x = cx + (r() - 0.5) * w * 0.8, y = cy + (r() - 0.5) * h * 0.9;
    b.fillStyle = `rgba(255,230,190,${0.04 + r() * 0.1})`;
    b.beginPath();
    b.arc(x, y, 0.6 + r() * 1.4, 0, 7);
    b.fill();
  }
  bg = c;
}
function drawSand() {
  const { W, H, grid } = g;
  if (!img) {
    sandImg.width = W;
    sandImg.height = H;
    img = sctx.createImageData(W, H);
  }
  const d = img.data;
  for (let i = 0; i < W * H; i++) {
    const v = grid[i], o = i * 4;
    if (v && v !== WALL) {
      const t = TONES[v];
      d[o] = t[0];
      d[o + 1] = t[1];
      d[o + 2] = t[2];
      d[o + 3] = 255;
    } else d[o + 3] = 0;
  }
  sctx.putImageData(img, 0, 0);
}
// Cam ve çerçeve, kum saatinin kendi koordinatlarında (bir birim = bir hücre)
function glassPath(inset = 0) {
  const { W, H, neck, R } = g;
  const mid = H / 2, L = mid - 1, c = W / 2;
  const pts = [];
  for (let y = 0.5; y <= H - 0.5; y += 1) pts.push([y, halfWidth(Math.abs(y - mid), L, neck, R) + inset]);
  ctx.beginPath();
  pts.forEach(([y, r], i) => (i ? ctx.lineTo(c + r, y) : ctx.moveTo(c + r, y)));
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(c - pts[i][1], pts[i][0]);
  ctx.closePath();
}
function drawFrame(front) {
  const { W, H } = g;
  const c = W / 2;
  const capW = 128, capH = 10, postX = 58;
  if (!front) return;
  for (const x of [c - postX, c + postX]) post(x, 1);
  for (const [y, dir] of [[-capH + 1, -1], [H - 1, 1]]) {
    const gr = ctx.createLinearGradient(0, y, 0, y + capH);
    gr.addColorStop(dir < 0 ? 0 : 1, '#3d2414');
    gr.addColorStop(0.5, '#8a5a32');
    gr.addColorStop(dir < 0 ? 1 : 0, '#5a361c');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(c - capW / 2, y, capW, capH, 3) : ctx.rect(c - capW / 2, y, capW, capH);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,220,170,0.18)';
    ctx.fillRect(c - capW / 2 + 3, y + (dir < 0 ? 1.5 : capH - 3), capW - 6, 1.2);
  }
}
function post(x, alpha) {
  const { H } = g;
  ctx.save();
  ctx.globalAlpha = alpha;
  const gr = ctx.createLinearGradient(x - 4, 0, x + 4, 0);
  gr.addColorStop(0, '#3a2212');
  gr.addColorStop(0.4, '#9a6a3c');
  gr.addColorStop(1, '#3a2212');
  ctx.fillStyle = gr;
  // tornada çekilmiş direk: boğumlar
  ctx.beginPath();
  for (let y = 0; y <= H; y += 1) {
    const k = y / H;
    const r = 2.6 + 0.9 * Math.sin(k * Math.PI * 6) ** 2 + (k < 0.08 || k > 0.92 ? 1.4 : 0);
    ctx.lineTo(x + r, y);
  }
  for (let y = H; y >= 0; y -= 1) {
    const k = y / H;
    const r = 2.6 + 0.9 * Math.sin(k * Math.PI * 6) ** 2 + (k < 0.08 || k > 0.92 ? 1.4 : 0);
    ctx.lineTo(x - r, y);
  }
  ctx.fill();
  ctx.restore();
}
function drawGlass() {
  const { W, H } = g;
  // camın içi: hafif bulanık yeşilimsi
  glassPath(0.4);
  ctx.fillStyle = 'rgba(200,235,230,0.06)';
  ctx.fill();
}
function drawGlassFront() {
  const { W, H, R } = g;
  const c = W / 2;
  glassPath(0.9);
  ctx.strokeStyle = 'rgba(220,245,240,0.45)';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  glassPath(1.8);
  ctx.strokeStyle = 'rgba(220,245,240,0.12)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // parıltı çizgileri: her haznenin solunda dikey bir yansıma
  ctx.save();
  glassPath(0);
  ctx.clip();
  for (const y0 of [H * 0.08, H * 0.58]) {
    const gr = ctx.createLinearGradient(c - R * 0.75, 0, c - R * 0.45, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.16)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(c - R * 0.8, y0, R * 0.4, H * 0.3);
  }
  ctx.restore();
}

// ---------- Çevirme ----------
let anim = null;
function flip() {
  const from = angle;
  anim = { from, to: from + Math.PI, t0: performance.now(), d: reduce ? 150 : 1100 };
  say('Çevriliyor.');
}
function upright() {
  const to = Math.round(angle / Math.PI) * Math.PI;
  anim = { from: angle, to, t0: performance.now(), d: reduce ? 100 : 500 };
}
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// ---------- Panel ----------
function showStats() {
  const [, gy] = localG();
  const up = upper(gy);
  const r = run;
  let el = 0;
  if (r && r.start != null) el = (r.end ?? simT) - r.start;
  $('#o-gecen').textContent = clock(el);
  $('#o-kalan').textContent = r?.end != null ? 'bitti' : rate > 0.5 && up > 0 ? '≈ ' + clock(up / rate) : '–';
  $('#o-akis').textContent = `${Math.round(rate)}`;
  $('#o-son').textContent = last != null ? clock(last) : '–';
  const done = r && r.n0 ? 1 - up / r.n0 : 0;
  $('#o-bar').style.width = `${Math.max(0, Math.min(1, done)) * 100}%`;
}

// ---------- Döngü ----------
let prev = performance.now(), statT = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - prev) / 1000);
  prev = now;
  if (anim) {
    const k = Math.min(1, (now - anim.t0) / anim.d);
    angle = anim.from + (anim.to - anim.from) * ease(k);
    if (k >= 1) {
      anim = null;
      angle = Math.atan2(Math.sin(angle), Math.cos(angle));
      writeHash();
    }
  }
  acc += dt * SPS;
  const n = Math.min(12, Math.floor(acc));
  acc -= n;
  simulate(n);
  if (!bg) makeBg();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(bg, 0, 0);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.scale(cell, cell);
  ctx.translate(-g.W / 2, -g.H / 2);
  // gölge
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(g.W / 2 + 4, g.H / 2 + 6, 70, 106, 0, 0, 7);
  ctx.fill();
  drawFrame(false);
  drawGlass();
  drawSand();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sandImg, 0, 0);
  drawGlassFront();
  drawFrame(true);
  ctx.restore();
  statT += dt;
  if (statT > 0.1) {
    statT = 0;
    showStats();
  }
  requestAnimationFrame(frame);
}

// ---------- Girdi: sürükleyerek döndür ----------
let drag = null;
cv.addEventListener('pointerdown', (e) => {
  cv.setPointerCapture(e.pointerId);
  anim = null;
  drag = { a0: Math.atan2(e.clientY - cy, e.clientX - cx), ang: angle };
});
cv.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const a = Math.atan2(e.clientY - cy, e.clientX - cx);
  let d = a - drag.a0;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  angle = drag.ang + d;
  drag.a0 = a;
  drag.ang = angle;
});
const end = () => {
  if (!drag) return;
  drag = null;
  angle = Math.atan2(Math.sin(angle), Math.cos(angle));
  writeHash();
  say(`Eğim ${Math.round((angle * 180) / Math.PI)}°.`);
};
cv.addEventListener('pointerup', end);
cv.addEventListener('pointercancel', end);
cv.addEventListener('dblclick', flip);
addEventListener('keydown', (e) => {
  if (e.target.closest?.('select, input, button')) return;
  if (e.key === 'f' || e.key === 'F' || e.code === 'Space') {
    e.preventDefault();
    flip();
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    anim = null;
    angle += ((e.key === 'ArrowLeft' ? -5 : 5) * Math.PI) / 180;
    writeHash();
    say(`Eğim ${Math.round((angle * 180) / Math.PI)}°.`);
  } else if (e.key === 'd' || e.key === 'D') upright();
});
$('#cevir').addEventListener('click', flip);
$('#dik').addEventListener('click', upright);
$('#bastan').addEventListener('click', () => {
  build();
  angle = 0;
  anim = null;
  writeHash();
  say('Kum yeniden üst haznede.');
});
const sure = $('#sure');
sure.innerHTML = DURS.map((t) => `<option value="${t}">${t < 60 ? t + ' saniye' : t / 60 + ' dakika'}</option>`).join('');
sure.value = S.T;
sure.addEventListener('change', () => {
  S.T = Number(sure.value);
  setGate();
  writeHash();
  say(`Boğaz ${clock(S.T)} ölçecek biçimde ayarlandı.`);
});
// Telefon eğimi: ekrandaki yerçekimi yönü gamma açısıyla döner
const tiltBox = $('#egim');
if (!('DeviceOrientationEvent' in window)) tiltBox.closest('label').hidden = true;
const onTilt = (e) => {
  if (e.gamma == null) return;
  const gm = (e.gamma * Math.PI) / 180;
  worldG = [Math.sin(gm), Math.cos(gm)];
};
tiltBox.addEventListener('change', async () => {
  if (tiltBox.checked) {
    try {
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        const p = await DeviceOrientationEvent.requestPermission();
        if (p !== 'granted') throw new Error('izin yok');
      }
      addEventListener('deviceorientation', onTilt);
      say('Telefonu eğdikçe kum da eğilir.');
    } catch {
      tiltBox.checked = false;
      say('Eğim algılayıcısına izin verilmedi.');
    }
  } else {
    removeEventListener('deviceorientation', onTilt);
    worldG = [0, 1];
  }
});

addEventListener('resize', layout);
build();
layout();
showStats();
requestAnimationFrame(frame);
