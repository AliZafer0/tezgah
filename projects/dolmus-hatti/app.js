import { yeniHat, adim, ozet, geciktir, esitDiz, hedefAralik, DT, UZUNLUK, ileri, KAPASITE } from './hat.js';
import { halkaCiz, mareyCiz, yolGeometrisi, saat } from './cizim.js';

const $ = (s) => document.querySelector(s);
const halka = $('#halka');
const marey = $('#marey');
const hc = halka.getContext('2d');
const mc = marey.getContext('2d');
const sayi = (x, b = 1) => x.toLocaleString('tr-TR', { minimumFractionDigits: b, maximumFractionDigits: b });

const ayar = { arac: 7, yogunluk: 0.45, binis: 3.5, trafik: 0.15, sollama: true, inecekVar: true, onlem: 'yok', tohum: 1 };
let h = yeniHat(ayar);
let hiz = 60;
let calisiyor = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let secili = null;
let birikim = 0;
let son = 0;
let sonCizim = 0;
let sonOlcum = 0;
let sonDurum = 0;
let kirli = true;

// ---------- Tuval boyutu ----------
const boyut = { halka: { w: 860, h: 484, k: 1 }, marey: { w: 860, h: 300, k: 1 } };
function boyutla(cv, ctx, b) {
  const r = cv.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(r.width * dpr);
  cv.height = Math.round(r.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  b.w = r.width;
  b.h = r.height;
  b.k = Math.max(0.68, Math.min(1.25, r.width / 860));
  kirli = true;
}
new ResizeObserver(() => {
  boyutla(halka, hc, boyut.halka);
  boyutla(marey, mc, boyut.marey);
  ciz();
}).observe(halka);

// ---------- Döngü ----------
function dongu(simdi) {
  if (!calisiyor) return;
  const gecen = Math.min(0.1, (simdi - (son || simdi)) / 1000);
  son = simdi;
  birikim += gecen * hiz;
  let n = 0;
  while (birikim >= DT && n < 1200) {
    adim(h);
    birikim -= DT;
    n++;
  }
  if (n === 1200) birikim = 0; // yetişemiyorsa geri kalanı at (arka sekmeden dönüş)
  if (n) kirli = true;
  // en çok saniyede 30 kare çiz
  if (kirli && simdi - sonCizim > 32) {
    ciz();
    sonCizim = simdi;
  }
  if (simdi - sonOlcum > 500) {
    olcumYaz();
    sonOlcum = simdi;
  }
  if (simdi - sonDurum > 4000) {
    durumYaz();
    sonDurum = simdi;
  }
  requestAnimationFrame(dongu);
}
function basla() {
  calisiyor = true;
  son = 0;
  $('#oynat').textContent = 'Duraklat';
  requestAnimationFrame(dongu);
}
function durdur() {
  calisiyor = false;
  $('#oynat').textContent = 'Sürdür';
  ciz();
  olcumYaz();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) son = 0;
});

function ciz() {
  halkaCiz(hc, h, { w: boyut.halka.w, h: boyut.halka.h, olcek: boyut.halka.k, secili });
  mareyCiz(mc, h, { w: boyut.marey.w, h: boyut.marey.h, olcek: boyut.marey.k, secili, pencere: 45 * 60 });
  $('#saat').textContent = saat(h.t);
  kirli = false;
}

