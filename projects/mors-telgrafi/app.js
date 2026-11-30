// Mors Telgrafı: maniple vur, şerit aksın, harfler basılsın; yazdığını mors olarak dinle.
// Alfabe, zaman çizelgesi ve vuruş çözücü morse.js'te.
import { TABLE, LETTERS, unitOf, timeline, createDecoder, setUnit, press, release, tick } from './morse.js';

const $ = (s) => document.querySelector(s);
const cv = $('#masa');
const ctx = cv.getContext('2d');
const status = $('#status');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const say = (t) => (status.textContent = t);

const S = { wpm: 12, freq: 640, adaptive: true };
(() => {
  if (!location.hash.slice(1)) return;
  const [w, f, a] = location.hash.slice(1).split('.').map(Number);
  if (w >= 5 && w <= 30) S.wpm = w;
  if (f >= 400 && f <= 1000) S.freq = f;
  if (a === 0 || a === 1) S.adaptive = !!a;
})();
const writeHash = () => history.replaceState(null, '', `#${S.wpm}.${S.freq}.${S.adaptive ? 1 : 0}`);

const dec = createDecoder(unitOf(S.wpm));
dec.adaptive = S.adaptive;

// ---------- Ses: sürekli çalan bir ton, açılıp kapanan kazanç; maniple tıkırtısı ----------
let ac = null, toneGain = null, osc = null, clickBuf = null;
function audio() {
  if (ac) return ac.state === 'suspended' ? (ac.resume(), ac) : ac;
  ac = new (window.AudioContext || window.webkitAudioContext)();
  osc = ac.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = S.freq;
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 2400;
  toneGain = ac.createGain();
  toneGain.gain.value = 0;
  osc.connect(toneGain).connect(lp).connect(ac.destination);
  osc.start();
  const n = Math.round(ac.sampleRate * 0.03);
  clickBuf = ac.createBuffer(1, n, ac.sampleRate);
  const d = clickBuf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.08));
  return ac;
}
function click(down, at) {
  if (!ac) return;
  const s = ac.createBufferSource();
  s.buffer = clickBuf;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = down ? 2600 : 1500;
  f.Q.value = 3;
  const g = ac.createGain();
  g.gain.value = down ? 0.5 : 0.3;
  s.connect(f).connect(g).connect(ac.destination);
  s.start(at ?? ac.currentTime);
}
function toneAt(on, at) {
  if (!ac) return;
  const t = at ?? ac.currentTime;
  toneGain.gain.setTargetAtTime(on ? 0.22 : 0, t, 0.004);
}

// ---------- Şerit: tuş basılıyken mürekkep çizgisi, harfler altına basılır ----------
// Şerit yalnız iş varken akar; şerit zamanı (tapeT) bu yüzden gerçek zamandan ayrıdır.
const marks = []; // [a, b|null] şerit zamanında
const letters = []; // { a, b, ch, bad }
// Şerit zamanı = gerçek zaman − boşta geçen süre; olaylar kare adımından bağımsız, tam anında işlenir.
let tapeT = 0, idle = performance.now(), lastBusy = -1e9, letterStart = null, text = '';
const tapeAt = (t) => t - idle;
const pxPerMs = () => 11 / unitOf(S.wpm);
let keyDown = false, keyAnim = 0, wheel = 0;

