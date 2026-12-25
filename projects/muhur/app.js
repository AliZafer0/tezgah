// Mühür · arayüz. Döngü yalnız mum sıcakken, damlarken ya da basılırken döner; her şey durunca kendini kapatır.
import * as M from './muhur.js';
import { RENKLER, CERCEVELER, DUZENLER, kagitCiz, mumCiz, muhurUstten, cubukCiz, desenMaske, yuzCiz } from './cizim.js';

const $ = (s) => document.querySelector(s);
const kagit = $('#kagit');
const g = kagit.getContext('2d');
const mumTuval = document.createElement('canvas');
mumTuval.width = mumTuval.height = M.N;
const mg = mumTuval.getContext('2d');
const mumImg = mg.createImageData(M.N, M.N);

const YOGUNLUK = 1.2; // g/cm³: mühür mumu (reçine + gomalak + dolgu)
const DAMLA_HIZ = 115; // mm³/s, uç eridiğinde
const ISINMA = 0.9; // s: uç alevde damlamaya başlayana kadar
const ALEV_SURE = 6; // s: kesintisiz tutulan çubuk tutuşur

const durum = {
  asama: 'tasarim',
  tasarim: { harfler: 'AZK', duzen: 'klasik', cerceve: 'halka', kenar: '' },
  renk: 'kirmizi',
  desen: null,
  sim: M.yeniSim(Date.now() % 100000),
  imlec: { x: M.ALAN / 2, y: M.ALAN * 0.56, var: false },
  cubuk: { basili: false, isi: 0, surekli: 0, alev: false },
  enSicak: M.ORTAM,
  isiHaritasi: false,
  karne: null,
  ciz: true,
  calisiyor: false,
  oncekiZaman: 0,
  zaman: 0,
  sonSurum: -1,
  sonOlay: 0,
};

// ——— Tasarım ———

function radyolar(kok, ad, secenekler, secili, sinif = '') {
  kok.innerHTML = Object.entries(secenekler)
    .map(([k, v]) => {
      const etiket = typeof v === 'string' ? v : v.ad;
      const stil = typeof v === 'string' ? '' : ` style="--r: rgb(${v.rgb.join(',')})"`;
      return `<label class="${sinif}"${stil}><input type="radio" name="${ad}" value="${k}"${k === secili ? ' checked' : ''}><span>${etiket}</span></label>`;
    })
    .join('');
}
radyolar($('#duzenler'), 'duzen', DUZENLER, durum.tasarim.duzen);
radyolar($('#cerceveler'), 'cerceve', CERCEVELER, durum.tasarim.cerceve);
radyolar($('#renkler'), 'renk', RENKLER, durum.renk, 'renk');

function deseniKur() {
  const t = durum.tasarim;
  const { maske, S, mmPx } = desenMaske(t);
  durum.desen = { S, mmPx, derinlik: M.derinlikHesapla(maske, S, mmPx) };
  yuzCiz($('#yuz').getContext('2d'), durum.desen.derinlik, S, 'yuz');
  yuzCiz($('#iz').getContext('2d'), durum.desen.derinlik, S, 'iz', RENKLER[durum.renk].rgb);
}

$('#harfler').addEventListener('input', (e) => {
  const temiz = [...e.target.value.toLocaleUpperCase('tr')].filter((h) => /\p{L}/u.test(h)).slice(0, 3).join('');
  if (temiz !== e.target.value) e.target.value = temiz;
  durum.tasarim.harfler = temiz;
  deseniKur();
});
$('#kenar').addEventListener('input', (e) => { durum.tasarim.kenar = e.target.value.slice(0, 18); deseniKur(); });
$('#duzenler').addEventListener('change', (e) => { durum.tasarim.duzen = e.target.value; deseniKur(); });
$('#cerceveler').addEventListener('change', (e) => { durum.tasarim.cerceve = e.target.value; deseniKur(); });
$('#renkler').addEventListener('change', (e) => { durum.renk = e.target.value; deseniKur(); durum.ciz = true; iste(); });

// ——— Aşamalar ———

const YONERGE = {
  tasarim: 'Baş harflerini yaz; mühür yüzüne ters kazınır.',
  mum: 'Kâğıda basılı tut: çubuk alevde erir ve damlar.',
  bas: 'Mum saten görünmeye başlayınca göletin ortasına bastır ve basılı tut.',
};

