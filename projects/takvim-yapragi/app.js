import {
  AYLAR, GUNLER, HICRI_AYLAR, RUMI_AYLAR, miladidenJgs, jgsdenMiladi, haftaGunu, rumi, hicri,
  hizirKasim, yilinGunu, isoHafta, gunes, ayEvresi, saatYaz,
} from './takvim.js';
import { SOZLER } from './sozler.js';

const SEHIRLER = Object.freeze({
  istanbul: ['İstanbul', 41.0082, 28.9784], ankara: ['Ankara', 39.9334, 32.8597], izmir: ['İzmir', 38.4237, 27.1428],
  bursa: ['Bursa', 40.1828, 29.0665], antalya: ['Antalya', 36.8969, 30.7133], adana: ['Adana', 37.0, 35.3213],
  konya: ['Konya', 37.8746, 32.4932], gaziantep: ['Gaziantep', 37.0662, 37.3833], kayseri: ['Kayseri', 38.7205, 35.4826],
  samsun: ['Samsun', 41.2867, 36.33], trabzon: ['Trabzon', 41.0015, 39.7178], rize: ['Rize', 41.0201, 40.5234],
  erzurum: ['Erzurum', 39.9043, 41.2679], kars: ['Kars', 40.6013, 43.0975], van: ['Van', 38.5012, 43.3729],
  diyarbakir: ['Diyarbakır', 37.9144, 40.2306], sanliurfa: ['Şanlıurfa', 37.1591, 38.7969], hatay: ['Hatay', 36.2021, 36.1604],
  malatya: ['Malatya', 38.3552, 38.3095], sivas: ['Sivas', 39.7477, 37.0179], eskisehir: ['Eskişehir', 39.7767, 30.5206],
  mugla: ['Muğla', 37.2153, 28.3636], canakkale: ['Çanakkale', 40.1553, 26.4142], edirne: ['Edirne', 41.6771, 26.5557],
});
const EN_AZ = miladidenJgs(1900, 3, 1);
const EN_COK = miladidenJgs(2099, 12, 31);
const $ = (s) => document.querySelector(s);
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;

const bugunJgs = () => {
  const d = new Date();
  return miladidenJgs(d.getFullYear(), d.getMonth() + 1, d.getDate());
};
const isoYaz = (j) => {
  const g = jgsdenMiladi(j);
  return `${String(g.y).padStart(4, '0')}-${String(g.m).padStart(2, '0')}-${String(g.d).padStart(2, '0')}`;
};
function isoOku(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const [y, a, g] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (a < 1 || a > 12 || g < 1 || g > 31) return null;
  const j = miladidenJgs(y, a, g);
  const geri = jgsdenMiladi(j);
  if (geri.y !== y || geri.m !== a || geri.d !== g) return null; // 31 Şubat gibi
  return j >= EN_AZ && j <= EN_COK ? j : null;
}

// ---------- Durum ----------
const durum = { j: bugunJgs(), sehir: 'istanbul' };
function hashOku() {
  const q = new URLSearchParams(location.hash.slice(1));
  const j = isoOku(q.get('t'));
  if (j !== null) durum.j = j;
  const s = q.get('s');
  if (s && Object.hasOwn(SEHIRLER, s)) durum.sehir = s;
}
function hashYaz() {
  try {
    history.replaceState(null, '', '#' + new URLSearchParams({ t: isoYaz(durum.j), s: durum.sehir }));
  } catch {
    /* korumalı çerçevede adres yazılamıyorsa durum bellekte kalır */
  }
}

// ---------- Yaprak ----------
const sayi = (n) => new Intl.NumberFormat('tr-TR').format(n);
function ayYolu(yas, toplam) {
  const r = 10;
  const t = (2 * Math.PI * yas) / toplam;
  const rx = Math.abs(r * Math.cos(t));
  const buyuyen = t <= Math.PI;
  const hilal = Math.cos(t) > 0; // aydınlık yarıdan az
  if (buyuyen) return `M0,-${r}A${r},${r} 0 0 1 0,${r}A${rx},${r} 0 0 ${hilal ? 0 : 1} 0,-${r}Z`;
  return `M0,-${r}A${r},${r} 0 0 0 0,${r}A${rx},${r} 0 0 ${hilal ? 1 : 0} 0,-${r}Z`;
}
function sureYaz(dk) {
  if (dk === null) return '–';
  const t = Math.round(dk);
  return `${Math.floor(t / 60)} sa ${t % 60} dk`;
}

