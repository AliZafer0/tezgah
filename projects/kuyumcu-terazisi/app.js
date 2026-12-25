// Kuyumcu Terazisi: en az tartıyla sahte altını bul.
// cozucu.js olasılıkları ve kurnaz teraziyi, terazi.js kirişin fiziğini tutar; burası çizer ve oyunu yürütür.

import { SEVIYELER, GRAM, FARK, olasiliklar, kurnazTart, durustTart, oneri, enAzTarti } from './cozucu.js';
import { yeniTerazi, adim, P } from './terazi.js';

const $ = (s) => document.querySelector(s);
const sahne = $('#sahne');
const ctx = sahne.getContext('2d');
const durumEl = $('#durum');
const azHareket = matchMedia('(prefers-reduced-motion: reduce)');

const ISARETLER = ['', 'g', 'a', 'h', 'b'];
const ISARET_SIMGE = { '': '', g: '✓', a: '↑', h: '↓', b: '↕' };
const ISARET_AD = { '': 'işaretsiz', g: 'gerçek', a: 'ağır olabilir', h: 'hafif olabilir', b: 'ağır ya da hafif olabilir' };
const YER_AD = { sol: 'sol kefede', sag: 'sağ kefede', masa: 'masada' };
const SONUC_AD = { sol: 'Sol kefe ağır bastı.', sag: 'Sağ kefe ağır bastı.', denge: 'Kefeler dengede.' };

let oyun;
const s = yeniTerazi();

// ---------- oyun durumu ----------

function yeniOyun() {
  const sv = SEVIYELER[+$('#seviye').value];
  const adet = sv.adet;
  const liste = olasiliklar(adet, sv.yon);
  oyun = {
    sv,
    adet,
    toplam: adet + (sv.muhur ? 1 : 0),
    kip: $('#kip').value,
    liste,
    ilk: liste.length,
    sahte: liste[Math.floor(Math.random() * liste.length)], // yalnız dürüst kipte kullanılır
    yer: new Array(adet + (sv.muhur ? 1 : 0)).fill('masa'),
    isaret: new Array(adet + (sv.muhur ? 1 : 0)).fill(''),
    secili: new Set(),
    tarti: 0,
    defter: [],
    bekleyen: null,
    oneri: null,
    ipucu: 0,
    tahmin: false,
    secilen: null,
    bitti: false,
  };
  if (sv.muhur) oyun.isaret[adet] = 'g';
  s.kilit = true;
  s.mSol = s.mSag = 0;
  $('#seviye-not').textContent = sv.not;
  altinlariKur();
  defteriCiz();
  durum(`${sv.ad}: ${sv.not} Altınları kefelere koy ve tart.`);
  bilgi();
  canlandir();
}

const etiket = (i) => (i === oyun.adet ? 'M' : String(i + 1));
const ad = (i) => (i === oyun.adet ? 'mühürlü altın' : `${i + 1} numara`);
const kefe = (yer) => oyun.yer.flatMap((y, i) => (y === yer ? [i] : []));
const kalanTarti = () => oyun.sv.tarti - oyun.tarti;

function durum(metin) {
  durumEl.textContent = metin;
}

function bilgi() {
  const n = oyun.liste.length;
  const r = kalanTarti();
  const ic = oyun.bitti ? '' : n === 1
    ? 'Tek olasılık kaldı: sahte belli.'
    : `Kalan olasılık: ${n}. ${r} tartı en çok ${3 ** r} olasılığı ayırır${n > 3 ** r ? ': artık her durumda bulunamaz.' : '.'}`;
  $('#olasilik').textContent = `${oyun.tarti}/${oyun.sv.tarti} tartı. ${ic}`;
  $('#tart').disabled = oyun.bitti || r <= 0;
  $('#ipucu').disabled = oyun.bitti;
  $('#goster').disabled = oyun.bitti;
  $('#goster').setAttribute('aria-pressed', String(oyun.tahmin));
}

// ---------- altın düğmeleri ----------

const listeler = { sol: $('[data-liste="sol"]'), masa: $('[data-liste="masa"]'), sag: $('[data-liste="sag"]') };
let dugmeler = [];