function asamaya(a) {
  durum.asama = a;
  document.body.dataset.asama = a;
  durum.cubuk.basili = false;
  durum.cubuk.alev = false;
  $('#alev-uyari').hidden = true;
  if (YONERGE[a]) yazDurum(YONERGE[a], true);
  if (a === 'bas') {
    const [x, y] = M.merkez(durum.sim);
    durum.imlec.x = x; durum.imlec.y = y;
  }
  durum.ciz = true;
  iste();
}

$('#git-mum').addEventListener('click', () => { if (!durum.desen) deseniKur(); asamaya('mum'); kagit.focus(); });
$('#git-bas').addEventListener('click', () => { asamaya('bas'); kagit.focus(); });
$('#geri-mum').addEventListener('click', () => { asamaya('mum'); kagit.focus(); });
$('#mum-sil').addEventListener('click', () => yeniZarf('mum'));
$('#yeni-zarf').addEventListener('click', () => yeniZarf('mum'));
$('#tasarima').addEventListener('click', () => yeniZarf('tasarim'));
$('#isi-haritasi').addEventListener('change', (e) => { durum.isiHaritasi = e.target.checked; durum.ciz = true; iste(); });
$('#indir').addEventListener('click', () => {
  kagit.toBlob((b) => {
    if (!b) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = `muhur-${durum.tasarim.harfler || 'iz'}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }, 'image/png');
});

function yeniZarf(a) {
  durum.sim = M.yeniSim(Date.now() % 100000);
  durum.karne = null;
  durum.enSicak = M.ORTAM;
  durum.sonOlay = 0;
  $('#git-bas').disabled = true;
  asamaya(a);
}

// ——— Girdi ———

function mmKonum(e) {
  const r = kagit.getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * M.ALAN, ((e.clientY - r.top) / r.height) * M.ALAN];
}
const sinirla = (v, a, b) => Math.min(b, Math.max(a, v));

function basla() {
  const s = durum.sim;
  if (durum.asama === 'mum') {
    durum.cubuk.basili = true;
  } else if (durum.asama === 'bas' && (!s.bas || s.bas.kalkti) && !durum.karne) {
    if (s.bas && s.bas.kalkti) return; // tek zarfa tek mühür
    const x = sinirla(durum.imlec.x, M.R + 1, M.ALAN - M.R - 1), y = sinirla(durum.imlec.y, M.R + 1, M.ALAN - M.R - 1);
    M.basBasla(s, x, y, durum.desen, $('#yag').checked);
  } else return;
  iste();
}
function birak() {
  const s = durum.sim;
  if (durum.asama === 'mum' && durum.cubuk.basili) {
    durum.cubuk.basili = false;
    durum.cubuk.alev = false;
    $('#alev-uyari').hidden = true;
  } else if (durum.asama === 'bas' && s.bas && !s.bas.kalkti) {
    M.kaldir(s);
  }
  durum.ciz = true;
  iste();
}

kagit.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  kagit.setPointerCapture(e.pointerId);
  const [x, y] = mmKonum(e);
  if (!(durum.sim.bas && !durum.sim.bas.kalkti)) { durum.imlec.x = x; durum.imlec.y = y; }
  durum.imlec.var = true;
  basla();
  e.preventDefault();
});
kagit.addEventListener('pointermove', (e) => {
  const [x, y] = mmKonum(e);
  if (durum.sim.bas && !durum.sim.bas.kalkti) return; // mühür inerken kaymaz
  durum.imlec.x = x; durum.imlec.y = y; durum.imlec.var = true;
  durum.ciz = true;
  iste();
});
kagit.addEventListener('pointerup', birak);
kagit.addEventListener('pointercancel', birak);
kagit.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !durum.cubuk.basili) { durum.imlec.var = false; durum.ciz = true; iste(); } });
kagit.addEventListener('lostpointercapture', birak);

let boslukBasili = false;
kagit.addEventListener('keydown', (e) => {
  const adim = e.shiftKey ? 4 : 1;
  const ok = { ArrowLeft: [-adim, 0], ArrowRight: [adim, 0], ArrowUp: [0, -adim], ArrowDown: [0, adim] }[e.key];
  if (ok && !(durum.sim.bas && !durum.sim.bas.kalkti)) {
    durum.imlec.x = sinirla(durum.imlec.x + ok[0], 2, M.ALAN - 2);
    durum.imlec.y = sinirla(durum.imlec.y + ok[1], 2, M.ALAN - 2);
    durum.imlec.var = true;
    durum.ciz = true;
    iste();
    e.preventDefault();
  } else if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
    boslukBasili = true;
    durum.imlec.var = true;
    basla();
    e.preventDefault();
  }
});
kagit.addEventListener('keyup', (e) => {
  if ((e.key === ' ' || e.key === 'Enter') && boslukBasili) { boslukBasili = false; birak(); e.preventDefault(); }
});
kagit.addEventListener('blur', () => { if (boslukBasili) { boslukBasili = false; birak(); } });

// ——— Döngü ———

function iste() {
  if (durum.calisiyor) return;
  durum.calisiyor = true;
  durum.oncekiZaman = performance.now();
  requestAnimationFrame(kare);
}

function etkin() {
  const s = durum.sim;
  return durum.cubuk.basili || (s.bas && !s.bas.kalkti) || durum.enSicak > M.ORTAM + 1.5 || (durum.asama === 'bas' && s.bas && !durum.karne);
}

/** Simülasyonu `sure` saniye ilerlet: damlatma, basma, karne. Testler de bunu kullanır. */
function adim(sure) {
  const s = durum.sim;
  const c = durum.cubuk;
  let kalan = sure;
  while (kalan > 1e-6) {
    const dt = Math.min(kalan, 1 / 30);
    kalan -= dt;
    if (durum.asama === 'mum' && c.basili) {
      c.isi = Math.min(1, c.isi + dt / ISINMA);
      c.surekli += dt;
      if (!c.alev && c.surekli > ALEV_SURE) {
        c.alev = true;
        $('#alev-uyari').hidden = false;
        yazDurum('Çubuk alev aldı! Bırakıp söndür.', true);
      }
      if (c.isi >= 1) {
        // uç hafifçe titrer: damla tam imlecin altına değil, biraz çevresine düşer
        const t = durum.zaman * 13;
        M.dok(s, durum.imlec.x + Math.sin(t) * 0.35, durum.imlec.y + Math.cos(t * 1.3) * 0.35, DAMLA_HIZ * dt, M.DOKUM_T, c.alev ? 0.55 : 0);
      }
    } else {
      c.isi = Math.max(0, c.isi - dt / 2.5);
      c.surekli = Math.max(0, c.surekli - dt * 1.5);
    }
    durum.enSicak = M.ilerle(s, dt);
    durum.zaman += dt;
  }
  // olaylar
  while (durum.sonOlay < s.olaylar.length) {
    const o = s.olaylar[durum.sonOlay++];
    if (o.tur === 'yapisti') ipucu('Mum mühüre yapıştı!');
  }
  // karne: mühür kalktı ve altı katılaştı
  if (durum.asama === 'bas' && s.bas && s.bas.kalkti && !durum.karne) {
    const Ta = M.muhurAltiSicaklik(s);
    if (Ta < 45) {
      durum.karne = M.karne(s);
      if (durum.karne) karneYaz(durum.karne);
      else yazDurum('Mühür muma değmedi. Yeni zarf al.', true);
    } else yazDurum(`Mühür kalktı. Mum tutuyor: ${Math.round(Ta)} °C`);
  }
}

function kare(simdi) {
  const dt = Math.min(0.05, (simdi - durum.oncekiZaman) / 1000);
  durum.oncekiZaman = simdi;
  const isliyor = etkin();
  if (isliyor) adim(dt);
  olcerYaz();
  const s = durum.sim;
  if (durum.ciz || s.surum !== durum.sonSurum || durum.cubuk.basili || (s.bas && !s.bas.kalkti)) {
    ciz();
    durum.ciz = false;
    durum.sonSurum = s.surum;
  }
  if (isliyor || durum.ciz) requestAnimationFrame(kare);
  else durum.calisiyor = false;
}

// ——— Çizim ———

let kagitOnbellek = null;
function boyutla() {
  const r = kagit.getBoundingClientRect();
  // çok büyük tuval işlemciyi yorar: en çok 900 piksel
  const W = Math.max(240, Math.min(900, Math.round(r.width * Math.min(2, devicePixelRatio || 1))));
  if (kagit.width !== W) {
    kagit.width = kagit.height = W;
    kagitOnbellek = kagitCiz(W);
    durum.ciz = true;
    iste();
  }
}
new ResizeObserver(boyutla).observe(kagit);

function ciz() {
  if (!kagitOnbellek) return;
  const W = kagit.width, px = W / M.ALAN;
  const s = durum.sim;
  g.drawImage(kagitOnbellek, 0, 0);
  mumCiz(mumImg, s, RENKLER[durum.renk].rgb, durum.isiHaritasi);
  mg.putImageData(mumImg, 0, 0);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(mumTuval, 0, 0, W, W);
  const { x, y } = durum.imlec;
  if (durum.asama === 'mum' && (durum.imlec.var || durum.cubuk.basili)) {
    cubukCiz(g, x * px, y * px, px, durum.cubuk.isi, durum.cubuk.alev, durum.zaman, RENKLER[durum.renk].rgb);
    if (durum.cubuk.basili && durum.cubuk.isi >= 1) {
      g.strokeStyle = `rgba(${RENKLER[durum.renk].rgb.join(',')},0.9)`;
      g.lineWidth = Math.max(1.5, 0.5 * px);
      g.beginPath();
      g.moveTo(x * px + 4.9 * px, y * px - 4.4 * px);
      g.quadraticCurveTo(x * px + 1.5 * px, y * px - 3 * px, x * px, y * px);
      g.stroke();
    }
  }
  if (durum.asama === 'bas' && !durum.karne) {
    if (s.bas && !s.bas.kalkti) {
      const ust = Math.max(0, s.bas.z - M.Z_EN_AZ);
      muhurUstten(g, s.bas.cx * px, s.bas.cy * px, px, Math.min(6, ust), 0.97);
    } else if (!s.bas && durum.imlec.var) {
      const cx = sinirla(x, M.R + 1, M.ALAN - M.R - 1), cy = sinirla(y, M.R + 1, M.ALAN - M.R - 1);
      g.save();
      g.setLineDash([0.9 * px, 0.7 * px]);
      g.strokeStyle = 'rgba(40,25,10,0.7)';
      g.lineWidth = Math.max(1, 0.18 * px);
      g.beginPath(); g.arc(cx * px, cy * px, M.R * px, 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);
      g.beginPath();
      g.moveTo(cx * px - 1.2 * px, cy * px); g.lineTo(cx * px + 1.2 * px, cy * px);
      g.moveTo(cx * px, cy * px - 1.2 * px); g.lineTo(cx * px, cy * px + 1.2 * px);
      g.stroke();
      g.restore();
    }
  }
}

// ——— Yazılar ———

const sayi = (v, k = 0) => v.toLocaleString('tr-TR', { minimumFractionDigits: k, maximumFractionDigits: k });
let sonDurumYazi = '';
let sonDurumZaman = 0;
function yazDurum(m, onemli = false) {
  const simdi = performance.now();
  if (m === sonDurumYazi || (!onemli && simdi - sonDurumZaman < 400)) return; // ekran okuyucuyu boğma
  sonDurumYazi = m;
  sonDurumZaman = simdi;
  $('#durum').textContent = m;
}
let ipucuSure = 0;
function ipucu(m) {
  const p = $('#ipucu');
  p.textContent = m;
  p.classList.add('gor');
  clearTimeout(ipucuSure);
  ipucuSure = setTimeout(() => p.classList.remove('gor'), 2600);
}

function sicaklikTanim(T) {
  if (T >= 92) return 'çok sıcak, ıslak';
  if (T >= 65) return 'basma zamanı';
  if (T >= 55) return 'katılaşıyor';
  return 'katı';
}

function olcerYaz() {
  const s = durum.sim;
  const o = M.ozet(s);
  const gram = (s.dokulen / 1000) * YOGUNLUK;
  const T = o.hacim > 1 ? (s.bas && !s.bas.kalkti && s.bas.Tbas !== null ? M.muhurAltiSicaklik(s) : o.ort) : M.ORTAM;
  $('#o-isi').textContent = `${sayi(T)} °C${o.hacim > 1 ? ' · ' + sicaklikTanim(T) : ''}`;
  $('#c-isi').style.width = `${Math.min(100, Math.max(0, ((T - 22) / 88) * 100))}%`;
  $('#o-mum').textContent = `${sayi(gram, 2)} g`;
  $('#c-mum').style.width = `${Math.min(100, (gram / 2) * 100)}%`;
  const b = s.bas;
  $('#o-muhur').textContent = !b ? 'yukarıda' : b.kalkti ? 'kalktı' : b.Tbas === null ? 'iniyor' : `${sayi(b.z, 2)} mm · ${sayi(b.kuvvet * 100)}% kuvvet`;
  $('#git-bas').disabled = gram < 0.25;
  if (durum.asama === 'mum' && durum.cubuk.basili && !durum.cubuk.alev) {
    yazDurum(durum.cubuk.isi < 1 ? 'Uç alevde ısınıyor…' : gram > 1.6 ? 'Çok mum oldu; gölet mühürden taşacak.' : 'Mum damlıyor.');
  } else if (durum.asama === 'bas' && !b && o.hacim > 1) {
    yazDurum(`Mum ${sicaklikTanim(o.ort)} (${sayi(o.ort)} °C).`);
  } else if (durum.asama === 'bas' && b && !b.kalkti && b.Tbas !== null) {
    yazDurum(`Basılı: mühür altı ${sayi(M.muhurAltiSicaklik(s))} °C`);
  }
}

const KUSUR_SIRA = ['eksik', 'catlak', 'yapisti', 'taskin', 'kenarsiz', 'sig', 'ince', 'isli'];
function karneYaz(k) {
  asamaya('karne');
  $('#k-puan').textContent = k.puan;
  $('#k-unvan').textContent = k.unvan;
  const satir = (a, v) => `<div><dt>${a}</dt><dd>${v}</dd></div>`;
  $('#karne').innerHTML = [
    satir('Netlik', `%${sayi(k.benzerlik * 100)}`),
    satir('Harf derinliği', `%${sayi(Math.min(1, k.derinlik) * 100)}`),
    satir('Doluluk', `%${sayi(k.doluluk * 100)}`),
    satir('Kenar taşması', `${sayi(Math.max(0, k.kenarOrt), 1)} mm`),
    satir('Kabarma sırtı', `${sayi(Math.max(0, k.sirt), 2)} mm`),
    satir('Mühür altı', `${sayi(k.taban, 2)} mm`),
    satir('Mum', `${sayi((k.hacim / 1000) * YOGUNLUK, 2)} g`),
    satir('Değdiğinde', `${sayi(k.Tbas)} °C`),
    satir('Kalktığında', k.TKalk === null ? '–' : `${sayi(k.TKalk)} °C`),
    satir('Basılı', `${sayi(k.temasSure, 1)} sn`),
  ].join('');
  const notlar = [...k.kusurlar].sort((a, b) => KUSUR_SIRA.indexOf(a[0]) - KUSUR_SIRA.indexOf(b[0])).map(([, m]) => `<li>${m}</li>`);
  if (!notlar.length) notlar.push('<li>Harfler keskin, kenar kabarık, mum yerinde. Zarf açılana kadar kimse dokunmamış sayılır.</li>');
  $('#k-notlar').innerHTML = notlar.join('');
  yazDurum(`${k.unvan}: ${k.puan} puan.`, true);
}

// ——— Başlangıç ———

deseniKur();
boyutla();
yazDurum(YONERGE.tasarim);

// testler ve hata ayıklama için
globalThis.muhur = {
  M,
  get durum() { return durum; },
  get sim() { return durum.sim; },
  asamaya,
  basla,
  birak,
  imlec(x, y) { durum.imlec.x = x; durum.imlec.y = y; durum.imlec.var = true; durum.ciz = true; iste(); },
  /** Gerçek zamanı beklemeden ilerlet (tarayıcı testleri) ve çiz. */
  ilerle(sn) { adim(sn); olcerYaz(); ciz(); },
};
