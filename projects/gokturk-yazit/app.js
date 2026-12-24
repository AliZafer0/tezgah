import { HARFLER, UST, ALT } from './harfler.js';
import { cevir, unicodeMetin } from './cevir.js';
import { TASLAR, yuzey, kazi, golgele, gurultu } from './tas.js';

const ORNEKLER = [
  ['Türk budun', 'Türk budun'],
  ['Kül Tigin', 'Üze kök teñri asra yağız yer kılıntukda'],
  ['Bilge Kağan', 'Üze teñri basmasar asra yer telinmeser\nTürk budun ilinin törüsün kim artatı udaçı erti'],
  ['Merhaba', 'Merhaba dünya'],
];

const $ = (id) => document.getElementById(id);
const sahne = $('sahne');
const ctx = sahne.getContext('2d');
const panel = $('panel');

const durum = { metin: 'Türk budun', unluler: 'yazit', bitisik: true, tas: 'granit', yon: 'yatay', az: 215, el: 24, asinma: 25, fener: true };

// --- adres satırı ---

function oku() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (p.has('m')) durum.metin = p.get('m').slice(0, 400);
  if (['yazit', 'hepsi'].includes(p.get('u'))) durum.unluler = p.get('u');
  if (p.has('b')) durum.bitisik = p.get('b') !== '0';
  if (TASLAR[p.get('t')]) durum.tas = p.get('t');
  if (['yatay', 'dikey'].includes(p.get('y'))) durum.yon = p.get('y');
  const sayi = (k, a, b) => { const v = Number(p.get(k)); return p.has(k) && Number.isFinite(v) ? Math.min(b, Math.max(a, Math.round(v))) : null; };
  durum.az = sayi('a', 0, 359) ?? durum.az;
  durum.el = sayi('e', 6, 75) ?? durum.el;
  durum.asinma = sayi('s', 0, 100) ?? durum.asinma;
}

let yazZaman = 0;
function yaz() {
  clearTimeout(yazZaman);
  yazZaman = setTimeout(() => {
    const p = new URLSearchParams({ m: durum.metin, u: durum.unluler, b: durum.bitisik ? 1 : 0, t: durum.tas, y: durum.yon, a: durum.az, e: durum.el, s: durum.asinma });
    history.replaceState(null, '', '#' + p.toString());
  }, 250);
}

// --- harf yolları ---

const yollar = new Map();
const yol = (cp) => {
  let p = yollar.get(cp);
  if (!p) yollar.set(cp, (p = new Path2D(HARFLER[cp].d)));
  return p;
};
const ARALIK = 70; // harfler arası (yazı tipi birimi)
const AYRAC_G = 300; // söz ayracının genişliği
const SATIR = 1080; // satır yüksekliği
const ORTA = (UST + ALT) / 2; // harflerin dikey ortası

/**
 * Sözleri satırlara diz (birim: yazı tipi birimi). Satırın başı sağdadır; `u` satır başından uzaklık.
 * Kullanıcının satır sonları korunur; uzun satır sözlerden bölünür.
 */
function diz(sonuc, enUzun) {
  const satirlar = [];
  for (const sozler of sonuc.satirlar) {
    let satir = { ogeler: [], uzunluk: 0 };
    const kapat = () => { if (satir.ogeler.length) satirlar.push(satir); satir = { ogeler: [], uzunluk: 0 }; };
    for (const soz of sozler) {
      const g = soz.reduce((t, h) => t + HARFLER[h.cp].w + ARALIK, -ARALIK);
      const ek = satir.ogeler.length ? AYRAC_G : 0;
      if (satir.ogeler.length && satir.uzunluk + ek + g > enUzun) kapat();
      let u = satir.uzunluk;
      if (satir.ogeler.length) { satir.ogeler.push({ tip: 'ayrac', u }); u += AYRAC_G; }
      for (const h of soz) {
        satir.ogeler.push({ tip: 'harf', u, w: HARFLER[h.cp].w, h });
        u += HARFLER[h.cp].w + ARALIK;
      }
      satir.uzunluk = u - ARALIK;
    }
    if (!satir.ogeler.length && !sozler.length) satirlar.push(satir); // boş satır da yer tutar
    else kapat();
  }
  while (satirlar.length && !satirlar.at(-1).ogeler.length) satirlar.pop();
  return satirlar;
}