function down(now, fromPlay = false) {
  if (keyDown) return;
  if (!fromPlay) stopPlay();
  handle(tick(dec, now - 1), now - 1); // aradaki sessizlik harfi ya da sözü bitirdi mi?
  keyDown = true;
  lastBusy = now;
  press(dec, now);
  marks.push([tapeAt(now), null]);
  if (letterStart == null) letterStart = tapeAt(now);
  if (!fromPlay) (audio(), toneAt(true), click(true));
  showBuf();
}
function up(now, fromPlay = false) {
  if (!keyDown) return;
  keyDown = false;
  lastBusy = now;
  const m = marks[marks.length - 1];
  if (m) m[1] = tapeAt(now);
  release(dec, now);
  if (!fromPlay) (toneAt(false), click(false));
  showBuf();
}
function handle(ev, now = performance.now()) {
  if (!ev) return;
  if (ev.space) {
    text += ' ';
  } else if (ev.erase) {
    text = text.replace(/\s*\S*\s*$/, '');
    if (text) text += ' ';
    letters.push({ a: letterStart, b: tapeAt(now), ch: 'SİL', bad: true });
    say('Silme işareti: son söz silindi.');
  } else {
    text += ev.letter;
    letters.push({ a: letterStart, b: marks[marks.length - 1]?.[1] ?? tapeAt(now), ch: ev.letter, bad: ev.letter === '*' });
    say(ev.letter === '*' ? `Tanınmayan işaret: ${ev.code}` : `${ev.letter}`);
  }
  letterStart = null;
  showText();
  showBuf();
}

// ---------- Dinle: yazılan metni zamanlayıp hem sese hem tuşa hem şeride aktar ----------
let play = null;
function startPlay(str) {
  const u = unitOf(S.wpm);
  const tl = timeline(str, u);
  if (!tl.marks.length) return say('Çalınacak harf yok.');
  if (keyDown) up(performance.now());
  audio();
  setUnit(dec, u);
  const lead = 80;
  const t0 = ac.currentTime + lead / 1000;
  toneGain.gain.cancelScheduledValues(ac.currentTime);
  toneGain.gain.setValueAtTime(0, ac.currentTime);
  for (const [a, b] of tl.marks) {
    toneAt(true, t0 + a / 1000);
    toneAt(false, t0 + b / 1000);
    click(true, t0 + a / 1000);
    click(false, t0 + b / 1000);
  }
  play = { start: performance.now() + lead, marks: tl.marks, i: 0, end: tl.end, str };
  $('#dinle').textContent = 'Durdur';
  $('#dinle').setAttribute('aria-pressed', 'true');
  say(`Çalınıyor: ${tl.items.filter((x) => !x.space).length} harf, yaklaşık ${Math.ceil(tl.end / 1000)} saniye.`);
}
function stopPlay() {
  if (!play) return;
  play = null;
  if (ac) {
    toneGain.gain.cancelScheduledValues(ac.currentTime);
    toneGain.gain.setTargetAtTime(0, ac.currentTime, 0.004);
  }
  if (keyDown) up(performance.now(), true);
  $('#dinle').textContent = 'Dinle';
  $('#dinle').setAttribute('aria-pressed', 'false');
}
function stepPlay(now) {
  const p = play;
  const t = now - p.start;
  while (p.i < p.marks.length) {
    const [a, b] = p.marks[p.i];
    if (!keyDown && t >= a) down(p.start + a, true);
    if (keyDown && t >= b) {
      up(p.start + b, true);
      p.i++;
      continue;
    }
    break;
  }
  if (p.i >= p.marks.length && t > p.end + 8 * unitOf(S.wpm)) {
    play = null;
    $('#dinle').textContent = 'Dinle';
    $('#dinle').setAttribute('aria-pressed', 'false');
    say('Bitti. Şeritte okunan: ' + text.trim());
  }
}

// ---------- Panel ----------
const fmtCode = (c) => c.replace(/\./g, '·').replace(/-/g, '–');
function showBuf() {
  $('#o-harf').textContent = dec.buf ? fmtCode(dec.buf) : '–';
}
function showText() {
  const out = $('#okunan');
  out.textContent = text || ' ';
  out.scrollTop = out.scrollHeight;
}
function showStats() {
  $('#o-hiz').textContent = `${Math.round(1200 / dec.unit)} söz/dk`;
  $('#o-nokta').textContent = `${Math.round(dec.dot)} / ${Math.round(dec.dash)} ms`;
}
function buildAlphabet() {
  const box = $('#alfabe-grid');
  const keys = [...LETTERS, ...'0123456789'.split(''), '.', ',', '?', '!'];
  box.innerHTML = keys.map((k) => `<div><b>${k}</b><span>${fmtCode(TABLE[k])}</span></div>`).join('');
}

