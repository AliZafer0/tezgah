import { dunya, govde, adim, enBuyukHiz } from './fizik.js';
import { kur, itkiCizgisi, VARSAYILAN, BICIMLER } from './kemer.js';
import { ciz, olcek } from './cizim.js';

const $ = (s) => document.querySelector(s);
const sayi = (x, b = 1) => x.toLocaleString('tr-TR', { minimumFractionDigits: b, maximumFractionDigits: b });
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MU = 0.7;
const ADIM = 1 / 60;
const YIKIM_ESIGI = 0.15; // m: bir taş bu kadar yer değiştirirse kemer yıkılmış sayılır

const a = { ...VARSAYILAN };
let k;
let D;
let ayaklar;
let kalip;
let taslar; // i → { govde, i, dusus }
let durum; // 'kurulum' | 'sokuluyor' | 'serbest'
let sokmeZamani = 0;
let ilkKonum = null;
let yikildi = false;
let yuk = null; // { govde, i, oran, etiket }
let yukOnizle = false;
let itki = null;
let odak = null;

const yukAyar = { yer: 3, oran: 1 };

// ---------------------------------------------------------------- kurulum

function yeniKur() {
  k = kur(a);
  D = dunya();
  D.govdeler.push(govde([[-60, k.zemin - 2], [60, k.zemin - 2], [60, k.zemin], [-60, k.zemin]], { tur: 'duragan', ad: 'zemin' }));
  ayaklar = k.ayaklar.map((p) => govde(p, { tur: 'duragan', ad: 'ayak' }));
  kalip = k.kalip.map((p) => govde(p, { tur: 'kinematik', ad: 'kalıp' }));
  D.govdeler.push(...ayaklar, ...kalip);
  taslar = new Map();
  durum = 'kurulum';
  ilkKonum = null;
  yikildi = false;
  yuk = null;
  yukOnizle = false;
  const N = a.tas;
  $('#yer').max = String(N - 2);
  yukAyar.yer = Math.min(Math.max(1, yukAyar.yer), N - 2);
  $('#yer').value = String(yukAyar.yer);
  denetimleriYaz();
  hesapla();
  uyandir();
}

const kilitNo = () => (a.tas - 1) / 2;

/** Dizme sırası: iki ayaktan yukarı doğru sırayla, kilit taşı hariç. */
function sira() {
  const out = [];
  for (let i = 0; i < kilitNo(); i++) out.push(i, a.tas - 1 - i);
  return out;
}

function tasKoy(i) {
  if (durum !== 'kurulum' || taslar.has(i) || i < 0 || i >= a.tas) return false;
  const b = govde(k.taslar[i], { yogunluk: a.yogunluk, ad: 'taş' });
  D.govdeler.push(b);
  taslar.set(i, { govde: b, i, dusus: azHareket ? 0 : 0.7, dogdu: performance.now() });
  hesapla();
  uyandir();
  return true;
}

function siradakiTas() {
  const i = sira().find((j) => !taslar.has(j));
  if (i === undefined) {
    duyur(taslar.has(kilitNo()) ? 'Bütün taşlar yerinde.' : 'Sıra kilit taşında.');
    return;
  }
  tasKoy(i);
  duyur(`${taslar.size}. taş konuldu.`);
}

function hepsiniDiz() {
  for (const i of sira()) tasKoy(i);
  duyur('Kilit taşı dışındaki bütün taşlar dizildi.');
}

function kilitKoy() {
  if (tasKoy(kilitNo())) duyur('Kilit taşı yerine kondu.');
}

function kalibiSok() {
  if (durum !== 'kurulum') return;
  durum = 'sokuluyor';
  sokmeZamani = D.zaman;
  ilkKonum = new Map([...taslar].map(([i, t]) => [i, [t.govde.x, t.govde.y]]));
  for (const b of kalip) b.vy = -0.3;
  denetimleriYaz();
  uyandir();
}

function yukGovdesi() {
  const i = yukAyar.yer;
  const d0 = k.derzler[i].dis;
  const d1 = k.derzler[i + 1].dis;
  const ust = Math.max(d0[1], d1[1]) + 0.45;
  return [[d0[0], d0[1] + 0.002], [d1[0], d1[1] + 0.002], [d1[0], ust], [d0[0], ust]];
}

function kemerKutlesi() {
  return k.taslar.reduce((s, p) => s + govde(p, { yogunluk: a.yogunluk, tur: 'duragan' }).kutle, 0);
}