/** İç alana en büyük ölçekle sığdır: satır boyu ve satır sayısı birlikte. */
function sigdir(sonuc, boy, en) {
  // yatayda boy = satır uzunluğu (genişlik), en = satırların dizildiği yön (yükseklik); dikeyde tersi
  let lo = 0.004, hi = Math.min(en / (SATIR * 1.6), boy / 1200);
  let iyi = { olcek: lo, satirlar: diz(sonuc, boy / lo) };
  for (let k = 0; k < 22; k++) {
    const s = (lo + hi) / 2;
    const satirlar = diz(sonuc, boy / s);
    const sigar = satirlar.length * SATIR * s <= en && satirlar.every((r) => r.uzunluk * s <= boy);
    if (sigar) { iyi = { olcek: s, satirlar }; lo = s; } else hi = s;
  }
  return iyi;
}

// --- yerleşim ve iş tuvalleri ---

let G = 0, Y = 0, oran = 1;
const alan = { x: 0, y: 0, w: 1, h: 1 }; // taşın ekrandaki yeri (CSS px)
let ww = 1, wh = 1; // iş çözünürlüğü
const isC = document.createElement('canvas');
const isX = isC.getContext('2d');
const maskeC = document.createElement('canvas');
const maskeX = maskeC.getContext('2d', { willReadFrequently: true });

let sonuc = null;
let yerlesim = []; // {h, m: DOMMatrix (birim → iş pikseli), kutu: [x0,y0,x1,y1] iş pikseli}
let alanlar = null; // {yuk, oluk, albedo, tasM}
let imge = null;
let secili = null; // vurgulanan harf (yerlesim öğesi)
let isik = { az: 0, el: 0 };

function tasOrani() {
  return durum.yon === 'dikey' ? 0.56 : 1.55;
}

function yerlestir() {
  oran = Math.min(2, devicePixelRatio || 1);
  G = innerWidth; Y = innerHeight;
  sahne.width = Math.round(G * oran); sahne.height = Math.round(Y * oran);
  const p = panel.getBoundingClientRect();
  let x0, y0, x1, y1;
  if (G > 760) { x0 = p.right + 32; y0 = 70; x1 = G - 32; y1 = Y - 40; }
  else { x0 = 12; y0 = 48; x1 = G - 12; y1 = p.top - 14; }
  const R = tasOrani();
  let w = Math.max(60, x1 - x0), h = Math.max(60, y1 - y0);
  if (w / h > R) w = h * R; else h = w / R;
  Object.assign(alan, { x: x0 + (x1 - x0 - w) / 2, y: y0 + (y1 - y0 - h) / 2, w, h });
  const s = Math.min(1.4, Math.sqrt(300000 / (w * h)));
  ww = Math.max(40, Math.round(w * s)); wh = Math.max(40, Math.round(h * s));
  hazirla();
}

/** Taşın biçimi: üstü kemerli, kenarları hafif yontuk dikdörtgen. */
function tasYolu(w, h) {
  const g = gurultu(64, 1, 99, 4);
  const p = new Path2D();
  const kemer = Math.min(w, h) * (durum.yon === 'dikey' ? 0.22 : 0.1);
  const pay = Math.min(w, h) * 0.02;
  const yont = (k) => g[k % 64] * pay * 0.5;
  p.moveTo(pay + yont(1), h - pay);
  p.lineTo(pay + yont(5), kemer + pay);
  p.bezierCurveTo(pay + yont(9), pay * 0.6, w * 0.3, pay + yont(13), w / 2, pay + yont(17));
  p.bezierCurveTo(w * 0.7, pay + yont(21), w - pay + yont(25), pay * 0.6, w - pay + yont(29), kemer + pay);
  p.lineTo(w - pay + yont(33), h - pay);
  p.closePath();
  return p;
}

