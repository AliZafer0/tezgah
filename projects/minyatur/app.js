// Minyatür: perspektifsiz minyatür sahnesi kur. Saray, bahçe, figürler katman katman; yukarıdaki uzaktadır.
// Kompozisyon kuralları scene.js'te. Burada SVG çizimi, yerleştirme, sürükleme, klavye ve perspektif karşılaştırması var.
import { PAGE, GROUND, HORIZON, TYPES, MAX_ITEMS, rng, randomScene, byDepth, place, unplace, depthWord, encode, decode } from './scene.js';

const NS = 'http://www.w3.org/2000/svg';
const $ = (s) => document.querySelector(s);
const svg = $('#sahne');
const status = $('#status');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const say = (t) => { status.textContent = ''; requestAnimationFrame(() => (status.textContent = t)); };

const INK = '#2a1c10'; // tahrir (kontur)
const ROBES = ['#b1342c', '#2f5d8a', '#c7962c', '#3f6b3a', '#7b3f86'];

const st = { seed: 7, items: [], mode: 'minyatur', tool: 'f', sel: -1 };
const fromHash = decode(location.hash.slice(1));
if (fromHash) Object.assign(st, fromHash);
else st.items = randomScene(st.seed);
let uid = 0;
st.items.forEach((it) => (it.id = ++uid));
const writeHash = () => history.replaceState(null, '', '#' + encode(st.seed, st.items));