// ---------- Ölçümler ve durum ----------
function olcumYaz() {
  const o = ozet(h);
  const yeterli = h.t > 15 * 60 && o.n > 10;
  const dk = (s) => `${sayi(s / 60)} dk`;
  $('#m-aralik').textContent = yeterli ? dk(o.aralik) : '–';
  $('#m-cv').textContent = yeterli ? sayi(o.cv, 2) : '–';
  $('#m-cv').className = yeterli ? (o.cv > 0.8 ? 'kotu' : o.cv < 0.4 ? 'iyi' : '') : '';
  $('#m-kume').textContent = yeterli ? `%${Math.round(o.kume * 100)}` : '–';
  $('#m-kume').className = yeterli ? (o.kume > 0.25 ? 'kotu' : o.kume < 0.05 ? 'iyi' : '') : '';
  $('#m-bekleme').textContent = yeterli ? dk(o.bekleme) : '–';
  $('#m-bekleyen').textContent = `${o.bekleyen} kişi`;
  $('#m-doluluk').textContent = `%${Math.round(o.doluluk * 100)}`;
  $('#m-formul').innerHTML = yeterli
    ? `Rastgele gelen yolcunun beklemesi aralık ÷ 2 × (1 + değişkenlik²) = ${sayi(o.aralik / 60)} ÷ 2 × (1 + ${sayi(o.cv, 2)}²) ≈ <b>${dk(o.beklenen)}</b>; ölçülen <b>${dk(o.bekleme)}</b>. Araçlar eşit aralıklı olsaydı ${dk(o.aralik / 2)}.`
    : 'Rastgele gelen yolcunun beklemesi: aralık ÷ 2 × (1 + değişkenlik²). Ölçüm ilk 15 dakikadan sonra başlar.';
}

/** Kümeler: ardışık araçlar arası uzaklık hedefin dörtte birinden azsa aynı kümede. */
function kumeler() {
  const sirali = [...h.araclar].sort((a, b) => b.x - a.x);
  const n = sirali.length;
  if (n < 2) return { gruplar: [], enUzun: 0 };
  const esik = (UZUNLUK / n) * 0.25;
  const yakin = sirali.map((v, i) => ileri(sirali[(i + 1) % n].x, v.x) < esik);
  let bas = yakin.findIndex((y) => !y);
  if (bas < 0) return { gruplar: [sirali.map((v) => v.no + 1)], enUzun: 0 };
  const gruplar = [];
  let grup = [];
  let enUzun = 0;
  for (let j = 1; j <= n; j++) {
    const i = (bas + j) % n;
    grup.push(sirali[i].no + 1);
    if (!yakin[i]) {
      if (grup.length > 1) gruplar.push(grup);
      grup = [];
      enUzun = Math.max(enUzun, ileri(sirali[(i + 1) % n].x, sirali[i].x));
    }
  }
  return { gruplar, enUzun };
}

let sonMetin = '';
function durumYaz() {
  const { gruplar, enUzun } = kumeler();
  // uzaklığı süreye çevir: bir tur ≈ hedef aralık × araç sayısı
  const tur = hedefAralik(h) * h.araclar.length;
  let m;
  if (!gruplar.length) m = 'Dolmuşlar ayrık gidiyor.';
  else {
    const g = gruplar.map((x) => x.join('–')).join(', ');
    m = `${gruplar.length === 1 ? 'Küme' : `${gruplar.length} küme`}: ${g}. Arkalarındaki boşluk yaklaşık ${Math.round((enUzun / UZUNLUK) * tur / 60)} dk.`;
  }
  if (m !== sonMetin) {
    $('#durum').textContent = m;
    sonMetin = m;
  }
}

// ---------- Denetimler ----------
function hizSec(x) {
  hiz = x;
  for (const b of document.querySelectorAll('[data-hiz]')) b.setAttribute('aria-checked', String(Number(b.dataset.hiz) === x));
}
const hizDugmeleri = [...document.querySelectorAll('[data-hiz]')];
for (const b of hizDugmeleri) {
  b.addEventListener('click', () => hizSec(Number(b.dataset.hiz)));
  b.addEventListener('keydown', (e) => {
    const yon = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!yon) return;
    e.preventDefault();
    const i = (hizDugmeleri.indexOf(b) + yon + hizDugmeleri.length) % hizDugmeleri.length;
    hizSec(Number(hizDugmeleri[i].dataset.hiz));
    hizDugmeleri[i].focus();
  });
}
$('#oynat').addEventListener('click', () => (calisiyor ? durdur() : basla()));

