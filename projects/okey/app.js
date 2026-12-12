// Okey: ıstaka, dizme, çözücü ve aynı çözücüyle oynayan üç rakip.
import {
  tas, tasAdi, okeyMi, dagit, coz, ciftSay, bittiMi, enIyiAtis, grupTuru,
  istakayaDiz, seriDiz, ciftDiz, cozucuDiz, istakaObekleri,
} from './okey-kural.js';

const $ = (s) => document.querySelector(s);
const SUTUN = 15;
const AD = ['Sen', 'Sağ', 'Karşı', 'Sol'];
const AD_E = ['', "Sağ'ın", "Karşı'nın", "Sol'un"];
const azHareket = matchMedia('(prefers-reduced-motion: reduce)');

const S = {
  tohum: 0,
  okey: null,
  gosterge: 0,
  deste: [],
  eller: [[], [], [], []],     // rakiplerin elleri (0 kullanılmaz; senin elin ıstakada)
  yuva: new Array(SUTUN * 2).fill(null),
  atik: [[], [], [], []],
  sira: 0,
  asama: 'at',                 // cek | at | bekle | bitti
  secili: -1,
  yeni: -1,
  ipucu: -1,
  skor: [0, 0, 0, 0, 0],
  oyun: 0,                     // yeni elde eski zamanlayıcılar dursun
};

const elim = () => S.yuva.filter((x) => x !== null);
const yeniTohum = () => (crypto.getRandomValues(new Uint32Array(1))[0] % 9000000) + 1000000;
const bekle = (ms) => new Promise((r) => setTimeout(r, azHareket.matches ? ms * 0.5 : ms));

// ---------- Taş görünümü ----------
function tasEl(id, olcek) {
  const d = document.createElement('span');
  const t = tas(id);
  d.className = 'tas';
  if (t.sahte) {
    d.classList.add('sahte');
    d.textContent = '✿';
  } else {
    d.classList.add(`r${t.renk}`);
    d.textContent = String(t.sayi);
    if (S.okey && okeyMi(id, S.okey)) d.classList.add('okey');
  }
  if (olcek) d.style.setProperty('--olcek', String(olcek));
  d.setAttribute('role', 'img');
  d.setAttribute('aria-label', tasAdi(id, S.okey));
  return d;
}

// ---------- Istaka ----------
const istaka = $('#istaka');
const yuvalar = [];
for (let i = 0; i < SUTUN * 2; i++) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'yuva';
  b.dataset.i = String(i);
  b.tabIndex = i === 0 ? 0 : -1;
  b.setAttribute('role', 'gridcell');
  istaka.append(b);
  yuvalar.push(b);
}

function istakaCiz() {
  // geçerli öbeklerin altı çizilir
  const iyi = new Set();
  for (let s = 0; s < 2; s++) {
    let bas = -1;
    for (let x = 0; x <= SUTUN; x++) {
      const i = s * SUTUN + x;
      const dolu = x < SUTUN && S.yuva[i] !== null;
      if (dolu && bas < 0) bas = x;
      if (!dolu && bas >= 0) {
        const ids = S.yuva.slice(s * SUTUN + bas, i);
        if (grupTuru(ids, S.okey)) for (let k = bas; k < x; k++) iyi.add(s * SUTUN + k);
        bas = -1;
      }
    }
  }
  yuvalar.forEach((b, i) => {
    const id = S.yuva[i];
    b.replaceChildren();
    b.classList.toggle('secili', i === S.secili);
    b.classList.toggle('obek-iyi', iyi.has(i));
    const yer = `${i < SUTUN ? 'üst' : 'alt'} sıra ${(i % SUTUN) + 1}. yuva`;
    if (id === null) {
      b.setAttribute('aria-label', `${yer}: boş`);
      return;
    }
    const t = tasEl(id);
    if (id === S.yeni) t.classList.add('yeni');
    if (id === S.ipucu) t.classList.add('ipucu');
    t.removeAttribute('role');
    t.removeAttribute('aria-label');
    b.append(t);
    b.setAttribute('aria-label', `${yer}: ${tasAdi(id, S.okey)}${i === S.secili ? ', seçili' : ''}${iyi.has(i) ? ', dizili' : ''}`);
  });
}

