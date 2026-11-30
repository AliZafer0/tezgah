// Kapalıçarşı: her girişte yeniden örülen çarşıda fenerle yol bulma. Labirent, görüş ve A* maze.js'te.
import { weave, passable, astar, fov, compass, WALL, SHOP, GATE } from './maze.js';

const $ = (s) => document.querySelector(s);
const cv = $('#carsi');
const ctx = cv.getContext('2d');
const status = $('#status');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const say = (t) => (status.textContent = t);

const SHOPS = ['Kuyumcular', 'Sahaflar', 'Halıcılar', 'Kalpakçılar', 'Yorgancılar', 'Bakırcılar', 'Aynacılar', 'Fesçiler', 'Terlikçiler', 'Kazazlar', 'Zenneciler', 'Takkeciler'];
const RUGS = ['#a8322a', '#2f5d8a', '#c98b2b', '#5b7f3a', '#7a3a6b', '#2c7d78'];
const GATES = ['Beyazıt Kapısı', 'Nuruosmaniye Kapısı', 'Mahmutpaşa Kapısı', 'Mercan Kapısı', 'Çuhacıhan Kapısı', 'Sahaflar Kapısı'];

let G = null;
function newGame(seed) {
  const m = weave(seed);
  const direct = astar(m, m.start, m.gate).length;
  G = {
    m,
    p: [...m.start],
    seen: new Set(),
    vis: new Set(),
    hints: new Map(), // hücre → yön oku (tebeşir)
    visited: new Set(), // dükkân hücreleri
    oil: 1,
    perStep: 1 / (direct * 1.8 + 40),
    steps: 0,
    t0: performance.now(),
    over: null,
    walk: [],
    gateName: GATES[seed % GATES.length],
    overview: false,
  };
  history.replaceState(null, '', `#${seed}`);
  look();
  hideOverlay();
  say(`Çarşıya girdin. Fenerin dolu. ${G.gateName} bir yerde seni bekliyor; dükkânlara uğra, ipucu ve yağ al.`);
  draw();
}
const radius = () => Math.round(2.5 + 4 * Math.min(1, G.oil * 1.3));
function look() {
  G.vis = fov(G.m, G.p[0], G.p[1], radius());
  for (const k of G.vis) G.seen.add(k);
}
const shopName = (x, y) => SHOPS[G.m.shops.findIndex(([a, b]) => a === x && b === y) % SHOPS.length];

function step(dx, dy) {
  if (G.over) return;
  const [x, y] = G.p;
  const nx = x + dx, ny = y + dy;
  if (!passable(G.m, nx, ny)) return;
  G.p = [nx, ny];
  G.steps++;
  G.oil = Math.max(0, G.oil - G.perStep);
  const cell = G.m.g[ny * G.m.W + nx];
  look();
  if (cell === GATE) return finish(true);
  if (cell === SHOP && !G.visited.has(ny * G.m.W + nx)) shop(nx, ny);
  if (G.oil <= 0) return finish(false);
  if (G.oil < 0.2 && G.oil + G.perStep >= 0.2) say('Fenerin azalıyor. Bir dükkân bul ya da çıkışa acele et.');
}
// Dükkân: biraz yağ ve çıkış yolunun ilk adımları (tebeşir işaretleri), pusula yönü ve kabaca uzaklık.
function shop(x, y) {
  const k = y * G.m.W + x;
  G.visited.add(k);
  G.oil = Math.min(1, G.oil + 0.22);
  const path = astar(G.m, [x, y], G.m.gate) ?? [];
  let px = x, py = y;
  for (const [qx, qy] of path.slice(0, 16)) {
    G.hints.set(py * G.m.W + px, [qx - px, qy - py]);
    px = qx;
    py = qy;
  }
  const dir = compass(G.m.gate[0] - x, G.m.gate[1] - y);
  const far = path.length < 25 ? 'çok yakın' : path.length < 60 ? 'yakın sayılır' : 'epey uzak';
  say(`${shopName(x, y)} dükkânı fenerine yağ koydu. Kapı ${dir}, ${far}; yere tebeşirle ilk dönemeçleri çizdiler.`);
}
function finish(won) {
  G.over = won ? 'won' : 'lost';
  G.walk = [];
  const secs = Math.round((performance.now() - G.t0) / 1000);
  const best = astar(G.m, G.m.start, G.m.gate).length;
  $('#ov-title').textContent = won ? `${G.gateName}!` : 'Fenerin söndü';
  $('#ov-text').textContent = won
    ? `${G.steps} adımda, ${Math.floor(secs / 60)} dk ${secs % 60} sn'de çıktın. En kısa yol ${best} adımdı; ${G.visited.size} dükkâna uğradın.`
    : `Çarşının içinde kayboldun. ${G.steps} adım yürüdün; kapıya en kısa yol ${best} adımdı.`;
  $('#overlay').hidden = false;
  $('#ov-same').hidden = won;
  $('#ov-new').focus();
  say($('#ov-title').textContent + ' ' + $('#ov-text').textContent);
}
const hideOverlay = () => ($('#overlay').hidden = true);

