// Tezhip: rumi ve hatayi motifli süsleme üreteci; altın varak ışığa göre parlar.
// Desen grow.js'te üretilir. Burada iki katman çizilir: boya (zemin, çiçek içleri) ve altın maskesi.
// WebGL2 maskeden yükseklik ve normal çıkarır; ışık (imleç ya da telefon eğimi) varakta gezinir.
import { grow } from './grow.js';

const $ = (s) => document.querySelector(s);
const cv = $('#tezhip');
const status = $('#status');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const say = (t) => (status.textContent = t);

const GROUNDS = { lacivert: ['#16234a', '#0e1834'], zumrut: ['#123d34', '#0b2a24'], bordo: ['#4a1520', '#330d16'], kagit: ['#efe2c2', '#e2d1a8'] };
const S = { seed: 7, layout: 'semse', n: 8, density: 60, zemin: 'lacivert' };
(() => {
  const h = location.hash.slice(1);
  if (!h) return;
  const [seed, layout, n, d, z] = h.split('.');
  if (+seed > 0) S.seed = +seed;
  if (['semse', 'pafta'].includes(layout)) S.layout = layout;
  if ([4, 6, 8, 12].includes(+n)) S.n = +n;
  if (+d >= 20 && +d <= 100) S.density = +d;
  if (GROUNDS[z]) S.zemin = z;
})();
const writeHash = () => history.replaceState(null, '', `#${S.seed}.${S.layout}.${S.n}.${S.density}.${S.zemin}`);

