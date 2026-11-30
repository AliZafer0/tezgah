// Zeugma Mozaiği: görseli taş taş Roma mozaiğine çevirir. Algoritma mosaic.js'te; burada örnek görseller,
// taşların çizimi (eğim ışığı, derz), karşılaştırma ve denetimler var. Yüklenen görsel tarayıcıdan çıkmaz.
import { tesserae } from './mosaic.js';

const $ = (s) => document.querySelector(s);
const cv = $('#mozaik');
const ctx = cv.getContext('2d');
const status = $('#status');
const say = (t) => (status.textContent = t);

const S = { ornek: 'yuz', size: 9, iters: 4, palette: true, derz: '#d9cdb4', seed: 1, compare: 0 };
(() => {
  const [o, sz, it, pal, dz] = location.hash.slice(1).split('.');
  if (['balik', 'kus', 'yuz'].includes(o)) S.ornek = o;
  if (+sz >= 6 && +sz <= 22) S.size = +sz;
  if (+it >= 0 && +it <= 8) S.iters = +it;
  if (pal === '0' || pal === '1') S.palette = pal === '1';
  if (/^[0-9a-f]{6}$/i.test(dz ?? '')) S.derz = '#' + dz;
})();
const writeHash = () => history.replaceState(null, '', `#${S.ornek}.${S.size}.${S.iters}.${S.palette ? 1 : 0}.${S.derz.slice(1)}`);