// ---------- Çizim ----------
let w = 0, h = 0, dpr = 1, bg = null, area = null;
function layout() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  w = innerWidth;
  h = innerHeight;
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const mobile = matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)').matches;
  const panelTop = mobile ? $('.panel').getBoundingClientRect().top : h;
  const x0 = mobile ? 0 : 352;
  const y0 = mobile ? 56 : 90;
  area = { x0, x1: w, y0, y1: Math.max(y0 + 260, panelTop) };
  bg = null;
}
function makeBg() {
  const c = document.createElement('canvas');
  c.width = cv.width;
  c.height = cv.height;
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#3b2416');
  grad.addColorStop(1, '#1f120a');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  // ceviz damarları
  let r = 7;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  g.lineWidth = 1;
  for (let i = 0; i < 140; i++) {
    const y = rnd() * h, amp = 4 + rnd() * 14, ph = rnd() * 6, k = 0.002 + rnd() * 0.006;
    g.strokeStyle = `rgba(${rnd() < 0.5 ? '20,10,4' : '120,72,40'},${0.08 + rnd() * 0.12})`;
    g.beginPath();
    for (let x = 0; x <= w; x += 12) g.lineTo(x, y + Math.sin(x * k + ph) * amp + Math.sin(x * k * 3.1) * amp * 0.25);
    g.stroke();
  }
  // lamba ışığı
  const lx = (area.x0 + area.x1) / 2, ly = (area.y0 + area.y1) * 0.45;
  const lg = g.createRadialGradient(lx, ly, 0, lx, ly, Math.max(w, h) * 0.6);
  lg.addColorStop(0, 'rgba(255,200,120,0.18)');
  lg.addColorStop(1, 'rgba(0,0,0,0.35)');
  g.fillStyle = lg;
  g.fillRect(0, 0, w, h);
  bg = c;
}

function geom() {
  const aw = area.x1 - area.x0, ah = area.y1 - area.y0;
  const s = Math.min(aw / 900, ah / 620, 1.25);
  const tapeY = area.y0 + ah * 0.3;
  const stampX = area.x0 + aw * 0.72;
  const ks = Math.min(aw / 600, ah / 520, 1.5);
  const keyX = area.x0 + aw * 0.5 + 40 * ks, keyY = area.y0 + ah * 0.76;
  return { s, ks, tapeY, stampX, keyX, keyY, tapeH: 46 * Math.max(s, 0.7) };
}

