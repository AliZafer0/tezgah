// Çömlek: döngü, eller, aşamalar. Fizik comlek.js'te, çizim cizim.js'te.
import * as C from './comlek.js';
import { cizimKur } from './cizim.js';

const $ = (s) => document.querySelector(s);
const tuval = $('#sahne');
const elTuval = $('#el');
const ec = elTuval.getContext('2d');
const durumEl = $('#durum');
const azHareket = matchMedia('(prefers-reduced-motion: reduce)');

let R = null;
try { R = cizimKur(tuval); } catch (e) { console.error(e); }
if (!R) $('#yok').hidden = false;

let P;
let arac = 'dis';
let el = null;            // { sx, sy (css px), x, y (model) }
let basili = false;
let klavye = false;
let don = 0;
let pedal = 0;
let sonPedal = 110;
let sirRenk = 'firuze';
let cokmeDuyuruldu = false;
let karneGosterildi = false;
let olayBas = 0;
let egriNokta = [];
let sarsinti = 0;
let kamHazir = false;
let sonMesaj = '';
let mesajSure = 0;
let olcuZaman = 0;
let gosterilenAsama = '';
let yazilanOlay = 0;

const ARAC_ACIKLAMA = {
  dis: 'Dış el: topağın yanına bastır. Hızlı ve ıslak çarkta kil eksene oturur; açılmış duvarı içeri alır, boyun daraltır.',
  ic: 'İç el: tepenin ortasına koy ve aşağı in, kil açılır; dipte bir parmak kalınlık kalır. Açılmış duvarı içten dışa iterek genişletir.',
  cek: 'Çek: dipten ağza tek hamlede sürükle. Parmaklar duvarı sıkar, incelen kil yukarı kaçar; bir çekiş duvarı ancak üçte bir inceltir. Her çekişten önce su ver.',
  igne: 'İğne: dalgalı ağzın biraz altına tıkla; iğne dönen ağzı düz keser.',
};

// ---------- Kurulum ----------

function yeniKil() {
  P = C.topak((Math.random() * 1e9) | 0);
  pedal = 0;
  $('#pedal').value = 0;
  cokmeDuyuruldu = false;
  karneGosterildi = false;
  egriNokta = [];
  yazilanOlay = 0;
  olayBas = 0;
  $('#olaylar').innerHTML = '';
  kamHazir = false;
  asamaGoster();
  soyle('Kil çarka atıldı ama eksende değil: her turda sallanıyor. Pedala bas, sonra dış elle topağın yanına bastır.');
}

const sirlarEl = $('#sirlar');
sirlarEl.innerHTML = Object.entries(C.SIRLAR).map(([ad, s], i) => {
  const rgb = s.renk.map((v) => Math.round(v * 255)).join(',');
  return `<label><input type="radio" name="sir" value="${ad}"${i === 0 ? ' checked' : ''}><i style="background:rgb(${rgb})"></i>${s.ad}<small>${s.not}</small></label>`;
}).join('');
sirlarEl.addEventListener('change', (e) => { sirRenk = e.target.value; });

function boyutla() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = tuval.clientWidth, h = tuval.clientHeight;
  const olc = Math.min(dpr, 1.5) * (w * h > 9e5 ? 0.8 : 1);
  tuval.width = Math.round(w * olc);
  tuval.height = Math.round(h * olc);
  elTuval.width = Math.round(w * dpr);
  elTuval.height = Math.round(h * dpr);
  ec.setTransform(dpr, 0, 0, dpr, 0, 0);
}
new ResizeObserver(boyutla).observe(tuval);

// ---------- Mesajlar ----------

function soyle(m, uyari = false) {
  if (m === sonMesaj) return;
  sonMesaj = m;
  durumEl.textContent = m;
  durumEl.classList.toggle('uyari', uyari);
  mesajSure = 2.5;
}

function asamaGoster() {
  gosterilenAsama = P.asama;
  const a = { cark: 'cark', 'kurut-bekle': 'kuruyor', kuruyor: 'kuruyor', sir: 'sir', firin: 'firin', bitti: 'bitti' }[P.asama];
  document.body.dataset.asama = a;
  const sira = ['cark', 'kuruyor', 'sir', 'firin'];
  const i = a === 'bitti' ? 4 : sira.indexOf(a);
  document.querySelectorAll('.adimlar li').forEach((li, j) => {
    li.classList.toggle('simdi', j === i);
    li.classList.toggle('gecti', j < i);
  });
  $('#ipucu').textContent = {
    cark: 'Sürükle: el kile değer. Klavye: oklar eli taşır, Enter bastırır. 1–4 el, S su, + − pedal, Boşluk çarkı durdur.',
    kuruyor: 'Kurutma biçimini seç.',
    sir: 'Parçanın üstünde sürükle: sır bant olarak sürülür. D daldırır.',
    firin: 'Fırın ısınıyor.',
    bitti: 'Parça soğudu. Yeni kil al ve yeniden dene.',
  }[a];
}

