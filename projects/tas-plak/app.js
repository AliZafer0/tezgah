// Taş Plak: üstten görülen kollu gramofon. Plak elle çevrilir (ileri, geri, yavaş); zemberek boşaldıkça
// devir ve perde düşer. Ses audio.js'te; burada plağın hareketi, çizim ve denetimler var.
import { createPlayer, renderRecord, SR } from './audio.js';

const $ = (s) => document.querySelector(s);
const cv = $('#plak');
const ctx = cv.getContext('2d');
const status = $('#status');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const say = (t) => (status.textContent = t);

// Kaydın uzunluğu ses motoru açılmadan da bilinmeli (kol konumu için).
const DURATION = renderRecord().length / SR;
const S = { rpm: 78, spring: 0.85, pos: 0, vel: 0, needle: false, motor: true, angle: 0 };
(() => {
  const [r, sp] = location.hash.slice(1).split('.').map(Number);
  if (r >= 70 && r <= 86) S.rpm = r;
  if (sp >= 0 && sp <= 100) S.spring = sp / 100;
})();
const writeHash = () => history.replaceState(null, '', `#${S.rpm}.${Math.round(S.spring * 100)}`);
let player = null;
const audio = () => {
  if (!player) player = createPlayer();
  if (player.ctx.state === 'suspended') player.ctx.resume();
  return player;
};