function bosYuva(tercih = 'sag') {
  if (tercih === 'sag') {
    // alt sıranın sonundan başla: çekilen taş göze çarpsın
    for (let i = SUTUN * 2 - 1; i >= 0; i--) if (S.yuva[i] === null) return i;
  }
  return S.yuva.indexOf(null);
}

// ---------- Çizim ----------
function ciz() {
  istakaCiz();
  $('#gosterge').replaceChildren(tasEl(S.gosterge));
  // okeyin kendisi: aynı renk bir üstü (gösterilen bir örnek taş)
  const okeyId = S.okey.renk * 26 + (S.okey.sayi - 1) * 2;
  const ok = tasEl(okeyId);
  $('#okey').replaceChildren(ok);
  $('#deste-sayi').textContent = `${S.deste.length}`;
  const cekebilir = S.sira === 0 && S.asama === 'cek';
  const deste = $('#deste');
  deste.disabled = !cekebilir;
  deste.classList.toggle('cekilebilir', cekebilir);
  deste.setAttribute('aria-label', `Desteden çek, ${S.deste.length} taş kaldı`);
  // yandaki taş: Sol'un son attığı
  const yanT = S.atik[3].at(-1);
  const yan = $('#yan');
  yan.replaceChildren(...(yanT === undefined ? [] : [tasEl(yanT)]));
  yan.classList.toggle('bos', yanT === undefined);
  yan.disabled = !(cekebilir && yanT !== undefined);
  yan.classList.toggle('alinabilir', !yan.disabled);
  yan.setAttribute('aria-label', yanT === undefined ? 'Yanda taş yok' : `Sol'un attığı ${tasAdi(yanT, S.okey)} taşını al`);
  const atT = S.atik[0].at(-1);
  const atik = $('#atik');
  atik.replaceChildren(...(atT === undefined ? [] : [tasEl(atT)]));
  atik.classList.toggle('bos', atT === undefined);
  atik.disabled = !(S.sira === 0 && S.asama === 'at' && S.secili >= 0);
  // rakipler
  for (const kart of document.querySelectorAll('.rakip')) {
    const p = Number(kart.dataset.oyuncu);
    kart.classList.toggle('sirada', S.sira === p && S.asama !== 'bitti');
    kart.querySelector('.adet').textContent = `${S.eller[p].length} taş`;
    const son = S.atik[p].at(-1);
    kart.querySelector('.atti').replaceChildren(...(son === undefined ? [] : [tasEl(son, 0.8)]));
    let acik = kart.querySelector('.acik-el');
    if ($('#acik-oyna').checked) {
      if (!acik) {
        acik = document.createElement('div');
        acik.className = 'acik-el';
        kart.append(acik);
      }
      acik.replaceChildren(...cozucuDiz(S.eller[p], S.okey).flatMap((o, i) => [...(i ? [bosluk()] : []), ...o.map((id) => tasEl(id, 0.62))]));
    } else acik?.remove();
  }
  // düğmeler
  $('#at').disabled = !(S.sira === 0 && S.asama === 'at' && S.secili >= 0);
  $('#bitir').disabled = !(S.sira === 0 && S.asama === 'at');
  cozumYaz();
}

function bosluk() {
  const s = document.createElement('span');
  s.style.width = '6px';
  return s;
}

/** Çözücü sayacı: elin şu anki en iyi dizilimi. 15 taşta en iyi atıştan sonraki. */
function cozumYaz() {
  const el = elim();
  const kutu = $('#cozum');
  kutu.classList.toggle('gizli', !$('#cozucu-goster').checked);
  if (!el.length) return;
  let kapsam;
  let cift;
  if (el.length === 15) {
    const a = enIyiAtis(el, S.okey);
    kapsam = a.kapsam;
    cift = a.cift;
  } else {
    kapsam = coz(el, S.okey).kapsam;
    cift = ciftSay(el, S.okey);
  }
  $('#c-dizili').textContent = `${kapsam}/14`;
  $('#c-cift').textContent = `${cift}/7`;
  $('#c-acik').textContent = `${14 - kapsam}`;
}