/* -------------------------------------------------------- örnek görseller (koddan çizilir) */
const WW = 540, WH = 380; // çalışma çözünürlüğü
function sample(kind) {
  const c = document.createElement('canvas');
  c.width = WW;
  c.height = WH;
  const g = c.getContext('2d');
  if (kind === 'balik') {
    // krem zemin, dalga bordürü, iki balık (Zeugma'nın deniz döşemelerine selam)
    g.fillStyle = '#e8dcc0';
    g.fillRect(0, 0, WW, WH);
    const sea = g.createLinearGradient(0, 60, 0, WH - 60);
    sea.addColorStop(0, '#3e6f86');
    sea.addColorStop(1, '#1f3d52');
    g.fillStyle = sea;
    g.fillRect(40, 60, WW - 80, WH - 120);
    g.strokeStyle = '#1f3d52';
    g.lineWidth = 12;
    for (const yy of [30, WH - 30]) {
      g.beginPath();
      for (let x = 20; x < WW - 20; x += 40) {
        g.moveTo(x, yy + 10);
        g.bezierCurveTo(x + 10, yy - 14, x + 34, yy - 14, x + 28, yy + 2);
        g.arc(x + 22, yy + 2, 6, 0, Math.PI * 1.4);
      }
      g.stroke();
    }
    const fish = (x, y, s, flip, col) => {
      g.save();
      g.translate(x, y);
      g.scale(flip ? -s : s, s);
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(-90, 0);
      g.bezierCurveTo(-40, -55, 50, -45, 80, 0);
      g.bezierCurveTo(50, 45, -40, 55, -90, 0);
      g.fill();
      g.beginPath();
      g.moveTo(70, 0);
      g.lineTo(120, -38);
      g.lineTo(110, 0);
      g.lineTo(120, 38);
      g.fill();
      g.fillStyle = 'rgba(255,240,200,0.55)';
      g.beginPath();
      g.ellipse(-10, 14, 60, 12, 0.05, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(-58, -8, 9, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#111';
      g.beginPath();
      g.arc(-58, -8, 4.5, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(80,30,10,0.6)';
      g.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.arc(-20 + i * 22, 0, 26, -0.9, 0.9);
        g.stroke();
      }
      g.restore();
    };
    fish(200, 150, 1, false, '#d0702c');
    fish(350, 255, 0.8, true, '#c2a23a');
    g.strokeStyle = 'rgba(200,230,240,0.5)';
    g.lineWidth = 5;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.arc(80 + i * 75, 320 - (i % 2) * 18, 16, Math.PI, 0);
      g.stroke();
    }
  } else if (kind === 'kus') {
    const sky = g.createLinearGradient(0, 0, 0, WH);
    sky.addColorStop(0, '#e9d9b0');
    sky.addColorStop(1, '#cdb486');
    g.fillStyle = sky;
    g.fillRect(0, 0, WW, WH);
    g.strokeStyle = '#5a3b22';
    g.lineWidth = 16;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(20, 300);
    g.bezierCurveTo(160, 250, 300, 320, 520, 230);
    g.stroke();
    g.fillStyle = '#5f7f3a';
    for (const [x, y, a] of [[110, 270, -0.6], [190, 280, 0.5], [420, 250, -0.4], [470, 230, 0.7], [330, 290, -0.2]]) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.beginPath();
      g.ellipse(0, -22, 12, 30, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    // keklik
    g.fillStyle = '#8d7d6a';
    g.beginPath();
    g.ellipse(280, 210, 90, 62, -0.1, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#a89a86';
    g.beginPath();
    g.arc(360, 150, 40, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#b8402e';
    g.beginPath();
    g.moveTo(395, 150);
    g.lineTo(425, 158);
    g.lineTo(395, 166);
    g.fill();
    g.strokeStyle = '#2a201a';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(330, 140);
    g.quadraticCurveTo(360, 175, 395, 172);
    g.stroke();
    g.fillStyle = '#111';
    g.beginPath();
    g.arc(370, 142, 6, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#3b2a1e';
    g.lineWidth = 5;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.moveTo(220 + i * 14, 175);
      g.lineTo(205 + i * 14, 250);
      g.stroke();
    }
    g.fillStyle = '#b8402e';
    g.fillRect(250, 262, 8, 34);
    g.fillRect(300, 262, 8, 34);
  } else {
    // stilize bir portre (genel; belirli bir eserin kopyası değil)
    g.fillStyle = '#d9c9a5';
    g.fillRect(0, 0, WW, WH);
    g.fillStyle = '#3a2a22';
    g.beginPath();
    g.ellipse(270, 170, 150, 170, 0, 0, Math.PI * 2);
    g.fill();
    const skin = g.createRadialGradient(250, 170, 20, 270, 200, 140);
    skin.addColorStop(0, '#e0b089');
    skin.addColorStop(1, '#a8714d');
    g.fillStyle = skin;
    g.beginPath();
    g.ellipse(270, 200, 105, 135, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#3a2a22';
    g.beginPath();
    g.ellipse(270, 95, 120, 55, 0, Math.PI, 0);
    g.fill();
    for (const ex of [228, 312]) {
      g.fillStyle = '#f4ead8';
      g.beginPath();
      g.ellipse(ex, 190, 26, 15, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#3b2a1c';
      g.beginPath();
      g.arc(ex + 4, 190, 11, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#2a1d16';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(ex, 175, 32, 1.15 * Math.PI, 1.85 * Math.PI);
      g.stroke();
    }
    g.strokeStyle = '#7b4a32';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(270, 200);
    g.quadraticCurveTo(258, 245, 278, 252);
    g.stroke();
    g.fillStyle = '#9a3b2c';
    g.beginPath();
    g.ellipse(270, 290, 32, 12, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#5a7a6a';
    g.fillRect(150, 330, 240, 60);
  }
  return g.getImageData(0, 0, WW, WH);
}

/* -------------------------------------------------------- mozaik */
let src = null; // ImageData
let tiles = [];
let busy = false;
function build() {
  if (!src) return;
  busy = true;
  say('Taşlar diziliyor…');
  cv.setAttribute('aria-busy', 'true');
  // tarayıcı "diziliyor" yazısını çizebilsin diye bir kare beklenir
  requestAnimationFrame(() =>
    setTimeout(() => {
      const t0 = performance.now();
      tiles = tesserae({ w: src.width, h: src.height, data: src.data }, { size: S.size, iters: S.iters, palette: S.palette, seed: S.seed });
      busy = false;
      cv.removeAttribute('aria-busy');
      draw();
      say(`${tiles.length} taş dizildi (${Math.round(performance.now() - t0)} ms).`);
    }, 20),
  );
}
let w = 0, h = 0, dpr = 1, box = { x: 0, y: 0, k: 1 };
function layout() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  w = cv.clientWidth;
  h = cv.clientHeight;
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const narrow = w < 760 || w / h < 0.8;
  // sol panel, sağ üst başlık ve çerçeve için boşluk bırakılır
  const left = narrow ? 16 : 340, right = narrow ? 16 : 36, top = narrow ? 64 : 100, bottom = narrow ? h * 0.48 : 40;
  const k = Math.min((w - left - right) / WW, (h - top - bottom) / WH);
  box = { x: left + (w - left - right - WW * k) / 2, y: top + (h - top - bottom - WH * k) / 2, k };
  draw();
}
const orig = document.createElement('canvas');
function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#2b2622';
  ctx.fillRect(0, 0, cv.width, cv.height);
  if (!src) return;
  const { x: bx, y: by, k } = box;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // çerçeve (taş kenar şeridi)
  ctx.fillStyle = '#6b5a46';
  ctx.fillRect(bx - 12, by - 12, WW * k + 24, WH * k + 24);
  ctx.fillStyle = S.derz;
  ctx.fillRect(bx, by, WW * k, WH * k);
  ctx.save();
  ctx.beginPath();
  ctx.rect(bx, by, WW * k, WH * k);
  ctx.clip();
  for (const t of tiles) {
    const s = t.s * k;
    ctx.save();
    ctx.translate(bx + t.x * k, by + t.y * k);
    ctx.rotate(t.a);
    // kenarda taşlar konturu izleyen dikdörtgen, düzlükte kareye yakın
    const sw = s * (1 + Math.min(0.35, t.e * 0.8)), sh = s * (1 - Math.min(0.2, t.e * 0.5));
    ctx.fillStyle = `rgb(${t.r | 0},${t.g | 0},${t.b | 0})`;
    ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
    // eğim ışığı: üst-sol açık, alt-sağ koyu
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(-sw / 2, -sh / 2, sw, sh * 0.18);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(-sw / 2, sh / 2 - sh * 0.16, sw, sh * 0.16);
    ctx.restore();
  }
  ctx.restore();
  // karşılaştırma: soldan özgün görsel
  if (S.compare > 0) {
    if (orig.width !== WW) {
      orig.width = WW;
      orig.height = WH;
    }
    orig.getContext('2d').putImageData(src, 0, 0);
    const cw = WW * k * S.compare;
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx, by, cw, WH * k);
    ctx.clip();
    ctx.drawImage(orig, bx, by, WW * k, WH * k);
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.fillRect(bx + cw - 1, by, 2, WH * k);
  }
  if (busy) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(bx, by, WW * k, WH * k);
  }
}

/* -------------------------------------------------------- denetimler */
function load(kind) {
  S.ornek = kind;
  src = sample(kind);
  writeHash();
  build();
}
const bind = (id, key, conv, rebuild = true) => {
  const el = $('#' + id);
  const out = $('#' + id + '-out');
  const set = () => out && (out.textContent = el.value);
  if (el.type === 'checkbox') el.checked = S[key];
  else el.value = key === 'derz' ? S.derz : S[key];
  set();
  el.addEventListener(el.type === 'range' ? 'change' : 'input', () => {
    S[key] = conv(el);
    set();
    writeHash();
    rebuild ? build() : draw();
  });
  if (el.type === 'range') el.addEventListener('input', set);
};
bind('boyut', 'size', (e) => +e.value);
bind('lloyd', 'iters', (e) => +e.value);
bind('palet', 'palette', (e) => e.checked);
bind('derz', 'derz', (e) => e.value, false);
const cmp = $('#karsi');
cmp.addEventListener('input', () => {
  S.compare = +cmp.value / 100;
  draw();
});
for (const b of document.querySelectorAll('[data-derz]')) b.addEventListener('click', () => (($('#derz').value = S.derz = b.dataset.derz), writeHash(), draw()));
$('#ornek').value = S.ornek;
$('#ornek').addEventListener('change', (e) => load(e.target.value));
$('#yeniden').addEventListener('click', () => {
  S.seed = (Math.random() * 1e9) | 0;
  build();
});
$('#dosya').addEventListener('change', async (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  try {
    const bmp = await createImageBitmap(f);
    // çalışma alanına sığdır, kırp
    const c = document.createElement('canvas');
    c.width = WW;
    c.height = WH;
    const g = c.getContext('2d');
    const s = Math.max(WW / bmp.width, WH / bmp.height);
    g.drawImage(bmp, (WW - bmp.width * s) / 2, (WH - bmp.height * s) / 2, bmp.width * s, bmp.height * s);
    src = g.getImageData(0, 0, WW, WH);
    say('Görselin yüklendi; tarayıcından hiçbir yere gönderilmez.');
    build();
  } catch {
    say('Bu dosya açılamadı; bir JPG ya da PNG dene.');
  }
});
$('#indir').addEventListener('click', () => {
  const a = document.createElement('a');
  a.download = 'zeugma-mozaigi.png';
  a.href = cv.toDataURL('image/png');
  a.click();
});
addEventListener('resize', layout);
layout();
load(S.ornek);