function altinlariKur() {
  for (const l of Object.values(listeler)) l.replaceChildren();
  dugmeler = Array.from({ length: oyun.toplam }, (_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = i === oyun.adet ? 'altin muhurlu' : 'altin';
    b.dataset.i = String(i);
    b.tabIndex = i === 0 ? 0 : -1;
    b.innerHTML = `<span class="no">${etiket(i)}</span><span class="im" aria-hidden="true"></span>`;
    return b;
  });
  yerlestir();
}

function yerlestir() {
  const odak = document.activeElement;
  for (const yer of ['sol', 'masa', 'sag']) {
    const l = listeler[yer];
    const iceri = dugmeler.filter((_, i) => oyun.yer[i] === yer); // numara sırasıyla
    // yalnız içerik değiştiyse yeniden yerleştir: düğmeyi DOM'da taşımak odağı düşürür
    if (l.children.length !== iceri.length || iceri.some((b, k) => l.children[k] !== b)) l.replaceChildren(...iceri);
    $(`[data-sayi="${yer}"]`).textContent = iceri.length ? `· ${iceri.length}` : '';
  }
  if (odak?.classList?.contains('altin') && document.activeElement !== odak) odak.focus({ preventScroll: true });
  dugmeler.forEach((b, i) => {
    b.setAttribute('aria-pressed', String(oyun.secili.has(i)));
    b.querySelector('.im').textContent = ISARET_SIMGE[oyun.isaret[i]];
    b.classList.toggle('oneri', !!oyun.oneri && (oyun.oneri.sol.includes(i) || oyun.oneri.sag.includes(i)));
    b.classList.toggle('sahte', !!oyun.sonucSahte && oyun.sonucSahte.i === i);
    b.dataset.isaret = oyun.isaret[i];
    b.setAttribute('aria-label', `${i === oyun.adet ? 'Mühürlü gerçek altın' : `Altın ${i + 1}`}, ${YER_AD[oyun.yer[i]]}${oyun.isaret[i] ? `, ${ISARET_AD[oyun.isaret[i]]}` : ''}`);
  });
  kutleleriGuncelle();
}

function kutleleriGuncelle() {
  // kilitliyken gösterim için; tartı anında gerçek kütleler (sahteyle) yazılır
  if (s.kilit) {
    s.mSol = (kefe('sol').length * GRAM) / 1000;
    s.mSag = (kefe('sag').length * GRAM) / 1000;
  }
}

/** Altınları bir yere taşır; kiriş açıksa önce kilitlenir. */
function tasi(idler, yer) {
  if (oyun.bitti || !idler.length) return;
  for (const i of idler) oyun.yer[i] = yer;
  if (!s.kilit) kilitle();
  oyun.secili.clear();
  oyun.oneri = null;
  yerlestir();
  canlandir();
}

function kilitle() {
  s.kilit = true;
  if (oyun.bekleyen) sonucuYaz(); // sallanırken müdahale: sonuç yine de deftere
}

function secimiDegistir(i) {
  if (oyun.secili.has(i)) oyun.secili.delete(i);
  else oyun.secili.add(i);
  yerlestir();
}

function isaretDegistir(idler) {
  for (const i of idler) {
    if (i === oyun.adet && oyun.sv.muhur) continue;
    oyun.isaret[i] = ISARETLER[(ISARETLER.indexOf(oyun.isaret[i]) + 1) % ISARETLER.length];
  }
  yerlestir();
}

const hedefIdler = () => (oyun.secili.size ? [...oyun.secili] : document.activeElement?.classList.contains('altin') ? [+document.activeElement.dataset.i] : []);

// tıklama, sürükleme
let surukle = null;
document.querySelector('.tezgah').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.altin');
  if (!b || e.button !== 0) return;
  surukle = { b, i: +b.dataset.i, x: e.clientX, y: e.clientY, hayalet: null, id: e.pointerId };
});
addEventListener('pointermove', (e) => {
  if (!surukle || e.pointerId !== surukle.id) return;
  if (!surukle.hayalet && Math.hypot(e.clientX - surukle.x, e.clientY - surukle.y) < 7) return;
  if (!surukle.hayalet) {
    if (oyun.bitti) return;
    const idler = oyun.secili.has(surukle.i) ? [...oyun.secili] : [surukle.i];
    surukle.idler = idler;
    const h = document.createElement('div');
    h.className = 'hayalet';
    h.textContent = idler.map(etiket).join(' ');
    document.body.append(h);
    surukle.hayalet = h;
  }
  surukle.hayalet.style.translate = `${e.clientX + 8}px ${e.clientY + 8}px`;
  const hedef = birakmaYeri(e.clientX, e.clientY);
  for (const el of document.querySelectorAll('.bolge')) el.classList.toggle('uzerinde', el.dataset.yer === hedef);
  sahneVurgu = hedef;
  ciz();
});
addEventListener('pointerup', (e) => {
  if (!surukle || e.pointerId !== surukle.id) return;
  const { hayalet, i, idler } = surukle;
  surukle = null;
  for (const el of document.querySelectorAll('.bolge')) el.classList.remove('uzerinde');
  sahneVurgu = null;
  if (hayalet) {
    hayalet.remove();
    const hedef = birakmaYeri(e.clientX, e.clientY);
    if (hedef) tasi(idler, hedef);
    else ciz();
    return;
  }
  altinaDokun(i);
});
addEventListener('pointercancel', () => {
  surukle?.hayalet?.remove();
  surukle = null;
});