function yukKoy() {
  yukKaldir(false);
  const p = yukGovdesi();
  const kutle = (yukAyar.oran * kemerKutlesi());
  const alan = Math.abs(govde(p, { tur: 'duragan' }).alan);
  const b = govde(p, { yogunluk: kutle / alan, surtunme: 3, ad: 'yük' });
  D.govdeler.push(b);
  yuk = { govde: b, i: yukAyar.yer, oran: yukAyar.oran, etiket: `${sayi(kutle / 1000, 0)} t` };
  yukOnizle = false;
  hesapla();
  denetimleriYaz();
  uyandir();
  duyur(`${yuk.etiket} yük ${yukAyar.yer + 1}. taşın üstüne kondu.`);
}

function yukKaldir(duyurmaliMi = true) {
  if (!yuk) return;
  D.govdeler = D.govdeler.filter((b) => b !== yuk.govde);
  yuk = null;
  hesapla();
  denetimleriYaz();
  uyandir();
  if (duyurmaliMi) duyur('Yük kaldırıldı.');
}

// ---------------------------------------------------------------- statik

function hesapla() {
  const tam = taslar.size === a.tas;
  const yukler = [];
  const kutle = kemerKutlesi();
  if (yuk) {
    yukler.push({ tas: yuk.i, x: yuk.govde.x, F: yuk.govde.kutle * 9.81 });
  } else if (yukOnizle) {
    const p = yukGovdesi();
    const x = (p[0][0] + p[1][0]) / 2;
    yukler.push({ tas: yukAyar.yer, x, F: yukAyar.oran * kutle * 9.81 });
  }
  itki = itkiCizgisi(k, yukler, a.yogunluk);
  itki.tam = tam;
  metrikYaz();
}

function metrikYaz() {
  const it = itki;
  const yorum = $('#itki-yorum');
  $('#m-agirlik').textContent = `${sayi(kemerKutlesi() / 1000, 0)} t`;
  $('#m-itki').textContent = `${sayi(it.H / 1000, 0)} kN`;
  $('#m-guvenlik').textContent = it.oran <= 1 ? sayi(1 / it.oran, 1) : '< 1';
  $('#m-kayma').textContent = `${sayi(it.kayma, 2)} / ${sayi(MU, 2)}`;
  const yuzde = Math.round(it.oran * 100);
  const onEk = !it.tam ? 'Kemer tamamlanınca: ' : '';
  if (it.oran <= 0.95) {
    yorum.className = 'iyi';
    yorum.textContent = `${onEk}Çizgi her derzde taşın içinde: derzin ortasından en çok yarı kalınlığın %${yuzde}'${ek(yuzde)} kadar sapıyor. Kalıp sökülünce kemer durur.`;
  } else if (it.oran <= 1) {
    yorum.className = '';
    yorum.textContent = `${onEk}Çizgi derzlerin kenarına değiyor: kemer sınırda. En küçük sarsıntıda mafsallar açılır.`;
  } else {
    yorum.className = 'kotu';
    yorum.textContent = `${onEk}Çizgi taşın dışına taşıyor: derzin ortasından yarı kalınlığın %${yuzde}'${ek(yuzde)} kadar uzaklaşıyor. Çember işaretli derzlerde mafsal açılır, kemer yıkılır.`;
  }
  if (it.kayma > MU) yorum.textContent += ' Bir derzde kuvvet çok yatık: taşlar kayabilir.';
}