/** Harfleri ve taşı iş çözünürlüğünde yeniden kurar (metin, taş, yön ya da boyut değişince). */
function hazirla() {
  sonuc = cevir(durum.metin, { unluler: durum.unluler, bitisik: durum.bitisik });
  isC.width = maskeC.width = ww; isC.height = maskeC.height = wh;
  imge = isX.createImageData(ww, wh);

  // yazının yeri: taşın iç alanı
  const dikey = durum.yon === 'dikey';
  const ust = wh * (dikey ? 0.2 : 0.17), yan = ww * (dikey ? 0.13 : 0.09), alt = wh * 0.09;
  const ic = { x: yan, y: ust, w: ww - 2 * yan, h: wh - ust - alt };
  const { olcek: s, satirlar } = dikey ? sigdir(sonuc, ic.h, ic.w) : sigdir(sonuc, ic.w, ic.h);
  yerlesim = [];
  const ayraclar = [];
  const n = satirlar.length;
  satirlar.forEach((satir, k) => {
    for (const o of satir.ogeler) {
      let m;
      if (!dikey) {
        // satırlar yukarıdan aşağı; her satır sağdan başlar, iç alanda ortalanır
        const sag = ic.x + ic.w / 2 + (satir.uzunluk * s) / 2;
        const taban = ic.y + (ic.h - n * SATIR * s) / 2 + (k + 0.5) * SATIR * s - ORTA * s;
        const gx = o.tip === 'harf' ? o.u + o.w : o.u + AYRAC_G;
        m = new DOMMatrix([s, 0, 0, s, sag - gx * s, taban]);
      } else {
        // sütunlar sağdan sola; her sütun yukarıdan aşağı okunur (satır 90° sola yatırılmış)
        const sutun = ic.x + ic.w / 2 + ((n - 1) / 2 - k) * SATIR * s;
        const tepe = ic.y + ic.h / 2 - (satir.uzunluk * s) / 2;
        const gx = o.tip === 'harf' ? o.u + o.w : o.u + AYRAC_G;
        m = new DOMMatrix([0, -s, s, 0, sutun - ORTA * s, tepe + gx * s]);
      }
      if (o.tip === 'harf') {
        const kose = [[0, UST], [o.w, UST], [0, ALT], [o.w, ALT]].map(([x, y]) => m.transformPoint({ x, y }));
        const xs = kose.map((q) => q.x), ys = kose.map((q) => q.y);
        yerlesim.push({ h: o.h, m, kutu: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] });
      } else ayraclar.push(m);
    }
  });

  // maskeler
  maskeX.setTransform(1, 0, 0, 1, 0, 0);
  maskeX.clearRect(0, 0, ww, wh);
  maskeX.fillStyle = '#fff';
  maskeX.fill(tasYolu(ww, wh));
  const tasM = new Uint8Array(ww * wh);
  let d = maskeX.getImageData(0, 0, ww, wh).data;
  for (let i = 0; i < ww * wh; i++) tasM[i] = d[i * 4] > 127 ? 1 : 0;
  maskeX.clearRect(0, 0, ww, wh);
  for (const y of yerlesim) {
    maskeX.setTransform(y.m);
    maskeX.fill(yol(y.h.cp));
  }
  for (const m of ayraclar) {
    maskeX.setTransform(m);
    maskeX.beginPath();
    maskeX.arc(AYRAC_G / 2, -520, 58, 0, Math.PI * 2);
    maskeX.arc(AYRAC_G / 2, -190, 58, 0, Math.PI * 2);
    maskeX.fill();
  }
  maskeX.setTransform(1, 0, 0, 1, 0, 0);
  d = maskeX.getImageData(0, 0, ww, wh).data;
  const yazi = new Float32Array(ww * wh);
  for (let i = 0; i < ww * wh; i++) yazi[i] = tasM[i] ? d[i * 4 + 3] / 255 : 0;

  // oyma: harf çizgisinin yarı kalınlığı kadar içeride en dip
  const cizgi = 70 * s; // yazı tipindeki çizgi kalınlığı ≈ 70 birim
  const D = Math.max(1.2, cizgi * 0.5);
  const yz = yuzey(ww, wh, durum.tas);
  const { yuk, oluk } = kazi(yazi, tasM, yz.yuk, ww, wh, {
    D, derinlik: Math.max(2.2, cizgi * 0.75), asinma: durum.asinma / 100, pah: Math.max(4, Math.min(ww, wh) * 0.03),
  });
  alanlar = { yuk, oluk, albedo: yz.albedo, tasM };
  isikla();
  bildir();
}

