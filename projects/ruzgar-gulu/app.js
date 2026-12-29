import { TURKIYE, halkalar, KOMSU, SINIR, CEKIRDEK, SEHIRLER, DENIZLER, RUZGARLAR, YEREL, BOFOR, boforAraligi, yonAdi, yondan, yone } from './veri.js';
import { izdusum, maske, girdap, alan, ekranHizi, parcaciklar, ilerle, dogur } from './alan.js';

const $ = (s) => document.querySelector(s);
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TR = halkalar(TURKIYE);
const HUCRE = 4; // maske ızgarası (CSS piksel)

const durum = {
  ruzgar: RUZGARLAR[1], // Poyraz
  bofor: RUZGARLAR[1].bofor,
  durdu: azHareket,
  bolge: true,
};

// ------------------------------------------------------------------ gül ve yerel rüzgâr düğmeleri

const gul = $('#gul');
const yerelKap = $('#yerel');
const dugmeler = new Map();

function dugme(r, kap, konum) {
  const b = document.createElement('button');
  b.type = 'button';
  b.setAttribute('role', 'radio');
  b.dataset.ad = r.ad;
  const ad = document.createElement('span');
  ad.textContent = r.ad;
  const kisa = document.createElement('small');
  kisa.textContent = r.kisa;
  b.append(ad, kisa);
  b.setAttribute('aria-label', `${r.ad}, ${yondan(yonAdi(r.yon, true))}`);
  if (konum) {
    const a = (r.yon * Math.PI) / 180;
    b.style.left = `${130 + 104 * Math.sin(a)}px`;
    b.style.top = `${130 - 104 * Math.cos(a)}px`;
  }
  b.addEventListener('click', () => sec(r, true));
  kap.append(b);
  dugmeler.set(r.ad, b);
  return b;
}
RUZGARLAR.forEach((r) => dugme(r, gul, true));
YEREL.forEach((r) => dugme(r, yerelKap, false));

// Ok tuşları: grup içinde dolaş ve seç (radio grubu)
for (const [kap, liste] of [[gul, RUZGARLAR], [yerelKap, YEREL]]) {
  kap.addEventListener('keydown', (e) => {
    const yon = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!yon) return;
    e.preventDefault();
    const i = Math.max(0, liste.indexOf(durum.ruzgar));
    const yeni = liste[(i + yon + liste.length) % liste.length];
    sec(yeni, true);
    dugmeler.get(yeni.ad).focus();
  });
}

function dugmeleriGuncelle() {
  for (const [ad, b] of dugmeler) {
    const secili = ad === durum.ruzgar.ad;
    b.setAttribute('aria-checked', String(secili));
    // her grupta tek sekme durağı: seçili olan, yoksa ilk
    const grup = RUZGARLAR.some((r) => r.ad === ad) ? RUZGARLAR : YEREL;
    const grupSecili = grup.includes(durum.ruzgar);
    b.tabIndex = secili || (!grupSecili && grup[0].ad === ad) ? 0 : -1;
  }
}

// ------------------------------------------------------------------ bilgi kartı

let okAcisi = null;
function bilgiYaz() {
  const r = durum.ruzgar;
  $('#ruzgar-ad').textContent = r.ad;
  $('#ruzgar-yon').textContent = `${ilkBuyuk(yondan(yonAdi(r.yon, true)))} eser (${r.yon}°) → ${yone(yonAdi(r.yon + 180, true))} doğru akar`;
  const ul = $('#ruzgar-nitelik');
  ul.replaceChildren(...r.nitelik.map((n) => {
    const li = document.createElement('li');
    li.textContent = n;
    if (['sıcak', 'ılık'].includes(n)) li.className = 'sicak';
    if (['soğuk', 'serin'].includes(n)) li.className = 'soguk';
    return li;
  }));
  $('#ruzgar-metin').textContent = r.metin;
  $('#ruzgar-nerede').textContent = r.nerede;
  // Gülün ortasındaki ok akış yönünü gösterir; en kısa yoldan döner
  okAcisi = okAcisi === null ? r.yon : okAcisi + ((((r.yon - okAcisi) % 360) + 540) % 360) - 180;
  $('#ok').style.transform = `rotate(${okAcisi}deg)`;
}

