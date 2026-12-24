import { KARA, ISIKLAR, SINIR } from './veri.js';
import { RENKLER, KARAKTER_ADI, ritim, durum, gosterim, faz } from './ritim.js';

const $ = (s) => document.querySelector(s);
const tuval = $('#harita');
const ctx = tuval.getContext('2d');
const kara = document.createElement('canvas');
const kctx = kara.getContext('2d');
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- izdüşüm (Mercator; birim derece) ----------
const D = Math.PI / 180;
const mY = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * D) / 2)) / D;
const mYters = (y) => (2 * Math.atan(Math.exp(y * D)) - Math.PI / 2) / D;
const gorus = { cx: 33.5, cy: mY(39), k: 70 };
let W = 0;
let H = 0;
let dpr = 1;
const ekranX = (lon) => (lon - gorus.cx) * gorus.k + W / 2;
const ekranY = (my) => (gorus.cy - my) * gorus.k + H / 2;
let KMIN = 25;
const KMAX = 9000;

/** Görüş kırpma kutusunun (SINIR) dışına taşmasın: orada kara verisi yok. */
function sinirla() {
  const pay = 0.5;
  const [x0, y0, x1, y1] = [SINIR[0] + pay, mY(SINIR[1] + pay), SINIR[2] - pay, mY(SINIR[3] - pay)];
  KMIN = Math.max(W / (x1 - x0), H / (y1 - y0));
  gorus.k = Math.min(KMAX, Math.max(KMIN, gorus.k));
  const yw = W / 2 / gorus.k;
  const yh = H / 2 / gorus.k;
  gorus.cx = Math.min(x1 - yw, Math.max(x0 + yw, gorus.cx));
  gorus.cy = Math.min(y1 - yh, Math.max(y0 + yh, gorus.cy));
}

// ---------- ışık kayıtları ----------
const kayitlar = ISIKLAR.map((k) => {
  const isiklar = k.l.map((i) => ({ ...i, r: ritim(i) }));
  const ana = isiklar.reduce((en, i) => (!en || (i.m || 0) > (en.m || 0) ? i : en), null);
  const ad = k.n || k.yer || (k.r ? `Işık ${k.r}` : 'Adsız ışık');
  return { ...k, isiklar, ana, ad, my: mY(k.y), faz: faz(k.i), ara: `${trKucuk(ad)} ${trKucuk(k.yer || '')} ${trKucuk(k.r || '')}` };
});
const kimlikle = new Map(kayitlar.map((k) => [k.i, k]));
$('#fener-sayi').textContent = kayitlar.filter((k) => k.f).length;
$('#kesin').textContent = kayitlar.filter((k) => k.isiklar.some((i) => i.r && i.r.kaynak === 'veri')).length;

function trKucuk(s) {
  return s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
}

// ---------- durum ----------
let goster = 'tum';
let secili = null;
let duraklat = azHareket;
let zaman = 0;
let kirli = true;
let uzerinde = null;

// ---------- parıltı imgeleri ----------
const imgeler = {};
function imge(renk) {
  if (imgeler[renk]) return imgeler[renk];
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.12, renk);
  r.addColorStop(0.34, renk + '80');
  r.addColorStop(0.65, renk + '20');
  r.addColorStop(1, renk + '00');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  imgeler[renk] = c;
  return c;
}
const renkKodu = (isik, sira) => (RENKLER[(isik.c || [])[sira]] || RENKLER.W).isik;

// ---------- boyut ----------
function boyutla() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = innerWidth;
  H = innerHeight;
  for (const c of [tuval, kara]) {
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
  }
  tuval.style.width = `${W}px`;
  tuval.style.height = `${H}px`;
  kirli = true;
}

function sigdir() {
  const dar = W <= 720;
  const sol = dar ? 8 : 340;
  const ust = dar ? 130 : 24;
  const alt = dar ? 40 : 24;
  const [x0, x1, y0, y1] = [25.9, 41.9, mY(35.7), mY(42.2)];
  const k = Math.min((W - sol - 24) / (x1 - x0), (H - ust - alt) / (y1 - y0));
  gorus.k = Math.max(KMIN, k);
  gorus.cx = (x0 + x1) / 2 - (sol - 24) / 2 / gorus.k;
  gorus.cy = (y0 + y1) / 2 + (ust - alt) / 2 / gorus.k;
}