/* ------------------------------------------------------------------ öğe çizimleri (alt orta = 0,0) */
const DRAW = {
  // Köşk: zemin platformu yukarıdan (çini döşeme), cephe karşıdan, geniş saçak ve kubbe — minyatürün çok bakış açılı mimarisi.
  k: () => `
    <rect x="-70" y="-26" width="140" height="26" fill="url(#cini)" stroke="${INK}" stroke-width="1.2"/>
    <rect x="-58" y="-112" width="116" height="86" fill="#f3e7cf" stroke="${INK}" stroke-width="1.2"/>
    <rect x="-58" y="-70" width="116" height="9" fill="#2f6f9a" stroke="${INK}" stroke-width=".8"/>
    <path d="M-16 -26 V-52 A16 18 0 0 1 16 -52 V-26 Z" fill="#3a2a1a" stroke="${INK}" stroke-width="1"/>
    <path d="M-48 -82 V-98 A9 10 0 0 1 -30 -98 V-82 Z M30 -82 V-98 A9 10 0 0 1 48 -98 V-82 Z" fill="#8fb9c9" stroke="${INK}" stroke-width=".9"/>
    <rect x="-55" y="-60" width="6" height="34" fill="#d9c7a0" stroke="${INK}" stroke-width=".8"/><rect x="49" y="-60" width="6" height="34" fill="#d9c7a0" stroke="${INK}" stroke-width=".8"/>
    <path d="M-76 -112 L76 -112 L66 -124 L-66 -124 Z" fill="#a83a2c" stroke="${INK}" stroke-width="1.1"/>
    <path d="M-30 -124 A30 32 0 0 1 30 -124 Z" fill="#7f9ab0" stroke="${INK}" stroke-width="1.1"/>
    <path d="M0 -156 v-12 M-3 -160 h6" stroke="#c9a03c" stroke-width="2.2" stroke-linecap="round"/>`,
  // Çadır: kırmızı-krem dilimli otağ, altın alem.
  c: () => `
    <path d="M-55 0 L-48 -54 L0 -92 L48 -54 L55 0 Z" fill="#efe1c4" stroke="${INK}" stroke-width="1.2"/>
    <path d="M-48 -54 L-30 -68 L-26 0 L-40 0 Z M-12 -82 L0 -92 L8 -84 L10 0 L-6 0 Z M28 -70 L48 -54 L52 0 L36 0 Z" fill="#b1342c"/>
    <path d="M-55 0 L-48 -54 L0 -92 L48 -54 L55 0" fill="none" stroke="${INK}" stroke-width="1.2"/>
    <path d="M-10 0 V-30 A10 11 0 0 1 10 -30 V0 Z" fill="#3a2a1a" stroke="${INK}" stroke-width="1"/>
    <path d="M0 -92 v-6" stroke="#c9a03c" stroke-width="2.4" stroke-linecap="round"/><circle cx="0" cy="-99" r="2.4" fill="#c9a03c"/>`,
  // Servi: koyu yeşil alev biçimi, açık damarlar.
  s: () => `
    <rect x="-2.5" y="-10" width="5" height="10" fill="#5a3b22"/>
    <path d="M0 -132 C10 -104 16 -60 12 -24 C10 -12 -10 -12 -12 -24 C-16 -60 -10 -104 0 -132 Z" fill="#24452c" stroke="${INK}" stroke-width="1.1"/>
    <path d="M0 -118 C3 -90 4 -60 2 -26 M-5 -70 C-3 -56 -2 -44 -3 -32 M5 -84 C7 -66 7 -50 5 -38" fill="none" stroke="#4d7a4f" stroke-width="1"/>`,
  // Çiçekli ağaç: kıvrık gövde, pembe-beyaz çiçek kümeleri.
  a: () => {
    let d = `<path d="M-3 0 C-6 -20 4 -34 -2 -54 M-2 -48 C-14 -58 -22 -60 -28 -70 M0 -56 C10 -64 18 -68 24 -80" fill="none" stroke="#5a3b22" stroke-width="5" stroke-linecap="round"/>
      <path d="M-40 -66 C-48 -96 -18 -116 2 -108 C22 -118 48 -98 40 -68 C34 -52 -32 -50 -40 -66 Z" fill="#9db86f" stroke="${INK}" stroke-width="1.1"/>`;
    const r = rng(11);
    for (let i = 0; i < 26; i++) {
      const x = -34 + r() * 68, y = -104 + r() * 46;
      d += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(2 + r() * 1.6).toFixed(1)}" fill="${r() < 0.6 ? '#f2b8c6' : '#fff6ee'}" stroke="#b8687c" stroke-width=".5"/>`;
    }
    return d;
  },
  // Havuz: yukarıdan görülen su, zikzak dalga deseni, ortada fıskiye.
  h: () => `
    <rect x="-62" y="-48" width="124" height="48" rx="6" fill="#d7cbb2" stroke="${INK}" stroke-width="1.2"/>
    <rect x="-54" y="-40" width="108" height="32" rx="3" fill="url(#su)" stroke="${INK}" stroke-width=".9"/>
    <circle cx="0" cy="-24" r="5" fill="#e9e2cf" stroke="${INK}" stroke-width=".8"/><path d="M0 -29 v-12" stroke="#cfe6f2" stroke-width="2" stroke-linecap="round"/>`,
  // Figür: kaftan, kuşak, sarık; renk çeşidi v.
  f: (v) => `
    <path d="M-12 0 L-9 -38 Q0 -44 9 -38 L12 0 Z" fill="${ROBES[v % 5]}" stroke="${INK}" stroke-width="1.1"/>
    <path d="M-9.5 -30 H9.5" stroke="#e8c96a" stroke-width="2.4"/>
    <path d="M-9 -36 L-15 -18 M9 -36 L14 -20" stroke="${ROBES[v % 5]}" stroke-width="4.5" stroke-linecap="round"/>
    <circle cx="0" cy="-48" r="6" fill="#ead2b0" stroke="${INK}" stroke-width="1"/>
    <path d="M-7 -51 C-7 -62 7 -62 7 -51 Z" fill="#f6f1e6" stroke="${INK}" stroke-width=".9"/><circle cx="0" cy="-60" r="1.8" fill="#b1342c"/>`,
};

