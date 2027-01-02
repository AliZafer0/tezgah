// Boğaz: WebGL2'de gün batımında su, siluet ve geçen vapur. Bütün sahne shader.js'teki tek bir fragment shader'da.
import { VERT, FRAG } from './shader.js';

const $ = (s) => document.querySelector(s);
const cv = $('#bogaz');
const status = $('#status');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const say = (t) => (status.textContent = t);

const S = { saat: 60, dalga: 50, vapur: 50, yaw: 0 };
(() => {
  if (!location.hash.slice(1)) return;
  const [a, b, c] = location.hash.slice(1).split('.').map(Number);
  if (a >= 0 && a <= 100) S.saat = a;
  if (b >= 0 && b <= 100) S.dalga = b;
  if (c >= 0 && c <= 100) S.vapur = c;
})();
const writeHash = () => history.replaceState(null, '', `#${S.saat}.${S.dalga}.${S.vapur}`);
// saat sürgüsü: 0 = ikindi (güneş yüksekte), 100 = akşam karanlığı
const sunH = () => 0.28 - (S.saat / 100) * 0.42;
const clock = () => {
  const m = 16 * 60 + 40 + Math.round((S.saat / 100) * 110);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};

const gl = cv.getContext('webgl2', { antialias: false, premultipliedAlpha: false });
if (!gl) {
  document.body.classList.add('nogl');
  $('#nogl').hidden = false;
  // WebGL yoksa sahne kurulamaz: yedek mesaj görünür kalır, çalışmayan denetimler kapatılır ve modül burada
  // bekler. (Önceden hata fırlatılıyordu; konsolda yakalanmamış hata kalıyor, denetimler etkin görünüyordu.)
  for (const e of document.querySelectorAll('button, input, select, textarea')) e.disabled = true;
  await new Promise(() => {});
}
function shader(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
const prog = gl.createProgram();
gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);
const buf = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, buf);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
const loc = gl.getAttribLocation(prog, 'p');
gl.enableVertexAttribArray(loc);
gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
const U = Object.fromEntries(['res', 't', 'sunH', 'waveAmp', 'yaw', 'ferry', 'ferryDir', 'lightsOn'].map((n) => [n, gl.getUniformLocation(prog, n)]));

// Uyarlamalı çözünürlük: kare süresine göre ölçek (yavaş cihazda akıcı kalsın)
let scale = Math.min(devicePixelRatio || 1, 1.5);
function size() {
  cv.width = Math.round(cv.clientWidth * scale);
  cv.height = Math.round(cv.clientHeight * scale);
  gl.viewport(0, 0, cv.width, cv.height);
}
addEventListener('resize', size);
size();

// Vapur: uzakta (z = −120 m) bir yakadan ötekine gider, kenarda döner.
const F = { x: 30, dir: 1 };
let t = 0, last = performance.now(), slowFrames = 0, fastFrames = 0, said = false;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  t += dt * (reduce ? 0.4 : 1);
  F.x += F.dir * dt * (2 + (S.vapur / 100) * 12);
  if (F.x > 240) F.dir = -1;
  if (F.x < -240) F.dir = 1;
  if (dt > 0.045) slowFrames++;
  else if (dt < 0.02) fastFrames++;
  if (slowFrames > 20 && scale > 0.4) ((scale *= 0.8), (slowFrames = 0), size());
  if (fastFrames > 120 && scale < Math.min(devicePixelRatio || 1, 1.5)) ((scale = Math.min(scale * 1.15, devicePixelRatio || 1)), (fastFrames = 0), size());
  const sh = sunH();
  gl.uniform2f(U.res, cv.width, cv.height);
  gl.uniform1f(U.t, t);
  gl.uniform1f(U.sunH, sh);
  gl.uniform1f(U.waveAmp, 0.3 + (S.dalga / 100) * 1.6);
  gl.uniform1f(U.yaw, S.yaw);
  gl.uniform2f(U.ferry, F.x, -120);
  gl.uniform1f(U.ferryDir, F.dir);
  gl.uniform1f(U.lightsOn, Math.min(1, Math.max(0, (0.08 - sh) / 0.14)));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  $('#o-saat').textContent = clock();
  $('#o-vapur').textContent = F.dir > 0 ? 'Avrupa yakasına' : 'Asya yakasına';
  if (!said) ((said = true), say(`Saat ${clock()}, Boğaz'da gün batıyor; bir vapur karşı yakaya geçiyor.`));
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ---------------------------------------------------- denetimler */
for (const [id, key] of [['saat', 'saat'], ['dalga', 'dalga'], ['vapur', 'vapur']]) {
  const el = $('#' + id);
  el.value = S[key];
  el.addEventListener('input', () => {
    S[key] = +el.value;
    writeHash();
    if (id === 'saat') say(`Saat ${clock()}.`);
  });
}
// sürükleyerek bak (yalnız yatayda, ±25°)
let drag = null;
cv.addEventListener('pointerdown', (e) => ((drag = { x: e.clientX, yaw: S.yaw }), cv.setPointerCapture(e.pointerId)));
cv.addEventListener('pointermove', (e) => {
  if (!drag) return;
  S.yaw = Math.max(-0.45, Math.min(0.45, drag.yaw + (e.clientX - drag.x) * 0.002));
});
cv.addEventListener('pointerup', () => (drag = null));
cv.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') S.yaw = Math.max(-0.45, S.yaw - 0.03);
  if (e.key === 'ArrowRight') S.yaw = Math.min(0.45, S.yaw + 0.03);
});
$('#gelsin').addEventListener('click', () => {
  F.x = -120 * F.dir;
  say('Vapur yaklaşıyor.');
});