// ---------- kara katmanı ----------
function karaCiz() {
  sinirla();
  kctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  kctx.clearRect(0, 0, W, H);
  const g = kctx.createRadialGradient(W * 0.55, H * 0.45, 0, W * 0.55, H * 0.45, Math.max(W, H) * 0.8);
  g.addColorStop(0, '#0b1d3d');
  g.addColorStop(1, '#050d1f');
  kctx.fillStyle = g;
  kctx.fillRect(0, 0, W, H);

  izgara();

  kctx.beginPath();
  for (const halka of KARA) {
    for (let i = 0; i < halka.length; i += 2) {
      const x = ekranX(halka[i] / 1000);
      const y = ekranY(mY(halka[i + 1] / 1000));
      if (i) kctx.lineTo(x, y);
      else kctx.moveTo(x, y);
    }
    kctx.closePath();
  }
  kctx.fillStyle = '#07090d';
  kctx.fill('evenodd');
  kctx.strokeStyle = 'rgba(140, 170, 220, 0.42)';
  kctx.lineWidth = 0.8;
  kctx.stroke();
}

function izgara() {
  const adimlar = [1 / 6, 0.5, 1, 2, 5];
  const adim = adimlar.find((a) => a * gorus.k >= 110) || 5;
  const lon0 = gorus.cx - W / 2 / gorus.k;
  const lon1 = gorus.cx + W / 2 / gorus.k;
  const lat0 = mYters(gorus.cy - H / 2 / gorus.k);
  const lat1 = mYters(gorus.cy + H / 2 / gorus.k);
  kctx.strokeStyle = 'rgba(120, 150, 200, 0.07)';
  kctx.lineWidth = 1;
  kctx.fillStyle = 'rgba(150, 170, 210, 0.38)';
  kctx.font = '10px ui-monospace, Menlo, monospace';
  kctx.beginPath();
  for (let lon = Math.ceil(lon0 / adim) * adim; lon < lon1; lon += adim) {
    const x = Math.round(ekranX(lon)) + 0.5;
    kctx.moveTo(x, 0);
    kctx.lineTo(x, H);
    kctx.fillText(derece(lon, 'D', 'B'), x + 4, H - 30);
  }
  for (let lat = Math.ceil(lat0 / adim) * adim; lat < lat1; lat += adim) {
    const y = Math.round(ekranY(mY(lat))) + 0.5;
    kctx.moveTo(0, y);
    kctx.lineTo(W, y);
    kctx.fillText(derece(lat, 'K', 'G'), W - 70, y - 4);
  }
  kctx.stroke();
}

function derece(v, art, eksi) {
  const a = Math.abs(v);
  let d = Math.floor(a + 1e-9);
  let dk = Math.round((a - d) * 60);
  if (dk === 60) {
    d++;
    dk = 0;
  }
  return `${d}°${dk ? `${String(dk).padStart(2, '0')}′` : ''} ${v >= 0 ? art : eksi}`;
}

function dm(v, art, eksi) {
  const a = Math.abs(v);
  const d = Math.floor(a);
  const dk = ((a - d) * 60).toFixed(1).padStart(4, '0').replace('.', ',');
  return `${d}°${dk}′ ${v >= 0 ? art : eksi}`;
}