function isikla() {
  const hedef = durum.fener && fenerIsik ? fenerIsik : { az: (durum.az * Math.PI) / 180, el: (durum.el * Math.PI) / 180 };
  isik = hedef;
  golgele(imge.data, alanlar.yuk, alanlar.oluk, alanlar.albedo, alanlar.tasM, ww, wh, { ...hedef, parlak: TASLAR[durum.tas].parlak });
  isX.putImageData(imge, 0, 0);
  ciz();
}

// --- çizim ---

function ciz() {
  ctx.setTransform(oran, 0, 0, oran, 0, 0);
  const g = ctx.createRadialGradient(G * 0.6, Y * 0.35, 0, G * 0.6, Y * 0.35, Math.max(G, Y) * 0.8);
  g.addColorStop(0, '#262a2e'); g.addColorStop(1, '#0e1012');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, G, Y);
  // yer gölgesi
  const gx = alan.x + alan.w / 2, gy = alan.y + alan.h;
  const yg = ctx.createRadialGradient(gx, gy, 0, gx, gy, alan.w * 0.65);
  yg.addColorStop(0, 'rgba(0,0,0,0.55)'); yg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = yg;
  ctx.fillRect(alan.x - alan.w * 0.4, gy - alan.w * 0.12, alan.w * 1.8, alan.w * 0.24);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(isC, alan.x, alan.y, alan.w, alan.h);
  if (secili) {
    const k = alan.w / ww;
    ctx.save();
    ctx.setTransform(new DOMMatrix([oran, 0, 0, oran, 0, 0]).translate(alan.x, alan.y).scale(k).multiply(secili.m));
    ctx.lineWidth = 26;
    ctx.strokeStyle = 'rgba(232, 184, 92, 0.95)';
    ctx.stroke(yol(secili.h.cp));
    ctx.restore();
  }
}

// --- panel ---

const svgHarf = (cp) => {
  const w = HARFLER[cp].w;
  return `<svg viewBox="-40 ${UST - 40} ${w + 80} ${ALT - UST + 80}" aria-hidden="true"><path d="${HARFLER[cp].d}"/></svg>`;
};

function bildir() {
  const atl = [...new Set(sonuc.atlanan)];
  $('atlanan').textContent = atl.length ? `Yazıta geçmeyenler: ${atl.join(' ')} (Göktürkçede rakam ve bu işaretler yok; sayılar sözle yazılır).` : '';
  const uni = unicodeMetin(sonuc);
  $('unicode').textContent = uni;
  const cipler = $('cipler');
  cipler.textContent = '';
  let n = 0;
  for (const sozler of sonuc.satirlar) {
    for (const soz of sozler) {
      const kap = document.createElement('div');
      kap.className = 'soz';
      for (const h of soz) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cip';
        b.dataset.n = n++;
        b.innerHTML = `${svgHarf(h.cp)}<small>${h.latin}</small>`;
        b.setAttribute('aria-label', `${h.latin}: ${HARFLER[h.cp].ses}`);
        kap.append(b);
      }
      cipler.append(kap);
    }
  }
  sahne.setAttribute('aria-label', `Taşa kazınmış Göktürk yazıtı, ${sonuc.harfSayisi} harf: ${durum.metin}`);
}