/* --------------------------------------------------------- yerleşim */
let w = 0, h = 0, dpr = 1, cx = 0, cy = 0, R = 100;
function layout() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  w = cv.clientWidth;
  h = cv.clientHeight;
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const narrow = w < 760 || w / h < 0.8;
  const freeH = narrow ? h - Math.min(h * 0.44, 320) : h;
  const freeX = narrow ? 0 : 320;
  R = Math.min((w - freeX) * 0.36, freeH * 0.4);
  cx = freeX + (w - freeX) * 0.46;
  cy = freeH * 0.52;
  disc = null;
  wood = null;
}
// Ahşap kasa: yerleşim değişince bir kez çizilir.
let wood = null;
function makeWood() {
  const c = document.createElement('canvas');
  c.width = cv.width;
  c.height = cv.height;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, c.width, c.height);
  bg.addColorStop(0, '#5a3720');
  bg.addColorStop(1, '#3b2213');
  g.fillStyle = bg;
  g.fillRect(0, 0, c.width, c.height);
  g.globalAlpha = 0.08;
  g.strokeStyle = '#000';
  for (let y = 0; y < c.height; y += 7 * dpr) {
    g.beginPath();
    g.moveTo(0, y + Math.sin(y * 0.01) * 6 * dpr);
    g.bezierCurveTo(c.width * 0.3, y + 4 * dpr, c.width * 0.6, y - 5 * dpr, c.width, y + 2 * dpr);
    g.stroke();
  }
  g.globalAlpha = 1;
  wood = c;
}
// Plak dokusu (bir kez çizilir, dönerken döndürülür): oluklar, kayıt bölgeleri arasında boşluk, etiket.
let disc = null;
function makeDisc() {
  const size = Math.round(R * 2 * dpr);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const r0 = size / 2;
  g.translate(r0, r0);
  g.fillStyle = '#121112';
  g.beginPath();
  g.arc(0, 0, r0, 0, Math.PI * 2);
  g.fill();
  // oluklar: ince, hafifçe değişen parlaklıkta halkalar
  for (let r = r0 * 0.97; r > r0 * 0.38; r -= 1.1 * dpr) {
    const band = r < r0 * 0.62 && r > r0 * 0.6;
    g.strokeStyle = band ? 'rgba(0,0,0,0.9)' : `rgba(255,255,255,${0.025 + 0.02 * Math.sin(r * 0.37)})`;
    g.lineWidth = band ? 2 * dpr : 0.6 * dpr;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.stroke();
  }
  // giriş ve çıkış oluğu
  g.strokeStyle = 'rgba(255,255,255,0.08)';
  g.lineWidth = 1.5 * dpr;
  g.beginPath();
  g.arc(0, 0, r0 * 0.985, 0, Math.PI * 2);
  g.stroke();
  // etiket
  const lr = r0 * 0.34;
  const grad = g.createRadialGradient(0, 0, lr * 0.1, 0, 0, lr);
  grad.addColorStop(0, '#b5362c');
  grad.addColorStop(1, '#7d1f19');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(0, 0, lr, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#e2c27a';
  g.lineWidth = 1.5 * dpr;
  g.beginPath();
  g.arc(0, 0, lr * 0.92, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#f1dca4';
  g.textAlign = 'center';
  g.font = `700 ${lr * 0.2}px Georgia, serif`;
  g.fillText('TEZGÂH', 0, -lr * 0.42);
  g.font = `italic ${lr * 0.14}px Georgia, serif`;
  g.fillText('Hicaz Hava', 0, lr * 0.5);
  g.font = `${lr * 0.1}px Georgia, serif`;
  g.fillText('78 devir · saz ve bendir', 0, lr * 0.68);
  // yazıyı dönen eğri üstünde: "His Master's" yerine kendi damgamız
  g.save();
  g.font = `${lr * 0.11}px Georgia, serif`;
  const txt = '· İSTANBUL · TAŞ PLAK · ';
  for (let i = 0; i < txt.length; i++) {
    g.save();
    g.rotate(-Math.PI * 0.62 + (i / txt.length) * Math.PI * 1.24);
    g.fillText(txt[i], 0, -lr * 0.72);
    g.restore();
  }
  g.restore();
  // mil deliği
  g.fillStyle = '#d8d2c4';
  g.beginPath();
  g.arc(0, 0, lr * 0.07, 0, Math.PI * 2);
  g.fill();
  disc = c;
}

/* --------------------------------------------------------- plağın hareketi */
// Hız katsayısı 1: regülatör 78 devirdeyken kaydın gerçek hızı. Zemberek 0,25'in altına inince devir düşer.
const NOMINAL = 78;
let drag = null;
let winding = false;
let braking = false;
let last = performance.now();
function physics(dt) {
  const target = S.motor && S.spring > 0.001 ? (S.rpm / NOMINAL) * Math.min(1, S.spring / 0.25) : 0;
  if (drag) {
    // elle döndürülüyor: hız doğrudan elden gelir
  } else if (braking) S.vel *= Math.exp(-dt * 9);
  else {
    // motor ve sürtünme: hedefe yumuşakça yaklaş (plakla tabla ağırlığı)
    const k = target > Math.abs(S.vel) ? 2.2 : 1.1;
    S.vel += (target - S.vel) * (1 - Math.exp(-dt * k));
  }
  if (S.motor && !drag) S.spring = Math.max(0, S.spring - dt * 0.0042 * Math.max(0, S.vel));
  if (winding) S.spring = Math.min(1, S.spring + dt * 0.12);
  S.angle += S.vel * (NOMINAL / 60) * Math.PI * 2 * dt;
  if (S.needle) S.pos = Math.max(0, Math.min(DURATION, S.pos + S.vel * dt));
}

/* --------------------------------------------------------- çizim */
function draw() {
  if (!disc) makeDisc();
  const P = (v) => v * dpr;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!wood) makeWood();
  ctx.drawImage(wood, 0, 0);
  // tabla (keçe)
  ctx.fillStyle = '#2a1b14';
  ctx.beginPath();
  ctx.arc(P(cx), P(cy), P(R * 1.04), 0, Math.PI * 2);
  ctx.fill();
  // plak
  ctx.save();
  ctx.translate(P(cx), P(cy));
  ctx.rotate(S.angle);
  ctx.drawImage(disc, -disc.width / 2, -disc.height / 2);
  ctx.restore();
  // sabit ışık yansıması (plak dönerken yerinde kalır)
  ctx.save();
  ctx.translate(P(cx), P(cy));
  ctx.globalCompositeOperation = 'screen';
  for (const [a, s] of [[-0.6, 0.11], [Math.PI - 0.6, 0.06]]) {
    const g = ctx.createConicGradient ? ctx.createConicGradient(a - 0.25, 0, 0) : null;
    if (g) {
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.04, `rgba(255,240,220,${s})`);
      g.addColorStop(0.08, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, P(R * 0.97), 0, Math.PI * 2);
      ctx.arc(0, 0, P(R * 0.36), 0, Math.PI * 2, true);
      ctx.fill();
    }
  }
  ctx.restore();
  // mil
  ctx.fillStyle = '#cfc8b8';
  ctx.beginPath();
  ctx.arc(P(cx), P(cy), P(R * 0.025), 0, Math.PI * 2);
  ctx.fill();
  // kurma kolu (sağda)
  const crank = { x: cx + R * 1.28, y: cy + R * 0.55 };
  ctx.save();
  ctx.translate(P(crank.x), P(crank.y));
  ctx.rotate(-S.spring * 40);
  ctx.strokeStyle = '#b9a372';
  ctx.lineWidth = P(5);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(P(R * 0.2), 0);
  ctx.stroke();
  ctx.fillStyle = '#2b1a10';
  ctx.beginPath();
  ctx.arc(P(R * 0.2), 0, P(6), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#9c8659';
  ctx.beginPath();
  ctx.arc(P(crank.x), P(crank.y), P(8), 0, Math.PI * 2);
  ctx.fill();
  // çalar kol: pivot sağ üstte; iğne dış oluktan iç oluğa doğru ilerler
  const pivot = { x: cx + R * 1.12, y: cy - R * 0.92 };
  const prog = S.pos / DURATION;
  const rNeedle = R * (0.95 - prog * 0.55);
  const restAng = Math.atan2(cy + R * 0.2 - pivot.y, cx + R * 1.25 - pivot.x);
  const armLen = Math.hypot(cx - pivot.x, cy - pivot.y) * 1.03;
  // iğnenin plakta olacağı açı: kol boyunda, merkeze rNeedle uzaklıkta nokta
  const d = Math.hypot(cx - pivot.x, cy - pivot.y);
  const base = Math.atan2(cy - pivot.y, cx - pivot.x);
  const cosA = (armLen * armLen + d * d - rNeedle * rNeedle) / (2 * armLen * d);
  const playAng = base + Math.acos(Math.max(-1, Math.min(1, cosA)));
  armAng += ((S.needle ? playAng : restAng) - armAng) * (reduce ? 1 : 1 - Math.exp(-frameDt * 9));
  const tip = { x: pivot.x + Math.cos(armAng) * armLen, y: pivot.y + Math.sin(armAng) * armLen };
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = P(9);
  ctx.beginPath();
  ctx.moveTo(P(pivot.x + 6), P(pivot.y + 8));
  ctx.lineTo(P(tip.x + 6), P(tip.y + 8));
  ctx.stroke();
  const metal = ctx.createLinearGradient(P(pivot.x), P(pivot.y), P(tip.x), P(tip.y));
  metal.addColorStop(0, '#e9dcb4');
  metal.addColorStop(1, '#a8925e');
  ctx.strokeStyle = metal;
  ctx.lineWidth = P(7);
  ctx.beginPath();
  ctx.moveTo(P(pivot.x), P(pivot.y));
  ctx.lineTo(P(tip.x), P(tip.y));
  ctx.stroke();
  // ses kutusu (diyafram)
  ctx.fillStyle = '#d8c690';
  ctx.beginPath();
  ctx.arc(P(tip.x), P(tip.y), P(R * 0.09), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3b2c18';
  ctx.beginPath();
  ctx.arc(P(tip.x), P(tip.y), P(R * 0.06), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e9dcb4';
  ctx.beginPath();
  ctx.arc(P(pivot.x), P(pivot.y), P(R * 0.075), 0, Math.PI * 2);
  ctx.fill();
}
let armAng = 0;

/* --------------------------------------------------------- denetimler */
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function readouts() {
  const rpm = S.vel * NOMINAL;
  $('#o-devir').textContent = `${rpm.toFixed(0)}`;
  $('#o-perde').textContent = Math.abs(S.vel) < 0.02 ? '–' : `${S.vel < 0 ? 'geri ' : ''}${Math.round(1200 * Math.log2(Math.abs(S.vel)))} sent`;
  $('#o-sure').textContent = `${fmt(S.pos)} / ${fmt(DURATION)}`;
  $('#o-yay').style.width = `${Math.round(S.spring * 100)}%`;
  $('#igne').textContent = S.needle ? 'İğneyi kaldır' : 'İğneyi indir';
  $('#igne').setAttribute('aria-pressed', String(S.needle));
}
function toggleNeedle() {
  const p = audio();
  S.needle = !S.needle;
  if (S.needle && S.pos >= DURATION - 0.5) S.pos = 0;
  p.thump(S.needle ? 1 : 0.5);
  say(S.needle ? `İğne indi, ${fmt(S.pos)} noktasından çalıyor.` : 'İğne kaldırıldı.');
}
$('#igne').addEventListener('click', toggleNeedle);
$('#basa').addEventListener('click', () => {
  S.pos = 0;
  say('Kol başa alındı.');
});
const hold = (el, on, off) => {
  el.addEventListener('pointerdown', (e) => (e.preventDefault(), audio(), on()));
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(ev, off);
};
let ratchetT = 0;
hold($('#kur'), () => (winding = true), () => ((winding = false), writeHash()));
hold($('#fren'), () => (braking = true), () => (braking = false));
$('#motor').addEventListener('change', (e) => {
  S.motor = e.target.checked;
  say(S.motor ? 'Regülatör açık.' : 'Regülatör kapalı; plak serbest döner ve yavaşlar.');
});
const rpm = $('#devir');
rpm.value = S.rpm;
$('#devir-out').textContent = S.rpm;
rpm.addEventListener('input', () => {
  S.rpm = +rpm.value;
  $('#devir-out').textContent = S.rpm;
  writeHash();
});
// plağı elle çevirmek: tutulan noktanın açısal hızı doğrudan plağın hızı olur
cv.addEventListener('pointerdown', (e) => {
  const r = Math.hypot(e.offsetX - cx, e.offsetY - cy);
  if (r > R) return;
  audio();
  cv.setPointerCapture(e.pointerId);
  drag = { a: Math.atan2(e.offsetY - cy, e.offsetX - cx), t: performance.now() };
  S.vel *= 0.3;
});
cv.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const a = Math.atan2(e.offsetY - cy, e.offsetX - cx);
  let da = a - drag.a;
  if (da > Math.PI) da -= Math.PI * 2;
  if (da < -Math.PI) da += Math.PI * 2;
  const now = performance.now();
  const dt = Math.max(0.008, (now - drag.t) / 1000);
  const v = da / dt / ((NOMINAL / 60) * Math.PI * 2);
  S.vel += (Math.max(-4, Math.min(4, v)) - S.vel) * 0.6;
  drag = { a, t: now };
});
const endDrag = () => (drag = null);
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);
// klavye
const keys = new Set();
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, button') && e.key !== ' ') return;
  if (e.key === ' ' && !e.target.closest?.('button')) (e.preventDefault(), toggleNeedle());
  if (e.key === 'k' || e.key === 'K') (audio(), (winding = true));
  if (e.key === 'f' || e.key === 'F') braking = true;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') (e.preventDefault(), audio(), keys.add(e.key));
});
addEventListener('keyup', (e) => {
  if (e.key === 'k' || e.key === 'K') ((winding = false), writeHash());
  if (e.key === 'f' || e.key === 'F') braking = false;
  keys.delete(e.key);
});

/* --------------------------------------------------------- döngü */
let frameDt = 0.016;
function frame(now) {
  // Yavaş cihazda da gerçek zamanı izle: uzun kareler küçük adımlara bölünür.
  const real = Math.min(0.25, (now - last) / 1000);
  last = now;
  frameDt = real;
  const steps = Math.max(1, Math.ceil(real / 0.02));
  const dt = real / steps;
  if (keys.has('ArrowLeft')) S.vel += (-1.5 - S.vel) * 0.25;
  if (keys.has('ArrowRight')) S.vel += (2 - S.vel) * 0.25;
  for (let i = 0; i < steps; i++) physics(dt);
  if (winding && now - ratchetT > 90) ((ratchetT = now), player?.ratchet());
  player?.update(S.pos, S.vel, S.needle, real);
  if (S.needle && S.pos >= DURATION - 0.05 && S.vel > 0) S.pos = DURATION;
  draw();
  readouts();
  requestAnimationFrame(frame);
}
addEventListener('resize', layout);
layout();
armAng = Math.atan2(cy + R * 0.2 - (cy - R * 0.92), cx + R * 1.25 - (cx + R * 1.12));
requestAnimationFrame(frame);
