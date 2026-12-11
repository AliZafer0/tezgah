// Bakırcılar Çarşısı: bakır kabı döv, izler kalsın, kap çınlasın.
// Ses ve fizik bakir-dsp.js'te; burada çizim, etkileşim ve ses zinciri var.

import { SHAPES, TOOLS, createTray, strike, render, modeFreq, modeShape, beats, hardness, inside, noteName, rng } from './bakir-dsp.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#sahne');
const ctx = canvas.getContext('2d');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Durum ----------
const hash = new URLSearchParams(location.hash.slice(1));
const state = {
  shape: SHAPES[hash.get('b')] ? hash.get('b') : 'sini',
  tool: TOOLS[hash.get('a')] ? hash.get('a') : 'cekic',
  tray: null,
  hits: 0,
  lastAmps: null,
  usta: false,
  ustaNext: 0,
  ustaI: 0,
  carsi: false,
  target: { u: 0.35, v: -0.2 },
  keyTarget: false,
  hover: null,
  damp: 0,
};
const amps = []; // kip başına şu anki (işaretli) genlik: çizim için
const ripples = [];

function newTray() {
  state.tray = createTray(state.shape, (Math.random() * 2 ** 31) | 0);
  state.hits = 0;
  state.lastAmps = null;
  state.ustaI = 0;
  amps.length = 0;
  for (let k = 0; k < state.tray.modes.length; k++) amps.push(0);
  ripples.length = 0;
  buildLayers();
  updateStats();
}

function saveHash() {
  history.replaceState(null, '', `#b=${state.shape}&a=${state.tool}`);
}

// ---------- Yerleşim ----------
let W = 0;
let H = 0;
let dpr = 1;
const geo = { cx: 0, cy: 0, R: 0, Rin: 0, aspect: 1, strip: { x: 0, y: 0, w: 0, h: 0 } };

function layout() {
  dpr = Math.min(2, devicePixelRatio || 1);
  W = innerWidth;
  H = innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const mobile = W <= 760 || W / H < 0.8;
  const aspect = SHAPES[state.shape].aspect;
  geo.aspect = aspect;
  if (mobile) {
    const panelH = Math.min(H * 0.4, 330);
    const free = H - panelH;
    geo.R = Math.min(W * 0.43, (free - 90) / (2 * aspect) * 0.92);
    geo.cx = W / 2;
    geo.cy = Math.max(geo.R * aspect + 18, (free - 64) / 2 + 6);
    geo.strip = { x: 16, y: geo.cy + geo.R * aspect + 14, w: W - 32, h: 40 };
  } else {
    const left = 322;
    geo.R = Math.min((W - left) * 0.34, (H - 190) / (2 * aspect));
    geo.cx = left + (W - left) / 2;
    geo.cy = (H - 100) / 2 + 14;
    geo.strip = { x: left + 24, y: H - 78, w: W - left - 48, h: 52 };
  }
  geo.Rin = geo.R * (SHAPES[state.shape].kind === 'bowl' ? 0.9 : 0.86);
}

// Birim disk (u, v) ↔ ekran. v ovalde ±aspect aralığındadır.
const toScreen = (u, v) => [geo.cx + u * geo.Rin, geo.cy + v * geo.Rin];
const toTray = (x, y) => ({ u: (x - geo.cx) / geo.Rin, v: (y - geo.cy) / geo.Rin });

// ---------- Katmanlar ----------
const metal = document.createElement('canvas');
const dentLayer = document.createElement('canvas');
const glow = document.createElement('canvas');
const GN = 120;
let glowImg = null;
let grids = []; // kip başına ψ ızgarası
let gridM = GN;

function buildLayers() {
  layout();
  const size = Math.ceil((geo.R * 2 + 40) * dpr);
  for (const c of [metal, dentLayer]) {
    c.width = size;
    c.height = Math.ceil((geo.R * 2 * geo.aspect + 40) * dpr);
  }
  drawMetal();
  const g = dentLayer.getContext('2d');
  g.clearRect(0, 0, dentLayer.width, dentLayer.height);
  const rand = rng(state.tray.seed);
  for (const d of state.tray.dents) drawDent(d, rand);
  // Kip biçimleri bir kez ızgaraya dökülür; her karede yalnız toplanır.
  gridM = Math.round(GN * geo.aspect);
  glow.width = GN;
  glow.height = gridM;
  glowImg = new ImageData(GN, gridM);
  grids = state.tray.modes.map((md) => {
    const a = new Float32Array(GN * gridM);
    for (let j = 0; j < gridM; j++) {
      const v = ((j + 0.5) / gridM * 2 - 1) * geo.aspect;
      for (let i = 0; i < GN; i++) {
        const u = (i + 0.5) / GN * 2 - 1;
        a[j * GN + i] = inside(state.shape, u, v) ? modeShape(state.shape, md, u, v) : 0;
      }
    }
    return a;
  });
}