function vurgula(oge, balonda) {
  secili = oge;
  for (const c of document.querySelectorAll('.cip[aria-current]')) c.removeAttribute('aria-current');
  const balon = $('balon');
  if (oge) {
    const n = yerlesim.indexOf(oge);
    document.querySelector(`.cip[data-n="${n}"]`)?.setAttribute('aria-current', 'true');
    if (balonda) {
      const k = alan.w / ww;
      balon.innerHTML = `<b>${String.fromCodePoint(parseInt(oge.h.cp, 16))}</b>${oge.h.latin} · ${HARFLER[oge.h.cp].ses}`;
      balon.style.left = `${alan.x + ((oge.kutu[0] + oge.kutu[2]) / 2) * k}px`;
      balon.style.top = `${alan.y + oge.kutu[1] * k}px`;
      balon.hidden = false;
    } else balon.hidden = true;
  } else balon.hidden = true;
  ciz();
}

$('cipler').addEventListener('pointerover', (e) => {
  const c = e.target.closest('.cip');
  if (c) vurgula(yerlesim[Number(c.dataset.n)], true);
});
$('cipler').addEventListener('focusin', (e) => {
  const c = e.target.closest('.cip');
  if (c) vurgula(yerlesim[Number(c.dataset.n)], true);
});
$('cipler').addEventListener('pointerleave', () => vurgula(null));
$('cipler').addEventListener('focusout', () => vurgula(null));

function abece() {
  $('abece').innerHTML = Object.entries(HARFLER)
    .map(([cp, h]) => `<div title="${h.ad}">${svgHarf(cp)}<small>${h.ses}</small></div>`)
    .join('');
}

function paneliKur() {
  const metin = $('metin');
  metin.value = durum.metin;
  let mZaman = 0;
  metin.addEventListener('input', () => {
    durum.metin = metin.value;
    clearTimeout(mZaman);
    mZaman = setTimeout(() => { hazirla(); yaz(); }, 120);
  });
  for (const [ad, t] of ORNEKLER) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = ad;
    b.addEventListener('click', () => { metin.value = durum.metin = t; hazirla(); yaz(); });
    $('ornekler').append(b);
  }
  $('taslar').innerHTML = Object.entries(TASLAR)
    .map(([k, t]) => `<label><input type="radio" name="tas" value="${k}"${k === durum.tas ? ' checked' : ''}><span><i style="--c:rgb(${t.renk.map((c) => Math.round(c * 255)).join(',')})"></i>${t.ad}</span></label>`)
    .join('');
  for (const r of document.querySelectorAll('input[name="unluler"]')) r.checked = r.value === durum.unluler;
  for (const r of document.querySelectorAll('input[name="yon"]')) r.checked = r.value === durum.yon;
  $('bitisik').checked = durum.bitisik;
  $('fener').checked = durum.fener;
  panel.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'unluler') durum.unluler = t.value;
    else if (t.name === 'tas') durum.tas = t.value;
    else if (t.name === 'yon') { durum.yon = t.value; yerlestir(); yaz(); return; }
    else if (t.id === 'bitisik') durum.bitisik = t.checked;
    else if (t.id === 'fener') { durum.fener = t.checked; fenerIsik = null; isikla(); return; }
    else return;
    hazirla();
    yaz();
  });
  const aralik = (id, k, bicim, yeniden) => {
    const el = $(id), out = $(`${id}-cikti`);
    el.value = durum[k];
    out.textContent = bicim(durum[k]);
    let z = 0;
    el.addEventListener('input', () => {
      durum[k] = Number(el.value);
      out.textContent = bicim(durum[k]);
      if (yeniden) { clearTimeout(z); z = setTimeout(hazirla, 150); } else { fenerIsik = null; isikla(); }
      yaz();
    });
  };
  aralik('isik', 'az', (v) => `${v}°`);
  aralik('yukseklik', 'el', (v) => `${v}°`);
  aralik('asinma', 'asinma', (v) => `%${v}`, true);
  $('png').addEventListener('click', indir);
  $('kopyala').addEventListener('click', kopyala);
  abece();
}