/* ---------------------------------------------------------- çizim */
let w = 0, h = 0, dpr = 1;
function layout() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  w = cv.clientWidth;
  h = cv.clientHeight;
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
}
const cam = { x: 0, y: 0, T: 36 };
function draw(now = performance.now()) {
  const { m } = G;
  const narrow = w < 760;
  const T = G.overview ? Math.min((w - (narrow ? 20 : 340)) / m.W, (h - (narrow ? 230 : 40)) / m.H) : Math.max(28, Math.min(52, Math.min(w, h) / 12));
  const offX = narrow ? 0 : 320;
  const viewW = w - offX, viewH = narrow ? h - 200 : h;
  const tx = G.overview ? offX + (viewW - m.W * T) / 2 : offX + viewW / 2 - (G.p[0] + 0.5) * T;
  const ty = G.overview ? (viewH - m.H * T) / 2 : viewH / 2 - (G.p[1] + 0.5) * T;
  // kamera yumuşak takip
  const k = reduce ? 1 : 0.25;
  cam.x += (tx - cam.x) * (Math.abs(tx - cam.x) > w ? 1 : k);
  cam.y += (ty - cam.y) * (Math.abs(ty - cam.y) > h ? 1 : k);
  cam.T = T;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#0c0805';
  ctx.fillRect(0, 0, w, h);
  const x0 = Math.max(0, Math.floor(-cam.x / T) - 1), x1 = Math.min(m.W, Math.ceil((w - cam.x) / T) + 1);
  const y0 = Math.max(0, Math.floor(-cam.y / T) - 1), y1 = Math.min(m.H, Math.ceil((h - cam.y) / T) + 1);
  const flick = reduce ? 0 : Math.sin(now / 90) * 0.04 + Math.sin(now / 37) * 0.02;
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const key = y * m.W + x;
      if (!G.seen.has(key)) continue;
      const sx = cam.x + x * T, sy = cam.y + y * T;
      const c = m.g[key];
      if (c === WALL) {
        // dükkân cepheleri: koyu ahşap, ara ara renkli tente
        // dükkân bloğu: ahşap çatı, gölgeli ön yüz, sokağa bakan yüzde çizgili tente
        ctx.fillStyle = '#6b4a2e';
        ctx.fillRect(sx, sy, T + 0.5, T + 0.5);
        ctx.fillStyle = '#7d5835';
        ctx.fillRect(sx + T * 0.08, sy + T * 0.08, T * 0.84, T * 0.62);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(sx, sy + T * 0.7, T, T * 0.3);
        const roadBelow = y + 1 < m.H && m.g[key + m.W] !== WALL;
        if (roadBelow || (x * 7 + y * 13) % 3 === 0) {
          const c1 = RUGS[(x * 3 + y) % RUGS.length];
          for (let i = 0; i < 4; i++) {
            ctx.fillStyle = i % 2 ? '#f1e2c2' : c1;
            ctx.fillRect(sx + T * (0.08 + i * 0.21), sy + T * 0.7, T * 0.21, T * 0.16);
          }
        }
      } else {
        // taş zemin ve kemer çizgileri
        ctx.fillStyle = (x + y) % 2 ? '#c7a77a' : '#bf9e70';
        ctx.fillRect(sx, sy, T + 0.5, T + 0.5);
        ctx.strokeStyle = 'rgba(90,60,30,0.25)';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx + 0.5, sy + 0.5, T - 1, T - 1);
        if (c === SHOP) {
          const done = G.visited.has(key);
          ctx.fillStyle = RUGS[key % RUGS.length];
          ctx.fillRect(sx + T * 0.18, sy + T * 0.18, T * 0.64, T * 0.64);
          ctx.strokeStyle = '#f2d38c';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx + T * 0.26, sy + T * 0.26, T * 0.48, T * 0.48);
          if (!done) {
            ctx.fillStyle = '#ffd77a';
            ctx.beginPath();
            ctx.arc(sx + T * 0.5, sy + T * 0.5, T * 0.09, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        if (c === GATE) {
          const g = ctx.createRadialGradient(sx + T / 2, sy + T / 2, 1, sx + T / 2, sy + T / 2, T);
          g.addColorStop(0, '#fff6d8');
          g.addColorStop(1, '#e8b860');
          ctx.fillStyle = g;
          ctx.fillRect(sx, sy, T, T);
          ctx.strokeStyle = '#5a3a1a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(sx + T / 2, sy + T * 0.75, T * 0.38, Math.PI, 0);
          ctx.stroke();
        }
        const hint = G.hints.get(key);
        if (hint) {
          // tebeşir oku
          ctx.save();
          ctx.translate(sx + T / 2, sy + T / 2);
          ctx.rotate(Math.atan2(hint[1], hint[0]));
          ctx.strokeStyle = 'rgba(255,255,255,0.8)';
          ctx.lineWidth = Math.max(1.5, T * 0.06);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-T * 0.22, 0);
          ctx.lineTo(T * 0.22, 0);
          ctx.moveTo(T * 0.08, -T * 0.12);
          ctx.lineTo(T * 0.22, 0);
          ctx.lineTo(T * 0.08, T * 0.12);
          ctx.stroke();
          ctx.restore();
        }
      }
      // hafıza: görülmüş ama şimdi görünmeyen yerler loş
      if (!G.vis.has(key)) {
        ctx.fillStyle = 'rgba(12,8,5,0.62)';
        ctx.fillRect(sx, sy, T + 0.5, T + 0.5);
      }
    }
  // fener ışığı
  const px = cam.x + (G.p[0] + 0.5) * T, py = cam.y + (G.p[1] + 0.5) * T;
  if (!G.overview) {
    const rad = radius() * T * (1 + flick);
    const g = ctx.createRadialGradient(px, py, T * 0.4, px, py, rad);
    g.addColorStop(0, 'rgba(255,200,110,0.24)');
    g.addColorStop(0.6, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  // yolcu: başında fes, elinde fener
  ctx.fillStyle = '#1d2a3a';
  ctx.beginPath();
  ctx.arc(px, py + T * 0.05, T * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a3241b';
  ctx.fillRect(px - T * 0.1, py - T * 0.34, T * 0.2, T * 0.14);
  ctx.fillStyle = `rgba(255,${200 + flick * 300},110,1)`;
  ctx.beginPath();
  ctx.arc(px + T * 0.25, py + T * 0.12, T * 0.08, 0, Math.PI * 2);
  ctx.fill();
  hud();
}
function hud() {
  $('#o-yag').style.width = `${Math.round(G.oil * 100)}%`;
  $('#o-adim').textContent = G.steps;
  $('#o-ipucu').textContent = `${G.visited.size}`;
  const secs = Math.round(((G.over ? G.end ?? performance.now() : performance.now()) - G.t0) / 1000);
  $('#o-sure').textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  $('#harita').setAttribute('aria-pressed', String(G.overview));
}

/* ---------------------------------------------------------- denetim */
const DIR = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0] };
addEventListener('keydown', (e) => {
  if (e.target.closest?.('button') && (e.key === 'Enter' || e.key === ' ')) return;
  const d = DIR[e.key];
  if (d) {
    e.preventDefault();
    G.walk = [];
    step(...d);
  } else if (e.key === 'm' || e.key === 'M') toggleMap();
});
// dokun/tıkla: bilinen sokaklarda o noktaya yürü (yalnız görülmüş hücreler üzerinden)
cv.addEventListener('pointerdown', (e) => {
  if (G.over) return;
  const T = cam.T;
  const x = Math.floor((e.offsetX - cam.x) / T), y = Math.floor((e.offsetY - cam.y) / T);
  if (!G.seen.has(y * G.m.W + x)) return;
  const path = astar(G.m, G.p, [x, y], (a, b) => passable(G.m, a, b) && G.seen.has(b * G.m.W + a));
  if (path) G.walk = path;
  if (G.overview) toggleMap();
});
function toggleMap() {
  G.overview = !G.overview;
  say(G.overview ? 'Hafızandaki harita: şimdiye kadar gördüğün sokaklar.' : 'Fener görünümüne döndün.');
}
$('#harita').addEventListener('click', toggleMap);
$('#yeni').addEventListener('click', () => newGame((Math.random() * 1e9) | 0));
$('#ov-new').addEventListener('click', () => newGame((Math.random() * 1e9) | 0));
$('#ov-same').addEventListener('click', () => newGame(G.m.seed));
// dokunmatik yön düğmeleri
for (const b of document.querySelectorAll('[data-dir]'))
  b.addEventListener('click', () => {
    G.walk = [];
    step(...b.dataset.dir.split(',').map(Number));
  });

let lastWalk = 0;
function frame(now) {
  if (G.walk.length && now - lastWalk > (reduce ? 40 : 95)) {
    lastWalk = now;
    const [x, y] = G.walk.shift();
    step(x - G.p[0], y - G.p[1]);
  }
  if (G.over && !G.end) G.end = now;
  draw(now);
  requestAnimationFrame(frame);
}
addEventListener('resize', layout);
layout();
const seed = Number(location.hash.slice(1));
newGame(Number.isInteger(seed) && seed > 0 ? seed : (Math.random() * 1e9) | 0);
requestAnimationFrame(frame);