function drawTape(G) {
  const { s, tapeY, stampX, tapeH } = G;
  const reelX = stampX + 150 * s, reelR = 58 * s;
  // makara
  ctx.save();
  ctx.fillStyle = '#20140c';
  ctx.beginPath();
  ctx.arc(reelX + 4, tapeY - reelR * 0.2 + 6, reelR * 1.08, 0, 7);
  ctx.fill();
  const pg = ctx.createRadialGradient(reelX, tapeY - reelR * 0.2, reelR * 0.25, reelX, tapeY - reelR * 0.2, reelR);
  pg.addColorStop(0, '#d9ccad');
  pg.addColorStop(1, '#efe5cc');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.arc(reelX, tapeY - reelR * 0.2, reelR, 0, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,100,70,0.35)';
  ctx.lineWidth = 0.8;
  for (let i = 1; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(reelX, tapeY - reelR * 0.2, reelR * (0.3 + i * 0.078), 0, 7);
    ctx.stroke();
  }
  ctx.fillStyle = '#6b4a2a';
  ctx.beginPath();
  ctx.arc(reelX, tapeY - reelR * 0.2, reelR * 0.26, 0, 7);
  ctx.fill();
  ctx.save();
  ctx.translate(reelX, tapeY - reelR * 0.2);
  ctx.rotate(-wheel * 0.4);
  ctx.fillStyle = '#c9a25a';
  for (let i = 0; i < 3; i++) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.fillRect(-2 * s, 0, 4 * s, reelR * 0.22);
  }
  ctx.restore();
  ctx.restore();

  // şerit: makaradan merdaneye, oradan sola akar
  const top = tapeY - tapeH / 2;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, top + 6, stampX + 10, tapeH);
  const tg = ctx.createLinearGradient(0, top, 0, top + tapeH);
  tg.addColorStop(0, '#e9dfc6');
  tg.addColorStop(0.5, '#f6efdc');
  tg.addColorStop(1, '#ddd0b2');
  ctx.fillStyle = tg;
  ctx.fillRect(0, top, stampX + 4, tapeH);
  ctx.beginPath();
  ctx.moveTo(stampX, top);
  ctx.lineTo(reelX, tapeY - reelR * 1.2);
  ctx.lineTo(reelX + 4, tapeY - reelR * 1.2 + 3);
  ctx.lineTo(stampX, top + tapeH);
  ctx.fill();
  // lif dokusu
  ctx.strokeStyle = 'rgba(150,120,80,0.1)';
  ctx.lineWidth = 1;
  const off = (tapeT * pxPerMs()) % 37;
  for (let x = stampX - off; x > -40; x -= 37) {
    ctx.beginPath();
    ctx.moveTo(x, top + 4);
    ctx.lineTo(x - 9, top + tapeH - 4);
    ctx.stroke();
  }

  // mürekkep izleri
  const v = pxPerMs();
  const X = (t) => stampX - (tapeT - t) * v;
  ctx.strokeStyle = '#2c2a5e';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(3, 5 * s);
  const my = tapeY - tapeH * 0.14;
  ctx.beginPath();
  for (const [a, b] of marks) {
    const xa = X(a), xb = X(b ?? tapeT);
    if (xb < -20) continue;
    ctx.moveTo(xa, my);
    ctx.lineTo(Math.max(xb, xa + 0.5), my);
  }
  ctx.stroke();
  // harfler
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.round(Math.max(12, 15 * s))}px 'Courier New', ui-monospace, monospace`;
  for (const L of letters) {
    const x = (X(L.a) + X(L.b)) / 2;
    if (x < -30) continue;
    ctx.fillStyle = L.bad ? '#9b2c1c' : '#3a2a1c';
    ctx.fillText(L.ch, x, tapeY + tapeH * 0.24);
  }
  // sol kenarda şerit gölgesi (masanın kenarından düşer)
  const fade = ctx.createLinearGradient(area.x0 - 40, 0, area.x0 + 60, 0);
  fade.addColorStop(0, 'rgba(31,18,10,0.85)');
  fade.addColorStop(1, 'rgba(31,18,10,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, top - 2, area.x0 + 60, tapeH + 12);

  // yazıcı: pirinç merdane ve mürekkep tekerleği
  const press = keyAnim;
  ctx.fillStyle = '#4a3020';
  ctx.fillRect(stampX - 34 * s, top - 64 * s, 68 * s, 30 * s);
  ctx.fillStyle = '#7a5434';
  ctx.fillRect(stampX - 34 * s, top - 64 * s, 68 * s, 6 * s);
  const wy = top - 18 * s + press * 9 * s;
  const wg = ctx.createRadialGradient(stampX - 6 * s, wy - 6 * s, 2, stampX, wy, 18 * s);
  wg.addColorStop(0, '#f6dc96');
  wg.addColorStop(0.5, '#c39a45');
  wg.addColorStop(1, '#6e5020');
  ctx.fillStyle = '#2b1a10';
  ctx.fillRect(stampX - 3 * s, top - 36 * s, 6 * s, wy - top + 36 * s);
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.arc(stampX, wy, 16 * s, 0, 7);
  ctx.fill();
  ctx.fillStyle = '#2c2a5e';
  ctx.beginPath();
  ctx.arc(stampX, wy, 16 * s, Math.PI * 0.25, Math.PI * 0.75);
  ctx.lineTo(stampX, wy);
  ctx.fill();
  ctx.save();
  ctx.translate(stampX, wy);
  ctx.rotate(wheel);
  ctx.strokeStyle = 'rgba(60,40,10,0.6)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(4 * s, 0);
    ctx.lineTo(13 * s, 0);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#5a3c22';
  ctx.beginPath();
  ctx.arc(stampX, top + tapeH + 12 * s, 13 * s, 0, 7);
  ctx.fill();
}

function drawKey(G) {
  const { ks: s, keyX, keyY } = G;
  const a = keyAnim;
  ctx.save();
  ctx.translate(keyX, keyY);
  ctx.scale(s, s);
  // gölge
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(-40, 46, 280, 24, 0, 0, 7);
  ctx.fill();
  // ahşap kaide
  const bg2 = ctx.createLinearGradient(0, 0, 0, 44);
  bg2.addColorStop(0, '#8a5a32');
  bg2.addColorStop(1, '#4b2c16');
  ctx.fillStyle = bg2;
  round(-300, 0, 520, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#a06c40';
  round(-300, 0, 520, 8, 6);
  ctx.fill();
  // vidalar
  for (const x of [-280, 196]) {
    ctx.fillStyle = '#c8a565';
    ctx.beginPath();
    ctx.arc(x, 24, 6, 0, 7);
    ctx.fill();
    ctx.strokeStyle = '#6e5020';
    ctx.beginPath();
    ctx.moveTo(x - 4, 24);
    ctx.lineTo(x + 4, 24);
    ctx.stroke();
  }
  // arka mafsal
  const brass = (x0, y0, x1, y1) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#f3d98f');
    g.addColorStop(0.45, '#c49a48');
    g.addColorStop(1, '#6a4b1d');
    return g;
  };
  ctx.fillStyle = brass(110, -40, 150, 0);
  round(108, -44, 46, 46, 6);
  ctx.fill();
  ctx.fillStyle = '#3a2610';
  ctx.beginPath();
  ctx.arc(131, -24, 7, 0, 7);
  ctx.fill();
  // kontak (ön)
  ctx.fillStyle = brass(-120, -16, -100, 0);
  round(-132, -14, 26, 14, 4);
  ctx.fill();
  if (a > 0.85) {
    const sp = ctx.createRadialGradient(-119, -16, 0, -119, -16, 22);
    sp.addColorStop(0, 'rgba(255,240,200,0.9)');
    sp.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = sp;
    ctx.beginPath();
    ctx.arc(-119, -16, 22, 0, 7);
    ctx.fill();
  }
  // yay
  ctx.strokeStyle = '#9a9286';
  ctx.lineWidth = 3;
  ctx.beginPath();
  const top = -26 + a * 8;
  for (let i = 0; i <= 8; i++) ctx.lineTo(40 + (i % 2 ? 7 : -7), -2 + (top + 2) * (i / 8));
  ctx.stroke();
  // kol: mafsal etrafında döner
  ctx.save();
  ctx.translate(131, -24);
  ctx.rotate(0.06 - a * 0.085);
  ctx.fillStyle = brass(0, -14, 0, 10);
  ctx.beginPath();
  ctx.moveTo(10, -9);
  ctx.lineTo(-252, -10);
  ctx.lineTo(-252, 4);
  ctx.lineTo(10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(-250, -9, 250, 3);
  // topuz (bakalit)
  ctx.fillStyle = brass(-250, 0, -230, 20);
  ctx.fillRect(-246, 2, 12, 18);
  const kg = ctx.createRadialGradient(-248, 16, 4, -240, 26, 46);
  kg.addColorStop(0, '#5a5048');
  kg.addColorStop(0.35, '#1c1714');
  kg.addColorStop(1, '#050403');
  ctx.fillStyle = kg;
  ctx.beginPath();
  ctx.ellipse(-240, 34, 42, 10, 0, 0, Math.PI);
  ctx.lineTo(-282, 18);
  ctx.ellipse(-240, 18, 42, 10, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
  const tg2 = ctx.createRadialGradient(-252, 14, 2, -240, 18, 44);
  tg2.addColorStop(0, '#6a5e54');
  tg2.addColorStop(1, '#14100d');
  ctx.fillStyle = tg2;
  ctx.beginPath();
  ctx.ellipse(-240, 18, 42, 10, 0, 0, 7);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}
function round(x, y, w2, h2, r) {
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x, y, w2, h2, r) : ctx.rect(x, y, w2, h2);
}

function drawBuf(G) {
  const { s, ks, keyX, keyY } = G;
  const cy = keyY - 110 * ks;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.round(40 * s)}px 'Courier New', ui-monospace, monospace`;
  ctx.fillStyle = 'rgba(246,226,180,0.9)';
  ctx.fillText(dec.buf ? fmtCode(dec.buf) : '', keyX, cy);
  // son okunan söz satırı
  const line = text.trimEnd().slice(-28);
  ctx.font = `500 ${Math.round(Math.max(14, 20 * s))}px 'Iowan Old Style', Palatino, Georgia, serif`;
  ctx.fillStyle = 'rgba(246,226,180,0.55)';
  ctx.fillText(line, keyX, cy - 46 * s);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(100, now - last);
  const last0 = last;
  last = now;
  if (play) stepPlay(now);
  handle(tick(dec, now), now);
  const busy = keyDown || now - lastBusy < 3200 || letterStart != null;
  if (busy) wheel += dt * pxPerMs() / 16;
  else idle += now - last0;
  tapeT = tapeAt(now);
  const target = keyDown ? 1 : 0;
  keyAnim = reduce ? target : keyAnim + (target - keyAnim) * Math.min(1, dt / 22);
  if (!bg) makeBg();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(bg, 0, 0);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const G = geom();
  drawTape(G);
  drawBuf(G);
  drawKey(G);
  // eski izleri at
  const lim = tapeT - (G.stampX + 100) / pxPerMs();
  while (marks.length && marks[0][1] != null && marks[0][1] < lim) marks.shift();
  while (letters.length && letters[0].b < lim) letters.shift();
  if ((now | 0) % 6 === 0) showStats();
  requestAnimationFrame(frame);
}

