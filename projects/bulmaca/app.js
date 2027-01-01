// Bulmaca: tohumlu üretici + harf harf girişli çözme arayüzü.
// Durum adreste taşınır (#b=boyut&t=tohum&h=harfler&s=saniye): bağlantıyı açan aynı bulmacayı, aynı yerden görür.
import { SOZLUK, HARFLER } from './sozluk.js';
import { bulmacaUret, karedekiSozcukler, sozcukKareleri, harfCevir, YATAY, DIKEY } from './uretici.js';

const $ = (s) => document.querySelector(s);
const izgaraEl = $('#izgara');
const giris = $('#giris');
const duyuru = $('#duyuru');
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BOYUTLAR = [9, 11, 13];

// Adresteki harf kodu: 29 harf küçük (normal) ya da büyük (açılmış) ASCII karakterle, boş kare '-'.
const KOD = 'abcdefghijklmnopqrstuvwxyz012';
const KOD_ACIK = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ345';

const d = {
  b: null, // bulmaca
  boyut: 11,
  tohum: '',
  giris: [], // kare → kullanıcının harfi ('' boş)
  acik: new Set(), // açtırılan kareler
  hata: new Set(), // denetlenip yanlış çıkan kareler
  kare: -1,
  yon: YATAY,
  sure: 0,
  bitti: false,
  hucreler: [],
};

function yeniTohum() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0].toString(36);
}

// ---------- Adres ----------
function adresOku() {
  const q = new URLSearchParams(location.hash.slice(1));
  const boyut = Number(q.get('b'));
  const tohum = q.get('t') || '';
  return {
    boyut: BOYUTLAR.includes(boyut) ? boyut : 11,
    tohum: /^[a-z0-9]{1,12}$/.test(tohum) ? tohum : '',
    h: q.get('h') || '',
    s: Math.min(359999, Math.max(0, Math.floor(Number(q.get('s')) || 0))),
  };
}
let adresZamani = 0;
function adresYaz(hemen = false) {
  clearTimeout(adresZamani);
  const yaz = () => {
    const h = d.b.cozum
      .map((c, k) => {
        if (!c) return '';
        const g = d.giris[k];
        if (!g) return '-';
        const i = HARFLER.indexOf(g);
        return (d.acik.has(k) ? KOD_ACIK : KOD)[i];
      })
      .join('');
    const q = new URLSearchParams({ b: d.boyut, t: d.tohum, h, s: Math.floor(d.sure) });
    history.replaceState(null, '', `#${q}`);
  };
  if (hemen) yaz();
  else adresZamani = setTimeout(yaz, 400);
}
/** Adresteki harf dizgesi: uzunluk ve karakterler tutmazsa yok sayılır. */
function harfleriYukle(h) {
  const kareler = d.b.cozum.map((c, k) => (c ? k : -1)).filter((k) => k >= 0);
  if (h.length !== kareler.length) return;
  const giris = [];
  const acik = new Set();
  for (let i = 0; i < h.length; i++) {
    const ch = h[i];
    if (ch === '-') continue;
    let n = KOD.indexOf(ch);
    if (n < 0) {
      n = KOD_ACIK.indexOf(ch);
      if (n < 0) return;
      acik.add(kareler[i]);
    }
    giris[kareler[i]] = HARFLER[n];
  }
  for (const k of kareler) d.giris[k] = giris[k] || '';
  // Açık işaretli kare çözümle aynı olmalı; değilse işareti düşür (elle oynanmış adres).
  for (const k of acik) if (d.giris[k] === d.b.cozum[k]) d.acik.add(k);
}

// ---------- Kurulum ----------
function kur({ boyut, tohum, h = '', s = 0 }) {
  d.boyut = boyut;
  d.tohum = tohum || yeniTohum();
  d.b = bulmacaUret(SOZLUK, { boyut: d.boyut, tohum: d.tohum });
  d.giris = d.b.cozum.map(() => '');
  d.acik = new Set();
  d.hata = new Set();
  d.sure = s;
  d.bitti = false;
  if (h) harfleriYukle(h);
  $('#boyut').value = String(d.boyut);
  $('#bitti').hidden = true;
  document.body.classList.remove('kutla');
  izgaraCiz();
  tanimlariCiz();
  const ilk = d.b.sozcukler[0];
  sec(ilk.r * d.b.sutun + ilk.c, ilk.yon);
  if (tamamMi()) bitir(true);
  adresYaz(true);
}