// sayının okunuşuna göre ünlü uyumu: %40'ı, %47'si, %100'ü, %60'ı …
function ek(n) {
  const son = n % 10;
  const onlar = Math.floor(n / 10) % 10;
  if (n % 100 === 0) return n === 0 ? 'ı' : 'ü';
  if (son === 0) return ['', 'u', 'si', 'u', 'ı', 'si', 'ı', 'i', 'i', 'ı'][onlar] || 'ı';
  return ['', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u'][son];
}

// ---------------------------------------------------------------- durum metni

let sonDuyuru = '';
function duyur(m) {
  sonDuyuru = m;
  denetimleriYaz();
}

function denetimleriYaz() {
  const N = a.tas;
  const n = taslar?.size ?? 0;
  const kurulum = durum === 'kurulum';
  $('#sirali').disabled = !kurulum || sira().every((j) => taslar.has(j));
  $('#hepsi').disabled = !kurulum || sira().every((j) => taslar.has(j));
  $('#kilit').disabled = !kurulum || taslar.has(kilitNo());
  $('#sok').disabled = !kurulum;
  $('#yuk-kaldir').disabled = !yuk;
  const kutu = $('.durum');
  let baslik;
  let metin;
  if (kurulum) {
    baslik = 'Kalıp üstünde';
    metin = n === 0 ? 'Taşları kalıbın üstüne diz.' : n < N ? `${n}/${N} taş yerinde${taslar.has(kilitNo()) ? '' : ', kilit taşı yok'}. Kalıp şimdilik taşları tutuyor.` : 'Bütün taşlar yerinde. Kalıbı sökmeye hazır.';
    kutu.className = 'durum';
  } else if (yikildi) {
    baslik = 'Kemer yıkıldı';
    metin = n < N ? 'Kilit taşı olmadan iki yarı birbirine dayanamadı: boşluğa doğru devrildiler, tepe çöktü.' : 'İtki çizgisi taşın dışına çıkınca derzler mafsal gibi açıldı.';
    kutu.className = 'durum yikildi';
  } else if (durum === 'sokuluyor') {
    baslik = 'Kalıp iniyor…';
    metin = 'Taşlar yüklerini birbirine aktarıyor.';
    kutu.className = 'durum';
  } else {
    baslik = 'Kemer ayakta';
    metin = yuk ? `Üstünde ${yuk.etiket} yükle duruyor.` : 'Taşlar birbirine bastırarak duruyor; harç yok.';
    kutu.className = 'durum ayakta';
  }
  $('#durum-baslik').textContent = baslik;
  $('#durum-metin').textContent = sonDuyuru && kurulum ? `${metin} ${sonDuyuru}` : metin;
  $('#o-kalinlik').textContent = `${sayi(a.kalinlik, 2)} m`;
  $('#o-tas').textContent = String(a.tas);
  $('#o-yer').textContent = `${yukAyar.yer + 1}. taş`;
  $('#o-yuk').textContent = `kemerin %${Math.round(yukAyar.oran * 100)}'${ek(Math.round(yukAyar.oran * 100))}`;
  $('#kalinlik').value = String(a.kalinlik);
  $('#tas').value = String(a.tas);
}

// ---------------------------------------------------------------- döngü

const tuval = $('#tuval');
const ctx = tuval.getContext('2d');
let W = 0;
let Hh = 0;
function boyutla() {
  const r = tuval.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  tuval.width = Math.round(r.width * dpr);
  tuval.height = Math.round(r.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  W = r.width;
  Hh = r.height;
}
new ResizeObserver(() => {
  boyutla();
  cizim();
}).observe(tuval);

function sahneOlcek() {
  return olcek(k, a, W, Hh, 0.6);
}

function cizim() {
  if (!W || !k) return;
  const o = sahneOlcek();
  const simdi = performance.now();
  const dizi = [...taslar.values()].map((t) => {
    const g = Math.max(0, 1 - (simdi - t.dogdu) / 260);
    return { ...t, dusus: t.dusus * g * g };
  });
  const yuvalar = [];
  if (durum === 'kurulum') for (let i = 0; i < a.tas; i++) if (!taslar.has(i)) yuvalar.push(i);
  const goster = $('#itki-goster').checked && !yikildi && durum !== 'sokuluyor';
  ciz(ctx, {
    o,
    w: W,
    h: Hh,
    k,
    a,
    ayaklar,
    kalip: durum === 'serbest' ? [] : kalip,
    taslar: dizi,
    yuvalar,
    yuk,
    yukOnizleme: !yuk && yukOnizle ? yukGovdesi() : null,
    itki,
    itkiGoster: goster && (itki.tam || durum === 'kurulum'),
    odak,
  });
}

let uyuyor = true;
let son = 0;
let birikim = 0;
let sakin = 0;
function uyandir() {
  sakin = 0;
  if (!uyuyor) return;
  uyuyor = false;
  son = performance.now();
  requestAnimationFrame(dongu);
}

function ilerle(dt) {
  adim(D, dt);
  if (durum === 'sokuluyor' && D.zaman - sokmeZamani > 1.4) {
    D.govdeler = D.govdeler.filter((b) => !kalip.includes(b));
    durum = 'serbest';
    denetimleriYaz();
  }
  if (ilkKonum && !yikildi) {
    for (const [i, t] of taslar) {
      const [x0, y0] = ilkKonum.get(i);
      if (Math.hypot(t.govde.x - x0, t.govde.y - y0) > YIKIM_ESIGI) {
        yikildi = true;
        denetimleriYaz();
        break;
      }
    }
  }
}

function dongu(t) {
  const dt = Math.min(0.05, (t - son) / 1000);
  son = t;
  birikim += dt;
  while (birikim >= ADIM) {
    ilerle(ADIM);
    birikim -= ADIM;
  }
  cizim();
  const hiz = enBuyukHiz(D);
  const dusenVar = [...taslar.values()].some((x) => performance.now() - x.dogdu < 300);
  sakin = hiz < 0.003 && durum !== 'sokuluyor' && !dusenVar ? sakin + dt : 0;
  if (sakin > 0.8 || document.hidden) {
    uyuyor = true;
    if (!document.hidden) denetimleriYaz();
    return;
  }
  requestAnimationFrame(dongu);
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) uyandir();
});