/** Bırakılan yer: tezgâhtaki bölgeler ya da sahnede kefelerin üstü. */
function birakmaYeri(x, y) {
  const el = document.elementFromPoint(x, y);
  const bolge = el?.closest('.bolge');
  if (bolge) return bolge.dataset.yer;
  if (el === sahne) {
    const r = sahne.getBoundingClientRect();
    const u = (x - r.left) / r.width;
    return u < 0.4 ? 'sol' : u > 0.6 ? 'sag' : 'masa';
  }
  return null;
}

function altinaDokun(i) {
  if (oyun.tahmin) {
    tahminEt(i);
    return;
  }
  if (oyun.bitti) return;
  secimiDegistir(i);
}

document.querySelector('.tezgah').addEventListener('contextmenu', (e) => {
  const b = e.target.closest('.altin');
  if (!b) return;
  e.preventDefault();
  isaretDegistir([+b.dataset.i]);
});

// klavye: oklarla gezinme, boşlukla seçim
document.querySelector('.tezgah').addEventListener('keydown', (e) => {
  const b = e.target.closest('.altin');
  if (!b || e.ctrlKey || e.metaKey || e.altKey) return;
  const sira = [...document.querySelectorAll('.tezgah .altin')];
  const k = sira.indexOf(b);
  const git = (j) => {
    const h = sira[Math.max(0, Math.min(sira.length - 1, j))];
    for (const x of sira) x.tabIndex = -1;
    h.tabIndex = 0;
    h.focus();
  };
  const sutun = Math.max(1, Math.round(b.parentElement.clientWidth / (b.offsetWidth + 6)));
  switch (e.key) {
    case 'ArrowRight': git(k + 1); break;
    case 'ArrowLeft': git(k - 1); break;
    case 'ArrowDown': git(k + sutun); break;
    case 'ArrowUp': git(k - sutun); break;
    case 'Home': git(0); break;
    case 'End': git(sira.length - 1); break;
    case ' ':
    case 'Enter':
      altinaDokun(+b.dataset.i);
      break;
    default: return;
  }
  e.preventDefault();
});

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('select')) return;
  const t = e.key.toLowerCase();
  const odak = document.activeElement;
  const yer = { a: 'sol', s: 'masa', d: 'sag' }[t];
  if (yer) {
    tasi(hedefIdler(), yer);
  } else if (t === 't' || (e.key === 'Enter' && !odak?.closest('button, select'))) tart();
  else if (t === 'm') isaretDegistir(hedefIdler());
  else if (e.key === 'Escape' && oyun.tahmin) tahminKapat();
  else return;
  e.preventDefault();
});

for (const b of document.querySelectorAll('[data-tasi]')) b.addEventListener('click', () => tasi(hedefIdler(), b.dataset.tasi));
$('#isaret').addEventListener('click', () => isaretDegistir(hedefIdler()));

// ---------- tartı ----------

$('#tart').addEventListener('click', () => tart());