function izgaraCiz() {
  const { satir, sutun, cozum, numaralar } = d.b;
  izgaraEl.style.setProperty('--satir', satir);
  izgaraEl.style.setProperty('--sutun', sutun);
  document.documentElement.style.setProperty('--satir', satir);
  document.documentElement.style.setProperty('--sutun', sutun);
  izgaraEl.replaceChildren();
  d.hucreler = cozum.map((c, k) => {
    const el = document.createElement('div');
    el.className = c ? 'kare' : 'kare kara';
    if (c) {
      if (numaralar.has(k)) {
        const no = document.createElement('span');
        no.className = 'no';
        no.textContent = numaralar.get(k);
        el.append(no);
      }
      const h = document.createElement('span');
      h.className = 'harf';
      el.append(h);
      el.dataset.k = k;
      el.style.setProperty('--gecikme', (Math.floor(k / sutun) + (k % sutun)) * 35); // bitiş dalgası
    }
    izgaraEl.append(el);
    return el;
  });
  for (let k = 0; k < cozum.length; k++) if (cozum[k]) kareGuncelle(k);
}

function tanimlariCiz() {
  for (const [yon, id] of [[YATAY, '#yatay'], [DIKEY, '#dikey']]) {
    const ol = $(id);
    ol.replaceChildren();
    for (const s of d.b.sozcukler.filter((z) => z.yon === yon)) {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tanim';
      const no = document.createElement('b');
      no.textContent = s.no;
      const metin = document.createElement('span');
      metin.textContent = `${s.tanim} (${s.kelime.length})`;
      b.append(no, metin);
      b.addEventListener('click', () => {
        sec(s.r * d.b.sutun + s.c, s.yon, true);
        giris.focus({ preventScroll: true });
      });
      s.dugme = b;
      li.append(b);
      ol.append(li);
    }
  }
  tanimDurumlari();
}

// ---------- Seçim ----------
function etkinSozcuk() {
  const s = karedekiSozcukler(d.b, d.kare);
  return s.find((z) => z.yon === d.yon) || s[0];
}

function sec(k, yon = d.yon, ilkBos = false) {
  if (!d.b.cozum[k]) return;
  const sozler = karedekiSozcukler(d.b, k);
  d.yon = sozler.some((s) => s.yon === yon) ? yon : sozler[0].yon;
  d.kare = k;
  if (ilkBos) {
    // Tanıma tıklanınca sözcüğün ilk boş karesine git
    const kareler = sozcukKareleri(d.b, etkinSozcuk());
    d.kare = kareler.find((x) => !d.giris[x]) ?? kareler[0];
  }
  vurgula();
}

function vurgula() {
  const s = etkinSozcuk();
  const kareler = new Set(sozcukKareleri(d.b, s));
  d.hucreler.forEach((el, k) => {
    if (!d.b.cozum[k]) return;
    el.classList.toggle('sozcuk', kareler.has(k));
    el.classList.toggle('imlec', k === d.kare);
  });
  for (const z of d.b.sozcukler) z.dugme?.classList.toggle('etkin', z === s);
  s.dugme?.scrollIntoView({ block: 'nearest', behavior: azHareket ? 'auto' : 'smooth' });
  $('#simdiki-no').textContent = `${s.no} ${s.yon === YATAY ? 'soldan sağa' : 'yukarıdan aşağıya'}`;
  $('#simdiki-tanim').textContent = `${s.tanim} (${s.kelime.length})`;
  const sira = [...kareler].indexOf(d.kare) + 1;
  const h = d.giris[d.kare];
  giris.setAttribute(
    'aria-label',
    `${s.no} ${s.yon === YATAY ? 'soldan sağa' : 'yukarıdan aşağıya'}: ${s.tanim}, ${s.kelime.length} harf. ${sira}. harf${h ? `: ${h}` : ', boş'}.`,
  );
}

function kareGuncelle(k) {
  const el = d.hucreler[k];
  el.querySelector('.harf').textContent = d.giris[k];
  el.classList.toggle('acik', d.acik.has(k));
  el.classList.toggle('hata', d.hata.has(k));
}

function tanimDurumlari() {
  for (const s of d.b.sozcukler) {
    const dolu = sozcukKareleri(d.b, s).every((k) => d.giris[k]);
    s.dugme?.classList.toggle('dolu', dolu);
  }
}

// ---------- Yazma ----------
function harfYaz(h) {
  if (d.bitti) return;
  const k = d.kare;
  if (d.acik.has(k)) {
    ilerle();
    return;
  }
  d.giris[k] = h;
  d.hata.delete(k);
  kareGuncelle(k);
  tanimDurumlari();
  if (tamamMi()) {
    bitir();
    return;
  }
  ilerle();
  adresYaz();
}