/* ------------------------------------------------------------------ zemin: kâğıt, altın gök, tepeler, çimen */
function backdrop() {
  const r = rng(st.seed * 7 + 3);
  const { w, h, frame: m } = PAGE;
  let flowers = '';
  for (let i = 0; i < 70; i++) {
    const x = GROUND.left - 20 + r() * (GROUND.right - GROUND.left + 40), y = 290 + r() * 500;
    flowers += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1.4 + r()).toFixed(1)}" fill="${r() < 0.5 ? '#e9e3cf' : '#c74a3c'}"/>`;
  }
  // Çin bulutu: kıvrımlı, uçları kıvrık stilize bulut
  const bulut = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0 C6 -12 22 -12 26 -2 C32 -10 46 -8 46 2 C56 2 58 14 46 16 C44 24 30 24 26 16 C20 24 4 22 4 14 C-8 14 -8 2 0 0 Z M10 6 c4 -4 10 -2 8 4" fill="#f7efd9" stroke="#3f5f8a" stroke-width="1.4"/>`;
  return `
    <rect width="${w}" height="${h}" fill="#efe2c4"/>
    <rect x="${m}" y="${m}" width="${w - 2 * m}" height="${h - 2 * m}" fill="url(#altin)"/>
    ${bulut(90, 100, 1.2)}${bulut(390, 80, 1.5)}${bulut(250, 160, 0.9)}
    <path d="M${m} 268 C 90 200 150 214 196 236 C 236 190 300 196 330 232 C 370 196 440 198 470 236 C 506 214 540 222 ${w - m} 250 V 320 H ${m} Z" fill="#d6c3e0" stroke="${INK}" stroke-width="1.2"/>
    <path d="M${m} 290 C 110 250 170 262 220 280 C 280 246 360 250 400 282 C 450 258 510 262 ${w - m} 280 V 330 H ${m} Z" fill="#e8cfa0" stroke="${INK}" stroke-width="1.2"/>
    <rect x="${m}" y="300" width="${w - 2 * m}" height="${h - m - 300}" fill="#6f8f4f"/>
    <path d="M${m} 300 C 160 292 440 292 ${w - m} 300" fill="none" stroke="${INK}" stroke-width="1.2"/>
    <g id="cicekler">${flowers}</g>`;
}

function frameMarkup() {
  const { w, h, frame: m } = PAGE;
  return `
    <rect x="${m}" y="${m}" width="${w - 2 * m}" height="${h - 2 * m}" fill="none" stroke="#c9a03c" stroke-width="5"/>
    <rect x="${m - 6}" y="${m - 6}" width="${w - 2 * m + 12}" height="${h - 2 * m + 12}" fill="none" stroke="${INK}" stroke-width="1.2"/>
    <rect x="${m + 4}" y="${m + 4}" width="${w - 2 * m - 8}" height="${h - 2 * m - 8}" fill="none" stroke="#2f5d8a" stroke-width="1.2"/>`;
}

// Perspektif kipinde kaçış noktasına giden çizgiler ve ufuk (Batı resminin iskeleti)
function guidesMarkup() {
  const cx = (GROUND.left + GROUND.right) / 2;
  let d = `M${PAGE.frame} ${HORIZON} H${PAGE.w - PAGE.frame}`;
  for (let i = -6; i <= 6; i++) d += ` M${cx} ${HORIZON} L${cx + i * 70} ${PAGE.h - PAGE.frame}`;
  return `<path d="${d}" fill="none" stroke="#fff6dc" stroke-width="1" stroke-dasharray="4 5"/>`;
}

const defs = `<defs>
  <linearGradient id="altin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7c46a"/><stop offset=".55" stop-color="#d9b04f"/><stop offset="1" stop-color="#caa04a"/></linearGradient>
  <pattern id="cini" width="14" height="13" patternUnits="userSpaceOnUse"><rect width="14" height="13" fill="#eaf1f3"/><path d="M7 1 L13 6.5 L7 12 L1 6.5 Z" fill="#2f6f9a"/><circle cx="7" cy="6.5" r="1.6" fill="#b1342c"/></pattern>
  <clipPath id="resim"><rect x="${PAGE.frame}" y="${PAGE.frame}" width="${PAGE.w - 2 * PAGE.frame}" height="${PAGE.h - 2 * PAGE.frame}"/></clipPath>
  <pattern id="su" width="12" height="8" patternUnits="userSpaceOnUse"><rect width="12" height="8" fill="#5f93b4"/><path d="M0 5 L3 2 L6 5 L9 2 L12 5" fill="none" stroke="#d8ecf5" stroke-width="1"/></pattern>
</defs>`;

/* ------------------------------------------------------------------ çizim */
const layer = { back: null, guides: null, items: null, frame: null };
const els = new Map(); // id → <g>

function build() {
  svg.setAttribute('viewBox', `0 0 ${PAGE.w} ${PAGE.h}`);
  svg.innerHTML = `${defs}<g id="arka"></g><g id="kilavuz" clip-path="url(#resim)"></g><g id="ogeler"></g><g id="cerceve">${frameMarkup()}</g>`;
  layer.back = svg.querySelector('#arka');
  layer.guides = svg.querySelector('#kilavuz');
  layer.items = svg.querySelector('#ogeler');
  layer.back.innerHTML = backdrop();
}