function tart() {
  if (oyun.bitti) return;
  if (oyun.tahmin) tahminKapat();
  const sol = kefe('sol');
  const sag = kefe('sag');
  if (!sol.length && !sag.length) return durum('Önce kefelere altın koy.');
  if (kalanTarti() <= 0) return durum('Tartı hakkın bitti. Sahteyi göster.');
  if (!s.kilit) return durum('Terazi zaten açık. Altınları değiştirince kendiliğinden kilitlenir.');
  const r = oyun.kip === 'kurnaz' ? kurnazTart(oyun.liste, sol, sag) : durustTart(oyun.liste, sol, sag, oyun.sahte);
  // fizikte kullanılacak sahte: dürüst kipte gerçek sahte, kurnaz kipte sonuçla tutarlı bir olasılık
  const temsil = oyun.kip === 'kurnaz' ? r.kalan[Math.floor(Math.random() * r.kalan.length)] : oyun.sahte;
  const gram = (yer) => kefe(yer).reduce((t, i) => t + GRAM + (temsil && temsil.i === i ? temsil.yon * FARK : 0), 0);
  s.mSol = gram('sol') / 1000;
  s.mSag = gram('sag') / 1000;
  s.kilit = false;
  s.dingin = 0;
  oyun.tarti++;
  oyun.liste = r.kalan;
  oyun.oneri = null;
  oyun.bekleyen = { sol, sag, sonuc: r.sonuc, kalan: r.kalan.length };
  oyun.defter.push(oyun.bekleyen);
  defteriCiz();
  yerlestir();
  bilgi();
  durum('Kilit açıldı, kiriş bıçak üstünde sallanıyor…');
  if (azHareket.matches) sonucuYaz();
  canlandir();
}

function sonucuYaz() {
  const b = oyun.bekleyen;
  if (!b) return;
  b.okundu = true;
  oyun.bekleyen = null;
  defteriCiz();
  const n = oyun.liste.length;
  const esitDegil = b.sol.length !== b.sag.length ? ' Kefelerdeki altın sayısı eşit değildi; bu tartı bir şey söylemedi.' : '';
  durum(`${oyun.tarti}. tartı: ${SONUC_AD[b.sonuc]}${esitDegil} ${n === 1 ? 'Artık tek olasılık var.' : `${n} olasılık kaldı.`}${kalanTarti() === 0 ? ' Tartı hakkın bitti: sahteyi göster.' : ''}`);
}

function defteriCiz() {
  const ol = $('#defter');
  ol.replaceChildren(...oyun.defter.map((d) => {
    const li = document.createElement('li');
    const yaz = (l) => (l.length ? l.map(etiket).join(' ') : '—');
    li.innerHTML = `<span class="kefeler"></span><span class="sonuc"></span>`;
    li.querySelector('.kefeler').textContent = `${yaz(d.sol)}  ⚖  ${yaz(d.sag)}`;
    li.querySelector('.sonuc').textContent = d.okundu ? `${{ sol: 'sol ağır', sag: 'sağ ağır', denge: 'denge' }[d.sonuc]} · ${d.kalan} olasılık` : '…';
    return li;
  }));
  if (!oyun.defter.length) {
    const li = document.createElement('li');
    li.className = 'bos';
    li.textContent = 'Henüz tartılmadı.';
    ol.append(li);
  }
}

// ---------- ipucu ----------

$('#ipucu').addEventListener('click', () => {
  if (oyun.bitti) return;
  if (oyun.oneri) {
    // ikinci basış öneriyi uygular
    const o = oyun.oneri;
    for (let i = 0; i < oyun.toplam; i++) oyun.yer[i] = o.sol.includes(i) ? 'sol' : o.sag.includes(i) ? 'sag' : 'masa';
    oyun.oneri = null;
    if (!s.kilit) kilitle();
    yerlestir();
    canlandir();
    durum('Öneri kefelere kondu. Tart.');
    return;
  }
  const o = oneri(oyun.liste, oyun.adet, oyun.sv.muhur, kalanTarti());
  oyun.ipucu++;
  if (o === null) {
    durum(`Bu noktadan sonra sahte her durumda bulunamaz: ${oyun.liste.length} olasılık ${kalanTarti()} tartıya sığmıyor. Yeni oyunla bir daha dene.`);
    return;
  }
  if (!o.sol.length) {
    durum('Sahte belli. Sahteyi göster.');
    return;
  }
  oyun.oneri = o;
  yerlestir();
  durum(`Öneri: sola ${o.sol.map(etiket).join(' ')}, sağa ${o.sag.map(etiket).join(' ')}. Her sonuçta kalan tartılar yeter. Kefelere koymak için İpucu'ya bir daha bas.`);
});

// ---------- tahmin ----------

$('#goster').addEventListener('click', () => {
  if (oyun.bitti) return;
  if (oyun.tahmin) return tahminKapat();
  oyun.tahmin = true;
  document.body.classList.add('tahmin');
  bilgi();
  durum('Sahte olduğunu düşündüğün altına dokun. (Esc: vazgeç)');
});