// ---------- Girdi ----------

function elGuncelle(sx, sy) {
  if (!R) return;
  const r = tuval.getBoundingClientRect();
  const nx = (sx / r.width) * 2 - 1, ny = 1 - (sy / r.height) * 2;
  const m = R.duzleme(nx, ny);
  el = { sx, sy, x: m.x, y: m.y };
}
function elModelden(x, y) {
  const r = tuval.getBoundingClientRect();
  const [nx, ny] = R.ekrana(x, y);
  el = { sx: (nx + 1) / 2 * r.width, sy: (1 - ny) / 2 * r.height, x, y };
}

tuval.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  tuval.focus({ preventScroll: true });
  tuval.setPointerCapture(e.pointerId);
  klavye = false;
  basili = true;
  elGuncelle(e.offsetX, e.offsetY);
  if (P.asama === 'cark' && arac === 'cek') C.cekBasla(P);
  if (P.asama === 'cark' && arac === 'igne') igneKes();
});
tuval.addEventListener('pointermove', (e) => { if (!klavye) elGuncelle(e.offsetX, e.offsetY); });
const birak = () => { basili = false; };
tuval.addEventListener('pointerup', birak);
tuval.addEventListener('pointercancel', birak);
tuval.addEventListener('pointerleave', () => { if (!basili && !klavye) el = null; });

function igneKes() {
  if (!el) return;
  const s = C.isle(P, { arac: 'igne', r: Math.abs(el.x), y: el.y / P.olcek }, 0);
  basili = false;
  if (s.not === 'durgun') soyle('İğne yalnız dönen ağzı keser: önce pedala bas.');
  else if (s.not === 'kesildi') soyle(`İğne dönen ağzı düz kesti; ${Math.round(s.kesilen * C.YOGUNLUK)} g kil halka olarak ayrıldı.`);
  else soyle('İğneyi ağzın biraz altına getir.');
}

document.querySelectorAll('input[name=arac]').forEach((r) => r.addEventListener('change', () => {
  arac = r.value;
  soyle(ARAC_ACIKLAMA[arac]);
}));
function aracSec(a) {
  const r = document.querySelector(`input[name=arac][value=${a}]`);
  r.checked = true;
  arac = a;
  soyle(ARAC_ACIKLAMA[a]);
}

function pedalYap(v) {
  pedal = Math.max(0, Math.min(240, v));
  $('#pedal').value = pedal;
  if (pedal > 0) sonPedal = pedal;
}
$('#pedal').addEventListener('input', (e) => pedalYap(+e.target.value));
$('#su').addEventListener('click', () => { C.su(P); soyle(P.W > 0.8 ? 'Çok su: kil çamurlaşıyor, duvar yumuşadı.' : 'Avuçtan kile su döküldü; el kayıyor.', P.W > 0.8); });
$('#topla').addEventListener('click', yeniKil);
$('#yeni-kil').addEventListener('click', yeniKil);

$('#carktan-al').addEventListener('click', () => {
  const o = C.olculer(P);
  if (P.cokme) return soyle('Çökmüş kil çarktan alınmaz. Yeniden topla.', true);
  if (!o.acik) return soyle('Önce iç elle ortadan aç: kapalı topak kururken içi kuruyamaz, fırında patlar.', true);
  P.asama = 'kurut-bekle';
  P.rpm = 0; pedalYap(0);
  basili = false;
  asamaGoster();
  soyle(`Çark durdu; tel dibin altından geçti. ${o.form}, ${o.yukseklik.toFixed(1)} cm. Şimdi kurut.`);
});
$('#kurut-yavas').addEventListener('click', () => { C.kurutBasla(P, false); asamaGoster(); soyle('Parça naylonun altında, iki gün boyunca yavaşça kuruyor.'); olayBas = P.olaylar.length; });
$('#kurut-hizli').addEventListener('click', () => { C.kurutBasla(P, true); asamaGoster(); soyle('Parça güneşte; ince yerler hızla kuruyor.'); olayBas = P.olaylar.length; });
$('#kurutmadan').addEventListener('click', () => firinaVer());
$('#daldir').addEventListener('click', () => { C.daldir(P, sirRenk); soyle(`Parça ayağından tutulup ${C.SIRLAR[sirRenk].ad.toLocaleLowerCase('tr')} sır kovasına daldırıldı; ayağın alt santimi sırsız kaldı.`); });
$('#sir-sil').addEventListener('click', () => { C.sirSil(P); soyle('Sır süngerle silindi.'); });
$('#firina').addEventListener('click', () => firinaVer());

