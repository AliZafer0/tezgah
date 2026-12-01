// Tavla Zarı: zarı at, zarlar seksin, dönsün, dursun; üste gelen yüz okunur. Şeşbeş ya da düşeşte tahta kutlar.
// Fizik physics.js'te (DOM'suz), çizim render.js'te (WebGL2), sesler audio.js'te.
import { createWorld, throwDice, step, settled, topFace, rollName, isCelebration, mulberry, SIZE } from './physics.js';
import { createRenderer } from './render.js';
import { audio, hit, celebrate, setVolume } from './audio.js';

const $ = (s) => document.querySelector(s);
const cv = $('#tahta');
const status = $('#status');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const say = (t) => (status.textContent = t);

// Adres: #zarSayısı.ses.tohum  (tohum verilirse ilk atış aynı biçimde tekrarlanır)
const S = { n: 2, sound: true, seed: null };
(() => {
  if (!location.hash.slice(1)) return;
  const [n, snd, seed] = location.hash.slice(1).split('.');
  if (n === '1' || n === '2') S.n = +n;
  if (snd === '0' || snd === '1') S.sound = snd === '1';
  if (/^\d{1,9}$/.test(seed || '')) S.seed = +seed;
})();
const writeHash = () => history.replaceState(null, '', `#${S.n}.${S.sound ? 1 : 0}`);

let rnd = mulberry(S.seed ?? (Math.random() * 2 ** 31) | 0);
let world = createWorld({ count: S.n });
const stats = { throws: 0, doubles: 0, sum: 0, faces: [0, 0, 0, 0, 0, 0, 0] };

function restPose() {
  // ilk açılışta zarlar tahtanın ortasında, rastgele yüzleri üste bakarak durur
  const ups = [[0, 0, 0, 1], [1, 0, 0, 0], [0, 0, -Math.SQRT1_2, Math.SQRT1_2], [0, 0, Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, 0, 0, Math.SQRT1_2], [-Math.SQRT1_2, 0, 0, Math.SQRT1_2]];
  world.dice.forEach((d, i) => {
    d.x = [1.2 + i * 1.7, SIZE / 2, 0.4 - i * 0.7];
    d.q = ups[(Math.random() * 6) | 0].slice();
    d.v = [0, 0, 0];
    d.w = [0, 0, 0];
    d.asleep = true;
  });
}
restPose();

const renderer = createRenderer(cv, world);
if (!renderer) {
  $('#webgl-yok').hidden = false;
}

let rolling = false, glow = 0, rethrowTimer = 0;
function roll() {
  if (rolling) return;
  clearTimeout(rethrowTimer);
  if (S.sound) audio();
  setVolume(S.sound);
  $('#kutlama').classList.remove('acik');
  throwDice(world, rnd);
  rolling = true;
  $('#at').disabled = true;
  say('Zarlar atıldı.');
  if (reduce) {
    // hareket azaltma: atışı arka planda sonuna kadar hesapla, yalnız sonucu göster
    for (let t = 0; t < 12 && !settled(world); t += 1 / 240) step(world, 1 / 240);
    world.hits.length = 0;
    finish();
  }
}

function finish() {
  rolling = false;
  $('#at').disabled = false;
  const res = world.dice.map(topFace);
  if (res.some((r) => r.broken)) {
    say('Kırık zar: bir zar eğik kaldı. Kurala göre yeniden atılıyor.');
    $('#sonuc').textContent = 'Kırık zar';
    $('#ad').textContent = 'yeniden atılıyor…';
    rethrowTimer = setTimeout(roll, 1100);
    return;
  }
  const v = res.map((r) => r.value);
  stats.throws++;
  v.forEach((x) => stats.faces[x]++);
  stats.sum += v.reduce((a, b) => a + b, 0);
  let name = '';
  if (v.length === 2) {
    if (v[0] === v[1]) stats.doubles++;
    name = rollName(v[0], v[1]);
  }
  $('#sonuc').textContent = v.join(' · ');
  $('#ad').textContent = name || '—';
  showStats();
  say(`Gelen: ${v.join(' ve ')}${name ? ` (${name})` : ''}.`);
  if (v.length === 2 && isCelebration(v[0], v[1])) {
    glow = 1;
    const k = $('#kutlama');
    k.textContent = v[0] === 6 && v[1] === 6 ? 'Düşeş!' : 'Şeşbeş!';
    k.classList.add('acik');
    if (S.sound) celebrate();
    say(`${k.textContent} Tahta kutluyor.`);
  }
}