function tahminKapat() {
  oyun.tahmin = false;
  document.body.classList.remove('tahmin');
  $('#yon-sec').hidden = true;
  bilgi();
}

function tahminEt(i) {
  if (i === oyun.adet && oyun.sv.muhur) return durum('Mühürlü altın damgalı, gerçektir. Başka bir altın seç.');
  if (oyun.sv.yon !== 0) return sonuclandir({ i, yon: oyun.sv.yon });
  oyun.secilen = i;
  $('#yon-soru').textContent = `${ad(i)} ağır mı, hafif mi?`;
  $('#yon-sec').hidden = false;
  $('#yon-sec [data-yon="1"]').focus();
}

for (const b of document.querySelectorAll('#yon-sec button')) {
  b.addEventListener('click', () => {
    const yon = +b.dataset.yon;
    if (!yon) return tahminKapat();
    sonuclandir({ i: oyun.secilen, yon });
  });
}

function sonuclandir(t) {
  tahminKapat();
  if (oyun.bekleyen) sonucuYaz();
  const ayni = (o) => o.i === t.i && o.yon === t.yon;
  let gercek;
  if (oyun.kip === 'durust') gercek = oyun.sahte;
  else {
    // kurnaz terazi son anda tahmine uymayan bir olasılık seçer (varsa)
    const baska = oyun.liste.filter((o) => !ayni(o));
    gercek = baska.length ? baska[Math.floor(Math.random() * baska.length)] : oyun.liste[0];
  }
  oyun.bitti = true;
  oyun.sonucSahte = gercek;
  const yonAd = (o) => (o.yon > 0 ? 'ağır' : 'hafif');
  const enAz = enAzTarti(oyun.ilk);
  const kalanlar = oyun.liste.map((o) => `${etiket(o.i)}${o.yon > 0 ? '↑' : '↓'}`).join(' ');
  if (ayni(gercek)) {
    const yardim = oyun.ipucu ? ` (${oyun.ipucu} ipucuyla)` : '';
    durum(`Buldun: ${ad(gercek.i)} ${yonAd(gercek)}. ${oyun.tarti} tartıda${yardim}; bilgi sınırı ${enAz} tartı. ${oyun.tarti <= oyun.sv.tarti ? 'Usta işi.' : ''}`);
  } else {
    const liste = oyun.liste.length <= 12 ? ` (${kalanlar})` : '';
    const neden = oyun.kip === 'kurnaz' && oyun.liste.length > 1
      ? ` Bu tartılardan sonra ${oyun.liste.length} olasılık kalmıştı${liste}; terazi senin seçmediğini seçti.`
      : '';
    durum(`Olmadı: sahte ${ad(gercek.i)}, ${yonAd(gercek)}.${neden} Yeni oyun?`);
  }
  yerlestir();
  bilgi();
  canlandir();
}

// ---------- seviye ve kip ----------

const seviyeSec = $('#seviye');
SEVIYELER.forEach((sv, k) => seviyeSec.add(new Option(`${sv.ad}: ${sv.adet} altın, ${sv.tarti} tartı`, String(k))));
seviyeSec.value = '1';
seviyeSec.addEventListener('change', yeniOyun);
$('#kip').addEventListener('change', yeniOyun);
$('#yeni').addEventListener('click', yeniOyun);

// ---------- çizim ----------

let sahneVurgu = null;
let kilitK = 1; // askının yüksekliği (1: kiriş kilitli)
let W = 0;
let H = 0;

function boyutla() {
  const r = sahne.getBoundingClientRect();
  const dpr = Math.min(2, devicePixelRatio || 1);
  W = r.width;
  H = r.height;
  sahne.width = Math.round(W * dpr);
  sahne.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ciz();
}
new ResizeObserver(boyutla).observe(sahne);

function pirinc(x0, y0, x1, y1, a = 1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, `rgba(122, 84, 34, ${a})`);
  g.addColorStop(0.35, `rgba(236, 196, 120, ${a})`);
  g.addColorStop(0.55, `rgba(255, 232, 170, ${a})`);
  g.addColorStop(1, `rgba(140, 96, 40, ${a})`);
  return g;
}

