// Pamukkale — arayüz: döngü, bakış, araçlar, panel, adres satırı.
import { Traverten, VARSAYILAN } from './sim.js';
import { gunes, renkHaritasi, perspektif, ekranDanHucre } from './ciz.js';

const W = 160;
const H = 150;
const YIL = 0.8; // simülasyon zaman birimi başına temsili yıl
const ADIM_DT = 0.25;
const BUTCE = [2, 4, 8, 13, 20]; // zaman hızına göre kare başına simülasyon süresi (ms)

const $ = (s) => document.querySelector(s);
const tuval = $('#sahne');
const ctx = tuval.getContext('2d');
const ara = document.createElement('canvas'); // perspektif bu küçük tuvale çizilir, sonra büyütülür
const actx = ara.getContext('2d');
const harita = document.createElement('canvas'); // üstten bakış: ızgara başına bir piksel
harita.width = W;
harita.height = H;
const hctx = harita.getContext('2d');
const hveri = hctx.createImageData(W, H);
const durumP = $('#durum');

// ---------- Durum ve adres satırı ----------
const durum = {
  tohum: 7,
  kaynaklar: [[52, 8], [88, 6], [121, 9]],
  debi: 20,
  kirec: 10,
  hiz: 3,
  saat: 16,
  bakis: 'etek',
  aci: 0,
};

function adresOku() {
  const q = new URLSearchParams(location.hash.slice(1));
  const sayi = (k, a, b) => {
    const v = Number(q.get(k));
    return q.has(k) && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : undefined;
  };
  durum.tohum = sayi('t', 1, 99999) ?? durum.tohum;
  durum.debi = sayi('d', 0, 40) ?? durum.debi;
  durum.kirec = sayi('c', 0, 15) ?? durum.kirec;
  durum.hiz = sayi('h', 1, 5) ?? durum.hiz;
  durum.saat = sayi('s', 7, 19) ?? durum.saat;
  durum.aci = sayi('a', -1.2, 1.2) ?? durum.aci;
  if (['etek', 'yan', 'ust'].includes(q.get('b'))) durum.bakis = q.get('b');
  if (q.has('k')) {
    durum.kaynaklar = q
      .get('k')
      .split(',')
      .filter(Boolean)
      .slice(0, 12)
      .map((p) => p.split('.').map(Number))
      .filter(([x, y]) => Number.isInteger(x) && Number.isInteger(y) && x > 0 && y > 0 && x < W - 1 && y < H - 1);
  }
}

let adresZaman;
function adresYaz() {
  clearTimeout(adresZaman);
  adresZaman = setTimeout(() => {
    const q = new URLSearchParams({
      t: durum.tohum,
      k: sim.kaynaklar.map((k) => `${k.x}.${k.y}`).join(','),
      d: durum.debi,
      c: durum.kirec,
      h: durum.hiz,
      s: durum.saat,
      b: durum.bakis,
      a: durum.aci.toFixed(2),
    });
    history.replaceState(null, '', `#${q}`);
  }, 250);
}

adresOku();
const sim = new Traverten(W, H, durum.tohum);
for (const [x, y] of durum.kaynaklar) sim.kaynakEkle(x, y);

const parametre = () => ({ ...VARSAYILAN, debi: durum.debi / 10, kirec: durum.kirec / 10 });

// ---------- Kamera ----------
function etekYuksekligi() {
  let t = 0;
  for (let x = 0; x < W; x++) t += sim.kaya[(H - 1) * W + x];
  return t / W;
}
const ETEK = etekYuksekligi;
function kamera(bw, bh) {
  const alt = ETEK();
  const ab = 3;
  const dar = bw / bh < 1; // dikey ekran: panel altta, yamaç ortada
  const merkez = !dar && innerWidth > 760 ? 0.6 : 0.5; // geniş ekranda panelin sağına
  const yan = durum.bakis === 'yan';
  const aci = (yan ? 0.5 : 0) + durum.aci;
  const geri = (dar ? 60 : 80) + (yan ? 15 : 0);
  // kamera yamacın ortasına bakar, ondan "geri" kadar uzakta, yamacın eteğinden yükseltilmiş
  return {
    x: W / 2 - Math.sin(aci) * (H / 2 + geri),
    y: H / 2 + Math.cos(aci) * (H / 2 + geri),
    z: alt * ab + (dar ? 92 : 85),
    aci,
    ufuk: bh * (dar ? 0.04 : 0.06),
    olcek: bh * (dar ? 0.62 : 1.15),
    abarti: ab,
    merkez,
  };
}

