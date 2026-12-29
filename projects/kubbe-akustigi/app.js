import { VARSAYILAN, MALZEME, izle, olcumler, sonumEgrisi, sabine, hacim, alanlar, yanit, iceCek } from './akustik.js';
import { kesitCiz, kesitOlcek, kesitIsinlari, ekogramCiz, rtCiz } from './cizim.js';
import { SESLER } from './sesler.js';

const $ = (s) => document.querySelector(s);
const sayi = (x, b = 1) => x.toLocaleString('tr-TR', { minimumFractionDigits: b, maximumFractionDigits: b });
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;

const HAZIR = {
  bos: { R: 15, H: 12, D: 15, duvar: 'tas', zemin: 'mermer', kisi: 0, pencere: 0.25, kaynak: [0, 1.6], dinleyici: [8, 1.2] },
  cemaat: { R: 15, H: 12, D: 15, duvar: 'tas', zemin: 'hali', kisi: 900, pencere: 0.25, kaynak: [0, 1.6], dinleyici: [8, 1.2] },
  kucuk: { R: 5, H: 4, D: 3, duvar: 'siva', zemin: 'hali', kisi: 20, pencere: 0.15, kaynak: [-2, 1.6], dinleyici: [2.5, 1.2] },
  kasnaksiz: { R: 12, H: 0, D: 12, duvar: 'tas', zemin: 'mermer', kisi: 0, pencere: 0, kaynak: [0, 1.6], dinleyici: [1.2, 1.2] },
};

const a = { ...VARSAYILAN, ...HAZIR.bos };
let eko = null;
let olc = null;
let hesapNo = 0;
let hesapSoz = null;
let irKirli = true;

// ---------------------------------------------------------------- tuval