function firinaVer() {
  olayBas = P.olaylar.length;
  C.firinBasla(P);
  egriNokta = [];
  yazilanOlay = 0;
  $('#olaylar').innerHTML = '';
  basili = false;
  asamaGoster();
  soyle(P.W > 0.06 ? 'Yaş parça fırına girdi.' : 'Fırının kapağı kapandı; ısı yavaşça yükseliyor.');
}

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const hedef = e.target;
  const yazi = hedef instanceof HTMLInputElement && (hedef.type === 'range' || hedef.type === 'text');
  const tus = e.key;
  if (P.asama === 'cark') {
    if (['1', '2', '3', '4'].includes(tus)) { aracSec(['dis', 'ic', 'cek', 'igne'][+tus - 1]); return; }
    if (tus === 's' || tus === 'S') { $('#su').click(); return; }
    if (tus === '+' || tus === '=') { pedalYap(pedal + 10); return; }
    if (tus === '-' || tus === '−') { pedalYap(pedal - 10); return; }
    if (tus === ' ' && !(hedef instanceof HTMLButtonElement) && !yazi) { e.preventDefault(); pedalYap(pedal > 0 ? 0 : sonPedal); return; }
  }
  if (P.asama === 'sir' && (tus === 'd' || tus === 'D')) { $('#daldir').click(); return; }
  if (hedef !== tuval || !R) return;
  if (tus.startsWith('Arrow')) {
    e.preventDefault();
    if (!klavye || !el) {
      klavye = true;
      const H = C.yukseklik(P) * P.olcek;
      elModelden(P.R[(C.K / 2) | 0] * P.olcek + 1, H / 2);
    }
    const adim = e.shiftKey ? 1 : 0.25;
    const x = el.x + (tus === 'ArrowRight' ? adim : tus === 'ArrowLeft' ? -adim : 0);
    const y = el.y + (tus === 'ArrowUp' ? adim : tus === 'ArrowDown' ? -adim : 0);
    elModelden(x, Math.max(0, y));
  } else if (tus === 'Enter') {
    e.preventDefault();
    if (!el) return;
    if (P.asama === 'cark' && arac === 'igne') { igneKes(); return; }
    basili = !basili;
    if (basili && P.asama === 'cark' && arac === 'cek') C.cekBasla(P);
    soyle(basili ? 'El kile bastırıyor (Enter bırakır).' : 'El kalktı.');
  }
});

// ---------- Döngü ----------