/* --------------------------------------------------------- motif biçimleri (yerel: uç +x yönünde, boyu 1) */
// Rumi: kıvrık uçlu, ortası yarık asimetrik yaprak.
function rumiPath(c, flip) {
  c.beginPath();
  c.moveTo(-0.9, 0);
  c.bezierCurveTo(-0.6, -0.55 * flip, 0.2, -0.75 * flip, 0.8, -0.35 * flip);
  c.bezierCurveTo(1.15, -0.15 * flip, 0.95, 0.25 * flip, 0.62, 0.1 * flip);
  c.bezierCurveTo(0.35, 0.0, 0.25, 0.35 * flip, 0.45, 0.55 * flip);
  c.bezierCurveTo(0.1, 0.62 * flip, -0.45, 0.4 * flip, -0.9, 0);
  c.closePath();
}
// Hatayi: yandan görülen, katlı taç yapraklı stilize çiçek (dışta beş yaprak, içte taç ve göbek).
function hatayiPaths(c) {
  const out = [];
  for (let i = 0; i < 7; i++) {
    const a = -1.2 + (i / 6) * 2.4;
    out.push([Math.cos(a) * 0.55, Math.sin(a) * 0.55, a]);
  }
  return out;
}
function drawMotif(g, m, layer, ground) {
  g.save();
  g.translate(m.x, m.y);
  g.rotate(m.a);
  g.scale(m.s, m.s);
  const lw = 1.6 / m.s;
  if (m.kind === 'rumi') {
    rumiPath(g, m.flip);
    if (layer === 'gold') {
      g.fillStyle = '#fff';
      g.fill();
    } else {
      g.lineWidth = lw * 1.4;
      g.strokeStyle = '#1a120a';
      g.stroke();
      // yarık: içte ince koyu çizgi
      g.beginPath();
      g.moveTo(-0.5, 0.05 * m.flip);
      g.quadraticCurveTo(0.1, -0.1 * m.flip, 0.5, 0.05 * m.flip);
      g.stroke();
    }
  } else if (m.kind === 'hatayi') {
    // taç yaprakları boyalı (kırmızı/beyaz), kenarlar altın
    const petals = hatayiPaths(g);
    for (const [px, py, a] of petals) {
      g.beginPath();
      g.ellipse(px, py, 0.42, 0.2, a, 0, Math.PI * 2);
      if (layer === 'gold') {
        g.lineWidth = lw * 2.2;
        g.strokeStyle = '#fff';
        g.stroke();
      } else {
        g.fillStyle = '#b8362e';
        g.fill();
        g.lineWidth = lw;
        g.strokeStyle = '#2a120a';
        g.stroke();
      }
    }
    g.beginPath();
    g.ellipse(0.12, 0, 0.32, 0.36, 0, 0, Math.PI * 2);
    if (layer === 'gold') {
      g.fillStyle = '#fff';
      g.fill();
    } else {
      g.fillStyle = '#f1e7d0';
      g.fill();
      g.strokeStyle = '#2a120a';
      g.lineWidth = lw;
      g.stroke();
      g.fillStyle = '#2f5b8a';
      g.beginPath();
      g.arc(0.12, 0, 0.14, 0, Math.PI * 2);
      g.fill();
    }
  } else if (m.kind === 'yaprak') {
    g.beginPath();
    g.moveTo(-0.9, 0);
    g.quadraticCurveTo(0, -0.5, 0.9, 0);
    g.quadraticCurveTo(0, 0.5, -0.9, 0);
    if (layer === 'gold') {
      g.fillStyle = '#fff';
      g.fill();
    } else {
      g.fillStyle = ground === 'kagit' ? '#5d7d4a' : '#4b7a5c';
      g.fill();
      g.lineWidth = lw;
      g.strokeStyle = '#1a120a';
      g.stroke();
      g.beginPath();
      g.moveTo(-0.7, 0);
      g.lineTo(0.7, 0);
      g.stroke();
    }
  } else if (m.kind === 'gonca') {
    g.beginPath();
    g.moveTo(-0.6, 0);
    g.bezierCurveTo(-0.2, -0.55, 0.6, -0.4, 0.8, 0);
    g.bezierCurveTo(0.6, 0.4, -0.2, 0.55, -0.6, 0);
    if (layer === 'gold') {
      g.lineWidth = lw * 2;
      g.strokeStyle = '#fff';
      g.stroke();
    } else {
      g.fillStyle = '#d06a5a';
      g.fill();
    }
  } else {
    // nokta: üç yapraklı küçük halkâr çiçeği
    if (layer === 'gold') {
      g.fillStyle = '#fff';
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.arc(Math.cos((i * 2 * Math.PI) / 3) * 0.6, Math.sin((i * 2 * Math.PI) / 3) * 0.6, 0.55, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  g.restore();
}

/* --------------------------------------------------------- katmanların çizimi */
let pattern = null;
const color = document.createElement('canvas');
const gold = document.createElement('canvas');
let side = 0;
function render() {
  const R = side * (S.layout === 'pafta' ? 0.3 : 0.44);
  pattern = grow({ layout: S.layout, n: S.n, density: S.density / 100, seed: S.seed, R });
  for (const c of [color, gold]) ((c.width = side), (c.height = side));
  const gc = color.getContext('2d');
  const gg = gold.getContext('2d');
  const [g1, g2] = GROUNDS[S.zemin];
  // kâğıt (aharlı) ve çerçeve
  gc.fillStyle = '#efe4c8';
  gc.fillRect(0, 0, side, side);
  gg.fillStyle = '#000';
  gg.fillRect(0, 0, side, side);
  const c0 = side / 2;
  const frame = (g, fill) => {
    const m = side * 0.035;
    g.lineWidth = side * 0.006;
    g.strokeStyle = fill;
    g.strokeRect(m, m, side - 2 * m, side - 2 * m);
    g.lineWidth = side * 0.002;
    g.strokeRect(m * 1.6, m * 1.6, side - 3.2 * m, side - 3.2 * m);
  };
  frame(gg, '#fff');
  // zemin alanı (madalyon ya da pafta)
  const shape = (g) => {
    g.beginPath();
    if (S.layout === 'pafta') g.rect(c0 - R * 1.5, c0 - R, R * 3, R * 2);
    else
      for (let i = 0; i <= 360; i++) {
        const a = (i / 360) * Math.PI * 2;
        const rr = R * 0.92 * pattern.D.lobe(a);
        g[i ? 'lineTo' : 'moveTo'](c0 + Math.cos(a) * rr, c0 + Math.sin(a) * rr);
      }
    g.closePath();
  };
  const bg = gc.createRadialGradient(c0, c0, R * 0.1, c0, c0, R * 1.2);
  bg.addColorStop(0, g1);
  bg.addColorStop(1, g2);
  shape(gc);
  gc.fillStyle = bg;
  gc.fill();
  shape(gg);
  gg.lineWidth = side * 0.009;
  gg.strokeStyle = '#fff';
  gg.stroke();
  // dilimi döndürüp aynalayarak bütün kopyaları çiz
  const each = (g, fn) => {
    for (const cp of pattern.D.copies) {
      g.save();
      g.translate(c0, c0);
      g.rotate(cp.rot);
      g.scale(cp.sx, cp.sy);
      fn(g);
      g.restore();
    }
  };
  const stems = (g, col, extra) => {
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const s of pattern.stems) {
      g.beginPath();
      s.pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
      g.lineWidth = s.w + extra;
      g.strokeStyle = col;
      g.stroke();
    }
  };
  // tahrir: dalların altında koyu kontur
  each(gc, (g) => stems(g, '#1a120a', side * 0.003));
  each(gg, (g) => stems(g, '#fff', 0));
  each(gc, (g) => pattern.motifs.forEach((m) => drawMotif(g, m, 'color', S.zemin)));
  each(gg, (g) => pattern.motifs.forEach((m) => drawMotif(g, m, 'gold', S.zemin)));
  // merkez gülü
  const rose = (g, layer) => {
    g.save();
    g.translate(c0, c0);
    for (let i = 0; i < (S.layout === 'pafta' ? 8 : S.n); i++) {
      g.rotate((Math.PI * 2) / (S.layout === 'pafta' ? 8 : S.n));
      drawMotif(g, { kind: 'hatayi', x: R * 0.07, y: 0, a: 0, s: R * 0.06, flip: 1 }, layer, S.zemin);
    }
    g.beginPath();
    g.arc(0, 0, R * 0.05, 0, Math.PI * 2);
    g.fillStyle = layer === 'gold' ? '#fff' : '#2f5b8a';
    g.fill();
    g.restore();
  };
  rose(gc, 'color');
  rose(gg, 'gold');
  // köşebentler (madalyonda): dört köşede çeyrek desen
  if (S.layout !== 'pafta')
    for (const [qx, qy] of [[0, 0], [side, 0], [0, side], [side, side]]) {
      for (const [g, layer] of [[gc, 'color'], [gg, 'gold']]) {
        g.save();
        g.beginPath();
        g.arc(qx, qy, side * 0.2, 0, Math.PI * 2);
        g.clip();
        if (layer === 'color') ((g.fillStyle = g2), g.fill());
        g.translate(qx, qy);
        for (let i = 0; i < 5; i++) {
          const a = Math.PI / 4 + (i - 2) * 0.32 + (qx ? Math.PI / 2 : 0) * (qy ? 1 : -1) + (qx && !qy ? Math.PI / 2 : 0) + (!qx && qy ? -Math.PI / 2 : 0);
          const dir = Math.atan2(qy ? -1 : 1, qx ? -1 : 1);
          void a;
          drawMotif(g, { kind: i % 2 ? 'rumi' : 'yaprak', x: Math.cos(dir + (i - 2) * 0.32) * side * 0.12, y: Math.sin(dir + (i - 2) * 0.32) * side * 0.12, a: dir + (i - 2) * 0.32, s: side * 0.03, flip: i % 2 ? 1 : -1 }, layer, S.zemin);
        }
        g.restore();
        g.beginPath();
        g.arc(qx, qy, side * 0.2, 0, Math.PI * 2);
        g.lineWidth = side * 0.005;
        g.strokeStyle = layer === 'gold' ? '#fff' : '#1a120a';
        g.stroke();
      }
    }
  upload();
  const counts = {};
  for (const m of pattern.motifs) counts[m.kind] = (counts[m.kind] ?? 0) + pattern.D.copies.length;
  say(`${S.layout === 'pafta' ? 'Dikdörtgen pafta' : `${S.n} kollu şemse`}: ${counts.rumi ?? 0} rumi, ${counts.hatayi ?? 0} hatayi, ${counts.yaprak ?? 0} yaprak, ${counts.gonca ?? 0} gonca. Işığı gezdirerek varağın parlamasını gör.`);
}

/* --------------------------------------------------------- WebGL: varak ışığı */
const gl = cv.getContext('webgl2', { premultipliedAlpha: false });
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p * 0.5 + 0.5; uv.y = 1.0 - uv.y; gl_Position = vec4(p, 0, 1); }`;
const FS = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D colorT, goldT; uniform vec2 light; uniform vec2 px; uniform float aspect;
float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.7); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
float H(vec2 q){
  // yükseklik: maskenin yumuşatılmış hali (kabarık altın)
  float s = 0.0;
  for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) s += texture(goldT, q + vec2(i, j) * px * 1.2).r;
  return s / 25.0;
}
void main(){
  vec3 base = texture(colorT, uv).rgb;
  float m = texture(goldT, uv).r;
  if (m < 0.02) { o = vec4(base, 1.0); return; }
  float hx = H(uv + vec2(px.x * 1.5, 0.0)) - H(uv - vec2(px.x * 1.5, 0.0));
  float hy = H(uv + vec2(0.0, px.y * 1.5)) - H(uv - vec2(0.0, px.y * 1.5));
  // varak tabakalarının kırışıklığı ve ek yerleri
  vec2 sheet = uv * vec2(aspect, 1.0) * 9.0;
  float crease = (vnoise(uv * 180.0) - 0.5) * 0.35 + (vnoise(uv * 60.0) - 0.5) * 0.3;
  float seam = smoothstep(0.03, 0.0, min(fract(sheet.x), fract(sheet.y))) * 0.15;
  vec3 n = normalize(vec3(-hx * 5.0 + crease * 0.25, -hy * 5.0 + crease * 0.25, 1.0));
  vec3 L = normalize(vec3((light - uv) * vec2(aspect, 1.0), 0.45));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 Hh = normalize(L + V);
  vec3 goldCol = vec3(0.78, 0.6, 0.27);
  float diff = max(dot(n, L), 0.0);
  float spec = pow(max(dot(n, Hh), 0.0), 60.0);
  float sheen = pow(max(dot(n, Hh), 0.0), 8.0);
  vec3 g = goldCol * (0.32 + 0.6 * diff) + vec3(1.0, 0.86, 0.55) * (spec * 1.4 + sheen * 0.25);
  g *= 1.0 - seam;
  o = vec4(mix(base, g, smoothstep(0.1, 0.6, m)), 1.0);
}`;
let prog, texC, texG, U = {};
function initGL() {
  if (!gl) return false;
  const sh = (t, s) => {
    const x = gl.createShader(t);
    gl.shaderSource(x, s);
    gl.compileShader(x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x));
    return x;
  };
  prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const l = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(l);
  gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  const tex = (unit) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  texC = tex(0);
  texG = tex(1);
  for (const n of ['colorT', 'goldT', 'light', 'px', 'aspect']) U[n] = gl.getUniformLocation(prog, n);
  gl.uniform1i(U.colorT, 0);
  gl.uniform1i(U.goldT, 1);
  return true;
}
function upload() {
  if (!glOk) return;
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texC);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, color);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, texG);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gold);
}
let glOk = false;
try {
  glOk = initGL();
} catch {
  glOk = false;
}
// WebGL yoksa: altın düz renkle (ışıksız) gösterilir
const fallback = !glOk ? cv.getContext('2d') : null;