/** Izgara noktasının ara tuvaldeki yeri (kaynak işaretleri için). */
function izdus(k, x, y, h) {
  const sin = Math.sin(k.aci), cos = Math.cos(k.aci);
  const rx = x - k.x, ry = y - k.y;
  const z = rx * sin - ry * cos;
  if (z < 1) return null;
  const u = (rx * cos + ry * sin) / z;
  return { x: ara.width * k.merkez + u * ara.width * 0.62, y: ((k.z - h * k.abarti) * k.olcek) / z + k.ufuk, z };
}

// ---------- Boyut ----------
function boyutla() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  tuval.width = Math.round(innerWidth * dpr);
  tuval.height = Math.round(innerHeight * dpr);
  // perspektif çözünürlüğü sınırlı: işlemci yükü ekran büyüklüğünden bağımsız kalsın
  const bw = Math.round(Math.min(720, Math.max(320, innerWidth / 1.4)));
  ara.width = bw;
  ara.height = Math.round((bw * innerHeight) / innerWidth);
  kirli = true;
}

// ---------- Çizim ----------
const renk = new Uint8ClampedArray(W * H * 4);
const kuru = new Uint8ClampedArray(W * H * 4);
let pveri = null;
let kirli = true;

function isikNe() {
  const h = durum.saat;
  const aci = 90 + (h - 6) * 15; // doğudan batıya
  const yuk = Math.max(6, 62 * Math.sin((Math.PI * (h - 6)) / 12.5));
  return gunes(aci, yuk);
}