let son = performance.now();
function kare(t) {
  const dt = Math.min(0.05, (t - son) / 1000);
  son = t;
  if (mesajSure > 0) mesajSure -= dt;

  if (P.asama === 'cark') {
    P.rpm += (pedal - P.rpm) * Math.min(1, dt * 2.5); // çarkın ağır taşı: hız yavaş değişir
    if (basili && el && arac !== 'igne') {
      const s = C.isle(P, { arac, r: Math.abs(el.x) / P.olcek, y: el.y / P.olcek }, dt);
      if (s.not === 'durgun' && mesajSure <= 0) soyle('Çark dönmüyor; duran kile el yalnız iz bırakır. Pedala bas.', true);
      if (s.not === 'ince' && mesajSure <= 0) soyle('Duvar en ince hâlinde: bu yükseklikte daha genişletecek kil yok.');
    }
    C.adim(P, dt);
    carkUyarilari();
    don += (P.rpm * Math.PI / 30) * dt;
  } else if (P.asama === 'kuruyor') {
    if (C.kurutAdim(P, dt * (azHareket.matches ? 3 : 1))) {
      const yeni = P.olaylar.slice(olayBas);
      soyle(yeni.length ? `Kurudu, ama: ${yeni.join(' ')}` : 'Kemik kuru: açık renkli, mat, tıklayınca tok ses verir. Şimdi sırla.', yeni.length > 0);
    }
  } else if (P.asama === 'sir') {
    don += dt * 1.1;
    if (basili && el) C.sirSur(P, el.y, sirRenk, $('#ic-yuz').checked, dt);
  } else if (P.asama === 'firin') {
    C.firinAdim(P, dt * (azHareket.matches ? 3 : 1));
    egriNokta.push([P.firinT, P.T]);
    $('#o-T').textContent = Math.round(P.T);
    egriCiz();
    don += dt * 0.3;
  }
  if (P.asama === 'firin' || P.asama === 'bitti') {
    // olaylar fizikte birikir; listeye yalnız yenileri eklenir
    const yeni = P.olaylar.slice(olayBas + yazilanOlay);
    for (const olay of yeni) {
      const li = document.createElement('li');
      li.textContent = olay;
      $('#olaylar').append(li);
      if (P.asama === 'firin' || P.patladi) soyle(olay, !!P.patladi);
    }
    yazilanOlay += yeni.length;
    if (P.patladi && !P.sarsildi) { P.sarsildi = true; sarsinti = 0.6; }
  }
  if (P.asama === 'bitti') {
    if (!azHareket.matches) don += dt * 0.35;
    if (!karneGosterildi) karneGoster();
  }
  if (P.asama !== gosterilenAsama) asamaGoster();

  kameraAyarla(dt);
  const isi = P.asama === 'firin' ? Math.min(1, Math.max(0, (P.T - 450) / 600)) ** 2 * 0.5 : 0;
  document.body.style.setProperty('--firin', (isi * 0.9).toFixed(3));
  sarsinti = Math.max(0, sarsinti - dt);
  if (R) R.ciz(P, { don, isi, raf: P.asama === 'firin' || P.asama === 'bitti', yuk: P.asama === 'cark' ? Math.max(0, Math.min(1, (P.yuk - 0.75) * 2.5)) * 0.6 : 0, sarsinti: sarsinti > 0 ? Math.sin(t / 18) * sarsinti * 0.6 : 0 });
  elCiz();
  if (t - olcuZaman > 120) { olcuZaman = t; olculeriYaz(); }
  requestAnimationFrame(kare);
}

function carkUyarilari() {
  if (P.cokme) {
    if (!cokmeDuyuruldu) {
      cokmeDuyuruldu = true;
      basili = false;
      soyle({
        agir: 'Duvar üstündeki kilin ağırlığını taşıyamadı ve çöktü. Daha kalın bırak, daha az yükselt ya da dışa açılmayı azalt.',
        camur: 'Fazla su: kil çamura döndü ve kendi ağırlığıyla çöktü.',
        savruldu: 'Çark çok hızlıydı: merkezkaç kuvveti açılan ağzı dışa savurdu. Yayvan biçimleri yavaş çarkta çek.',
        yirtik: 'Kuru kil ele yapıştı ve yırtıldı. Çalışırken kil hep ıslak kalmalı.',
      }[P.cokme.tur] + ' Yeniden topla.', true);
    }
    return;
  }
  if (mesajSure > 0) return;
  if (P.W < 0.22) soyle('Kil kuruyor, el yapışmaya başladı. Su ver (S).', true);
  else if (P.W > 0.8) soyle('Kil çok ıslak; duvar yumuşak, yükü taşıyamayabilir. Biraz çalış, su kendiliğinden azalır.', true);
  else if (P.yuk > 0.8) soyle(P.rpm > 120 ? 'Duvar zorlanıyor: çarkı yavaşlat ya da ağzı daha az aç.' : 'Duvar zorlanıyor: üstteki kil ağır geliyor.', true);
  else if (basili && P.e > 0.3 && arac === 'cek') soyle('Kil ortalanmadı: duvar eğri yükselir, ağız dalgalanır. Önce dış elle, hızlı çarkta bastır.', true);
  else if (basili && P.e > 0.05 && arac === 'dis' && P.rpm > 50 && P.W > 0.22) soyle(`Kil eksene oturuyor: kaçıklık ${(P.e * 10).toFixed(0)} mm.`);
  else if (basili && P.e <= 0.05 && arac === 'dis' && C.acikAlt(P) >= C.K - 1) soyle('Kil ortalandı. Şimdi iç elle (2) tepenin ortasından aç.');
}