// ---------- kare ----------
let sonKare = 0;
let gorunenSayi = 0;
function kare(simdi) {
  requestAnimationFrame(kare);
  if (simdi - sonKare < 31) return; // ~30 kare/s yeter, işlemciyi yormasın
  const dt = Math.min(0.1, (simdi - sonKare) / 1000);
  sonKare = simdi;
  if (!duraklat) zaman += dt;
  else if (!kirli) return;

  if (kirli) {
    karaCiz();
    kirli = false;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(kara, 0, 0, W, H);

  const zf = Math.min(2.6, Math.max(0.55, Math.sqrt(gorus.k / 70)));
  let say = 0;
  const etiketler = [];
  if (secili) seciliCiz(zf);
  ctx.globalCompositeOperation = 'lighter';
  for (const k of kayitlar) {
    if (goster === 'fener' && !k.f) continue;
    const x = ekranX(k.x);
    const y = ekranY(k.my);
    if (x < -40 || y < -40 || x > W + 40 || y > H + 40) continue;
    say++;
    k.sx = x;
    k.sy = y;
    let enIyi = null;
    for (const i of k.isiklar) {
      if (!i.r) continue;
      const d = durum(i.r, zaman + k.faz);
      if (d.acik && (!enIyi || d.yogunluk > enIyi.d.yogunluk)) enIyi = { i, d };
    }
    const m = k.ana.m || 3;
    if (enIyi) {
      const r = (2.4 + Math.sqrt(m) * 2.7) * zf * (k.f ? 1 : 0.72);
      ctx.globalAlpha = enIyi.d.yogunluk;
      ctx.drawImage(imge(renkKodu(enIyi.i, enIyi.d.renk)), x - r, y - r, r * 2, r * 2);
    } else {
      // sönük an: fenerin kulesi, liman ışığının direği; ritmi bilinmeyen ışık soluk ve kıpırtısız
      const bilinmez = k.isiklar.every((i) => !i.r);
      ctx.globalAlpha = bilinmez ? 0.35 : k.f ? 0.9 : 0.6;
      ctx.fillStyle = bilinmez ? renkKodu(k.ana, 0) : k.f ? '#46526a' : '#2a3346';
      const r = k.f ? 1.7 : gorus.k > 140 ? 1.1 : 0.8;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    if (k.f && (k.n || k.yer) && gorus.k > 260) etiketler.push(k);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = 'rgba(200, 212, 235, 0.62)';
  // etiketler menzil sırasıyla (kayıtlar öyle sıralı) yerleşir; çakışan atlanır
  const dolu = [];
  for (const k of etiketler) {
    const w = ctx.measureText(k.ad).width;
    const kutu = [k.sx + 6, k.sy - 17, k.sx + 10 + w, k.sy - 2];
    if (dolu.some((d) => kutu[0] < d[2] && kutu[2] > d[0] && kutu[1] < d[3] && kutu[3] > d[1])) continue;
    dolu.push(kutu);
    ctx.fillText(k.ad, k.sx + 7, k.sy - 6);
  }
  if (uzerinde && uzerinde !== secili && uzerinde.sx != null) {
    ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif';
    const metin = `${uzerinde.ad} · ${gosterim(uzerinde.ana)}`;
    const w = ctx.measureText(metin).width;
    ctx.fillStyle = 'rgba(5, 10, 20, 0.85)';
    ctx.fillRect(uzerinde.sx + 9, uzerinde.sy - 24, w + 12, 20);
    ctx.fillStyle = '#ffe1a8';
    ctx.fillText(metin, uzerinde.sx + 15, uzerinde.sy - 10);
  }

  if (say !== gorunenSayi) {
    gorunenSayi = say;
    $('#gorunen').textContent = say;
  }
  if (secili) seritleriCiz();
  sesGuncelle();
}

/** Seçili ışığın menzil çemberi ve sektörleri. */
function seciliCiz(zf) {
  const k = secili;
  const x = ekranX(k.x);
  const y = ekranY(k.my);
  const pxKm = gorus.k / (111.32 * Math.cos(k.y * D)); // 1 km kaç piksel
  for (const i of k.isiklar) {
    if (!i.m) continue;
    const R = i.m * 1.852 * pxKm;
    const renk = renkKodu(i, 0);
    const d = i.r ? durum(i.r, zaman + k.faz) : { acik: false, yogunluk: 0 };
    const sektorlu = i.a != null && i.b != null;
    ctx.beginPath();
    if (sektorlu) {
      // sektör, denizden ışığa bakılan kerterizlerle verilir; ışık ters yöne yayılır
      const a0 = ((i.a + 180 - 90) * D);
      let a1 = ((i.b + 180 - 90) * D);
      if (a1 <= a0) a1 += Math.PI * 2;
      ctx.moveTo(x, y);
      ctx.arc(x, y, R, a0, a1);
      ctx.closePath();
      ctx.fillStyle = renk + (d.acik ? '38' : '12');
      ctx.fill();
      ctx.strokeStyle = renk + '88';
      ctx.setLineDash([]);
    } else {
      ctx.arc(x, y, R, 0, Math.PI * 2);
      ctx.strokeStyle = renk + (d.acik ? 'aa' : '55');
      ctx.setLineDash([4, 6]);
      if (d.acik) {
        ctx.fillStyle = renk + '0d';
        ctx.fill();
      }
    }
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.beginPath();
  ctx.arc(x, y, 9 * Math.max(1, zf), 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 207, 122, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

// ---------- kart ----------
const kart = $('#kart');
function renkAdlari(isik) {
  return (isik.c || []).map((c) => (RENKLER[c] || { ad: c }).ad);
}

function sayiTr(x) {
  return String(Math.round(x * 100) / 100).replace('.', ',');
}

function aciklama(isik) {
  const renk = renkAdlari(isik);
  const tek = renk.length ? renk.join(' ve ') : 'renk bilgisi yok,';
  const p = isik.p ? `${sayiTr(isik.p)} saniyede` : '';
  const gr = String(isik.g || '');
  const n = /^\d+$/.test(gr) ? Number(gr) : 1;
  switch (isik.k) {
    case 'F': return `Sabit ${tek} ışık; hiç sönmez.`;
    case 'Fl': return gr.includes('+') ? `Her ${p} ${gr.split('+').join(' ve ')} çakışlık gruplar, ${tek}.` : `Her ${p} ${n} ${tek} çakış.`;
    case 'LFl': return `Her ${p} ${n > 1 ? `${n} ` : ''}uzun (2 saniyelik) ${tek} çakış.`;
    case 'Q': return isik.g ? `Her ${p} ${n} hızlı ${tek} çakış (saniyede bir).` : `Saniyede bir, kesintisiz ${tek} çakış.`;
    case 'VQ': return isik.g ? `Her ${p} ${n} çok hızlı ${tek} çakış.` : `Saniyede iki, kesintisiz ${tek} çakış.`;
    case 'Iso': return `${tek[0].toLocaleUpperCase('tr')}${tek.slice(1)} ışık eşit sürelerle yanar ve söner (${isik.p ? `${sayiTr(isik.p / 2)} + ${sayiTr(isik.p / 2)} s` : 'periyot yok'}).`;
    case 'Oc': return `${tek[0].toLocaleUpperCase('tr')}${tek.slice(1)} ışık çoğunlukla yanık; her ${p} ${n > 1 ? `${n} kez` : 'bir kez'} kısa kararır.`;
    case 'Mo': return `Mors alfabesiyle ${isik.g ? `“${isik.g}”` : '(harf bilinmiyor)'} harfini ${p ? `her ${p} ` : ''}yazar, ${tek}.`;
    case 'Al.Fl': return `${renk.join(' ve ')} çakışlar sırayla${p ? `, ${p} bir tur` : ''}.`;
    default: return `${KARAKTER_ADI[isik.k] || isik.k}${p ? `, ${p} bir tur` : ''}.`;
  }
}

function kaynakNotu(k) {
  const r = k.isiklar.map((i) => i.r);
  if (r.every((x) => !x)) return 'Bu ışığın verisinde periyot ya da grup eksik; ritim uydurulmadı, haritada kıpırtısız ve soluk görünür.';
  const notlar = [];
  if (r.some((x) => x && x.kaynak === 'veri')) notlar.push('Işık ve karanlık süreleri fener listesindeki ayrıntılı ritimden (OSM “sequence” etiketi).');
  if (r.some((x) => x && x.kaynak === 'iala' && !x.celiski)) notlar.push('Ayrıntılı ritim kayıtlı değil: karakter, grup ve periyot veriden; çakış süreleri IALA önerisine göre.');
  for (const i of k.isiklar) {
    if (i.r && i.r.celiski) notlar.push(`Verideki ritmin toplamı (${sayiTr(i.r.celiski)} s) periyotla (${sayiTr(i.p)} s) uyuşmuyor; periyot esas alındı.`);
  }
  if (k.isiklar.some((i) => !i.r) && r.some(Boolean)) notlar.push('Işıklardan birinin ritim verisi eksik; o ışık gösterilmiyor.');
  return notlar.join(' ');
}

function kartAc(k, { duyur = true } = {}) {
  secili = k;
  $('#kart-ad').textContent = k.ad;
  const yer = [];
  if (k.yer && k.yer !== k.ad) yer.push(k.yer);
  if (k.r) yer.push(`Fener listesi ${k.r}`);
  const yerP = $('#kart-yer');
  yerP.textContent = yer.length ? `${yer.join(' · ')} · ` : '';
  const koord = document.createElement('span');
  koord.className = 'koord';
  koord.textContent = `${dm(k.y, 'K', 'G')} ${dm(k.x, 'D', 'B')}`;
  yerP.append(koord);

  const kutu = $('#kart-isiklar');
  kutu.replaceChildren();
  for (const i of k.isiklar) {
    const d = document.createElement('div');
    d.className = 'isik';
    const g = document.createElement('p');
    g.className = 'gosterim';
    g.textContent = gosterim(i);
    const a = document.createElement('p');
    a.className = 'aciklama';
    a.textContent = aciklama(i);
    d.append(g, a);
    if (i.a != null && i.b != null) {
      const s = document.createElement('p');
      s.className = 'sektor';
      s.textContent = `Sektör: denizden ${sayiTr(i.a)}°–${sayiTr(i.b)}° kerterizinde görünür`;
      d.append(s);
    }
    if (i.r) {
      const c = document.createElement('canvas');
      c.className = 'serit';
      c.setAttribute('role', 'img');
      c.setAttribute('aria-label', seritMetni(i));
      i.serit = c;
      const o = document.createElement('div');
      o.className = 'serit-olcek';
      const per = i.r.periyot;
      o.innerHTML = `<span>0</span><span>${per ? `${sayiTr(per / 2)} s` : ''}</span><span>${per ? `${sayiTr(per)} s` : 'sürekli'}</span>`;
      d.append(c, o);
    }
    kutu.append(d);
  }

  const olgu = $('#kart-olgu');
  olgu.replaceChildren();
  const ekle = (dt, dd) => {
    const w = document.createElement('div');
    w.innerHTML = '<dt></dt><dd></dd>';
    w.firstChild.textContent = dt;
    w.lastChild.textContent = dd;
    olgu.append(w);
  };
  ekle('Tür', k.f ? 'Fener' : 'Liman / seyir ışığı');
  const h = k.isiklar.find((i) => i.h)?.h;
  if (h) ekle('Odak yüksekliği', `${sayiTr(h)} m`);
  if (k.ana.m) ekle('Menzil', `${sayiTr(k.ana.m)} deniz mili · ${Math.round(k.ana.m * 1.852)} km`);
  if (k.ana.r && k.ana.r.periyot) ekle('Periyot', `${sayiTr(k.ana.r.periyot)} s`);

  $('#kart-not').textContent = kaynakNotu(k);
  $('#osm').href = `https://www.openstreetmap.org/${{ n: 'node', w: 'way', r: 'relation' }[k.i[0]]}/${k.i.slice(1)}`;
  $('#dinle').disabled = !k.ana.r;
  kart.hidden = false;
  if (duyur) $('#durum').textContent = `${k.ad}: ${gosterim(k.ana)}. ${aciklama(k.ana)}`;
  hashYaz();
  kirli = true;
}

function kartKapat() {
  secili = null;
  kart.hidden = true;
  sesKapat();
  hashYaz();
  kirli = true;
}

function seritMetni(i) {
  if (!i.r.periyot) return 'Sürekli yanık';
  return i.r.adimlar.map(([s, a]) => `${sayiTr(s)} s ${a ? 'ışık' : 'karanlık'}`).join(', ');
}

function seritleriCiz() {
  for (const i of secili.isiklar) {
    const c = i.serit;
    if (!c || !i.r) continue;
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (!w) continue;
    if (c.width !== Math.round(w * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const per = i.r.periyot;
    if (!per) {
      g.fillStyle = renkKodu(i, 0);
      g.fillRect(0, 8, w, h - 16);
    } else {
      let t = 0;
      for (const [sure, acik, renk] of i.r.adimlar) {
        if (acik) {
          g.fillStyle = renkKodu(i, renk);
          g.fillRect((t / per) * w, 8, Math.max(1.5, (sure / per) * w), h - 16);
        }
        t += sure;
      }
      const z = (((zaman + secili.faz) % per) + per) % per;
      const x = (z / per) * w;
      g.fillStyle = '#ffffff';
      g.fillRect(x - 0.75, 2, 1.5, h - 4);
    }
  }
}

// ---------- ses ----------
let ses = null;
function sesAc() {
  if (!ses) {
    const ac = new AudioContext();
    const osc = ac.createOscillator();
    const kazanc = ac.createGain();
    kazanc.gain.value = 0;
    osc.type = 'sine';
    osc.connect(kazanc).connect(ac.destination);
    osc.start();
    ses = { ac, osc, kazanc, acik: false };
  }
  ses.ac.resume();
  ses.etkin = true;
  $('#dinle').setAttribute('aria-pressed', 'true');
}
function sesKapat() {
  if (ses) {
    ses.etkin = false;
    ses.kazanc.gain.setTargetAtTime(0, ses.ac.currentTime, 0.01);
    ses.acik = false;
  }
  $('#dinle').setAttribute('aria-pressed', 'false');
}
const TON = { W: 660, R: 440, G: 550, Y: 590, Bu: 740 };
function sesGuncelle() {
  if (!ses || !ses.etkin || !secili || !secili.ana.r) return;
  const d = duraklat ? { acik: false } : durum(secili.ana.r, zaman + secili.faz);
  if (d.acik !== ses.acik) {
    ses.acik = d.acik;
    const t = ses.ac.currentTime;
    if (d.acik) ses.osc.frequency.setValueAtTime(TON[(secili.ana.c || [])[d.renk]] || 600, t);
    ses.kazanc.gain.setTargetAtTime(d.acik ? 0.07 : 0, t, 0.012);
  }
}
$('#dinle').addEventListener('click', () => (ses && ses.etkin ? sesKapat() : sesAc()));

// ---------- etkileşim ----------
function enYakin(x, y, yaricap) {
  let en = null;
  let enD = yaricap * yaricap;
  for (const k of kayitlar) {
    if (goster === 'fener' && !k.f) continue;
    const dx = ekranX(k.x) - x;
    const dy = ekranY(k.my) - y;
    const d = dx * dx + dy * dy - (k.f ? 30 : 0); // yakın ikilide fener öne geçer
    if (d < enD) {
      enD = d;
      en = k;
    }
  }
  return en;
}

function yakinlas(carpan, px = W / 2, py = H / 2) {
  const k = Math.min(KMAX, Math.max(KMIN, gorus.k * carpan));
  const lon = gorus.cx + (px - W / 2) / gorus.k;
  const my = gorus.cy - (py - H / 2) / gorus.k;
  gorus.k = k;
  gorus.cx = lon - (px - W / 2) / k;
  gorus.cy = my + (py - H / 2) / k;
  kirli = true;
  hashYaz();
}

const isaretciler = new Map();
let surukleme = null;
tuval.addEventListener('pointerdown', (e) => {
  tuval.setPointerCapture(e.pointerId);
  isaretciler.set(e.pointerId, { x: e.clientX, y: e.clientY });
  surukleme = { x: e.clientX, y: e.clientY, cx: gorus.cx, cy: gorus.cy, oynadi: false, tur: e.pointerType };
  if (isaretciler.size === 2) {
    const [a, b] = [...isaretciler.values()];
    surukleme.kis = { d: Math.hypot(a.x - b.x, a.y - b.y), k: gorus.k };
  }
});
tuval.addEventListener('pointermove', (e) => {
  if (!isaretciler.has(e.pointerId)) {
    if (e.pointerType === 'mouse') {
      const u = enYakin(e.clientX, e.clientY, 12);
      if (u !== uzerinde) {
        uzerinde = u;
        tuval.classList.toggle('isikta', Boolean(u));
        kirli = true;
      }
    }
    return;
  }
  isaretciler.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!surukleme) return;
  if (isaretciler.size >= 2 && surukleme.kis) {
    const [a, b] = [...isaretciler.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    yakinlas((surukleme.kis.k * d) / surukleme.kis.d / gorus.k, (a.x + b.x) / 2, (a.y + b.y) / 2);
    surukleme.oynadi = true;
    return;
  }
  const dx = e.clientX - surukleme.x;
  const dy = e.clientY - surukleme.y;
  if (!surukleme.oynadi && Math.hypot(dx, dy) < 5) return;
  surukleme.oynadi = true;
  tuval.classList.add('surukle');
  gorus.cx = surukleme.cx - dx / gorus.k;
  gorus.cy = surukleme.cy + dy / gorus.k;
  kirli = true;
});
function birak(e) {
  if (!isaretciler.has(e.pointerId)) return;
  isaretciler.delete(e.pointerId);
  tuval.classList.remove('surukle');
  if (surukleme && !surukleme.oynadi && isaretciler.size === 0 && e.type === 'pointerup') {
    const k = enYakin(e.clientX, e.clientY, surukleme.tur === 'touch' ? 24 : 14);
    if (k) kartAc(k);
    else if (secili) kartKapat();
  }
  if (isaretciler.size === 0) {
    surukleme = null;
    hashYaz();
  } else {
    const [a] = [...isaretciler.values()];
    surukleme = { x: a.x, y: a.y, cx: gorus.cx, cy: gorus.cy, oynadi: true };
  }
}
tuval.addEventListener('pointerup', birak);
tuval.addEventListener('pointercancel', birak);
tuval.addEventListener('pointerleave', () => {
  if (uzerinde) {
    uzerinde = null;
    kirli = true;
  }
});
tuval.addEventListener('wheel', (e) => {
  e.preventDefault();
  const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
  yakinlas(Math.exp(-dy * 0.0016), e.clientX, e.clientY);
}, { passive: false });
tuval.addEventListener('dblclick', (e) => yakinlas(2, e.clientX, e.clientY));

tuval.addEventListener('keydown', (e) => {
  const adim = 90 / gorus.k;
  const ok = { ArrowLeft: [-adim, 0], ArrowRight: [adim, 0], ArrowUp: [0, adim], ArrowDown: [0, -adim] }[e.key];
  if (ok) {
    gorus.cx += ok[0];
    gorus.cy += ok[1];
    kirli = true;
    hashYaz();
  } else if (e.key === '+' || e.key === '=') yakinlas(1.5);
  else if (e.key === '-' || e.key === '_') yakinlas(1 / 1.5);
  else return;
  e.preventDefault();
});
document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea')) return;
  if (e.key === 'Escape' && secili) kartKapat();
  else if (e.key === ' ' && !e.target.closest('button, a')) {
    e.preventDefault();
    durdurDegistir();
  }
});

function durdurDegistir() {
  duraklat = !duraklat;
  $('#dur').setAttribute('aria-pressed', String(duraklat));
  $('#dur').textContent = duraklat ? 'Sürdür' : 'Duraklat';
  kirli = true;
}
$('#dur').addEventListener('click', durdurDegistir);
$('#yakin').addEventListener('click', () => yakinlas(1.6));
$('#uzak').addEventListener('click', () => yakinlas(1 / 1.6));
$('#kapat').addEventListener('click', () => {
  kartKapat();
  tuval.focus();
});
for (const r of document.querySelectorAll('input[name="goster"]')) {
  r.addEventListener('change', () => {
    goster = r.value;
    uzerinde = null;
    if (goster === 'fener' && secili && !secili.f) kartKapat();
    kirli = true;
    hashYaz();
  });
}

// ---------- uçuş ----------
let ucus = 0;
function uc(k, hedefK = Math.max(gorus.k, 520)) {
  // ışık panel ile kart arasındaki boş alanın ortasına gelsin
  const panel = document.querySelector('.panel').getBoundingClientRect();
  const kutu = kart.hidden ? null : kart.getBoundingClientRect();
  const dar = W <= 720;
  const hx = dar ? W / 2 : (panel.right + (kutu ? kutu.left : W)) / 2;
  const hy = dar ? (panel.bottom + (kutu ? kutu.top : H)) / 2 : H / 2;
  const ox = hx - W / 2;
  const oy = hy - H / 2;
  const bas = { ...gorus };
  const son = { k: hedefK, cx: k.x - ox / hedefK, cy: k.my + oy / hedefK };
  const sure = azHareket ? 0 : 700;
  const t0 = performance.now();
  const kimlik = ++ucus;
  const adim = (s) => {
    if (kimlik !== ucus) return;
    const u = sure ? Math.min(1, (s - t0) / sure) : 1;
    const e = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
    const lk = Math.log(bas.k) + (Math.log(son.k) - Math.log(bas.k)) * e;
    gorus.k = Math.exp(lk);
    gorus.cx = bas.cx + (son.cx - bas.cx) * e;
    gorus.cy = bas.cy + (son.cy - bas.cy) * e;
    sinirla();
    kirli = true;
    if (u < 1) requestAnimationFrame(adim);
    else hashYaz();
  };
  requestAnimationFrame(adim);
}

// ---------- arama ----------
const adlar = $('#adlar');
const secenek = new Map();
for (const k of kayitlar) {
  if (!k.n && !k.yer) continue;
  const metin = k.r ? `${k.ad} — ${k.r}` : k.ad;
  if (secenek.has(metin)) continue;
  secenek.set(metin, k);
  const o = document.createElement('option');
  o.value = metin;
  adlar.append(o);
}
function ara(metin) {
  const q = trKucuk(metin.trim());
  if (!q) return null;
  const tam = secenek.get(metin.trim());
  if (tam) return tam;
  const aday = kayitlar.filter((k) => k.ara.includes(q));
  aday.sort((a, b) => b.f - a.f || (b.ana.m || 0) - (a.ana.m || 0));
  return aday[0] || null;
}
const araKutu = $('#ara');
araKutu.addEventListener('change', () => git(ara(araKutu.value)));
araKutu.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const k = ara(araKutu.value);
  if (!k) $('#durum').textContent = 'Bu adla bir ışık bulunamadı.';
  git(k);
});
function git(k) {
  if (!k) return;
  if (goster === 'fener' && !k.f) {
    goster = 'tum';
    document.querySelector('input[name="goster"][value="tum"]').checked = true;
  }
  kartAc(k);
  uc(k);
}
$('#rastgele').addEventListener('click', () => {
  const adaylar = kayitlar.filter((k) => k.f && k.ana.r && k !== secili);
  git(adaylar[Math.floor(Math.random() * adaylar.length)]);
});

// ---------- adres çubuğu ----------
let hashZaman = 0;
function hashYaz() {
  clearTimeout(hashZaman);
  hashZaman = setTimeout(() => {
    const q = new URLSearchParams();
    if (secili) q.set('s', secili.i);
    q.set('m', `${gorus.cx.toFixed(4)},${mYters(gorus.cy).toFixed(4)},${Math.round(gorus.k)}`);
    if (goster === 'fener') q.set('g', 'fener');
    history.replaceState(null, '', `#${q}`);
  }, 250);
}
function hashOku() {
  const q = new URLSearchParams(location.hash.slice(1));
  const m = (q.get('m') || '').split(',').map(Number);
  let gorusVar = false;
  if (m.length === 3 && m.every(Number.isFinite)) {
    gorus.cx = Math.min(46, Math.max(24, m[0]));
    gorus.cy = mY(Math.min(43, Math.max(35, m[1])));
    gorus.k = Math.min(KMAX, Math.max(KMIN, m[2]));
    gorusVar = true;
  }
  if (q.get('g') === 'fener') {
    goster = 'fener';
    document.querySelector('input[name="goster"][value="fener"]').checked = true;
  }
  const k = kimlikle.get(q.get('s'));
  if (k && (goster === 'tum' || k.f)) {
    kartAc(k, { duyur: false });
    if (!gorusVar) {
      sigdir();
      uc(k);
    }
  }
  return gorusVar || Boolean(k);
}

// ---------- başlat ----------
boyutla();
sigdir();
hashOku();
sinirla();
if (duraklat) {
  $('#dur').setAttribute('aria-pressed', 'true');
  $('#dur').textContent = 'Sürdür';
  $('#durum').textContent = 'Hareket azaltma tercihin açık: ışıklar duraklatıldı. Sürdür ile başlatabilirsin.';
}
addEventListener('resize', () => {
  boyutla();
  kirli = true;
});
addEventListener('hashchange', () => {
  hashOku();
  kirli = true;
});
requestAnimationFrame(kare);