/** Sözcükte bir sonraki kareye; sözcük bittiyse sıradaki tanımın ilk boş karesine. */
function ilerle() {
  const s = etkinSozcuk();
  const kareler = sozcukKareleri(d.b, s);
  const i = kareler.indexOf(d.kare);
  // Önce bu sözcükte ilerideki boş kareye, yoksa bir sonraki kareye
  const bos = kareler.slice(i + 1).find((x) => !d.giris[x]);
  if (bos !== undefined) return sec(bos, s.yon);
  if (kareler.some((x) => !d.giris[x])) {
    if (i + 1 < kareler.length) return sec(kareler[i + 1], s.yon);
    return sec(kareler.find((x) => !d.giris[x]), s.yon);
  }
  tanimaGec(1, true);
}

function sil(geri) {
  if (d.bitti) return;
  const s = etkinSozcuk();
  const kareler = sozcukKareleri(d.b, s);
  let k = d.kare;
  if (geri && !d.giris[k]) {
    const i = kareler.indexOf(k);
    if (i > 0) k = kareler[i - 1];
  }
  if (!d.acik.has(k)) {
    d.giris[k] = '';
    d.hata.delete(k);
    kareGuncelle(k);
  }
  sec(k, s.yon);
  tanimDurumlari();
  adresYaz();
}

/** Sıradaki (yon=1) ya da önceki (−1) tanım; bosOlan ise tamamlanmamış ilk tanıma atlar. */
function tanimaGec(adim, bosOlan = false) {
  const liste = d.b.sozcukler;
  const simdi = liste.indexOf(etkinSozcuk());
  for (let n = 1; n <= liste.length; n++) {
    const s = liste[(simdi + adim * n + liste.length * n) % liste.length];
    const kareler = sozcukKareleri(d.b, s);
    if (bosOlan && kareler.every((x) => d.giris[x])) continue;
    return sec(s.r * d.b.sutun + s.c, s.yon, true);
  }
}

function okla(dr, dc) {
  const yeniYon = dr ? DIKEY : YATAY;
  // Dik yöndeki ok önce yönü çevirir (kare bu yönde bir sözcüğe aitse)
  if (yeniYon !== d.yon && karedekiSozcukler(d.b, d.kare).some((s) => s.yon === yeniYon)) {
    d.yon = yeniYon;
    return vurgula();
  }
  let r = Math.floor(d.kare / d.b.sutun);
  let c = d.kare % d.b.sutun;
  for (;;) {
    r += dr;
    c += dc;
    if (r < 0 || c < 0 || r >= d.b.satir || c >= d.b.sutun) return;
    const k = r * d.b.sutun + c;
    if (d.b.cozum[k]) return sec(k, yeniYon);
  }
}

giris.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tus = e.key;
  let is = true;
  if (tus === 'ArrowLeft') okla(0, -1);
  else if (tus === 'ArrowRight') okla(0, 1);
  else if (tus === 'ArrowUp') okla(-1, 0);
  else if (tus === 'ArrowDown') okla(1, 0);
  else if (tus === 'Backspace') sil(true);
  else if (tus === 'Delete') sil(false);
  else if (tus === 'Tab') tanimaGec(e.shiftKey ? -1 : 1);
  else if (tus === ' ' || tus === 'Enter') {
    const diger = karedekiSozcukler(d.b, d.kare).find((s) => s.yon !== d.yon);
    if (diger) sec(d.kare, diger.yon);
  } else if (tus === 'Home' || tus === 'End') {
    const k = sozcukKareleri(d.b, etkinSozcuk());
    sec(tus === 'Home' ? k[0] : k.at(-1), d.yon);
  } else {
    const h = harfCevir(tus, HARFLER);
    if (h) harfYaz(h);
    else is = tus.length === 1; // Türk alfabesinde olmayan harfi yutar
  }
  if (is) e.preventDefault();
});
// Telefon klavyeleri keydown'da harfi vermez (key "Unidentified"): girdiyi kutudan okuyup boşalt.
giris.addEventListener('input', () => {
  const metin = giris.value;
  giris.value = '';
  for (const ch of metin) {
    const h = harfCevir(ch, HARFLER);
    if (h) harfYaz(h);
  }
});

izgaraEl.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.kare[data-k]');
  if (!el) return;
  e.preventDefault();
  const k = Number(el.dataset.k);
  if (k === d.kare) {
    const diger = karedekiSozcukler(d.b, k).find((s) => s.yon !== d.yon);
    if (diger) d.yon = diger.yon;
  }
  sec(k, d.yon);
  giris.focus({ preventScroll: true });
});

for (const b of document.querySelectorAll('.turkce [data-harf]')) {
  b.addEventListener('pointerdown', (e) => e.preventDefault()); // odak kutuda kalsın
  b.addEventListener('click', () => {
    harfYaz(b.dataset.harf);
    giris.focus({ preventScroll: true });
  });
}