function durumYaz(metin, iyi = false) {
  const d = $('#durum');
  d.textContent = metin || ' ';
  d.classList.toggle('iyi', iyi);
}
const duyur = (m) => ($('#status').textContent = m);

// ---------- El ----------
function yeniEl(tohum = yeniTohum()) {
  S.oyun++;
  S.tohum = tohum;
  const d = dagit(tohum, 4, 0);
  S.okey = d.okey;
  S.gosterge = d.gosterge;
  S.deste = d.deste;
  S.eller = [[], d.eller[1], d.eller[2], d.eller[3]];
  S.atik = [[], [], [], []];
  S.yuva = new Array(SUTUN * 2).fill(null);
  d.eller[0].forEach((id, i) => (S.yuva[i < 13 ? i : SUTUN + i - 13] = id));
  S.sira = 0;
  S.asama = 'at';
  S.secili = -1;
  S.yeni = -1;
  S.ipucu = -1;
  $('#bitis').hidden = true;
  $('#oneri').textContent = ' ';
  history.replaceState(null, '', `#el=${tohum}`);
  ciz();
  durumYaz(`Sen başlıyorsun: 15 taşın var. Diz, sonra bir taş at. Okey ${tasAdi(S.okey.renk * 26 + (S.okey.sayi - 1) * 2)}.`);
  duyur(`Yeni el. Gösterge ${tasAdi(S.gosterge)}, okey ${tasAdi(S.okey.renk * 26 + (S.okey.sayi - 1) * 2)}.`);
}

function cek(kaynak) {
  if (S.sira !== 0 || S.asama !== 'cek') return;
  let id;
  if (kaynak === 'yan') {
    if (!S.atik[3].length) return;
    id = S.atik[3].pop();
  } else {
    if (!S.deste.length) return berabere();
    id = S.deste.pop();
  }
  const i = bosYuva();
  S.yuva[i] = id;
  S.yeni = id;
  S.ipucu = -1;
  S.asama = 'at';
  S.secili = -1;
  ciz();
  durumYaz(`${kaynak === 'yan' ? 'Yandan' : 'Desteden'} ${tasAdi(id, S.okey)} geldi. Bir taş seç ve at; el bittiyse Bitir.`);
  duyur(`${tasAdi(id, S.okey)} çektin, ${i < SUTUN ? 'üst' : 'alt'} sıra ${(i % SUTUN) + 1}. yuvaya kondu.`);
}

function at(i = S.secili) {
  if (S.sira !== 0 || S.asama !== 'at' || i < 0 || S.yuva[i] === null) return;
  const id = S.yuva[i];
  S.yuva[i] = null;
  S.atik[0].push(id);
  S.secili = -1;
  S.yeni = -1;
  S.ipucu = -1;
  S.asama = 'bekle';
  $('#oneri').textContent = ' ';
  duyur(`${tasAdi(id, S.okey)} attın.`);
  rakiplerOynasin();
}

function bitir() {
  if (S.sira !== 0 || S.asama !== 'at') return;
  if (S.secili < 0) {
    durumYaz('Bitirmek için önce atacağın taşı seç.');
    return;
  }
  const atilan = S.yuva[S.secili];
  const kalan = elim().filter((x) => x !== atilan);
  const tur = bittiMi(kalan, S.okey);
  if (!tur) {
    const k = coz(kalan, S.okey).kapsam;
    durumYaz(`Bu el henüz bitmiyor: ${tasAdi(atilan, S.okey)} atılınca ${14 - k} taş açıkta kalıyor.`);
    return;
  }
  S.yuva[S.secili] = null;
  S.atik[0].push(atilan);
  S.secili = -1;
  kazandi(0, kalan, atilan, tur);
}