/** Katman koordinatı: kabın merkezi katmanın ortasında. */
const lx = (x) => (x - geo.cx) * dpr + metal.width / 2;
const ly = (y) => (y - geo.cy) * dpr + metal.height / 2;

function drawMetal() {
  const g = metal.getContext('2d');
  const w = metal.width;
  const h = metal.height;
  g.clearRect(0, 0, w, h);
  const cx = w / 2;
  const cy = h / 2;
  const R = geo.R * dpr;
  const Ry = R * geo.aspect;
  const rin = geo.Rin * dpr;
  const bowl = SHAPES[state.shape].kind === 'bowl';
  const rand = rng(state.tray.seed ^ 0x5bd1e995);

  // Kenar (dudak): ışık sol üstten.
  const rim = g.createLinearGradient(cx - R, cy - Ry, cx + R, cy + Ry);
  rim.addColorStop(0, '#f0b07a');
  rim.addColorStop(0.35, '#c4743f');
  rim.addColorStop(0.7, '#8a4421');
  rim.addColorStop(1, '#5a2a12');
  g.fillStyle = rim;
  g.beginPath();
  g.ellipse(cx, cy, R, Ry, 0, 0, Math.PI * 2);
  g.fill();

  // İç yüzey
  g.save();
  g.beginPath();
  g.ellipse(cx, cy, rin, rin * geo.aspect, 0, 0, Math.PI * 2);
  g.clip();
  let floor;
  if (bowl) {
    // Derin kap: ışığa bakan iç duvar (sağ alt) parlak, sol üst duvar gölgede.
    floor = g.createRadialGradient(cx + rin * 0.22, cy + rin * 0.22, rin * 0.05, cx + rin * 0.1, cy + rin * 0.1, rin * 1.15);
    floor.addColorStop(0, '#e8a36c');
    floor.addColorStop(0.35, '#b9673a');
    floor.addColorStop(0.75, '#7b381a');
    floor.addColorStop(1, '#3d1a0b');
  } else {
    floor = g.createRadialGradient(cx - rin * 0.3, cy - rin * 0.35 * geo.aspect, rin * 0.05, cx, cy, rin * 1.1);
    floor.addColorStop(0, '#e9a16e');
    floor.addColorStop(0.45, '#bd6634');
    floor.addColorStop(1, '#7a361a');
  }
  g.fillStyle = floor;
  g.fillRect(0, 0, w, h);
  // Torna izleri: ince eş merkezli halkalar
  const rings = Math.round(rin / 2.2);
  for (let i = 1; i < rings; i++) {
    const r = (rin * i) / rings;
    const light = rand() < 0.5;
    g.strokeStyle = light ? `rgba(255, 226, 190, ${0.03 + rand() * 0.05})` : `rgba(60, 22, 8, ${0.03 + rand() * 0.06})`;
    g.lineWidth = (0.6 + rand() * 0.8) * dpr;
    g.beginPath();
    g.ellipse(cx, cy, r, r * geo.aspect, 0, 0, Math.PI * 2);
    g.stroke();
  }
  if (bowl) {
    // Dip halkası
    g.strokeStyle = 'rgba(60, 22, 8, 0.35)';
    g.lineWidth = 2 * dpr;
    g.beginPath();
    g.arc(cx + rin * 0.06, cy + rin * 0.06, rin * 0.42, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = 'rgba(255, 220, 180, 0.2)';
    g.beginPath();
    g.arc(cx + rin * 0.06 + dpr, cy + rin * 0.06 + dpr, rin * 0.42, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();

  // Kenarın iç pahı
  g.lineWidth = 3 * dpr;
  g.strokeStyle = 'rgba(50, 18, 6, 0.55)';
  g.beginPath();
  g.ellipse(cx, cy, rin + 1.5 * dpr, (rin + 1.5 * dpr) * geo.aspect, 0, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 1.2 * dpr;
  g.strokeStyle = 'rgba(255, 220, 185, 0.45)';
  g.beginPath();
  g.ellipse(cx, cy, R - 2 * dpr, Ry - 2 * dpr, 0, Math.PI * 0.95, Math.PI * 1.75);
  g.stroke();
}

function drawDent(d, rand) {
  const g = dentLayer.getContext('2d');
  const [sx, sy] = toScreen(d.u, d.v);
  const x = lx(sx);
  const y = ly(sy);
  const rad = d.size * geo.Rin * 0.05 * dpr * (0.85 + rand() * 0.3);
  const murc = d.tool === 'murc';
  g.save();
  g.beginPath();
  g.ellipse(metal.width / 2, metal.height / 2, geo.Rin * dpr, geo.Rin * dpr * geo.aspect, 0, 0, Math.PI * 2);
  g.clip();
  g.beginPath();
  g.ellipse(x, y, rad, rad * (0.8 + rand() * 0.25), rand() * Math.PI, 0, Math.PI * 2);
  g.clip();
  // Çukur: ışık sol üstten gelir; çukurun sol üst iç duvarı gölgede, sağ alt duvarı ışıkta.
  const lg = g.createLinearGradient(x - rad * 0.75, y - rad * 0.75, x + rad * 0.75, y + rad * 0.75);
  lg.addColorStop(0, `rgba(45, 15, 5, ${murc ? 0.6 : 0.4})`);
  lg.addColorStop(0.45, 'rgba(90, 38, 16, 0.06)');
  lg.addColorStop(0.6, 'rgba(255, 205, 160, 0.04)');
  lg.addColorStop(1, `rgba(255, 230, 196, ${murc ? 0.5 : 0.42})`);
  g.fillStyle = lg;
  g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  if (murc) {
    g.fillStyle = 'rgba(30, 10, 3, 0.55)';
    g.beginPath();
    g.arc(x - rad * 0.08, y - rad * 0.08, rad * 0.28, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

// ---------- Ses ----------
let ac = null;
let bus = null;
let far = null;
const active = [];

function makeIR(a, seconds) {
  const len = Math.round(a.sampleRate * seconds);
  const ir = a.createBuffer(2, len, a.sampleRate);
  const rand = rng(1453);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / a.sampleRate;
      // Taş kemerli çarşı: 14 ms ön gecikme, birkaç erken yansıma, sonra koyulaşan kuyruk.
      if (t < 0.014) continue;
      lp += (0.35 + 0.5 * Math.exp(-t * 2)) * (rand() * 2 - 1 - lp);
      d[i] = lp * Math.exp(-t * (6.9 / seconds));
    }
    for (const [t, g] of [[0.019, 0.5], [0.031, 0.35], [0.047, 0.28], [0.063, 0.2]]) d[Math.round((t + ch * 0.003) * a.sampleRate)] += g;
  }
  return ir;
}

function audio() {
  if (ac) return ac;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ac = new AC();
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -12;
  comp.ratio.value = 4;
  comp.connect(ac.destination);
  const conv = ac.createConvolver();
  conv.buffer = makeIR(ac, 2.6);
  const wet = ac.createGain();
  wet.gain.value = 0.3;
  conv.connect(wet).connect(comp);
  bus = ac.createGain();
  bus.connect(comp);
  bus.connect(conv);
  // Uzaktaki tezgâhlar: boğuk ve çoğu yankı.
  far = ac.createBiquadFilter();
  far.type = 'lowpass';
  far.frequency.value = 1600;
  const farDry = ac.createGain();
  farDry.gain.value = 0.25;
  const farWet = ac.createGain();
  farWet.gain.value = 1.4;
  far.connect(farDry).connect(comp);
  far.connect(farWet).connect(conv);
  return ac;
}

function play(samples, { pan = 0, gain = 1, dest = bus } = {}) {
  const buf = ac.createBuffer(1, samples.length, ac.sampleRate);
  buf.copyToChannel(samples, 0);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const g = ac.createGain();
  g.gain.value = gain;
  const p = ac.createStereoPanner ? ac.createStereoPanner() : null;
  if (p) {
    p.pan.value = pan;
    src.connect(g).connect(p).connect(dest);
  } else src.connect(g).connect(dest);
  src.start();
  const item = { src, g, far: dest !== bus };
  active.push(item);
  src.onended = () => active.splice(active.indexOf(item), 1);
  // Aynı anda en çok 18 ses: en eskisi yumuşakça kesilir.
  if (active.length > 18) {
    const old = active.find((x) => x.far) || active[0];
    old.g.gain.setTargetAtTime(0, ac.currentTime, 0.05);
    old.src.stop(ac.currentTime + 0.3);
  }
}

// ---------- Darbe ----------
function hit(u, v, strength, { quiet = false } = {}) {
  if (!inside(state.shape, u, v)) return false;
  const a = audio();
  if (a?.state === 'suspended') a.resume();
  const s = Math.max(0.1, Math.min(1, strength * (0.88 + Math.random() * 0.24)));
  const res = strike(state.tray, u, v, state.tool, s);
  state.hits++;
  state.lastAmps = res.amps;
  for (let k = 0; k < amps.length; k++) {
    const add = res.amps[k];
    amps[k] = Math.sign(add || 1) * Math.sqrt(amps[k] * amps[k] + add * add);
  }
  state.damp = 0;
  if (a) {
    const seconds = SHAPES[state.shape].kind === 'bowl' ? 6.5 : 4.5;
    play(render(res, a.sampleRate, seconds), { pan: u * 0.35 });
  }
  if (TOOLS[state.tool].dent > 0) drawDent(state.tray.dents[state.tray.dents.length - 1], Math.random);
  const [x, y] = toScreen(u, v);
  if (!reduceMotion) ripples.push({ x, y, t: performance.now(), size: TOOLS[state.tool].dent || 0.6 });
  updateStats(quiet);
  return true;
}

function damp() {
  if (ac) {
    for (const x of active) {
      x.g.gain.setTargetAtTime(0, ac.currentTime, 0.035);
      x.src.stop(ac.currentTime + 0.35);
    }
  }
  state.damp = 0.35;
  say('Kap susturuldu.');
}

// ---------- Usta ve çarşı ----------
const USTA_RHYTHM = [0.2, 0.2, 0.34]; // iki hızlı, bir soluk: çarşıda duyulan düzen
function ustaStep(now) {
  if (!state.usta || now < state.ustaNext) return;
  const i = state.ustaI++;
  const bowl = SHAPES[state.shape].kind === 'bowl';
  // Usta tepsiyi halka halka döver: merkezden kenara ilerleyen, altın açıyla dönen bir sarmal.
  const ring = (i * 0.0045) % 1;
  const r = bowl ? 0.45 + 0.5 * ring : 0.12 + 0.82 * Math.sqrt(ring);
  const th = i * 2.39996;
  const u = r * Math.cos(th);
  const v = r * Math.sin(th) * geo.aspect;
  hit(u, v, 0.55 + Math.random() * 0.25, { quiet: true });
  state.target = { u, v };
  state.ustaNext = now + USTA_RHYTHM[i % 3] * 1000 * (0.94 + Math.random() * 0.12);
}

// Çarşıdaki öteki tezgâhlar: her birinin kendi kabı ve temposu var. Sesleri bir kez üretilip yeniden kullanılır.
const shops = [];
function setupShops() {
  if (shops.length || !ac) return;
  const kinds = ['sini', 'lenger', 'oval', 'sini'];
  kinds.forEach((shape, n) => {
    const tray = createTray(shape, 900 + n * 77);
    const rand = rng(31 + n);
    const variants = [];
    for (let j = 0; j < 5; j++) {
      const a = rand() * Math.PI * 2;
      const r = 0.3 + 0.6 * rand();
      const res = strike(tray, r * Math.cos(a), r * Math.sin(a) * SHAPES[shape].aspect, n === 1 ? 'tokmak' : 'cekic', 0.7);
      // Uzak tezgâh başka boyda bir kap: frekanslar biraz kaydırılır.
      const scale = [0.82, 1.18, 0.93, 1.35][n];
      res.freqs = res.freqs.map((f) => f * scale);
      variants.push(render(res, ac.sampleRate, 2.2));
    }
    shops.push({ variants, pan: [-0.75, 0.6, -0.3, 0.85][n], gain: [0.5, 0.35, 0.42, 0.3][n], tempo: [0.31, 0.47, 0.26, 0.62][n], next: performance.now() + 400 + n * 700, i: 0 });
  });
}

function carsiStep(now) {
  if (!state.carsi || !ac) return;
  for (const s of shops) {
    if (now < s.next) continue;
    const pick = s.variants[(Math.random() * s.variants.length) | 0];
    play(pick, { pan: s.pan, gain: s.gain * (0.7 + Math.random() * 0.4), dest: far });
    s.i++;
    // Ara sıra usta durur, kabı çevirir, yeniden başlar.
    const rest = s.i % (9 + ((s.pan * 10) | 0) % 4) === 0 ? 1.8 + Math.random() * 2.5 : 1;
    s.next = now + s.tempo * rest * 1000 * (0.9 + Math.random() * 0.2);
  }
}

// ---------- Çizim ----------
function drawTable() {
  const bg = ctx.createRadialGradient(geo.cx, geo.cy, geo.R * 0.3, geo.cx, geo.cy, Math.max(W, H) * 0.85);
  bg.addColorStop(0, '#3a2516');
  bg.addColorStop(0.5, '#22150d');
  bg.addColorStop(1, '#0e0906');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // Tezgâh tahtaları
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.lineWidth = 1;
  for (let y = (geo.cy % 74) - 74; y < H; y += 74) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  // Kabın gölgesi
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.filter = 'blur(14px)';
  ctx.beginPath();
  ctx.ellipse(geo.cx + geo.R * 0.06, geo.cy + geo.R * 0.09, geo.R * 1.01, geo.R * geo.aspect * 1.01, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGlow(t) {
  let level = 0;
  for (const a of amps) level += Math.abs(a);
  if (level < 0.004) return;
  const tray = state.tray;
  const data = glowImg.data;
  const n = GN * gridM;
  const E = new Float32Array(n);
  const sec = t / 1000;
  for (let k = 0; k < amps.length; k++) {
    const a = amps[k];
    if (Math.abs(a) < 0.002) continue;
    const gk = grids[k];
    for (let p = 0; p < n; p++) {
      const x = a * gk[p];
      E[p] += x * x;
    }
    // Çiftin iki üyesi farklı frekansta: ortak desen vuruş hızında döner/nefes alır.
    const md = tray.modes[k];
    if (md.p === 'c' && md.pair >= 0 && Math.abs(amps[md.pair]) > 0.002) {
      const dw = 2 * Math.PI * (modeFreq(tray, md.pair) - modeFreq(tray, k));
      const cross = 2 * a * amps[md.pair] * (reduceMotion ? 0 : Math.cos(dw * sec));
      const gs = grids[md.pair];
      for (let p = 0; p < n; p++) E[p] += cross * gk[p] * gs[p];
    }
  }
  let mx = 1e-9;
  for (let p = 0; p < n; p++) if (E[p] > mx) mx = E[p];
  const vis = Math.min(1, level * 2.2);
  for (let p = 0; p < n; p++) {
    const q = Math.sqrt(Math.max(0, E[p]) / mx) * vis;
    const o = p * 4;
    // Karın (en çok titreşen yer) parlar, düğüm çizgileri karanlıkta kalır.
    data[o] = 255;
    data[o + 1] = 214 + 36 * q;
    data[o + 2] = 150 + 90 * q;
    data[o + 3] = 195 * q ** 1.7;
  }
  glow.getContext('2d').putImageData(glowImg, 0, 0);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(geo.cx, geo.cy, geo.Rin, geo.Rin * geo.aspect, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalCompositeOperation = 'screen';
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(glow, geo.cx - geo.Rin, geo.cy - geo.Rin * geo.aspect, geo.Rin * 2, geo.Rin * 2 * geo.aspect);
  ctx.restore();
}

function drawSpectrum() {
  const { x, y, w, h } = geo.strip;
  const lo = Math.log(100);
  const hi = Math.log(8000);
  const fx = (f) => x + ((Math.log(f) - lo) / (hi - lo)) * w;
  ctx.save();
  ctx.font = '10px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(241, 228, 201, 0.4)';
  ctx.strokeStyle = 'rgba(241, 228, 201, 0.12)';
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.stroke();
  for (const f of [125, 250, 500, 1000, 2000, 4000]) {
    const px = fx(f);
    ctx.fillRect(px, y + h, 1, 4);
    if (w > 300 || f % 1000 === 0 || f === 250) ctx.fillText(f >= 1000 ? `${f / 1000} kHz` : `${f} Hz`, px, y + h + 14);
  }
  const tray = state.tray;
  for (let k = 0; k < amps.length; k++) {
    const f = modeFreq(tray, k);
    if (f > 8000) continue;
    const db = 20 * Math.log10(Math.abs(amps[k]) + 1e-6);
    const q = Math.max(0, (db + 54) / 54);
    const px = fx(f);
    ctx.fillStyle = tray.modes[k].p === 's' ? 'rgba(255, 196, 140, 0.9)' : 'rgba(255, 228, 190, 0.9)';
    ctx.globalAlpha = 0.25 + 0.75 * q;
    const bh = 3 + (h - 4) * q;
    ctx.fillRect(px - 1, y + h - bh, 2, bh);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(241, 228, 201, 0.55)';
  ctx.fillText('KİPLER', x, y - 4);
  ctx.restore();
}

function drawRipples(now) {
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i];
    const p = Math.max(0, (now - r.t) / 380); // rAF zamanı darbe anından biraz eski olabilir
    if (p >= 1) {
      ripples.splice(i, 1);
      continue;
    }
    ctx.strokeStyle = `rgba(255, 236, 205, ${0.55 * (1 - p)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 4 + p * (18 + 30 * r.size), 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawReticle() {
  const p = state.keyTarget ? toScreen(state.target.u, state.target.v) : state.hover;
  if (!p) return;
  const t = toTray(p[0], p[1]);
  if (!inside(state.shape, t.u, t.v)) return;
  const rad = Math.max(5, (TOOLS[state.tool].dent || 0.9) * geo.Rin * 0.05);
  ctx.strokeStyle = 'rgba(255, 240, 215, 0.7)';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.arc(p[0], p[1], rad + 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  ustaStep(now);
  carsiStep(now);
  // Genlikler kipin kendi sönüm süresiyle azalır; susturulunca çok hızlı.
  const shape = SHAPES[state.shape];
  for (let k = 0; k < amps.length; k++) {
    const tau = state.damp > 0 ? 0.04 : (shape.t60 * state.tray.modes[k].ratio ** -0.55) / 6.91;
    amps[k] *= Math.exp(-dt / tau);
  }
  if (state.damp > 0) state.damp = Math.max(0, state.damp - dt);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawTable();
  const mw = metal.width / dpr;
  const mh = metal.height / dpr;
  ctx.drawImage(metal, geo.cx - mw / 2, geo.cy - mh / 2, mw, mh);
  ctx.drawImage(dentLayer, geo.cx - mw / 2, geo.cy - mh / 2, mw, mh);
  drawGlow(now);
  // Parlama: ışığın kaptaki yansıması
  const sh = ctx.createRadialGradient(geo.cx - geo.R * 0.38, geo.cy - geo.R * 0.42 * geo.aspect, 0, geo.cx - geo.R * 0.38, geo.cy - geo.R * 0.42 * geo.aspect, geo.R * 0.55);
  sh.addColorStop(0, 'rgba(255, 240, 220, 0.18)');
  sh.addColorStop(1, 'rgba(255, 240, 220, 0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(geo.cx, geo.cy, geo.R, geo.R * geo.aspect, 0, 0, Math.PI * 2);
  ctx.fill();
  drawRipples(now);
  drawReticle();
  drawSpectrum();
  requestAnimationFrame(frame);
}

// ---------- Panel ----------
const status = $('#status');
const say = (text) => (status.textContent = text);
let sayTimer = 0;

function updateStats(quiet = false) {
  const tray = state.tray;
  const f0 = modeFreq(tray, 0);
  $('#s-darbe').textContent = state.hits.toLocaleString('tr-TR');
  $('#s-temel').textContent = `${Math.round(f0)} Hz`;
  $('#s-temel').title = noteName(f0);
  const b = beats(tray, state.lastAmps || undefined)[0];
  $('#s-vurus').textContent = !b || b.hz < 0.05 ? 'yok' : b.hz < 15 ? `${b.hz.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} Hz` : 'ayrık';
  $('#s-sertlik').textContent = `%${Math.round(hardness(tray) * 100)}`;
  if (!quiet) {
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => say(`${state.hits}. darbe. Temel ${Math.round(f0)} Hz (${noteName(f0)}), vuruş ${$('#s-vurus').textContent}.`), 500);
  }
}

function setPressed(group, attr, value) {
  for (const b of document.querySelectorAll(`#${group} [data-${attr}]`)) b.setAttribute('aria-pressed', String(b.dataset[attr] === value));
}

function setTool(t) {
  state.tool = t;
  setPressed('alet', 'alet', t);
  $('#alet-not').textContent = `${TOOLS[t].ad}: ${TOOLS[t].aciklama}.`;
  saveHash();
}

function setShape(s) {
  state.shape = s;
  setPressed('bicim', 'bicim', s);
  saveHash();
  newTray();
  say(`${SHAPES[s].ad}: ${SHAPES[s].aciklama}. Yeni, izsiz bir kap.`);
}

function toggle(id, key) {
  state[key] = !state[key];
  $(id).setAttribute('aria-pressed', String(state[key]));
  return state[key];
}

$('#bicim').addEventListener('click', (e) => {
  const b = e.target.closest('[data-bicim]');
  if (b && b.dataset.bicim !== state.shape) setShape(b.dataset.bicim);
});
$('#alet').addEventListener('click', (e) => {
  const b = e.target.closest('[data-alet]');
  if (b) setTool(b.dataset.alet);
});
$('#usta').addEventListener('click', () => {
  audio()?.resume();
  const on = toggle('#usta', 'usta');
  $('#usta').firstChild.textContent = on ? 'Usta dövüyor ' : 'Usta dövsün ';
  state.ustaNext = performance.now() + 150;
  say(on ? 'Usta kabı halka halka dövmeye başladı.' : 'Usta durdu.');
});
$('#sustur').addEventListener('click', damp);
$('#carsi').addEventListener('click', () => {
  audio()?.resume();
  setupShops();
  const on = toggle('#carsi', 'carsi');
  say(on ? 'Çarşının öteki tezgâhları da çalışıyor.' : 'Çarşı sustu.');
});
$('#yeni').addEventListener('click', () => {
  newTray();
  say('Yeni, izsiz bir kap tezgâhta.');
});

// ---------- İşaretçi ----------
let drag = null;
canvas.addEventListener('pointerdown', (e) => {
  if (e.button === 2) return;
  if (e.isPrimary === false && e.pointerType === 'touch') return damp(); // iki parmak: avuçla sustur
  canvas.setPointerCapture(e.pointerId);
  state.keyTarget = false;
  const t = toTray(e.clientX, e.clientY);
  if (hit(t.u, t.v, Number($('#guc').value))) drag = { x: e.clientX, y: e.clientY, t: performance.now() };
});
canvas.addEventListener('pointermove', (e) => {
  state.hover = e.pointerType === 'mouse' ? [e.clientX, e.clientY] : null;
  if (!drag) return;
  // Basılı sürükleyince çekiç yol boyunca iner: dövme.
  const now = performance.now();
  const gap = Math.max(10, (TOOLS[state.tool].dent || 0.8) * geo.Rin * 0.08);
  if (now - drag.t > 110 && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > gap) {
    const t = toTray(e.clientX, e.clientY);
    if (hit(t.u, t.v, Number($('#guc').value) * 0.85, { quiet: true })) drag = { x: e.clientX, y: e.clientY, t: now };
  }
});
const endDrag = () => (drag = null);
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('pointerleave', () => (state.hover = null));
canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  damp();
});

// ---------- Klavye ----------
document.addEventListener('keydown', (e) => {
  if (e.target instanceof Element && e.target.closest('input, select') && e.key !== ' ') return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  const step = e.shiftKey ? 0.02 : 0.06;
  const moves = { arrowleft: [-step, 0], arrowright: [step, 0], arrowup: [0, -step], arrowdown: [0, step] };
  const free = e.target === canvas || e.target === document.body || e.target === document;
  if (moves[k] && free) {
    e.preventDefault();
    const n = { u: state.target.u + moves[k][0], v: state.target.v + moves[k][1] };
    if (inside(state.shape, n.u, n.v)) state.target = n;
    state.keyTarget = true;
  } else if (k === 'enter' && free) {
    e.preventDefault();
    state.keyTarget = true;
    hit(state.target.u, state.target.v, Number($('#guc').value));
  } else if (k === ' ') {
    e.preventDefault();
    damp();
  } else if (k === '1' || k === '2' || k === '3') {
    setTool(['tokmak', 'cekic', 'murc'][Number(k) - 1]);
  } else if (k === 'u') {
    $('#usta').click();
  } else if (k === 'ç' || k === 'c') {
    $('#carsi').click();
  } else if (k === 'n') {
    $('#yeni').click();
  }
});

addEventListener('resize', () => buildLayers());

// ---------- Başlangıç ----------
setPressed('bicim', 'bicim', state.shape);
setTool(state.tool);
newTray();
requestAnimationFrame(frame);