function ilkBuyuk(s) {
  return s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);
}

function boforYaz() {
  $('#bofor').value = String(durum.bofor);
  $('#bofor-cikti').textContent = `${durum.bofor} · ${BOFOR[durum.bofor][0]}`;
  $('#bofor-hiz').textContent = `${boforAraligi(durum.bofor)}. Haritada zaman hızlandırılmıştır; akış hızı kuvvetle orantılı.`;
}

function duyur(m) {
  $('#duyuru').textContent = m;
}

function sec(r, kullanici = false) {
  durum.ruzgar = r;
  durum.bofor = r.bofor;
  dugmeleriGuncelle();
  bilgiYaz();
  boforYaz();
  alaniKur();
  zeminCiz();
  if (durum.durdu) duraganCiz();
  if (kullanici) duyur(`${r.ad}: ${yondan(yonAdi(r.yon, true))}, ${BOFOR[r.bofor][0].toLocaleLowerCase('tr-TR')}.`);
}

// ------------------------------------------------------------------ harita

const kap = $('#harita');
const zemin = $('#zemin');
const akis = $('#akis');
const zc = zemin.getContext('2d');
const ac = akis.getContext('2d');
let W = 0;
let H = 0;
let dpr = 1;
let iz = null;
let mk = null;
let f = null;
let p = null;
const gd = girdap(11);

function boyutla() {
  const r = kap.getBoundingClientRect();
  W = Math.max(1, Math.round(r.width));
  H = Math.max(1, Math.round(r.height));
  dpr = Math.min(devicePixelRatio || 1, 2);
  for (const c of [zemin, akis]) {
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
  }
  zc.setTransform(dpr, 0, 0, dpr, 0, 0);
  ac.setTransform(dpr, 0, 0, dpr, 0, 0);
  iz = izdusum(W, H, SINIR, CEKIRDEK);
  maskeKur();
  alaniKur();
  p = parcaciklar(Math.round(Math.min(4200, Math.max(700, (W * H) / 200))), W, H);
  zeminCiz();
  ac.clearRect(0, 0, W, H);
  if (durum.durdu) duraganCiz();
}

function yolCiz(ctx, halka) {
  ctx.beginPath();
  halka.forEach(([lon, lat], i) => {
    const [x, y] = iz.ekran(lon, lat);
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  });
  ctx.closePath();
}

function maskeKur() {
  const gw = Math.ceil(W / HUCRE);
  const gh = Math.ceil(H / HUCRE);
  const c = document.createElement('canvas');
  c.width = gw;
  c.height = gh;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#000';
  x.fillRect(0, 0, gw, gh);
  x.setTransform(1 / HUCRE, 0, 0, 1 / HUCRE, 0, 0);
  x.fillStyle = '#fff';
  for (const h of [...KOMSU, ...TR]) {
    yolCiz(x, h);
    x.fill();
  }
  const veri = x.getImageData(0, 0, gw, gh).data;
  const ham = new Uint8ClampedArray(gw * gh);
  for (let i = 0; i < ham.length; i++) ham[i] = veri[i * 4];
  mk = maske(ham, gw, gh, HUCRE, 2);
}

function alaniKur() {
  if (!mk) return;
  f = alan({ yon: durum.ruzgar.yon, hiz: ekranHizi(durum.bofor, iz.k), maske: mk, girdap: gd });
}