function ciz() {
  if (!W || !oyun) return;
  ctx.clearRect(0, 0, W, H);
  // ışık ve tezgâh
  const isik = ctx.createRadialGradient(W / 2, H * 0.3, 10, W / 2, H * 0.35, Math.max(W, H) * 0.7);
  isik.addColorStop(0, '#3a2a1c');
  isik.addColorStop(1, '#120d0a');
  ctx.fillStyle = isik;
  ctx.fillRect(0, 0, W, H);
  const masaY = H * 0.86;
  const masa = ctx.createLinearGradient(0, masaY, 0, H);
  masa.addColorStop(0, '#4a2c19');
  masa.addColorStop(1, '#2a180d');
  ctx.fillStyle = masa;
  ctx.fillRect(0, masaY, W, H - masaY);
  ctx.fillStyle = 'rgba(255, 220, 170, 0.08)';
  ctx.fillRect(0, masaY, W, 2);

  const cx = W / 2;
  const olcek = Math.min(W / 2.9, (H * 0.86) / 2.05);
  const Lpx = olcek * 0.92;
  const py = masaY - olcek * 1.55;
  const ipPx = olcek * 0.95;
  const th = s.t;

  // gövde: taban, sütun
  ctx.fillStyle = pirinc(cx - olcek * 0.42, 0, cx + olcek * 0.42, 0);
  ctx.beginPath();
  ctx.ellipse(cx, masaY - 6, olcek * 0.42, olcek * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - olcek * 0.3, masaY - olcek * 0.12, olcek * 0.6, olcek * 0.1);
  ctx.fillStyle = pirinc(cx - 9, 0, cx + 9, 0);
  ctx.fillRect(cx - 7, py, 14, masaY - olcek * 0.12 - py);

  // ölçek yayı ve ibre
  const ibre = olcek * 0.72;
  ctx.save();
  ctx.translate(cx, py);
  ctx.strokeStyle = 'rgba(255, 230, 180, 0.55)';
  ctx.fillStyle = 'rgba(255, 230, 180, 0.7)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, ibre * 0.96, Math.PI / 2 - P.dur, Math.PI / 2 + P.dur);
  ctx.stroke();
  for (let k = -10; k <= 10; k++) {
    const a = Math.PI / 2 + (k / 10) * P.dur;
    const uz = k % 5 === 0 ? 9 : 5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * ibre * 0.96, Math.sin(a) * ibre * 0.96);
    ctx.lineTo(Math.cos(a) * (ibre * 0.96 - uz), Math.sin(a) * (ibre * 0.96 - uz));
    ctx.stroke();
  }
  ctx.rotate(-th);
  ctx.strokeStyle = '#2b1a0c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, ibre);
  ctx.stroke();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(-3, ibre - 10);
  ctx.lineTo(3, ibre - 10);
  ctx.lineTo(0, ibre + 2);
  ctx.fill();
  ctx.restore();

  // askı (kilit): kirişin uçlarının altında yükselen çatal
  kilitK += ((s.kilit ? 1 : 0) - kilitK) * 0.2;
  const askiY = py + 10 + (1 - kilitK) * 16;
  ctx.strokeStyle = pirinc(cx - Lpx * 0.7, 0, cx + Lpx * 0.7, 0);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - Lpx * 0.62, askiY);
  ctx.lineTo(cx + Lpx * 0.62, askiY);
  ctx.moveTo(cx - Lpx * 0.62, askiY);
  ctx.lineTo(cx - Lpx * 0.62, askiY - 8);
  ctx.moveTo(cx + Lpx * 0.62, askiY);
  ctx.lineTo(cx + Lpx * 0.62, askiY - 8);
  ctx.stroke();

  // kiriş
  ctx.save();
  ctx.translate(cx, py);
  ctx.rotate(-th);
  ctx.fillStyle = pirinc(0, -8, 0, 8);
  ctx.beginPath();
  ctx.moveTo(-Lpx - 6, -2);
  ctx.quadraticCurveTo(0, -12, Lpx + 6, -2);
  ctx.lineTo(Lpx + 6, 3);
  ctx.quadraticCurveTo(0, 7, -Lpx - 6, 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b1a0c';
  ctx.beginPath();
  ctx.moveTo(-5, 4);
  ctx.lineTo(5, 4);
  ctx.lineTo(0, -4);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = pirinc(cx - 6, py - 6, cx + 6, py + 6);
  ctx.beginPath();
  ctx.arc(cx, py, 6, 0, Math.PI * 2);
  ctx.fill();

  // kefeler
  const uclar = [
    ['sol', cx - Lpx * Math.cos(th), py + Lpx * Math.sin(th), s.fs],
    ['sag', cx + Lpx * Math.cos(th), py - Lpx * Math.sin(th), s.fg],
  ];
  for (const [yer, ux, uy, fi] of uclar) kefeCiz(yer, ux, uy, fi, ipPx, olcek);
}