function ciz() {
  const isik = isikNe();
  renkHaritasi(sim, renk, isik, durum.bakis === 'ust' ? null : kuru);
  if (durum.bakis === 'ust') {
    hveri.data.set(renk);
    hctx.putImageData(hveri, 0, 0);
    ctx.fillStyle = '#c9d6d8';
    ctx.fillRect(0, 0, tuval.width, tuval.height);
    const o = ustOlcek();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(harita, o.x, o.y, W * o.s, H * o.s);
    ctx.lineWidth = Math.max(1.5, o.s * 0.35);
    for (const k of sim.kaynaklar) isaret(o.x + (k.x + 0.5) * o.s, o.y + (k.y + 0.5) * o.s, o.s * 2.2);
    return;
  }
  const bw = ara.width, bh = ara.height;
  if (!pveri || pveri.width !== bw || pveri.height !== bh) pveri = actx.createImageData(bw, bh);
  const k = kamera(bw, bh);
  perspektif(sim, renk, pveri.data, bw, bh, k, isik, kuru);
  actx.putImageData(pveri, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(ara, 0, 0, tuval.width, tuval.height);
  const sx = tuval.width / bw, sy = tuval.height / bh;
  ctx.lineWidth = Math.max(1.5, sx);
  for (const s of sim.kaynaklar) {
    const i = s.y * W + s.x;
    const p = izdus(k, s.x + 0.5, s.y + 0.5, sim.kaya[i] + sim.trav[i] + sim.su[i]);
    if (p) isaret(p.x * sx, p.y * sy, Math.max(5, (900 / p.z) * sx * 0.12));
  }
}

function isaret(x, y, r) {
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(18,127,138,0.9)';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
  ctx.stroke();
}

function ustOlcek() {
  const s = Math.min(tuval.width / W, tuval.height / H) * 0.94;
  return { s, x: (tuval.width - W * s) / 2, y: (tuval.height - H * s) / 2 };
}

// ---------- Panel ----------
const sayiTr = (n, d = 0) => n.toLocaleString('tr-TR', { maximumFractionDigits: d, minimumFractionDigits: d });
const ciktilar = {
  debi: () => `${sayiTr(durum.debi / 10, 1)} L/sn`,
  kirec: () => `%${durum.kirec * 10}`,
  hiz: () => ['çok yavaş', 'yavaş', 'orta', 'hızlı', 'çok hızlı'][durum.hiz - 1],
  saat: () => `${String(Math.floor(durum.saat)).padStart(2, '0')}:${String(Math.round((durum.saat % 1) * 60)).padStart(2, '0')}`,
};
for (const ad of Object.keys(ciktilar)) {
  const girdi = $(`#${ad}`);
  girdi.value = durum[ad];
  $(`#${ad}-cikti`).textContent = ciktilar[ad]();
  girdi.addEventListener('input', () => {
    durum[ad] = Number(girdi.value);
    $(`#${ad}-cikti`).textContent = ciktilar[ad]();
    kirli = true;
    adresYaz();
  });
}
for (const r of document.querySelectorAll('input[name="bakis"]')) {
  r.checked = r.value === durum.bakis;
  r.addEventListener('change', () => {
    durum.bakis = r.value;
    durum.aci = 0;
    kirli = true;
    adresYaz();
  });
}
let arac = 'kaynak';
for (const r of document.querySelectorAll('input[name="arac"]')) r.addEventListener('change', () => (arac = r.value));

let duraklat = false;
const durDugme = $('#dur');
function durdurDegistir() {
  duraklat = !duraklat;
  durDugme.setAttribute('aria-pressed', String(duraklat));
  durDugme.textContent = duraklat ? 'Sürdür' : 'Duraklat';
  duyur(duraklat ? 'Zaman durdu.' : 'Zaman akıyor.');
}
durDugme.addEventListener('click', durdurDegistir);

// İleri sarma: kareye bölünür, sayfa donmaz
let sarma = 0;
let sarmaToplam = 1;
const ileriDugme = $('#ileri');
ileriDugme.addEventListener('click', () => {
  sarma = sarmaToplam = Math.round(1000 / YIL / ADIM_DT);
  ileriDugme.disabled = true;
});

$('#yeni').addEventListener('click', () => {
  durum.tohum = 1 + Math.floor(Math.random() * 99998);
  sim.arazi(durum.tohum);
  kirli = true;
  adresYaz();
  duyur('Yeni yamaç: çıplak kaya, kaynaklar yerinde.');
});

$('#png').addEventListener('click', () => {
  // indirilecek görüntü ekrandakinin iki katı çözünürlükte, ayrı bir tuvalde çizilir
  const c = document.createElement('canvas');
  const cx = c.getContext('2d');
  if (durum.bakis === 'ust') {
    c.width = W * 8;
    c.height = H * 8;
    cx.imageSmoothingEnabled = true;
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(harita, 0, 0, c.width, c.height);
  } else {
    c.width = 1600;
    c.height = Math.round((1600 * ara.height) / ara.width);
    const v = cx.createImageData(c.width, c.height);
    renkHaritasi(sim, renk, isikNe(), kuru);
    perspektif(sim, renk, v.data, c.width, c.height, kamera(c.width, c.height), isikNe(), kuru);
    cx.putImageData(v, 0, 0);
  }
  c.toBlob((b) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = `pamukkale-${Math.round(sim.zaman * YIL)}-yil.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
});

function duyur(t) {
  durumP.textContent = '';
  requestAnimationFrame(() => (durumP.textContent = t));
}

let sayacZaman = 0;
function sayaclar(now) {
  if (now - sayacZaman < 400) return;
  sayacZaman = now;
  const o = sim.ozet();
  $('#yil').textContent = `${sayiTr(Math.round((sim.zaman * YIL) / 10) * 10)} yıl`;
  $('#hacim').textContent = `${sayiTr(o.traverten / 1000, o.traverten < 1e5 ? 1 : 0)}k m³`;
  $('#hacim').title = `${sayiTr(Math.round(o.traverten))} m³ (temsilî)`;
  $('#havuz').textContent = `%${sayiTr(o.havuz * 100)}`;
  if (sarma > 0) ileriDugme.textContent = `İleri sarılıyor… %${Math.round((1 - sarma / sarmaToplam) * 100)}`;
}

// ---------- İşaretçi: kaynak, set, kanal ----------
function hucre(e) {
  const r = tuval.getBoundingClientRect();
  const px = ((e.clientX - r.left) / r.width) * tuval.width;
  const py = ((e.clientY - r.top) / r.height) * tuval.height;
  if (durum.bakis === 'ust') {
    const o = ustOlcek();
    const x = (px - o.x) / o.s, y = (py - o.y) / o.s;
    return x >= 0 && y >= 0 && x < W && y < H ? { x, y } : null;
  }
  const bx = (px / tuval.width) * ara.width, by = (py / tuval.height) * ara.height;
  return ekranDanHucre(sim, bx, by, ara.width, ara.height, kamera(ara.width, ara.height));
}

let basili = null;
tuval.addEventListener('pointerdown', (e) => {
  const h = hucre(e);
  tuval.focus({ preventScroll: true });
  if (!h) return;
  if (arac === 'kaynak') {
    if (sim.kaynakSil(h.x, h.y)) duyur('Kaynak kapandı.');
    else if (sim.kaynaklar.length >= 12) duyur('En çok 12 kaynak açılabilir.');
    else if (sim.kaynakEkle(h.x, h.y)) duyur(`Kaynak açıldı (${sim.kaynaklar.length}).`);
    kirli = true;
    adresYaz();
    return;
  }
  basili = h;
  tuval.setPointerCapture(e.pointerId);
});
tuval.addEventListener('pointermove', (e) => {
  if (!basili) return;
  const h = hucre(e);
  if (h) basili = h;
});
const birak = () => {
  if (basili) duyur(arac === 'set' ? 'Set örüldü.' : 'Kanal kazıldı.');
  basili = null;
};
tuval.addEventListener('pointerup', birak);
tuval.addEventListener('pointercancel', birak);

tuval.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    if (durum.bakis === 'ust') return;
    e.preventDefault();
    durum.aci = Math.max(-1.2, Math.min(1.2, durum.aci + (e.key === 'ArrowLeft' ? -0.06 : 0.06)));
    kirli = true;
    adresYaz();
  }
});
document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, button') && e.key !== 'Escape') return;
  if (e.key === ' ') {
    e.preventDefault();
    durdurDegistir();
  } else if (e.key === 'b' || e.key === 'B') {
    const sira = ['etek', 'yan', 'ust'];
    durum.bakis = sira[(sira.indexOf(durum.bakis) + 1) % 3];
    for (const r of document.querySelectorAll('input[name="bakis"]')) r.checked = r.value === durum.bakis;
    durum.aci = 0;
    kirli = true;
    adresYaz();
    duyur(`Bakış: ${{ etek: 'etekten', yan: 'yandan', ust: 'üstten' }[durum.bakis]}.`);
  }
});

// ---------- Döngü ----------
let sonCizim = 0;
function kare(now) {
  requestAnimationFrame(kare);
  const p = parametre();
  if (basili) {
    sim.kaz(basili.x, basili.y, 2.2, arac === 'set' ? 0.06 : -0.08);
    kirli = true;
  }
  const butce = sarma > 0 ? 28 : duraklat ? 0 : BUTCE[durum.hiz - 1];
  if (butce > 0) {
    const t0 = performance.now();
    let n = 0;
    do {
      sim.adim(p);
      n++;
      if (sarma > 0 && --sarma === 0) {
        ileriDugme.disabled = false;
        ileriDugme.textContent = '1000 yıl ileri';
        duyur(`${sayiTr(Math.round((sarmaToplam * ADIM_DT * YIL) / 100) * 100)} yıl geçti.`);
        break;
      }
    } while (performance.now() - t0 < butce);
    kirli = true;
  }
  sayaclar(now);
  // çizim en çok saniyede 30 kez
  if (kirli && now - sonCizim > 32) {
    sonCizim = now;
    kirli = false;
    ciz();
  }
}

addEventListener('resize', boyutla);
boyutla();
requestAnimationFrame(kare);
// ilk açılışta yamaç çıplak kalmasın: birkaç yüz yıl ileri sar
if (!location.hash) {
  sarma = sarmaToplam = Math.round(600 / YIL / ADIM_DT);
  ileriDugme.disabled = true;
}
adresYaz();