function kameraAyarla(dt) {
  if (!R) return;
  const o = P.olcek;
  const H = C.yukseklik(P) * o;
  let Rm = 0;
  for (let k = 0; k < C.K; k++) Rm = Math.max(Rm, P.R[k] + P.e + P.a[k]);
  Rm *= o;
  const asp = tuval.clientWidth / Math.max(1, tuval.clientHeight);
  const hedefY = Math.max(4, H * 0.48);
  const uzak = Math.max(46, H * 2.5 + 12, (Rm * 2.6 + 6) / (0.62 * Math.min(1.4, asp)));
  const k = kamHazir ? (basili ? 0 : Math.min(1, dt * 1.5)) : 1;
  kamHazir = true;
  R.kam.hedefY += (hedefY - R.kam.hedefY) * k;
  R.kam.uzak += (uzak - R.kam.uzak) * k;
}

// ---------- El çizimi ----------

function elCiz() {
  const w = elTuval.clientWidth, h = elTuval.clientHeight;
  ec.clearRect(0, 0, w, h);
  if (!el || !R || !['cark', 'sir'].includes(P.asama)) return;
  const [ax] = R.ekrana(0, el.y), [bx] = R.ekrana(1, el.y);
  const cm = Math.abs(bx - ax) / 2 * tuval.clientWidth; // 1 cm kaç piksel
  const sag = el.x >= 0 ? 1 : -1;
  const op = basili ? 0.75 : 0.4;
  ec.lineCap = 'round';
  const parmak = (x1, y1, x2, y2, r) => {
    ec.strokeStyle = `rgba(232, 180, 150, ${op})`;
    ec.lineWidth = r * 2;
    ec.beginPath(); ec.moveTo(x1, y1); ec.lineTo(x2, y2); ec.stroke();
    ec.strokeStyle = `rgba(120, 60, 40, ${op * 0.6})`;
    ec.lineWidth = 1;
    ec.beginPath(); ec.arc(x2, y2, r, 0, Math.PI * 2); ec.stroke();
  };
  const r = C.PARMAK * cm;
  const { sx, sy } = el;
  if (P.asama === 'sir') {
    const c = C.SIRLAR[sirRenk].renk.map((v) => Math.round(v * 255)).join(',');
    ec.strokeStyle = `rgba(110, 80, 50, ${op})`; ec.lineWidth = 3;
    ec.beginPath(); ec.moveTo(sx + sag * 0.6 * cm, sy); ec.lineTo(sx + sag * 7 * cm, sy - 2 * cm); ec.stroke();
    ec.fillStyle = `rgba(${c}, ${op + 0.15})`;
    ec.beginPath(); ec.ellipse(sx, sy, 0.8 * cm, 0.6 * cm, 0, 0, Math.PI * 2); ec.fill();
    return;
  }
  if (arac === 'dis') parmak(sx + sag * 6 * cm, sy + 0.6 * cm, sx + sag * r, sy, r);
  else if (arac === 'ic') parmak(sx - sag * r, sy - 6 * cm, sx - sag * r, sy, r);
  else if (arac === 'cek') {
    parmak(sx + sag * 5 * cm, sy + 1.2 * cm, sx + sag * r * 0.9, sy, r * 0.9);
    parmak(sx - sag * 1.6 * cm, sy - 5 * cm, sx - sag * (r * 0.9 + 0.6 * cm), sy, r * 0.9);
  } else if (arac === 'igne') {
    ec.strokeStyle = `rgba(200, 200, 210, ${op + 0.2})`; ec.lineWidth = 1.5;
    ec.beginPath(); ec.moveTo(sx - sag * 1.5 * cm, sy); ec.lineTo(sx + sag * 5 * cm, sy); ec.stroke();
    ec.strokeStyle = `rgba(150, 100, 60, ${op + 0.2})`; ec.lineWidth = 6;
    ec.beginPath(); ec.moveTo(sx + sag * 5 * cm, sy); ec.lineTo(sx + sag * 9 * cm, sy); ec.stroke();
  }
}

// ---------- Ölçüler ve karne ----------

function cubuk(id, oran, tehlike) {
  const b = $(id);
  b.style.width = `${Math.round(Math.max(0, Math.min(1, oran)) * 100)}%`;
  b.classList.toggle('tehlike', tehlike);
}