// ---------- Rakipler ----------
async function rakiplerOynasin() {
  const oyun = S.oyun;
  for (let p = 1; p <= 3; p++) {
    S.sira = p;
    ciz();
    durumYaz(`${AD[p]} düşünüyor…`);
    await bekle(650);
    if (oyun !== S.oyun) return;
    const sonuc = rakipHamlesi(p);
    if (oyun !== S.oyun || S.asama === 'bitti') return;
    ciz();
    duyur(sonuc);
    await bekle(350);
    if (oyun !== S.oyun) return;
  }
  S.sira = 0;
  S.asama = 'cek';
  ciz();
  const yanT = S.atik[3].at(-1);
  durumYaz(`Sıra sende: desteden çek${yanT === undefined ? '' : ` ya da Sol'un attığı ${tasAdi(yanT, S.okey)} taşını al`}.`);
}

/** Bir rakibin hamlesi: yan taş dizilimi iyileştiriyorsa al, yoksa desteden çek; en iyi taşı at ya da bitir. */
function rakipHamlesi(p) {
  const el = S.eller[p];
  const once = (p + 3) % 4;
  const yanT = S.atik[once].at(-1);
  let aldi;
  let nereden = 'desteden çekti';
  if (yanT !== undefined) {
    const simdi = coz(el, S.okey).kapsam;
    const ile = enIyiAtis([...el, yanT], S.okey);
    if (ile.bitis || (ile.kapsam > simdi && ile.at !== yanT)) {
      aldi = S.atik[once].pop();
      nereden = `yandan ${tasAdi(aldi, S.okey)} aldı`;
    }
  }
  if (aldi === undefined) {
    if (!S.deste.length) {
      berabere();
      return 'Deste bitti.';
    }
    aldi = S.deste.pop();
  }
  el.push(aldi);
  const a = enIyiAtis(el, S.okey);
  el.splice(el.indexOf(a.at), 1);
  S.atik[p].push(a.at);
  if (a.bitis) {
    kazandi(p, [...el], a.at, a.bitis);
    return `${AD[p]} eli bitirdi.`;
  }
  return `${AD[p]} ${nereden}, ${tasAdi(a.at, S.okey)} attı.`;
}

// ---------- Bitiş ----------
function kazandi(p, kalan, atilan, tur) {
  S.asama = 'bitti';
  S.skor[p]++;
  skorYaz();
  ciz();
  const okeyle = okeyMi(atilan, S.okey);
  $('#bitis-baslik').textContent = p === 0 ? 'Eli bitirdin!' : `${AD[p]} eli bitirdi`;
  $('#bitis-metin').textContent = `${tur === 'cift' ? 'Yedi çiftle' : 'Perler ve serilerle'}${okeyle ? ', üstelik okey atarak' : ''}. ${S.deste.length} taş destede kaldı.`;
  const obekler = tur === 'cift' ? ciftDiz(kalan, S.okey) : cozucuDiz(kalan, S.okey);
  const kutu = $('#bitis-el');
  kutu.replaceChildren(
    ...obekler.map((o) => {
      const d = document.createElement('div');
      d.className = 'obek';
      d.append(...o.map((id) => tasEl(id)));
      return d;
    }),
  );
  const at = document.createElement('div');
  at.className = 'obek atilan';
  at.title = 'Atılan taş';
  at.append(tasEl(atilan));
  kutu.append(at);
  $('#bitis').hidden = false;
  $('#bitis-yeni').focus();
  durumYaz(p === 0 ? 'El bitti, kazandın.' : `${AD[p]} kazandı.`, p === 0);
  duyur(`${$('#bitis-baslik').textContent}. ${$('#bitis-metin').textContent}`);
}

function berabere() {
  S.asama = 'bitti';
  S.skor[4]++;
  skorYaz();
  ciz();
  $('#bitis-baslik').textContent = 'Deste bitti';
  $('#bitis-metin').textContent = 'Kimse eli bitiremedi; el berabere.';
  $('#bitis-el').replaceChildren();
  $('#bitis').hidden = false;
  $('#bitis-yeni').focus();
  durumYaz('Deste bitti, el berabere.');
}

function skorYaz() {
  S.skor.forEach((n, i) => ($(`#sk-${i}`).textContent = String(n)));
}

// ---------- Dizme ----------
function diz(nasil) {
  const el = elim();
  const obekler = nasil === 'seri' ? seriDiz(el, S.okey) : nasil === 'cift' ? ciftDiz(el, S.okey) : cozucuDiz(el, S.okey);
  S.yuva = istakayaDiz(obekler, SUTUN);
  S.secili = -1;
  ciz();
  const n = istakaObekleri(S.yuva).filter((o) => grupTuru(o, S.okey)).length;
  duyur(`${nasil === 'seri' ? 'Seri' : nasil === 'cift' ? 'Çift' : 'Çözücü'} dizdi: ${n} geçerli öbek.`);
}

function ipucu() {
  const el = elim();
  if (S.asama === 'cek') {
    const yanT = S.atik[3].at(-1);
    const simdi = coz(el, S.okey).kapsam;
    if (yanT !== undefined) {
      const ile = enIyiAtis([...el, yanT], S.okey);
      if (ile.bitis) return oneri(`Yandaki ${tasAdi(yanT, S.okey)} eli bitiriyor: al!`);
      if (ile.kapsam > simdi) return oneri(`Yandaki ${tasAdi(yanT, S.okey)} işine yarar: dizili taş ${simdi}'dan ${ile.kapsam}'a çıkar.`);
    }
    return oneri(`Desteden çek${yanT === undefined ? '' : ': yandaki taş dizilimini iyileştirmiyor'}.`);
  }
  if (S.asama !== 'at') return oneri('Sıranı bekle.');
  const a = enIyiAtis(el, S.okey);
  S.ipucu = a.at;
  S.secili = S.yuva.indexOf(a.at);
  ciz();
  if (a.bitis) oneri(`Bitirebilirsin! ${tasAdi(a.at, S.okey)} seçili, Bitir'e bas.`);
  else oneri(`${tasAdi(a.at, S.okey)} at: kalan 14 taşın ${a.kapsam} tanesi dizili olur.`);
}
function oneri(m) {
  $('#oneri').textContent = m;
  duyur(m);
}

// ---------- Seçme ve taşıma ----------
function yuvaTikla(i) {
  if (S.asama === 'bitti') return;
  if (S.secili < 0) {
    if (S.yuva[i] !== null) S.secili = i;
  } else if (S.secili === i) {
    S.secili = -1;
  } else {
    [S.yuva[i], S.yuva[S.secili]] = [S.yuva[S.secili], S.yuva[i]];
    S.secili = -1;
  }
  S.ipucu = -1;
  ciz();
}

let surukle = null;      // { i, x, y, hayalet, hedef }
let tikBastir = false;
istaka.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.yuva');
  if (!b || e.button > 0 || S.asama === 'bitti') return;
  const i = Number(b.dataset.i);
  if (S.yuva[i] === null) return;
  surukle = { i, x: e.clientX, y: e.clientY, hayalet: null, hedef: null, id: e.pointerId };
});
addEventListener('pointermove', (e) => {
  if (!surukle || e.pointerId !== surukle.id) return;
  if (!surukle.hayalet) {
    if (Math.hypot(e.clientX - surukle.x, e.clientY - surukle.y) < 6) return;
    const h = tasEl(S.yuva[surukle.i]);
    h.classList.add('surukle');
    document.body.append(h);
    surukle.hayalet = h;
    S.secili = -1;
    yuvalar[surukle.i].querySelector('.tas')?.style.setProperty('opacity', '0.3');
  }
  surukle.hayalet.style.left = `${e.clientX}px`;
  surukle.hayalet.style.top = `${e.clientY}px`;
  const altta = document.elementFromPoint(e.clientX, e.clientY);
  const hedef = altta?.closest('.yuva, #atik-kutu') ?? null;
  if (hedef !== surukle.hedef) {
    surukle.hedef?.classList.remove('hedef');
    surukle.hedef?.querySelector('#atik')?.classList.remove('birak');
    surukle.hedef = hedef;
    if (hedef?.id === 'atik-kutu') {
      if (S.sira === 0 && S.asama === 'at') hedef.querySelector('#atik').classList.add('birak');
    } else hedef?.classList.add('hedef');
  }
});
function surukleBitir(e) {
  if (!surukle || e.pointerId !== surukle.id) return;
  const s = surukle;
  surukle = null;
  if (!s.hayalet) return;
  s.hayalet.remove();
  s.hedef?.classList.remove('hedef');
  s.hedef?.querySelector('#atik')?.classList.remove('birak');
  tikBastir = true;
  setTimeout(() => (tikBastir = false), 0);
  if (e.type === 'pointerup' && s.hedef) {
    if (s.hedef.id === 'atik-kutu') {
      if (S.sira === 0 && S.asama === 'at') return at(s.i);
    } else {
      const j = Number(s.hedef.dataset.i);
      [S.yuva[j], S.yuva[s.i]] = [S.yuva[s.i], S.yuva[j]];
    }
  }
  ciz();
}
addEventListener('pointerup', surukleBitir);
addEventListener('pointercancel', surukleBitir);