function zeminCiz() {
  if (!iz) return;
  const c = zc;
  const deniz = c.createLinearGradient(0, 0, 0, H);
  deniz.addColorStop(0, '#17475f');
  deniz.addColorStop(1, '#103448');
  c.fillStyle = deniz;
  c.fillRect(0, 0, W, H);

  // komşu kıyılar
  c.fillStyle = '#2c3a39';
  for (const h of KOMSU) {
    yolCiz(c, h);
    c.fill();
  }
  // Türkiye: önce kalın açık çizgi (kıyı parıltısı), sonra dolgu iç sınırları örter
  c.lineJoin = 'round';
  c.strokeStyle = '#3f8aa3';
  c.lineWidth = 3;
  for (const h of TR) {
    yolCiz(c, h);
    c.stroke();
  }
  c.fillStyle = '#3a5a46';
  c.strokeStyle = '#3a5a46';
  c.lineWidth = 1.2;
  for (const h of TR) {
    yolCiz(c, h);
    c.fill();
    c.stroke();
  }

  // etkili olduğu yerler
  if (durum.bolge) {
    for (const [lon, lat, rx, ry] of durum.ruzgar.bolge) {
      const [x, y] = iz.ekran(lon, lat);
      const sx = rx * Math.cos((39 * Math.PI) / 180) * iz.k;
      const sy = ry * iz.k;
      c.save();
      c.translate(x, y);
      c.scale(sx, sy);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, 'rgba(242, 179, 107, 0.34)');
      g.addColorStop(0.7, 'rgba(242, 179, 107, 0.14)');
      g.addColorStop(1, 'rgba(242, 179, 107, 0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, 1, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  }

  // yazılar
  const boy = Math.max(10, Math.min(15, W / 80));
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const [ad, lon, lat, kucuk] of DENIZLER) {
    let [x, y] = iz.ekran(lon, lat);
    if (y < 8 || y > H - 8) continue;
    c.font = `italic ${kucuk ? boy * 0.85 : boy * 1.15}px ui-serif, Georgia, serif`;
    const yari = c.measureText(ad).width / 2 + 6;
    x = Math.min(Math.max(x, yari), W - yari); // kenara taşmasın
    c.fillStyle = 'rgba(200, 230, 240, 0.7)';
    c.fillText(ad, x, y);
  }
  if (W >= 520) {
    c.font = `${boy * 0.85}px ui-sans-serif, system-ui, sans-serif`;
    for (const [ad, lon, lat] of SEHIRLER) {
      const [x, y] = iz.ekran(lon, lat);
      if (x < 0 || x > W || y < 0 || y > H) continue;
      c.fillStyle = '#e8efe6';
      c.beginPath();
      c.arc(x, y, 2.2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(232, 239, 230, 0.85)';
      c.textAlign = 'left';
      c.fillText(ad, x + 5, y - 1);
    }
  }
}

// Azaltılmış hareket ya da durdurulmuşken: durağan akım çizgileri
function duraganCiz() {
  if (!f) return;
  ac.clearRect(0, 0, W, H);
  const v = [0, 0, 0];
  const adim = 26;
  ac.lineWidth = 1.3;
  ac.lineCap = 'round';
  for (let sy = adim / 2; sy < H; sy += adim) {
    for (let sx = adim / 2; sx < W; sx += adim) {
      let x = sx + ((sy / adim) % 2) * (adim / 2);
      let y = sy;
      ac.beginPath();
      ac.moveTo(x, y);
      let hiz = 0;
      for (let k = 0; k < 14; k++) {
        f(x, y, 0, v);
        hiz = Math.hypot(v[0], v[1]) || 1;
        x += (v[0] / hiz) * 1.4;
        y += (v[1] / hiz) * 1.4;
        ac.lineTo(x, y);
      }
      ac.strokeStyle = v[2] > 0.5 ? 'rgba(230, 240, 225, 0.55)' : 'rgba(235, 248, 255, 0.8)';
      ac.stroke();
      // ok ucu
      const ux = v[0] / hiz;
      const uy = v[1] / hiz;
      ac.beginPath();
      ac.moveTo(x + ux * 3, y + uy * 3);
      ac.lineTo(x - ux * 2 - uy * 2.5, y - uy * 2 + ux * 2.5);
      ac.lineTo(x - ux * 2 + uy * 2.5, y - uy * 2 - ux * 2.5);
      ac.closePath();
      ac.fillStyle = ac.strokeStyle;
      ac.fill();
    }
  }
}

// ------------------------------------------------------------------ akış döngüsü

let t = 0;
let son = 0;
let calisiyor = false;

function kare(dt) {
  // izler: önceki kareyi biraz silikleştir
  ac.globalCompositeOperation = 'destination-in';
  ac.fillStyle = 'rgba(0, 0, 0, 0.9)';
  ac.fillRect(0, 0, W, H);
  ac.globalCompositeOperation = 'source-over';
  const deniz = new Path2D();
  const kara = new Path2D();
  ilerle(p, f, t, dt, W, H, (x0, y0, x1, y1, _h, k) => {
    const yol = k > 0.5 ? kara : deniz;
    yol.moveTo(x0, y0);
    yol.lineTo(x1, y1);
  });
  ac.lineWidth = 1.25;
  ac.lineCap = 'round';
  ac.strokeStyle = 'rgba(236, 250, 255, 0.85)';
  ac.stroke(deniz);
  ac.strokeStyle = 'rgba(250, 240, 214, 0.42)';
  ac.stroke(kara);
  t += dt;
}

function dongu(zaman) {
  if (durum.durdu || document.hidden) {
    calisiyor = false;
    return;
  }
  const dt = Math.min(0.05, (zaman - son) / 1000 || 1 / 60);
  son = zaman;
  kare(dt);
  requestAnimationFrame(dongu);
}

function baslat() {
  if (calisiyor || durum.durdu || document.hidden || !f) return;
  calisiyor = true;
  son = performance.now();
  requestAnimationFrame(dongu);
}

function durdurYaz() {
  const b = $('#durdur');
  b.textContent = durum.durdu ? 'Oynat' : 'Durdur';
  b.setAttribute('aria-pressed', String(durum.durdu));
}

function durdurDegistir() {
  durum.durdu = !durum.durdu;
  durdurYaz();
  if (durum.durdu) {
    duraganCiz();
    duyur('Akış durdu; yön okları gösteriliyor.');
  } else {
    ac.clearRect(0, 0, W, H);
    baslat();
    duyur('Akış sürüyor.');
  }
}

// ------------------------------------------------------------------ olaylar

$('#durdur').addEventListener('click', durdurDegistir);
$('#bolge-goster').addEventListener('change', (e) => {
  durum.bolge = e.target.checked;
  zeminCiz();
});
$('#bofor').addEventListener('input', (e) => {
  durum.bofor = Number(e.target.value);
  boforYaz();
  alaniKur();
  if (durum.durdu) duraganCiz();
});
document.addEventListener('keydown', (e) => {
  if (e.key !== ' ' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest('button, input, a, textarea, select')) return;
  e.preventDefault();
  durdurDegistir();
});
document.addEventListener('visibilitychange', baslat);
new ResizeObserver(() => {
  boyutla();
  baslat();
}).observe(kap);

// Otomatik denemeler için kanca
globalThis.ruzgar = {
  sec: (ad) => sec([...RUZGARLAR, ...YEREL].find((r) => r.ad === ad), true),
  durum: () => ({ ruzgar: durum.ruzgar.ad, bofor: durum.bofor, durdu: durum.durdu, calisiyor, parcacik: p?.n ?? 0, W, H }),
  ileri(saniye) {
    for (let i = 0; i < Math.round(saniye * 60); i++) kare(1 / 60);
    return this.durum();
  },
  hiz: (lon, lat) => {
    const [x, y] = iz.ekran(lon, lat);
    const v = f(x, y, t, [0, 0, 0]);
    return { vx: v[0], vy: v[1], kara: v[2] };
  },
  yenidenDogur: () => {
    for (let i = 0; i < p.n; i++) dogur(p, i, W, H, true);
  },
};

durdurYaz();
dugmeleriGuncelle();
bilgiYaz();
boforYaz();
boyutla();
baslat();