const kesit = $('#kesit');
const kc = kesit.getContext('2d');
const ekoT = $('#ekogram');
const ec = ekoT.getContext('2d');
const rtT = $('#rt');
const rc = rtT.getContext('2d');
const boyut = new Map();
function boyutla(cv, ctx) {
  const r = cv.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.max(1, Math.round(r.width * dpr));
  cv.height = Math.max(1, Math.round(r.height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  boyut.set(cv, { w: r.width, h: r.height });
}
new ResizeObserver(() => {
  for (const [cv, ctx] of [[kesit, kc], [ekoT, ec], [rtT, rc]]) boyutla(cv, ctx);
  ciz();
  grafikCiz();
}).observe(document.body);

let secili = null;
let isinlar = null;
let isinZaman = 0;
function ciz() {
  if (!boyut.has(kesit)) return;
  kesitCiz(kc, a, { ...boyut.get(kesit), secili, isinlar, zaman: isinZaman });
  $('#o-kaynak').textContent = konumMetni(a.kaynak);
  $('#o-dinleyici').textContent = konumMetni(a.dinleyici);
}
const konumMetni = ([r, z]) => `${sayi(Math.abs(r))} m ${r < -0.05 ? 'solda' : r > 0.05 ? 'sağda' : 'ortada'}, ${sayi(z)} m yüksekte`;

let ekoPencere = 1;
function grafikCiz() {
  if (!boyut.has(ekoT)) return;
  const pencere = ekoPencere === 1 || !eko ? 1 : Math.max(1, Math.ceil(eko.tMax));
  ekogramCiz(ec, eko, olc, { ...boyut.get(ekoT), pencere });
  rtCiz(rc, sabine(a), olc, boyut.get(rtT));
}

// ---------------------------------------------------------------- hesap

let bekleme = null;
function yenidenHesapla(hemen = false) {
  clearTimeout(bekleme);
  irKirli = true;
  bekleme = setTimeout(hesapla, hemen ? 0 : 350);
}

async function hesapla() {
  const no = ++hesapNo;
  const ilerleme = $('#ilerleme');
  ilerleme.hidden = false;
  const cubuk = ilerleme.querySelector('i');
  const sonuc = await izle(
    { ...a },
    {
      parca: async (p) => {
        cubuk.style.setProperty('--p', `${Math.round(p * 100)}%`);
        await new Promise((r) => setTimeout(r, 0));
      },
      iptal: () => no !== hesapNo,
    },
  );
  if (!sonuc || no !== hesapNo) return;
  ilerleme.hidden = true;
  eko = sonuc;
  olc = olcumler(eko);
  // çizim için 500 Hz ve 1 kHz sönüm eğrilerinin ortalaması
  const e2 = sonumEgrisi(eko, 2);
  const e3 = sonumEgrisi(eko, 3);
  olc.edc = e2.map((v, i) => (v + e3[i]) / 2);
  irKirli = true;
  olcumYaz();
  grafikCiz();
  if (ctx) irHazirla();
}

function olcumYaz() {
  const ort = (k) => {
    const v = [olc.bant[2][k], olc.bant[3][k]].filter((x) => x != null);
    return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null;
  };
  const sab = sabine(a);
  const rt = ort('t30') ?? ort('t20');
  const sabOrt = (sab[2] + sab[3]) / 2;
  $('#m-rt').textContent = rt != null ? `${sayi(rt)} s` : `${sayi(sabOrt)} s`;
  $('#m-rt-not').textContent = `500–1000 Hz · Sabine ${sayi(sabOrt)} s`;
  const edt = ort('edt');
  $('#m-edt').textContent = edt != null ? `${sayi(edt)} s` : '–';
  const c50 = $('#m-c50');
  c50.textContent = `${olc.c50 >= 0 ? '+' : ''}${sayi(olc.c50)} dB`;
  c50.className = olc.c50 >= 0 ? 'iyi' : olc.c50 < -3 ? 'kotu' : '';
  $('#m-c50-not').textContent = olc.c50 >= 2 ? 'söz çok net' : olc.c50 >= 0 ? 'söz anlaşılır' : olc.c50 >= -3 ? 'dikkatle anlaşılır' : 'heceler birbirine karışır';
  $('#m-c80').textContent = `${olc.c80 >= 0 ? '+' : ''}${sayi(olc.c80)} dB`;
  $('#m-c80-not').textContent = olc.c80 >= 2 ? 'ayrıntılı, kuru' : olc.c80 >= -2 ? 'dengeli' : 'notalar birbirine akar';
  $('#m-d50').textContent = `%${Math.round(olc.d50 * 100)}`;
  const S = alanlar(a);
  $('#m-hacim').textContent = `${Math.round(hacim(a)).toLocaleString('tr-TR')} m³`;
  $('#m-alan').textContent = `yüzey ${Math.round(S.zemin + S.kasnak + S.kubbe).toLocaleString('tr-TR')} m²`;
  const y = olc.yankilar;
  $('#m-yanki').textContent = y.length ? y.map((e) => `${Math.round(e.t * 1000)} ms`).join(' · ') : 'Belirgin yankı yok';
  $('#m-yanki').className = y.length ? 'kotu' : 'iyi';
  $('#m-yanki-not').textContent = y.length
    ? `Doğrudan sesten sonra gelen, çevresinden ${Math.round(Math.max(...y.map((e) => e.fazla)))} dB güçlü varış. Eğri yüzeyler sesi bir noktaya toplar: kaynak eksene yaklaştıkça artar.`
    : 'Yansımalar dağınık geliyor; sönüm düzgün.';
  duyur(`Yankı süresi ${$('#m-rt').textContent}, söz netliği ${c50.textContent}. ${y.length ? `Yankı: ${$('#m-yanki').textContent}.` : 'Belirgin yankı yok.'}`);
}

let sonDuyuru = '';
function duyur(m) {
  if (m === sonDuyuru) return;
  sonDuyuru = m;
  $('#durum').textContent = m;
}

// ---------------------------------------------------------------- ses

let ctx = null;
let konv = null;
let kuru = null;
let islak = null;
let irSoz = null;
let uyku = null;
const tampon = new Map();

function motor() {
  if (ctx) return ctx;
  ctx = new AudioContext({ latencyHint: 'interactive' });
  const cikis = ctx.createGain();
  cikis.gain.value = 0.8;
  const sinir = ctx.createDynamicsCompressor();
  sinir.threshold.value = -6;
  sinir.ratio.value = 12;
  cikis.connect(sinir).connect(ctx.destination);
  konv = ctx.createConvolver();
  konv.normalize = false;
  islak = ctx.createGain();
  kuru = ctx.createGain();
  konv.connect(islak).connect(cikis);
  kuru.connect(cikis);
  return ctx;
}

async function irHazirla() {
  if (!eko || !ctx) return;
  if (!irKirli && irSoz) return irSoz;
  irKirli = false;
  const e = eko;
  irSoz = (async () => {
    const fs = ctx.sampleRate;
    const L = yanit(e, fs, 0);
    await new Promise((r) => setTimeout(r, 0));
    const R = yanit(e, fs, 1);
    if (e !== eko) return;
    const b = ctx.createBuffer(2, L.length, fs);
    b.copyToChannel(L, 0);
    b.copyToChannel(R, 1);
    konv.buffer = b;
  })();
  return irSoz;
}

function sesTamponu(ad) {
  const fs = ctx.sampleRate;
  if (!tampon.has(ad)) {
    const x = SESLER[ad].yap(fs);
    const b = ctx.createBuffer(1, x.length, fs);
    b.copyToChannel(x, 0);
    tampon.set(ad, b);
  }
  return tampon.get(ad);
}

const odada = () => document.querySelector('input[name="dinle"]:checked').value === 'oda';

async function cal(buffer, ad, dugme = null) {
  motor();
  await ctx.resume();
  if (odada()) await irHazirla();
  const k = ctx.createBufferSource();
  k.buffer = buffer;
  k.connect(odada() ? konv : kuru);
  k.start();
  if (dugme) {
    dugme.classList.add('caliyor');
    k.onended = () => dugme.classList.remove('caliyor');
  }
  // ses ve yankısı bitince ses motoru uyusun: konvolüsyon boşta işlemci yemesin
  clearTimeout(uyku);
  const kuyruk = odada() && konv.buffer ? konv.buffer.duration : 0;
  uyku = setTimeout(() => {
    if (!mik) ctx.suspend();
  }, (buffer.duration + kuyruk + 0.5) * 1000);
  duyur(`${ad}${odada() ? ' kubbenin altında' : ', kuru'}.`);
}

for (const b of document.querySelectorAll('[data-ses]')) {
  b.addEventListener('click', () => {
    motor();
    cal(sesTamponu(b.dataset.ses), SESLER[b.dataset.ses].ad, b);
  });
}

$('#dosya').addEventListener('change', async (e) => {
  const f = e.target.files?.[0];
  e.target.value = '';
  if (!f) return;
  if (f.size > 20 * 1024 * 1024) return duyur('Dosya çok büyük (en çok 20 MB).');
  motor();
  try {
    let b = await ctx.decodeAudioData(await f.arrayBuffer());
    if (b.duration > 30) {
      // ilk 30 saniye
      const k = ctx.createBuffer(b.numberOfChannels, Math.round(30 * b.sampleRate), b.sampleRate);
      for (let c = 0; c < b.numberOfChannels; c++) k.copyToChannel(b.getChannelData(c).subarray(0, k.length), c);
      b = k;
    }
    cal(b, 'Kendi sesin');
  } catch {
    duyur('Bu ses dosyası açılamadı.');
  }
});

let mik = null;
$('#mik').addEventListener('click', async () => {
  const b = $('#mik');
  if (mik) {
    mik.akis.getTracks().forEach((t) => t.stop());
    mik.kaynak.disconnect();
    mik = null;
    b.setAttribute('aria-pressed', 'false');
    duyur('Mikrofon kapandı.');
    ctx?.suspend();
    return;
  }
  motor();
  try {
    const akis = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    await ctx.resume();
    await irHazirla();
    const kaynak = ctx.createMediaStreamSource(akis);
    kaynak.connect(konv);
    mik = { akis, kaynak };
    b.setAttribute('aria-pressed', 'true');
    duyur('Mikrofon açık: konuş, kubbenin yankısını duy. Kulaklık takılı olsun.');
  } catch (e) {
    // Tezgâh projeleri güvenlik için opak kökenli (sandbox) açılır; Chrome bu kökende mikrofon vermez.
    b.disabled = true;
    b.textContent = 'Mikrofon kullanılamıyor';
    $('#mik-not').textContent = e?.name === 'SecurityError' || e?.name === 'NotAllowedError'
      ? 'Bu tarayıcı korumalı sayfada mikrofon vermiyor. Sesini kaydedip "Kendi sesin…" ile yükleyebilirsin.'
      : 'Mikrofon açılamadı. Sesini kaydedip "Kendi sesin…" ile yükleyebilirsin.';
    duyur($('#mik-not').textContent);
  }
});

// ---------------------------------------------------------------- denetimler

const kontrol = {
  cap: { al: () => 2 * a.R, yaz: (v) => (a.R = v / 2), metin: (v) => `${v} m` },
  kasnak: { al: () => a.H, yaz: (v) => (a.H = v), metin: (v) => `${sayi(v)} m` },
  basiklik: { al: () => a.D / a.R, yaz: (v) => (a.D = v * a.R), metin: (v) => `${sayi(v * a.R)} m` },
  pencere: { al: () => a.pencere, yaz: (v) => (a.pencere = v), metin: (v) => `%${Math.round(v * 100)}` },
  kisi: { al: () => a.kisi, yaz: (v) => (a.kisi = v), metin: (v) => (v ? `${v}` : 'yok') },
};
let basiklik = a.D / a.R;
function denetimleriYaz() {
  basiklik = a.D / a.R;
  for (const [id, k] of Object.entries(kontrol)) {
    const el = $(`#${id}`);
    el.value = String(k.al());
    $(`#o-${id}`).textContent = k.metin(Number(el.value));
  }
  $('#kisi').max = String(Math.max(20, Math.floor((Math.PI * a.R * a.R) / 0.6 / 20) * 20));
  $('#duvar').value = a.duvar;
  $('#zemin').value = a.zemin;
}
function konumlariDuzelt() {
  a.kaynak = iceCek(a, a.kaynak);
  a.dinleyici = iceCek(a, a.dinleyici);
}
for (const [id, k] of Object.entries(kontrol)) {
  $(`#${id}`).addEventListener('input', (e) => {
    const v = Number(e.target.value);
    k.yaz(v);
    if (id === 'basiklik') basiklik = v;
    if (id === 'cap') {
      a.D = basiklik * a.R;
      $('#o-basiklik').textContent = kontrol.basiklik.metin(basiklik);
      $('#kisi').max = String(Math.max(20, Math.floor((Math.PI * a.R * a.R) / 0.6 / 20) * 20));
      a.kisi = Math.min(a.kisi, Number($('#kisi').max));
    }
    $(`#o-${id}`).textContent = k.metin(v);
    konumlariDuzelt();
    isinlar = null;
    ciz();
    grafikCiz();
    yenidenHesapla();
  });
}
for (const id of ['duvar', 'zemin']) {
  $(`#${id}`).addEventListener('change', (e) => {
    a[id] = e.target.value;
    ciz();
    grafikCiz();
    yenidenHesapla();
  });
}
for (const b of document.querySelectorAll('[data-hazir]')) {
  b.addEventListener('click', () => {
    Object.assign(a, structuredClone(HAZIR[b.dataset.hazir]));
    denetimleriYaz();
    isinlar = null;
    ciz();
    grafikCiz();
    yenidenHesapla(true);
    duyur(`${b.textContent} yüklendi.`);
  });
}
for (const r of document.querySelectorAll('input[name="pencere"]')) {
  r.addEventListener('change', () => {
    ekoPencere = r.value === '1' ? 1 : 0;
    grafikCiz();
  });
}

// Sürükleme
let tasinan = null;
kesit.addEventListener('pointerdown', (e) => {
  const r = kesit.getBoundingClientRect();
  const { w, h } = boyut.get(kesit);
  const o = kesitOlcek(a, w, h);
  const px = e.clientX - r.left;
  const py = e.clientY - r.top;
  let en = null;
  let enD = 26;
  for (const ad of ['kaynak', 'dinleyici']) {
    const d = Math.hypot(o.x(a[ad][0]) - px, o.y(a[ad][1]) - py);
    if (d < enD) [en, enD] = [ad, d];
  }
  if (!en) return;
  tasinan = en;
  secili = en;
  kesit.setPointerCapture(e.pointerId);
  kesit.classList.add('tasiyor');
  ciz();
});
kesit.addEventListener('pointermove', (e) => {
  if (!tasinan) return;
  const r = kesit.getBoundingClientRect();
  const { w, h } = boyut.get(kesit);
  const o = kesitOlcek(a, w, h);
  a[tasinan] = iceCek(a, o.ters(e.clientX - r.left, e.clientY - r.top));
  isinlar = null;
  ciz();
});
function birak() {
  if (!tasinan) return;
  tasinan = null;
  kesit.classList.remove('tasiyor');
  yenidenHesapla();
}
kesit.addEventListener('pointerup', birak);
kesit.addEventListener('pointercancel', birak);

// Klavye: konum düğmesi seçiliyken oklar taşır
for (const ad of ['kaynak', 'dinleyici']) {
  const b = $(`#sec-${ad}`);
  b.addEventListener('click', () => {
    secili = secili === ad ? null : ad;
    $('#sec-kaynak').setAttribute('aria-pressed', String(secili === 'kaynak'));
    $('#sec-dinleyici').setAttribute('aria-pressed', String(secili === 'dinleyici'));
    ciz();
  });
  b.addEventListener('keydown', (e) => {
    const yon = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!yon) return;
    e.preventDefault();
    secili = ad;
    b.setAttribute('aria-pressed', 'true');
    const adim = e.shiftKey ? 2 : 0.5;
    a[ad] = iceCek(a, [a[ad][0] + yon[0] * adim, a[ad][1] + yon[1] * adim]);
    isinlar = null;
    ciz();
    yenidenHesapla();
  });
}

// Işın animasyonu: dalga cephesinin ilk 350 ms'i, 7 saniyede
let isinKare = 0;
$('#isinlar').addEventListener('click', () => {
  if (isinKare) {
    cancelAnimationFrame(isinKare);
    isinKare = 0;
    isinlar = null;
    $('#isinlar').textContent = 'Işınları göster';
    ciz();
    return;
  }
  isinlar = kesitIsinlari(a);
  if (azHareket) {
    isinZaman = 0.12;
    ciz();
    duyur('Işınlar 120. milisaniyede gösteriliyor.');
    return;
  }
  $('#isinlar').textContent = 'Işınları durdur';
  const bas = performance.now();
  const kare = (t) => {
    if (document.hidden) {
      isinKare = 0;
      $('#isinlar').textContent = 'Işınları göster';
      return;
    }
    isinZaman = Math.min(0.35, ((t - bas) / 7000) * 0.35);
    ciz();
    if (isinZaman < 0.35) isinKare = requestAnimationFrame(kare);
    else {
      isinKare = 0;
      $('#isinlar').textContent = 'Işınları göster';
    }
  };
  isinKare = requestAnimationFrame(kare);
});

document.addEventListener('keydown', (e) => {
  if (e.key !== ' ' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest('button, input, select, label')) return;
  e.preventDefault();
  motor();
  cal(sesTamponu('alkis'), SESLER.alkis.ad, document.querySelector('[data-ses="alkis"]'));
});

// Otomatik denemeler için kanca
globalThis.kubbe = {
  get a() {
    return a;
  },
  get olc() {
    return olc;
  },
  get eko() {
    return eko;
  },
  ayarla(o) {
    Object.assign(a, o);
    denetimleriYaz();
    konumlariDuzelt();
    ciz();
    grafikCiz();
  },
  async hesapla() {
    clearTimeout(bekleme);
    await hesapla();
    return olc;
  },
  async ir() {
    motor();
    await irHazirla();
    return konv.buffer;
  },
  malzemeler: Object.keys(MALZEME),
};

denetimleriYaz();
for (const [cv, c] of [[kesit, kc], [ekoT, ec], [rtT, rc]]) boyutla(cv, c);
ciz();
grafikCiz();
hesapSoz = hesapla();
void hesapSoz;