function bilgi(j, sehirAnahtar) {
  const g = jgsdenMiladi(j);
  const h = hicri(j);
  const r = rumi(j);
  const hk = hizirKasim(j);
  const yg = yilinGunu(j);
  const iso = isoHafta(j);
  const [sehirAd, enlem, boylam] = SEHIRLER[sehirAnahtar];
  const gn = gunes(j, enlem, boylam);
  const ay = ayEvresi(j - 0.125); // Türkiye'de öğle (09:00 UT)
  return {
    g, gun: GUNLER[haftaGunu(j)], pazar: haftaGunu(j) === 0, hicri: `${h.d} ${HICRI_AYLAR[h.m - 1]} ${h.y}`,
    rumi: `${r.d} ${RUMI_AYLAR[r.m - 1]} ${r.y}`, hk, yg, iso, sehirAd, gn, ay,
    soz: SOZLER[(g.y * 7 + yg.gun) % SOZLER.length],
  };
}

function yaprakDoldur(kok, j) {
  const b = bilgi(j, durum.sehir);
  const q = (s) => kok.querySelector(s);
  q('#y-ay').textContent = `${AYLAR[b.g.m - 1].toLocaleUpperCase('tr')} ${b.g.y}`;
  q('#y-hafta').textContent = b.iso.y === b.g.y ? `${b.iso.hafta}. hafta` : `${b.iso.hafta}. hafta (${b.iso.y})`;
  q('#y-sayi').textContent = String(b.g.d);
  q('#y-tam').textContent = `${b.g.d} ${AYLAR[b.g.m - 1]} ${b.g.y}, ${b.gun}`;
  q('#y-haftagunu').textContent = b.gun.toLocaleUpperCase('tr');
  kok.classList.toggle('pazar', b.pazar);
  q('#y-hicri').textContent = b.hicri;
  q('#y-rumi').textContent = b.rumi;
  q('#y-hk-ad').textContent = b.hk.ad;
  q('#y-hk').textContent = `${b.hk.gun}. gün`;
  q('#y-dogum').textContent = saatYaz(b.gn.dogum);
  q('#y-ogle').textContent = saatYaz(b.gn.ogle);
  q('#y-batim').textContent = saatYaz(b.gn.batim);
  q('#y-sehir').textContent = `${b.sehirAd} · gün ${sureYaz(b.gn.dogum === null ? null : b.gn.batim - b.gn.dogum)}`;
  q('#ay-aydinlik').setAttribute('d', ayYolu(b.ay.yas, 29.530588853));
  q('#y-ay-evresi').textContent = `${b.ay.ad} · %${sayi(Math.round(b.ay.aydinlik * 100))} aydınlık`;
  q('#y-soz').textContent = b.soz;
  q('#y-kalan').textContent = `Yılın ${b.yg.gun}. günü · ${b.yg.toplam - b.yg.gun} gün kaldı`;
  return b;
}

const yaprak = $('#yaprak');
yaprak.addEventListener('animationend', () => yaprak.classList.remove('geri-gel'));
const deste = $('#deste');
function goster(duyur = true) {
  const b = yaprakDoldur(yaprak, durum.j);
  $('#karton-yil').textContent = String(b.g.y);
  $('#tarih').value = isoYaz(durum.j);
  $('#onceki').disabled = durum.j <= EN_AZ;
  $('#kopar').disabled = durum.j >= EN_COK;
  $('#kulakcik').disabled = durum.j >= EN_COK;
  // destenin kalınlığı yılda kalan yaprakla azalır
  deste.style.setProperty('--kalan', String(Math.max(1, Math.round(((b.yg.toplam - b.yg.gun) / b.yg.toplam) * 14))));
  if (duyur) $('#duyuru').textContent = `${b.g.d} ${AYLAR[b.g.m - 1]} ${b.g.y}, ${b.gun}. Hicri ${b.hicri}, rumi ${b.rumi}.`;
  hashYaz();
}