function kefeCiz(yer, ux, uy, fi, ipPx, olcek) {
  const kx = ux + Math.sin(fi) * ipPx;
  const ky = uy + Math.cos(fi) * ipPx;
  const r = olcek * 0.42;
  // zincirler
  ctx.strokeStyle = 'rgba(230, 190, 120, 0.75)';
  ctx.lineWidth = 1.2;
  for (const dx of [-r * 0.95, 0, r * 0.95]) {
    ctx.beginPath();
    ctx.moveTo(ux, uy);
    ctx.lineTo(kx + dx * Math.cos(fi), ky - dx * Math.sin(fi) - (dx === 0 ? r * 0.16 : 0));
    ctx.stroke();
  }
  ctx.fillStyle = pirinc(ux - 4, uy, ux + 4, uy);
  ctx.beginPath();
  ctx.arc(ux, uy, 4, 0, Math.PI * 2);
  ctx.fill();
  // kanca kefesi
  ctx.save();
  ctx.translate(kx, ky);
  ctx.rotate(-fi);
  if (sahneVurgu === yer) {
    ctx.fillStyle = 'rgba(255, 220, 140, 0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.25, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // çanak: iki simetrik eğri, üstünde ağız elipsi
  ctx.fillStyle = pirinc(-r, 0, r, 0);
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.quadraticCurveTo(-r * 0.62, r * 0.52, 0, r * 0.52);
  ctx.quadraticCurveTo(r * 0.62, r * 0.52, r, 0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(70, 45, 20, 0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 228, 170, 0.8)';
  ctx.stroke();
  // altın yığınları: en çok 8'lik sütunlar
  const idler = kefe(yer);
  const sutun = Math.ceil(idler.length / 8);
  const ar = Math.min(r * 0.26, (r * 1.5) / Math.max(1, sutun) / 2);
  idler.forEach((i, k) => {
    const c = Math.floor(k / 8);
    const yk = k % 8;
    const x = (c - (sutun - 1) / 2) * ar * 2.1;
    const y = -yk * ar * 0.28 - ar * 0.05;
    const g = ctx.createLinearGradient(x - ar, 0, x + ar, 0);
    const sahte = oyun.bitti && oyun.sonucSahte?.i === i;
    g.addColorStop(0, sahte ? '#7a6a5a' : '#8a5a14');
    g.addColorStop(0.45, sahte ? '#cfc2b0' : '#ffd770');
    g.addColorStop(1, sahte ? '#6d5f50' : '#a8701c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, ar, ar * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(80, 50, 10, 0.6)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    if (yk === Math.min(7, idler.length - 1 - c * 8)) {
      ctx.fillStyle = 'rgba(60, 35, 5, 0.8)';
      ctx.font = `600 ${Math.max(8, ar * 0.5)}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(etiket(i), x, y);
    }
  });
  ctx.restore();
}

// ---------- canlandırma ----------

let kare = 0;
let onceki = 0;
function canlandir() {
  if (kare) return;
  onceki = performance.now();
  kare = requestAnimationFrame(dongu);
}
function dongu(t) {
  const dt = Math.min(0.05, (t - onceki) / 1000);
  onceki = t;
  let durdu;
  if (azHareket.matches) {
    // hareketi azalt: kiriş doğrudan dengeye
    s.t = s.kilit ? 0 : Math.atan2((s.mSol - s.mSag) * P.L, P.M * P.d);
    s.t = Math.max(-P.dur, Math.min(P.dur, s.t));
    s.w = s.fs = s.fg = s.fsw = s.fgw = 0;
    kilitK = s.kilit ? 1 : 0;
    durdu = true;
  } else durdu = adim(s, dt);
  ciz();
  if (durdu && Math.abs(kilitK - (s.kilit ? 1 : 0)) < 0.01) {
    kare = 0;
    if (!s.kilit && oyun.bekleyen) sonucuYaz();
    return;
  }
  kare = requestAnimationFrame(dongu);
}

yeniOyun();