// ---------------------------------------------------------------- etkileşim

function noktaIcinde([px, py], p) {
  let ic = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i];
    const [xj, yj] = p[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) ic = !ic;
  }
  return ic;
}

function yuvaBul(e) {
  if (durum !== 'kurulum') return null;
  const r = tuval.getBoundingClientRect();
  const q = sahneOlcek().ters(e.clientX - r.left, e.clientY - r.top);
  for (let i = 0; i < a.tas; i++) if (!taslar.has(i) && noktaIcinde(q, k.taslar[i])) return i;
  return null;
}

tuval.addEventListener('click', (e) => {
  const i = yuvaBul(e);
  if (i === null) return;
  tasKoy(i);
  duyur(i === kilitNo() ? 'Kilit taşı yerine kondu.' : `${taslar.size}. taş konuldu.`);
});
tuval.addEventListener('pointermove', (e) => {
  const i = yuvaBul(e);
  if (i !== odak) {
    odak = i;
    tuval.style.cursor = i === null ? 'default' : 'pointer';
    if (uyuyor) cizim();
  }
});

$('#sirali').addEventListener('click', siradakiTas);
$('#hepsi').addEventListener('click', hepsiniDiz);
$('#kilit').addEventListener('click', kilitKoy);
$('#sok').addEventListener('click', kalibiSok);
$('#yeniden').addEventListener('click', () => {
  yeniKur();
  duyur('Yeniden kuruldu.');
});
$('#yuk-koy').addEventListener('click', yukKoy);
$('#yuk-kaldir').addEventListener('click', () => yukKaldir());
$('#itki-goster').addEventListener('change', () => cizim());

for (const r of document.querySelectorAll('input[name="bicim"]')) {
  r.addEventListener('change', () => {
    a.bicim = r.value;
    yeniKur();
    duyur(`${BICIMLER[a.bicim].ad}: ${BICIMLER[a.bicim].aciklama}`);
  });
}
for (const [id, alan] of [['kalinlik', 'kalinlik'], ['tas', 'tas']]) {
  $(`#${id}`).addEventListener('input', (e) => {
    a[alan] = Number(e.target.value);
    yeniKur();
  });
}
for (const id of ['yer', 'yuk']) {
  $(`#${id}`).addEventListener('input', (e) => {
    if (id === 'yer') yukAyar.yer = Number(e.target.value);
    else yukAyar.oran = Number(e.target.value) / 100;
    if (!yuk) yukOnizle = true;
    hesapla();
    denetimleriYaz();
    cizim();
  });
  $(`#${id}`).addEventListener('change', () => {
    if (yuk) yukKoy(); // konmuş yük yeni yerine / ağırlığına taşınır
  });
}

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, select, textarea')) return;
  const f = { t: siradakiTas, k: kilitKoy, s: kalibiSok, r: () => $('#yeniden').click(), y: yukKoy }[e.key.toLowerCase()];
  if (f) {
    e.preventDefault();
    f();
  }
});

// Otomatik denemeler için kanca
globalThis.kemer = {
  get a() {
    return a;
  },
  get itki() {
    return itki;
  },
  durum: () => ({ durum, taslar: taslar.size, yikildi, yuk: !!yuk, uyuyor }),
  tasKoy,
  hepsiniDiz,
  kilitKoy,
  kalibiSok,
  yukKoy: (yer, oran) => {
    yukAyar.yer = yer;
    yukAyar.oran = oran;
    yukKoy();
  },
  ayarla(o) {
    Object.assign(a, o);
    yeniKur();
  },
  ileri(saniye) {
    for (let i = 0; i < Math.round(saniye / ADIM); i++) ilerle(ADIM);
    for (const t of taslar.values()) t.dogdu = 0;
    cizim();
    denetimleriYaz();
    return this.durum();
  },
};

yukAyar.oran = 1;
$('#yuk').value = '100';
boyutla();
yeniKur();