// ---------- Koparma ----------
function yirtikKenar(tohum) {
  // üst kenarda zımba deliklerinden yırtılmış düzensiz çizgi
  let a = tohum >>> 0;
  const r = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
  const noktalar = [];
  for (let x = 0; x <= 100; x += 2.5) noktalar.push(`${x}% ${(1.2 + r() * 2.6).toFixed(2)}%`);
  return `polygon(${noktalar.join(',')},100% 100%,0% 100%)`;
}
let kopuyor = 0;
function kopar() {
  if (durum.j >= EN_COK) return;
  if (!azHareket && kopuyor < 3) {
    const kopan = yaprak.cloneNode(true);
    kopan.removeAttribute('id');
    for (const e of kopan.querySelectorAll('[id]')) e.removeAttribute('id');
    kopan.setAttribute('aria-hidden', 'true');
    kopan.inert = true;
    kopan.classList.remove('geri-gel');
    kopan.style.transform = '';
    kopan.classList.add('kopan');
    kopan.style.clipPath = yirtikKenar(durum.j);
    kopan.style.setProperty('--don', `${(durum.j % 2 ? -1 : 1) * (14 + (durum.j % 7) * 3)}deg`);
    deste.append(kopan);
    kopuyor++;
    const bitir = () => {
      if (!kopan.isConnected) return;
      kopan.remove();
      kopuyor--;
    };
    kopan.addEventListener('animationend', bitir, { once: true });
    setTimeout(bitir, 2000);
  }
  durum.j++;
  goster();
}
function onceki() {
  if (durum.j <= EN_AZ) return;
  durum.j--;
  goster();
  if (!azHareket) {
    yaprak.classList.remove('geri-gel');
    void yaprak.offsetWidth;
    yaprak.classList.add('geri-gel');
  }
}

// Kulakçığı aşağı çekince yaprak eğilir; yeterince çekilirse kopar.
const kulakcik = $('#kulakcik');
let cekme = null;
kulakcik.addEventListener('pointerdown', (e) => {
  cekme = { y: e.clientY, id: e.pointerId, oynadi: false };
  kulakcik.setPointerCapture(e.pointerId);
});
kulakcik.addEventListener('pointermove', (e) => {
  if (!cekme || e.pointerId !== cekme.id) return;
  const dy = Math.max(0, e.clientY - cekme.y);
  if (dy > 4) cekme.oynadi = true;
  if (!azHareket) yaprak.style.transform = `perspective(900px) rotateX(${-Math.min(dy, 140) / 5}deg)`;
});
const cekmeBitti = (e) => {
  if (!cekme || e.pointerId !== cekme.id) return;
  const dy = e.clientY - cekme.y;
  const oynadi = cekme.oynadi;
  cekme = null;
  yaprak.style.transform = '';
  if (dy > 70) kopar();
  kulakcik.dataset.surukle = oynadi ? '1' : '';
};
kulakcik.addEventListener('pointerup', cekmeBitti);
kulakcik.addEventListener('pointercancel', (e) => {
  cekme = null;
  yaprak.style.transform = '';
  kulakcik.dataset.surukle = '';
});
kulakcik.addEventListener('click', () => {
  // sürükleyerek koparıldıysa ikinci kez koparma; düz tıklama ve klavye koparır
  if (kulakcik.dataset.surukle === '1') return void (kulakcik.dataset.surukle = '');
  kopar();
});

// ---------- Denetimler ----------
$('#kopar').addEventListener('click', kopar);
$('#onceki').addEventListener('click', onceki);
$('#bugun').addEventListener('click', () => {
  durum.j = bugunJgs();
  goster();
});
$('#tarih').addEventListener('change', (e) => {
  const j = isoOku(e.target.value);
  if (j === null) return void goster(false);
  durum.j = j;
  goster();
});
const sehirSec = $('#sehir');
for (const [anahtar, [ad]] of Object.entries(SEHIRLER)) sehirSec.append(new Option(ad, anahtar));
sehirSec.addEventListener('change', () => {
  if (!Object.hasOwn(SEHIRLER, sehirSec.value)) return;
  durum.sehir = sehirSec.value;
  goster();
});
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest?.('input, select, textarea, summary')) return;
  if (e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return;
  if (e.key === 'ArrowRight' || e.key === ' ') {
    e.preventDefault();
    kopar();
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    onceki();
  } else if (e.key === 't' || e.key === 'T') {
    durum.j = bugunJgs();
    goster();
  }
});
addEventListener('hashchange', () => {
  hashOku();
  sehirSec.value = durum.sehir;
  goster();
});

hashOku();
sehirSec.value = durum.sehir;
goster(false);

// Test kancası
window.takvim = Object.freeze({
  git(iso) {
    const j = isoOku(iso);
    if (j === null) return false;
    durum.j = j;
    goster();
    return true;
  },
  kopar,
  onceki,
  durum: () => ({ tarih: isoYaz(durum.j), sehir: durum.sehir, yaprak: bilgi(durum.j, durum.sehir), kopan: deste.querySelectorAll('.kopan').length }),
});