function olculeriYaz() {
  const o = C.olculer(P);
  const nem = `%${Math.round(P.W * 100)}`;
  $('#o-nem').textContent = nem;
  $('#o-nem').className = P.W < 0.22 || P.W > 0.8 ? 'tehlike' : '';
  cubuk('#c-nem', P.W, P.W < 0.22 || P.W > 0.8);
  $('#o-nem2').textContent = nem;
  cubuk('#c-nem2', P.W, false);
  $('#o-yuk').textContent = `%${Math.round(Math.min(1.5, P.yuk) * 100)}`;
  cubuk('#c-yuk', P.yuk, P.yuk > 0.8);
  $('#o-merkez').textContent = `${(o.merkez * 10).toFixed(0)} mm`;
  $('#o-merkez').classList.toggle('tehlike', o.merkez > 0.3);
  $('#o-form').textContent = P.cokme ? 'Çöktü' : o.form;
  $('#o-yuks').textContent = `${o.yukseklik.toFixed(1)} cm`;
  $('#o-cap').textContent = `${o.cap.toFixed(1)} cm`;
  $('#o-et').textContent = o.acik ? `${(o.et * 10).toFixed(0)} mm` : '–';
  $('#o-dip').textContent = o.acik ? `${(o.dip * 10).toFixed(0)} mm` : '–';
  $('#rpm-yaz').textContent = `${Math.round(P.asama === 'cark' ? P.rpm : 0)} devir/dk`;
  $('#carktan-al').disabled = !R || !!P.cokme;
}

function karneGoster() {
  karneGosterildi = true;
  const k = C.karne(P);
  $('#o-T').textContent = Math.round(P.T);
  $('#k-baslik').textContent = P.patladi ? 'Kırık çömlek' : k.form;
  const satir = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
  $('#karne').innerHTML = P.patladi ? satir('Parça', 'patladı') : [
    satir('Yükseklik', `${k.yukseklik.toFixed(1)} cm`),
    satir('En geniş çap', `${k.cap.toFixed(1)} cm`),
    satir('Ağız', `${k.agiz.toFixed(1)} cm`),
    satir('Et kalınlığı', k.acik ? `${(k.et * 10).toFixed(1)} mm` : '–'),
    satir('Dip', k.acik ? `${(k.dip * 10).toFixed(0)} mm` : '–'),
    satir('Alır', k.acik ? `${Math.round(k.ic)} ml` : '–'),
    satir('Ağırlık', `${Math.round(k.kutle)} g`),
    satir('Küçülme', '%10'),
  ].join('');
  $('#k-notlar').innerHTML = k.notlar.map((n) => `<li>${n}</li>`).join('');
  if (!P.patladi) soyle(`Fırın soğudu: ${k.form.toLocaleLowerCase('tr')} ${k.yukseklik.toFixed(1)} cm, ${k.acik ? `${Math.round(k.ic)} ml alıyor` : 'içi kapalı'}. ${k.notlar.join(' ')}`);
}

function egriCiz() {
  const cv = $('#egri');
  const c = cv.getContext('2d');
  const g = cv.width, h = cv.height;
  c.clearRect(0, 0, g, h);
  const X = (t) => 8 + (t / 12) * (g - 16), Y = (T) => h - 8 - (T / 1100) * (h - 16);
  c.font = '9px ui-monospace, monospace';
  for (const [T, ad, sol] of [[100, 'su', 0], [573, 'kuvars', 0], [900, 'bisküvi', 1], [980, 'sır', 0]]) {
    c.strokeStyle = 'rgba(240,160,112,0.25)'; c.setLineDash([3, 3]);
    c.beginPath(); c.moveTo(8, Y(T)); c.lineTo(g - 8, Y(T)); c.stroke();
    c.setLineDash([]); c.fillStyle = 'rgba(240,200,170,0.6)';
    c.fillText(`${T} ${ad}`, sol ? 12 : g - 70, sol ? Y(T) + 10 : Y(T) - 2);
  }
  c.strokeStyle = '#ff9a50'; c.lineWidth = 2;
  c.beginPath();
  egriNokta.forEach(([t, T], i) => (i ? c.lineTo(X(t), Y(T)) : c.moveTo(X(t), Y(T))));
  c.stroke();
}

// Konsoldan kurcalamak ve otomatik denemek için: comlek.P, comlek.ekran(x, y) → sayfa pikseli
globalThis.comlek = {
  get P() { return P; },
  C,
  ekran(x, y) {
    const r = tuval.getBoundingClientRect();
    const [nx, ny] = R.ekrana(x, y);
    return { x: r.left + (nx + 1) / 2 * r.width, y: r.top + (1 - ny) / 2 * r.height };
  },
};

yeniKil();
requestAnimationFrame(kare);

// WebGL2 yok: çark görünmez, denetimler de işe yaramaz; yedek mesajı kalır, bütün denetimler (sonradan üretilen sır düğmeleri dahil) kapanır
if (!R) for (const e of document.querySelectorAll('button, input, select, textarea')) e.disabled = true;