function itemEl(it) {
  let g = els.get(it.id);
  if (!g) {
    g = document.createElementNS(NS, 'g');
    g.classList.add('oge');
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    g.dataset.id = it.id;
    g.innerHTML = `<g class="govde">${DRAW[it.t](it.v || 0)}</g>`;
    els.set(it.id, g);
  }
  g.setAttribute('aria-label', `${TYPES[it.t].ad}, ${depthWord(it.y)}. Oklarla taşı, Delete ile sil.`);
  return g;
}

function render() {
  const keep = new Set(st.items.map((it) => it.id));
  for (const [id, g] of els) if (!keep.has(id)) { g.remove(); els.delete(id); }
  for (const it of byDepth(st.items)) {
    const g = itemEl(it);
    const p = place(it, st.mode);
    g.style.transform = `translate(${p.X.toFixed(1)}px, ${p.Y.toFixed(1)}px) scale(${p.S.toFixed(3)})`;
    g.classList.toggle('secili', st.items[st.sel]?.id === it.id);
    layer.items.appendChild(g); // derinlik sırasına göre yeniden dizilir (uzaktaki önce)
  }
  layer.guides.innerHTML = st.mode === 'perspektif' ? guidesMarkup() : '';
  svg.classList.toggle('perspektif', st.mode === 'perspektif');
  $('#sayac').textContent = `${st.items.length} / ${MAX_ITEMS}`;
  writeHash();
}

/* ------------------------------------------------------------------ etkileşim */
const toPage = (e) => {
  const pt = svg.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
};
const indexOfId = (id) => st.items.findIndex((it) => it.id === +id);
const minyaturMu = () => {
  if (st.mode === 'minyatur') return true;
  say('Perspektif görünümünde sahne yalnız izlenir. Düzenlemek için minyatüre dön (P).');
  return false;
};

let drag = null;
svg.addEventListener('pointerdown', (e) => {
  const g = e.target.closest('.oge');
  const p = toPage(e);
  if (g) {
    if (!minyaturMu()) return;
    st.sel = indexOfId(g.dataset.id);
    drag = { id: +g.dataset.id, dx: 0, dy: 0, moved: false };
    const pl = place(st.items[st.sel], 'minyatur');
    drag.dx = pl.X - p.x; drag.dy = pl.Y - p.y;
    svg.setPointerCapture(e.pointerId);
    svg.classList.add('suruklen');
    render();
    return;
  }
  // Boş zemine dokunuş: seçili türden yeni öğe
  if (!minyaturMu()) return;
  if (p.y < GROUND.top - 10 || p.y > GROUND.bottom + 30 || p.x < PAGE.frame || p.x > PAGE.w - PAGE.frame) return;
  if (st.items.length >= MAX_ITEMS) return say(`En çok ${MAX_ITEMS} öğe; önce birini sil.`);
  const q = unplace(p.x, p.y);
  const it = { t: st.tool, x: q.x, y: q.y, v: Math.floor(Math.random() * 5), id: ++uid };
  st.items.push(it);
  st.sel = st.items.length - 1;
  render();
  say(`${TYPES[it.t].ad} eklendi, ${depthWord(it.y)}.`);
});
svg.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const i = indexOfId(drag.id);
  if (i < 0) return;
  const p = toPage(e);
  const q = unplace(p.x + drag.dx, p.y + drag.dy);
  if (q.x !== st.items[i].x || q.y !== st.items[i].y) { Object.assign(st.items[i], q); drag.moved = true; render(); }
});
const endDrag = () => {
  if (!drag) return;
  const it = st.items[indexOfId(drag.id)];
  if (drag.moved && it) say(`${TYPES[it.t].ad} ${depthWord(it.y)}; yukarı çıktıkça uzaklaşır ve öndekilerin arkasında kalır.`);
  drag = null;
  svg.classList.remove('suruklen');
};
svg.addEventListener('pointerup', endDrag);
svg.addEventListener('pointercancel', endDrag);