for (const r of document.querySelectorAll('input[name="onlem"]')) {
  r.addEventListener('change', () => {
    h.ayar.onlem = ayar.onlem = r.value;
    // tutmadaki araçlar yeni kurala göre kalksın
    for (const v of h.araclar) if (v.durum === 'tutma') v.tutmaBitis = h.t;
    sonDurum = 0;
  });
}
function kaydirici(id, alan, yaz) {
  const el = $(`#${id}`);
  const out = $(`#o-${id}`);
  const guncelle = () => {
    const v = Number(el.value);
    ayar[alan] = v;
    h.ayar[alan] = v;
    out.textContent = yaz(v);
  };
  el.addEventListener('input', guncelle);
  guncelle();
}
kaydirici('yogunluk', 'yogunluk', (v) => `${sayi(v, 2)} / dk / durak`);
kaydirici('binis', 'binis', (v) => `${sayi(v)} sn / yolcu`);
kaydirici('trafik', 'trafik', (v) => `%${Math.round(v * 100)}`);
$('#arac').addEventListener('input', (e) => {
  $('#o-arac').textContent = e.target.value;
});
$('#arac').addEventListener('change', (e) => {
  ayar.arac = Number(e.target.value);
  yenidenKur();
});
$('#sollama').addEventListener('change', (e) => (h.ayar.sollama = ayar.sollama = e.target.checked));
$('#inecek').addEventListener('change', (e) => (h.ayar.inecekVar = ayar.inecekVar = e.target.checked));

function yenidenKur() {
  h = yeniHat({ ...ayar });
  secili = secili != null && secili < ayar.arac ? secili : null;
  birikim = 0;
  sonMetin = '';
  ciz();
  olcumYaz();
  durumYaz();
}
$('#sifirla').addEventListener('click', () => {
  ayar.tohum = (ayar.tohum % 9999) + 1;
  yenidenKur();
});
$('#diz').addEventListener('click', () => {
  esitDiz(h);
  kirli = true;
  ciz();
  $('#durum').textContent = 'Dolmuşlar eşit aralıkla dizildi. Bakalım ne kadar sürecek…';
});
function geciktirDugme() {
  const no = secili ?? Math.floor(h.r() * h.araclar.length);
  geciktir(h, no, 60);
  secili = no;
  kirli = true;
  ciz();
  $('#durum').textContent = `${no + 1} numaralı dolmuş 1 dakika durdu (kırmızı ışık, yakıt, kavga…). Arkasındakiler yaklaşıyor.`;
  sonDurum = performance.now();
}
$('#geciktir').addEventListener('click', geciktirDugme);

// Araca tıkla: seç / bırak
halka.addEventListener('click', (e) => {
  const r = halka.getBoundingClientRect();
  const px = e.clientX - r.left;
  const py = e.clientY - r.top;
  const g = yolGeometrisi(boyut.halka.w, boyut.halka.h, boyut.halka.k);
  let en = null;
  let enD = 26 * boyut.halka.k;
  for (const v of h.araclar) {
    const p = g.nokta(v.x);
    const d = Math.hypot(p.x - px, p.y - py);
    if (d < enD) {
      enD = d;
      en = v.no;
    }
  }
  secili = en === secili ? null : en;
  if (secili != null) {
    const v = h.araclar.find((w) => w.no === secili);
    $('#durum').textContent = `${secili + 1} numaralı dolmuş: ${v.yolcular.length}/${KAPASITE} yolcu.`;
  }
  ciz();
});

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const hedef = e.target;
  const yazi = hedef.matches?.('input[type="range"], input[type="radio"], input[type="checkbox"], button, select');
  if (e.key === ' ' && !yazi) {
    e.preventDefault();
    calisiyor ? durdur() : basla();
  } else if ((e.key === 'g' || e.key === 'G') && !hedef.matches?.('input[type="text"]')) {
    geciktirDugme();
  }
});

// Otomatik denemeler için kanca: zamanı beklemeden ilerletir.
globalThis.dolmus = {
  get h() {
    return h;
  },
  ilerle(sn) {
    const hedef = h.t + sn;
    while (h.t < hedef) adim(h);
    ciz();
    olcumYaz();
    durumYaz();
  },
  ozet: () => ozet(h),
  durdur,
  basla,
  sec(no) {
    secili = no;
    ciz();
  },
};

boyutla(halka, hc, boyut.halka);
boyutla(marey, mc, boyut.marey);
ciz();
olcumYaz();
if (calisiyor) basla();
else {
  $('#oynat').textContent = 'Başlat';
  $('#durum').textContent = 'Hareket azaltılmış: başlatmak için Başlat.';
}