// ---------- Girdi ----------
const inField = (e) => e.target.closest?.('input, textarea, select, button, summary');
addEventListener('keydown', (e) => {
  if (inField(e) && e.target !== cv) return;
  if (e.code === 'Space' || e.key === 'Enter' && e.target === cv) {
    e.preventDefault();
    if (!e.repeat) down(performance.now());
  } else if (e.key === 'Escape') stopPlay();
});
addEventListener('keyup', (e) => {
  if (e.code === 'Space' || e.key === 'Enter') up(performance.now());
});
cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  cv.setPointerCapture(e.pointerId);
  cv.focus({ preventScroll: true });
  down(performance.now());
});
const lift = () => up(performance.now());
cv.addEventListener('pointerup', lift);
cv.addEventListener('pointercancel', lift);
cv.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('blur', lift);

$('#dinle').addEventListener('click', () => (play ? stopPlay() : startPlay($('#metin').value)));
$('#metin').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    startPlay($('#metin').value);
  }
});
$('#temizle').addEventListener('click', () => {
  text = '';
  showText();
  say('Okunan metin temizlendi.');
});
$('#kopyala').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(text.trim());
    say('Kopyalandı.');
  } catch {
    say('Kopyalanamadı.');
  }
});
const bind = (id, key, fmt, apply) => {
  const el = $('#' + id), out = $('#' + id + '-out');
  el.value = S[key];
  out.textContent = fmt(S[key]);
  el.addEventListener('input', () => {
    S[key] = Number(el.value);
    out.textContent = fmt(S[key]);
    apply?.();
    writeHash();
  });
};
bind('hiz', 'wpm', (v) => v, () => {
  if (!play) setUnit(dec, unitOf(S.wpm));
});
bind('ton', 'freq', (v) => v, () => osc && osc.frequency.setTargetAtTime(S.freq, ac.currentTime, 0.02));
const uy = $('#uy');
uy.checked = S.adaptive;
uy.addEventListener('change', () => {
  S.adaptive = dec.adaptive = uy.checked;
  if (!uy.checked) setUnit(dec, unitOf(S.wpm));
  writeHash();
});

addEventListener('resize', layout);
buildAlphabet();
layout();
showBuf();
showText();
showStats();
requestAnimationFrame(frame);