// ---------- Yardım ve denetim ----------
function harfAc(kareler) {
  if (d.bitti) return;
  let n = 0;
  for (const k of kareler) {
    if (d.giris[k] === d.b.cozum[k] && !d.hata.has(k)) continue;
    d.giris[k] = d.b.cozum[k];
    d.acik.add(k);
    d.hata.delete(k);
    kareGuncelle(k);
    n++;
  }
  tanimDurumlari();
  if (tamamMi()) return bitir();
  vurgula();
  adresYaz();
  return n;
}
$('#harf-ac').addEventListener('click', () => {
  harfAc([d.kare]);
  ilerle();
  giris.focus({ preventScroll: true });
});
$('#sozcuk-ac').addEventListener('click', () => {
  harfAc(sozcukKareleri(d.b, etkinSozcuk()));
  giris.focus({ preventScroll: true });
});
$('#denetle').addEventListener('click', () => {
  d.hata.clear();
  let dolu = 0;
  d.b.cozum.forEach((c, k) => {
    if (!c) return;
    if (d.giris[k]) dolu++;
    if (d.giris[k] && d.giris[k] !== c) d.hata.add(k);
    kareGuncelle(k);
  });
  duyur(d.hata.size ? `${d.hata.size} yanlış harf işaretlendi.` : dolu ? 'Yazdıkların doğru.' : 'Henüz harf yazılmadı.');
  giris.focus({ preventScroll: true });
});
$('#temizle').addEventListener('click', () => {
  if (!confirm('Bütün harfler silinsin mi?')) return;
  d.giris = d.b.cozum.map(() => '');
  d.acik.clear();
  d.hata.clear();
  d.b.cozum.forEach((c, k) => c && kareGuncelle(k));
  tanimDurumlari();
  adresYaz(true);
  giris.focus({ preventScroll: true });
});

function tamamMi() {
  return d.b.cozum.every((c, k) => !c || d.giris[k] === c);
}

function bitir(sessiz = false) {
  d.bitti = true;
  vurgula();
  adresYaz(true);
  const acilan = d.acik.size;
  const metin = `${sureYaz(d.sure)} sürede, ${d.b.sozcukler.length} sözcük${acilan ? `; ${acilan} harf açtırıldı` : ', hiç harf açtırmadan'}.`;
  $('#bitti-metin').textContent = metin;
  $('#bitti').hidden = false;
  document.body.classList.toggle('kutla', !azHareket && !sessiz);
  if (!sessiz) duyur(`Bulmaca tamamlandı: ${metin}`);
}

function duyur(m) {
  duyuru.textContent = '';
  requestAnimationFrame(() => { duyuru.textContent = m; });
}

// ---------- Süre ----------
function sureYaz(s) {
  s = Math.floor(s);
  const sa = Math.floor(s / 3600);
  const dk = Math.floor((s % 3600) / 60);
  const sn = String(s % 60).padStart(2, '0');
  return sa ? `${sa}:${String(dk).padStart(2, '0')}:${sn}` : `${dk}:${sn}`;
}
let son = performance.now();
setInterval(() => {
  const simdi = performance.now();
  // Sekme görünmüyorken ya da bulmaca bitmişken süre işlemez
  if (!d.bitti && document.visibilityState === 'visible') d.sure += Math.min(2, (simdi - son) / 1000);
  son = simdi;
  $('#sure').textContent = sureYaz(d.sure);
}, 1000);
addEventListener('pagehide', () => adresYaz(true));
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') adresYaz(true);
});

// ---------- Yeni bulmaca ----------
function yeni(boyut = d.boyut) {
  kur({ boyut, tohum: '' });
  giris.focus({ preventScroll: true });
  duyur(`Yeni ${boyut}×${boyut} bulmaca: ${d.b.sozcukler.length} sözcük.`);
}
$('#yeni').addEventListener('click', () => yeni());
$('#bitti-yeni').addEventListener('click', () => yeni());
$('#bitti-kapat').addEventListener('click', () => { $('#bitti').hidden = true; giris.focus({ preventScroll: true }); });
$('#boyut').addEventListener('change', (e) => yeni(Number(e.target.value)));
addEventListener('hashchange', () => {
  const a = adresOku();
  if (a.tohum && (a.tohum !== d.tohum || a.boyut !== d.boyut)) kur(a);
});

// Otomatik denemeler ve konsoldan oynamak için
window.bulmaca = { d, kur, harfYaz, tamamMi };

const ilk = adresOku();
kur(ilk);