// Klavye: odaktaki öğe oklarla taşınır, Delete siler
svg.addEventListener('keydown', (e) => {
  const g = e.target.closest?.('.oge');
  if (!g) return;
  const i = indexOfId(g.dataset.id);
  const it = st.items[i];
  const step = e.shiftKey ? 8 : 2;
  const mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
  if (mv) {
    e.preventDefault();
    if (!minyaturMu()) return;
    it.x = Math.max(0, Math.min(100, it.x + mv[0]));
    it.y = Math.max(0, Math.min(100, it.y + mv[1]));
    st.sel = i;
    render();
    g.focus();
    if (mv[1]) say(`${TYPES[it.t].ad} ${depthWord(it.y)}.`);
  } else if (e.key === 'Delete' || e.key === 'Backspace') {
    e.preventDefault();
    if (!minyaturMu()) return;
    st.items.splice(i, 1);
    st.sel = -1;
    render();
    say(`${TYPES[it.t].ad} silindi.`);
  }
});
svg.addEventListener('focusin', (e) => {
  const g = e.target.closest?.('.oge');
  if (g) { st.sel = indexOfId(g.dataset.id); for (const x of els.values()) x.classList.toggle('secili', x === g); }
});

/* ------------------------------------------------------------------ denetimler */
const tools = document.querySelectorAll('[data-tur]');
const setTool = (t) => { st.tool = t; tools.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tur === t))); };
tools.forEach((b) => b.addEventListener('click', () => { setTool(b.dataset.tur); say(`Zemine dokun: ${TYPES[b.dataset.tur].ad} eklenecek.`); }));
setTool(st.tool);

const btnMode = $('#kip');
function setMode(m) {
  st.mode = m;
  btnMode.setAttribute('aria-pressed', String(m === 'perspektif'));
  btnMode.textContent = m === 'perspektif' ? 'Minyatüre dön' : 'Perspektifle karşılaştır';
  $('#kip-not').textContent = m === 'perspektif'
    ? 'Batı perspektifi: uzaktaki ufka doğru küçülür, çizgiler tek bir kaçış noktasında buluşur.'
    : 'Minyatür: yukarıdaki uzaktadır. Uzaktaki küçülmez, yalnız öndekinin arkasında kalır.';
  render();
  say(m === 'perspektif' ? 'Perspektif görünümü: aynı sahne kaçış noktasına göre küçüldü.' : 'Minyatür görünümü.');
}
btnMode.addEventListener('click', () => setMode(st.mode === 'perspektif' ? 'minyatur' : 'perspektif'));

function newScene() {
  st.seed = 1 + Math.floor(Math.random() * 99999);
  st.items = randomScene(st.seed);
  st.items.forEach((it) => (it.id = ++uid));
  st.sel = -1;
  layer.back.innerHTML = backdrop();
  render();
  say(`Yeni sahne: ${st.items.length} öğe.`);
}
$('#yeni').addEventListener('click', newScene);
$('#temizle').addEventListener('click', () => { st.items = []; st.sel = -1; render(); say('Sahne boşaltıldı. Bir tür seç, zemine dokun.'); });

$('#indir').addEventListener('click', () => {
  const clone = svg.cloneNode(true);
  clone.setAttribute('xmlns', NS);
  clone.querySelectorAll('.oge').forEach((g) => {
    // CSS transform'u öznitelik olarak yaz: indirilen dosya her görüntüleyicide aynı görünsün
    const m = /translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([-\d.]+)\)/.exec(g.style.transform);
    if (m) g.setAttribute('transform', `translate(${m[1]} ${m[2]}) scale(${m[3]})`);
    g.removeAttribute('style'); g.removeAttribute('tabindex'); g.removeAttribute('role'); g.removeAttribute('class');
  });
  const blob = new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n` + clone.outerHTML], { type: 'image/svg+xml' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `minyatur-${st.seed}.svg`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  say('Sahne SVG olarak indirildi.');
});

addEventListener('keydown', (e) => {
  if (e.target.closest?.('select, input, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'n') newScene();
  else if (k === 'p') setMode(st.mode === 'perspektif' ? 'minyatur' : 'perspektif');
  else if ('kcsahf'.includes(k) && k.length === 1 && !e.target.closest?.('.oge')) { setTool(k); say(`Tür: ${TYPES[k].ad}.`); }
});

if (reduce) document.documentElement.classList.add('azalt');
build();
render();
say(`Minyatür sahnesi: ${st.items.length} öğe. Yukarıdaki uzaktadır.`);