// --- imleçle ışık ---

let fenerIsik = null;
let kare = 0;
function fenerle(e) {
  if (!durum.fener) return;
  const cx = alan.x + alan.w / 2, cy = alan.y + alan.h / 2;
  const dx = e.clientX - cx, dy = e.clientY - cy;
  const r = Math.min(1, Math.hypot(dx / (alan.w / 2), dy / (alan.h / 2)));
  fenerIsik = { az: Math.atan2(dy, dx), el: ((62 - 52 * r) * Math.PI) / 180 };
  if (!kare) kare = requestAnimationFrame(() => { kare = 0; isikla(); });
}

function harfAltinda(e) {
  const k = ww / alan.w;
  const x = (e.clientX - alan.x) * k, y = (e.clientY - alan.y) * k;
  return yerlesim.find((o) => x >= o.kutu[0] && x <= o.kutu[2] && y >= o.kutu[1] && y <= o.kutu[3]) ?? null;
}

sahne.addEventListener('pointermove', (e) => {
  fenerle(e);
  const o = harfAltinda(e);
  if (o !== secili) vurgula(o, true);
});
sahne.addEventListener('pointerleave', () => vurgula(null));
sahne.addEventListener('keydown', (e) => {
  const adim = e.shiftKey ? 15 : 5;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    durum.az = (durum.az + (e.key === 'ArrowRight' ? adim : -adim) + 360) % 360;
    $('isik').value = durum.az; $('isik-cikti').textContent = `${durum.az}°`;
  } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    durum.el = Math.min(75, Math.max(6, durum.el + (e.key === 'ArrowUp' ? adim : -adim)));
    $('yukseklik').value = durum.el; $('yukseklik-cikti').textContent = `${durum.el}°`;
  } else return;
  e.preventDefault();
  fenerIsik = null;
  isikla();
  yaz();
});

// --- dışa aktarma ---

function indir() {
  sahne.toBlob((blob) => {
    // yalnız taş ve çevresi
    const k = oran, pay = 24;
    const c = document.createElement('canvas');
    c.width = Math.round((alan.w + pay * 2) * k); c.height = Math.round((alan.h + pay * 2) * k);
    const x = c.getContext('2d');
    x.drawImage(sahne, (alan.x - pay) * k, (alan.y - pay) * k, c.width, c.height, 0, 0, c.width, c.height);
    c.toBlob((b) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b ?? blob);
      a.download = 'gokturk-yazit.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      $('durum').textContent = 'PNG indirildi.';
    }, 'image/png');
  }, 'image/png');
}

async function kopyala() {
  const metin = unicodeMetin(sonuc);
  try {
    await navigator.clipboard.writeText(metin);
    $('durum').textContent = 'Göktürk harfleri kopyalandı.';
    $('kopyala').textContent = 'Kopyalandı';
  } catch {
    const s = getSelection();
    s.selectAllChildren($('unicode'));
    $('kopyala').textContent = 'Seçildi: Ctrl+C';
  }
  setTimeout(() => ($('kopyala').textContent = 'Unicode kopyala'), 1800);
}

// --- açılış ---

oku();
paneliKur();
yerlestir();
let boyZaman = 0;
addEventListener('resize', () => { clearTimeout(boyZaman); boyZaman = setTimeout(yerlestir, 120); });
// adres elle değiştirilirse (paylaşılan bağlantı aynı sekmede açıldı) baştan kur
addEventListener('hashchange', () => location.reload());