/* --------------------------------------------------------- yerleşim ve döngü */
let box = { x: 0, y: 0 };
function layout() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = innerWidth, h = innerHeight;
  const narrow = w < 760 || w / h < 0.8;
  const avail = narrow ? Math.min(w - 16, h * 0.56) : Math.min(w - 400, h - 110);
  side = Math.round(avail * dpr);
  cv.width = side;
  cv.height = side;
  cv.style.width = `${side / dpr}px`;
  cv.style.height = `${side / dpr}px`;
  cv.style.left = narrow ? `${(w - side / dpr) / 2}px` : `${340 + (w - 340 - side / dpr) / 2}px`;
  cv.style.top = narrow ? '56px' : `${Math.max(90, (h - side / dpr) / 2 + 30)}px`;
  box = { x: parseFloat(cv.style.left), y: parseFloat(cv.style.top) };
  render();
}
const light = { x: 0.3, y: 0.25, tx: 0.3, ty: 0.25, auto: true, t: 0 };
function frame(now) {
  if (light.auto && !reduce) {
    light.t = now / 1000;
    light.tx = 0.5 + Math.cos(light.t * 0.5) * 0.45;
    light.ty = 0.5 + Math.sin(light.t * 0.37) * 0.4;
  }
  light.x += (light.tx - light.x) * 0.12;
  light.y += (light.ty - light.y) * 0.12;
  if (glOk) {
    gl.viewport(0, 0, side, side);
    gl.uniform2f(U.light, light.x, light.y);
    gl.uniform2f(U.px, 1 / side, 1 / side);
    gl.uniform1f(U.aspect, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  } else if (fallback) {
    fallback.drawImage(color, 0, 0);
    fallback.globalCompositeOperation = 'screen';
    fallback.globalAlpha = 0.85;
    fallback.drawImage(gold, 0, 0);
    fallback.globalAlpha = 1;
    fallback.globalCompositeOperation = 'source-over';
  }
  requestAnimationFrame(frame);
}
// ışık: imleç, dokunuş ya da telefon eğimi
addEventListener('pointermove', (e) => {
  const r = cv.getBoundingClientRect();
  light.auto = false;
  light.tx = (e.clientX - r.left) / r.width;
  light.ty = (e.clientY - r.top) / r.height;
});
addEventListener('deviceorientation', (e) => {
  if (e.gamma == null) return;
  light.auto = false;
  light.tx = 0.5 + Math.max(-1, Math.min(1, e.gamma / 35)) * 0.6;
  light.ty = 0.5 + Math.max(-1, Math.min(1, (e.beta - 40) / 35)) * 0.6;
});

/* --------------------------------------------------------- denetimler */
const sel = (id, key, conv = (v) => v) => {
  const el = $('#' + id);
  el.value = S[key];
  el.addEventListener('change', () => {
    S[key] = conv(el.value);
    writeHash();
    render();
  });
};
sel('duzen', 'layout');
const kol = () => ($('#simetri').disabled = S.layout === 'pafta');
$('#duzen').addEventListener('change', kol);
kol();
sel('simetri', 'n', Number);
sel('zemin', 'zemin');
const dens = $('#yogun');
dens.value = S.density;
dens.addEventListener('change', () => {
  S.density = +dens.value;
  writeHash();
  render();
});
$('#yeni').addEventListener('click', () => {
  S.seed = 1 + ((Math.random() * 1e6) | 0);
  writeHash();
  render();
});
$('#isik').addEventListener('click', () => {
  light.auto = true;
  say('Işık kendiliğinden dolaşıyor.');
});
addEventListener('keydown', (e) => {
  if (e.target.closest?.('select, input, button')) return;
  const k = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[e.key];
  if (k) {
    e.preventDefault();
    light.auto = false;
    light.tx = Math.max(0, Math.min(1, light.tx + k[0]));
    light.ty = Math.max(0, Math.min(1, light.ty + k[1]));
  }
  if (e.key === 'n' || e.key === 'N') $('#yeni').click();
});
addEventListener('resize', layout);
layout();
writeHash();
requestAnimationFrame(frame);