// ---------- istatistik ----------
const bars = $('#dagilim').getContext('2d');
function showStats() {
  $('#o-atis').textContent = stats.throws;
  $('#o-cift').textContent = S.n === 2 ? `${stats.doubles}${stats.throws ? ` (%${Math.round((stats.doubles / stats.throws) * 100)})` : ''}` : '–';
  $('#o-ort').textContent = stats.throws ? (stats.sum / stats.throws).toFixed(2) : '–';
  const c = bars.canvas, dpr = Math.min(devicePixelRatio || 1, 2);
  const w = c.clientWidth, h = c.clientHeight;
  c.width = w * dpr;
  c.height = h * dpr;
  bars.setTransform(dpr, 0, 0, dpr, 0, 0);
  bars.clearRect(0, 0, w, h);
  const total = stats.faces.reduce((a, b) => a + b, 0);
  const max = Math.max(1, ...stats.faces);
  const bw = w / 6;
  bars.font = '600 11px ui-monospace, Menlo, monospace';
  bars.textAlign = 'center';
  for (let f = 1; f <= 6; f++) {
    const bh = (stats.faces[f] / max) * (h - 18);
    bars.fillStyle = '#9b2a22';
    bars.fillRect((f - 1) * bw + 4, h - 14 - bh, bw - 8, bh);
    bars.fillStyle = '#6e5843';
    bars.fillText(String(f), (f - 0.5) * bw, h - 2);
  }
  // beklenen değer çizgisi: her yüz 1/6
  if (total) {
    const y = h - 14 - (total / 6 / max) * (h - 18);
    bars.strokeStyle = 'rgba(42,26,16,0.45)';
    bars.setLineDash([3, 3]);
    bars.beginPath();
    bars.moveTo(0, y);
    bars.lineTo(w, y);
    bars.stroke();
    bars.setLineDash([]);
  }
}

// ---------- döngü ----------
function layout() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const mobile = matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)').matches;
  const panelH = mobile ? document.querySelector('.panel').getBoundingClientRect().height : 0;
  renderer?.resize(innerWidth, innerHeight, dpr, mobile ? 0 : 340, panelH);
}
let prev = performance.now(), acc = 0;
const DT = 1 / 240;
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;
  if (rolling && !reduce) {
    acc += dt;
    while (acc >= DT) {
      step(world, DT);
      acc -= DT;
    }
    for (const h of world.hits) if (S.sound) hit(h.kind, h.speed);
    world.hits.length = 0;
    if (settled(world)) finish();
  }
  glow = Math.max(0, glow - dt * 0.35);
  renderer?.draw({ glow, time: now / 1000, world });
  requestAnimationFrame(frame);
}

// ---------- girdi ----------
$('#at').addEventListener('click', roll);
cv.addEventListener('click', roll);
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, select, button')) return;
  if (e.code === 'Space' || e.key === 'Enter') {
    e.preventDefault();
    roll();
  }
});
const zar = $('#zar-sayisi');
zar.value = String(S.n);
zar.addEventListener('change', () => {
  S.n = +zar.value;
  world = createWorld({ count: S.n });
  restPose();
  Object.assign(stats, { throws: 0, doubles: 0, sum: 0, faces: [0, 0, 0, 0, 0, 0, 0] });
  $('#sonuc').textContent = '–';
  $('#ad').textContent = '–';
  showStats();
  writeHash();
});
const ses = $('#ses');
ses.checked = S.sound;
ses.addEventListener('change', () => {
  S.sound = ses.checked;
  if (S.sound) audio();
  setVolume(S.sound);
  writeHash();
});
$('#sifirla').addEventListener('click', () => {
  Object.assign(stats, { throws: 0, doubles: 0, sum: 0, faces: [0, 0, 0, 0, 0, 0, 0] });
  showStats();
  say('İstatistik sıfırlandı.');
});

addEventListener('resize', () => {
  layout();
  showStats();
});
layout();
showStats();
requestAnimationFrame(frame);