istaka.addEventListener('click', (e) => {
  const b = e.target.closest('.yuva');
  if (!b || tikBastir) return;
  yuvaTikla(Number(b.dataset.i));
});

// yuvalar arasında oklarla gezinme (tek sekme durağı)
istaka.addEventListener('keydown', (e) => {
  const b = e.target.closest('.yuva');
  if (!b) return;
  const i = Number(b.dataset.i);
  const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -SUTUN, ArrowDown: SUTUN, Home: -(i % SUTUN), End: SUTUN - 1 - (i % SUTUN) }[e.key];
  if (d === undefined) return;
  e.preventDefault();
  const j = Math.max(0, Math.min(SUTUN * 2 - 1, i + d));
  yuvalar[i].tabIndex = -1;
  yuvalar[j].tabIndex = 0;
  yuvalar[j].focus();
});

// ---------- Düğmeler ve tuşlar ----------
$('#yeni').addEventListener('click', () => yeniEl());
$('#bitis-yeni').addEventListener('click', () => yeniEl());
$('#deste').addEventListener('click', () => cek('deste'));
$('#yan').addEventListener('click', () => cek('yan'));
$('#atik').addEventListener('click', () => at());
$('#at').addEventListener('click', () => at());
$('#bitir').addEventListener('click', bitir);
$('#ipucu').addEventListener('click', ipucu);
$('#seri-diz').addEventListener('click', () => diz('seri'));
$('#cift-diz').addEventListener('click', () => diz('cift'));
$('#cozucu-diz').addEventListener('click', () => diz('cozucu'));
$('#cozucu-goster').addEventListener('change', cozumYaz);
$('#acik-oyna').addEventListener('change', ciz);
$('#kurallar').addEventListener('click', () => $('#kural-penceresi').showModal());
$('#share').addEventListener('click', async () => {
  const kutu = $('#sharebox');
  const girdi = $('#share-link');
  girdi.value = `${location.origin}${location.pathname}#el=${S.tohum}`;
  kutu.hidden = false;
  girdi.select();
  try {
    await navigator.clipboard.writeText(girdi.value);
    duyur('Bu elin bağlantısı kopyalandı: aynı taşlar, aynı rakipler.');
  } catch {
    duyur('Bağlantı kutuda; kopyalayabilirsin.');
  }
});

addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('#bitis').hidden) {
    $('#bitis').hidden = true;
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input, textarea') || $('#kural-penceresi').open) return;
  const k = e.key.toLocaleLowerCase('tr');
  const eylem = {
    n: () => yeniEl(),
    a: () => at(),
    b: () => bitir(),
    i: ipucu,
    'ı': ipucu,
    d: () => cek('deste'),
    y: () => cek('yan'),
    1: () => diz('seri'),
    2: () => diz('cift'),
    3: () => diz('cozucu'),
  }[k];
  if (!eylem) return;
  e.preventDefault();
  eylem();
});

// ---------- Başlangıç ----------
const q = new URLSearchParams(location.hash.slice(1));
const t = Number(q.get('el'));
yeniEl(Number.isInteger(t) && t > 0 && t < 2 ** 32 ? t : undefined);
