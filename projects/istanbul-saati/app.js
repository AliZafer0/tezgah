// İstanbul Saati: seçili ana göre gök, güneş, ay, yıldızlar, silüet ve ışıklar (Canvas 2D).
import {
  UTC_FARK, gun, gunes, ay, evreAdi, gunesOlaylari, gunBasi, yerelSaat, gokRengi, karanlik, yildizGorunur,
  hex, karis, rgb, lerp, sinirla, pencereYanik, vapurlar, ramazanMi, yildizlar, yildizKonumu, adresYaz, adresOku,
} from './gok.js';
import { sehirKur } from './sehir.js';

const $ = (s) => document.querySelector(s);
const cv = $('#sehir');
const cx = cv.getContext('2d');
const azalt = matchMedia('(prefers-reduced-motion: reduce)');
const say = (m) => { $('#status').textContent = m; };

const S = { ...adresOku(location.hash), dur: false };
const YILDIZ = yildizlar();
let K = null, dpr = 1;   // şehir geometrisi, piksel oranı

// ── Biçimler ──
const saatBicim = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' });
const tarihBicim = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });
const isoGun = (ms) => new Date(ms + UTC_FARK * 3600000).toISOString().slice(0, 10);
const yon = (az) => ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'][Math.round(az / 45) % 8];

function kur() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
  K = sehirKur(innerWidth, innerHeight);
  K.mahyaNoktalar = mahyaNoktalari();
  ciz();
}

/** "HOŞ GELDİN RAMAZAN" yazısı ızgaraya örneklenip ışık noktalarına çevrilir (gerçek mahya gibi). */
function mahyaNoktalari() {
  if (!K.mahya) return [];
  const gen = K.mahya.x2 - K.mahya.x1, yaz = 'HOŞ GELDİN RAMAZAN';
  const c = document.createElement('canvas'), boy = Math.max(10, Math.round(gen / yaz.length * 1.25));
  c.width = Math.ceil(gen); c.height = boy + 4;
  const g = c.getContext('2d');
  g.font = `700 ${boy}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'top';
  g.fillText(yaz, gen / 2, 1, gen * 0.94);
  const veri = g.getImageData(0, 0, c.width, c.height).data, adim = Math.max(2, Math.round(boy / 6)), noktalar = [];
  for (let y = 0; y < c.height; y += adim) for (let x = 0; x < c.width; x += adim) {
    if (veri[(y * c.width + x) * 4 + 3] > 110) noktalar.push([K.mahya.x1 + x, K.mahya.y + y]);
  }
  return { noktalar, r: Math.max(0.6, adim * 0.38) };
}

// ── Ekran izdüşümü: güneye bakıyoruz; azimut 180° ekranın ortası ──
function izdusum(az, yuk) {
  const gorus = K.dikey ? 120 : 180, pd = K.W / gorus;
  let d = az - 180; if (d > 180) d -= 360; if (d < -180) d += 360;
  return { x: K.W / 2 + d * pd, y: K.y0 - yuk * pd * 0.92, pd };
}

// ── Çizim ──
function ciz(zaman = performance.now()) {
  const { W, H, y0, s } = K;
  const t = S.t, n = gun(t), saat = yerelSaat(t);
  const g = gunes(t), a = ay(t);
  const kr = karanlik(g.yuk), renk = gokRengi(g.yuk);
  const gp = izdusum(g.az, g.yuk), ap = izdusum(a.az, a.yuk);
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Gök: tepeden ufka; güneş alçaktaysa onun tarafı kızarır
  const gok = cx.createLinearGradient(0, 0, 0, y0);
  gok.addColorStop(0, rgb(renk.tepe)); gok.addColorStop(0.62, rgb(karis(renk.tepe, renk.ufuk, 0.45))); gok.addColorStop(1, rgb(renk.ufuk));
  cx.fillStyle = gok; cx.fillRect(0, 0, W, y0 + 2);
  const alcak = sinirla(1 - Math.abs(g.yuk + 2) / 14);
  if (alcak > 0) {
    const pr = cx.createRadialGradient(gp.x, y0, 0, gp.x, y0, W * 0.75);
    pr.addColorStop(0, `rgba(255,150,80,${0.55 * alcak})`); pr.addColorStop(0.35, `rgba(240,110,90,${0.22 * alcak})`); pr.addColorStop(1, 'rgba(240,110,90,0)');
    cx.fillStyle = pr; cx.fillRect(0, 0, W, y0 + 2);
  }

  // Yıldızlar: gerçek yıldız zamanıyla döner; ay ışığı ve şehir ışığı sönükleri bastırır
  const yg = yildizGorunur(g.yuk) * (1 - 0.5 * a.isik * (a.yuk > 0 ? 1 : 0));
  if (yg > 0.01) {
    for (const y of YILDIZ) {
      const k = yildizKonumu(y, n);
      if (k.yuk < 2) continue;
      const p = izdusum(k.az, k.yuk);
      if (p.x < -4 || p.x > W + 4 || p.y < -4) continue;
      const ufukSis = sinirla((k.yuk - 2) / 14);
      const parla = yg * y.p * ufukSis * (0.82 + 0.18 * Math.sin(zaman / 700 + y.ra));
      if (parla < 0.04) continue;
      cx.fillStyle = y.ton > 0.85 ? `rgba(255,214,180,${parla})` : y.ton < 0.12 ? `rgba(190,210,255,${parla})` : `rgba(255,255,255,${parla})`;
      cx.fillRect(p.x, p.y, y.p > 0.8 ? 1.8 : 1.1, y.p > 0.8 ? 1.8 : 1.1);
    }
  }

  // Ay: aydınlık kenarı ekrandaki güneşe döner; gündüz soluk
  if (a.yuk > -2) ayCiz(ap, gp, a, kr, s);
  // Güneş: hale + disk
  if (g.yuk > -2) {
    const r = 15 * s + 6;
    const hale = cx.createRadialGradient(gp.x, gp.y, 0, gp.x, gp.y, r * 9);
    hale.addColorStop(0, `rgba(255,240,200,${0.5 - 0.25 * alcak})`); hale.addColorStop(1, 'rgba(255,220,160,0)');
    cx.fillStyle = hale; cx.beginPath(); cx.arc(gp.x, gp.y, r * 9, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = rgb(karis(hex('#fff6dc'), hex('#ff9a4a'), alcak)); cx.beginPath(); cx.arc(gp.x, gp.y, r, 0, Math.PI * 2); cx.fill();
  }

  // Silüet: uzaklar gökle sise karışır (hava perspektifi); gündüz taş rengi, gece koyu lacivert
  const gece = hex('#070b16'), gunduz = hex('#5d6570'), ufuk = renk.ufuk;
  const tas = karis(gunduz, gece, kr);
  cx.fillStyle = rgb(karis(tas, ufuk, 0.42)); cx.fill(K.uzak); cx.fill(K.kubbe);
  if (kr > 0.05) {   // ışıklandırılmış kubbeler ve şerefe kandilleri
    // projektörle aydınlatılmış kubbeler: alttan yukarı sönen sıcak ışık
    const isik = cx.createLinearGradient(0, K.y0 - 200 * K.s, 0, K.y0);
    isik.addColorStop(0, `rgba(226,176,112,${0.08 * kr})`); isik.addColorStop(1, `rgba(226,176,112,${0.26 * kr})`);
    cx.fillStyle = isik; cx.fill(K.kubbe);
    cx.fillStyle = `rgba(255,214,150,${0.9 * kr})`;
    for (const l of K.isik) { cx.beginPath(); cx.arc(l.x, l.y, l.r + 0.6, 0, Math.PI * 2); cx.fill(); }
  }
  if (K.mahyaNoktalar.noktalar && kr > 0.4 && ramazanMi(t)) {
    cx.fillStyle = `rgba(255,236,190,${kr})`;
    for (const [x, y] of K.mahyaNoktalar.noktalar) { cx.beginPath(); cx.arc(x, y, K.mahyaNoktalar.r, 0, Math.PI * 2); cx.fill(); }
  }
  cx.fillStyle = rgb(karis(tas, ufuk, 0.22)); cx.fill(K.orta);
  pencereler(K.ortaPencere, saat, kr, 0.75);
  cx.fillStyle = rgb(karis(karis(tas, gece, 0.35), ufuk, 0.08)); cx.fill(K.yakin);
  pencereler(K.yakinPencere, saat, kr, 1);

  // Su: koyu gök rengi + kıyının titreyen yansıması + güneş/ay ışık yolu
  const su = cx.createLinearGradient(0, y0, 0, H);
  su.addColorStop(0, rgb(karis(renk.ufuk, gece, 0.45))); su.addColorStop(1, rgb(karis(renk.tepe, gece, 0.55)));
  cx.fillStyle = su; cx.fillRect(0, y0, W, H - y0);
  yansima(zaman, y0, H, W);
  isikYolu(gp, g.yuk > -1 ? 0.55 * (1 - kr * 0.6) : 0, [255, 200, 140], zaman);
  isikYolu(ap, a.yuk > 0 ? 0.45 * a.isik * kr : 0, [220, 228, 255], zaman);

  // Vapurlar
  for (const v of vapurlar(saat)) vapur(v, kr, y0, H, W, s);
  // Martılar (gündüz)
  if (kr < 0.6) martilar(zaman, 1 - kr / 0.6, W, y0, s);

  bilgiYaz(g, a);
}

function ayCiz(p, gp, a, kr, s) {
  const r = 12 * s + 5, aci = Math.atan2(gp.y - p.y, gp.x - p.x), alfa = 0.35 + 0.65 * kr;
  cx.save(); cx.translate(p.x, p.y);
  if (kr > 0.3) {
    const hale = cx.createRadialGradient(0, 0, 0, 0, 0, r * 7);
    hale.addColorStop(0, `rgba(210,220,255,${0.22 * a.isik * kr})`); hale.addColorStop(1, 'rgba(210,220,255,0)');
    cx.fillStyle = hale; cx.beginPath(); cx.arc(0, 0, r * 7, 0, Math.PI * 2); cx.fill();
  }
  cx.rotate(aci);
  cx.fillStyle = `rgba(120,130,160,${0.16 * alfa})`;     // yer ışığı: karanlık yarı hafifçe seçilir
  cx.beginPath(); cx.arc(0, 0, r, 0, Math.PI * 2); cx.fill();
  const k = a.isik, rx = r * Math.abs(1 - 2 * k);
  cx.fillStyle = `rgba(246,244,232,${alfa})`;
  cx.beginPath();
  cx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
  cx.ellipse(0, 0, Math.max(0.01, rx), r, 0, Math.PI / 2, Math.PI * 1.5, k < 0.5);
  cx.fill();
  cx.restore();
}

function pencereler(liste, saat, kr, guc) {
  if (kr < 0.04) return;
  for (const p of liste) {
    if (!pencereYanik(saat, p.esik, p.kayma)) continue;
    const r = p.ton > 0.88 ? '170,200,255' : p.ton > 0.6 ? '255,226,170' : '255,200,120';
    cx.fillStyle = `rgba(${r},${kr * guc * (0.65 + 0.35 * p.ton)})`;
    cx.fillRect(p.x, p.y, p.w, p.h);
  }
}

/** Kıyının ters görüntüsü: tuvalden ince şeritler kopyalanır, her şerit dalgayla yana kayar. */
function yansima(zaman, y0, H, W) {
  const kaynakBoy = Math.min(y0, H - y0), dalga = azalt.matches ? 0 : 1, gen = 14;
  cx.save(); cx.globalAlpha = 0.3;
  for (let y = 0; y < kaynakBoy; y += 2) {
    // şeritler üst üste binmez (saydamlık çizgi yapmasın); kenarlar boş kalmasın diye biraz geniş çizilir
    const kay = dalga * Math.sin(zaman / 600 + y * 0.35) * (1 + y * 0.035);
    cx.drawImage(cv, 0, (y0 - y - 2) * dpr, W * dpr, 2 * dpr, kay - gen, y0 + y, W + gen * 2, 2);
  }
  cx.restore();
}

function isikYolu(p, guc, renk, zaman) {
  if (guc <= 0.01 || p.x < -80 || p.x > K.W + 80) return;
  const { y0, H } = K;
  for (let y = y0 + 2; y < H; y += 3) {
    const u = (y - y0) / (H - y0), gen = (10 + u * 120) * (0.6 + 0.4 * Math.sin(zaman / 400 + y * 0.7));
    const kay = Math.sin(zaman / 900 + y * 0.21) * u * 18;
    cx.fillStyle = `rgba(${renk[0]},${renk[1]},${renk[2]},${guc * (1 - u * 0.7) * (0.5 + 0.5 * Math.sin(y * 1.7 + zaman / 260))})`;
    cx.fillRect(p.x - gen / 2 + kay, y, gen, 1.4);
  }
}

function vapur(v, kr, y0, H, W, s) {
  const x = lerp(-80 * s, W + 80 * s, v.x), y = y0 + (H - y0) * v.y, m = s * (0.7 + v.y * 0.6), d = v.yon;
  cx.save(); cx.translate(x, y); cx.scale(d * m, m);
  cx.fillStyle = rgb(karis(hex('#e8e6df'), hex('#141a26'), kr));
  cx.beginPath(); cx.moveTo(-46, 0); cx.lineTo(48, 0); cx.lineTo(54, -9); cx.lineTo(-52, -9); cx.closePath(); cx.fill();     // tekne
  cx.fillRect(-36, -19, 66, 10); cx.fillRect(-22, -26, 34, 7);                                                                 // güverteler
  cx.fillStyle = rgb(karis(hex('#2a2f38'), hex('#0b0f18'), kr)); cx.fillRect(-4, -36, 7, 10);                               // baca
  if (kr > 0.15) {
    cx.fillStyle = `rgba(255,214,150,${kr})`;
    for (let i = -32; i < 28; i += 7) cx.fillRect(i, -16, 3.6, 3.4);
    for (let i = -18; i < 10; i += 7) cx.fillRect(i, -24, 3.4, 3);
  }
  cx.fillStyle = `rgba(255,255,255,${0.18 + 0.1 * (1 - kr)})`; cx.fillRect(-60, 1, 34, 1.6);   // köpük izi
  cx.restore();
}

function martilar(zaman, gor, W, y0, s) {
  cx.strokeStyle = `rgba(30,34,44,${0.55 * gor})`; cx.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) {
    const hiz = 0.012 + i * 0.002, x = ((zaman * hiz * s + i * 260) % (W + 120)) - 60;
    const y = y0 - (90 + i * 23 + Math.sin(zaman / 900 + i) * 12) * s, k = (6 + i % 3) * s, c = Math.sin(zaman / 180 + i * 2) * 3 * s;
    cx.beginPath(); cx.moveTo(x - k, y - c); cx.quadraticCurveTo(x - k / 2, y - k * 0.5, x, y); cx.quadraticCurveTo(x + k / 2, y - k * 0.5, x + k, y - c); cx.stroke();
  }
}

// ── Panel ──
let sonDakika = -1, sonGun = '';
function bilgiYaz(g, a) {
  const dk = Math.floor(yerelSaat(S.t) * 60);
  if (dk === sonDakika) return;
  sonDakika = dk;
  $('#saat').textContent = saatBicim.format(S.t);
  $('#tarih').textContent = tarihBicim.format(S.t);
  $('#dakika').value = String(dk);
  $('#dakika-o').textContent = saatBicim.format(S.t);
  $('#gunes-b').textContent = g.yuk > -0.833 ? `${g.yuk.toFixed(1)}° yükseklik · ${yon(g.az)}` : g.yuk > -6 ? 'Ufkun altında · sivil alacakaranlık' : g.yuk > -12 ? 'Ufkun altında · denizci alacakaranlığı' : g.yuk > -18 ? 'Ufkun altında · astronomik alacakaranlık' : 'Gece';
  $('#ay-b').textContent = `${evreAdi(a)} · %${Math.round(a.isik * 100)} · ${a.yuk > 0 ? `${a.yuk.toFixed(0)}° ${yon(a.az)}` : 'ufkun altında'}`;
  const gunAdi = isoGun(S.t);
  if (gunAdi !== sonGun) {
    sonGun = gunAdi;
    $('#gun').value = gunAdi;
    const o = gunesOlaylari(S.t);
    $('#olay-b').textContent = `${o.dogus ? saatBicim.format(o.dogus) : '–'} · ${o.batis ? saatBicim.format(o.batis) : '–'}`;
  }
  const yeni = adresYaz(S).replaceAll('%3A', ':');
  if (yeni !== location.hash && !(yeni === '' && location.hash === '')) history.replaceState(null, '', yeni || location.pathname + location.search);
}

function canliYap(canli) {
  S.canli = canli;
  if (canli) { S.t = Date.now(); S.hiz = 1; S.dur = false; }
  $('#simdi').setAttribute('aria-pressed', String(S.canli));
  hizDugmeleri(); $('#dur').setAttribute('aria-pressed', String(S.dur)); $('#dur').textContent = S.dur ? 'Sürdür' : 'Duraklat';
  sonDakika = -1;
}
function hizDugmeleri() { document.querySelectorAll('[data-hiz]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.hiz) === S.hiz))); }
function git(ms, mesaj) { S.t = ms; if (S.canli) canliYap(false); sonDakika = -1; ciz(); if (mesaj) say(mesaj); }

$('#dakika').addEventListener('input', (e) => git(gunBasi(S.t) + Number(e.target.value) * 60000));
$('#gun').addEventListener('change', (e) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) return;
  const bas = Date.parse(e.target.value + 'T00:00:00Z') - UTC_FARK * 3600000;
  git(bas + (S.t - gunBasi(S.t)), tarihBicim.format(bas + 43200000));
});
document.querySelectorAll('[data-hiz]').forEach((b) => b.addEventListener('click', () => hizSec(Number(b.dataset.hiz))));
function hizSec(h) {
  S.hiz = h; if (h !== 1 && S.canli) { S.canli = false; $('#simdi').setAttribute('aria-pressed', 'false'); }
  S.dur = false; $('#dur').setAttribute('aria-pressed', 'false'); $('#dur').textContent = 'Duraklat';
  hizDugmeleri(); sonDakika = -1; say(h === 1 ? 'Zaman gerçek hızında akıyor' : `Saniyede ${h >= 3600 ? h / 3600 + ' saat' : h / 60 + ' dakika'}`);
}
$('#simdi').addEventListener('click', () => { canliYap(true); ciz(); say('Şu an: ' + saatBicim.format(S.t)); });
$('#dur').addEventListener('click', durDegis);
function durDegis() {
  S.dur = !S.dur; if (S.dur && S.canli) { S.canli = false; $('#simdi').setAttribute('aria-pressed', 'false'); }
  $('#dur').setAttribute('aria-pressed', String(S.dur)); $('#dur').textContent = S.dur ? 'Sürdür' : 'Duraklat';
  say(S.dur ? 'Zaman durdu' : 'Zaman akıyor');
}
$('#indir').addEventListener('click', indir);
function indir() {
  ciz();
  cv.toBlob((b) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = `istanbul-saati-${isoGun(S.t)}-${saatBicim.format(S.t).replace(':', '')}.png`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  say('PNG indirildi');
}

// Tuval üstünde yatay sürükleme saati kaydırır (ekran genişliği = 12 saat)
let surukle = null;
cv.addEventListener('pointerdown', (e) => { surukle = { x: e.clientX, t: S.t }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (surukle) git(surukle.t + (e.clientX - surukle.x) / innerWidth * 12 * 3600000); });
cv.addEventListener('pointerup', () => { surukle = null; });
cv.addEventListener('pointercancel', () => { surukle = null; });

addEventListener('keydown', (e) => {
  // Tarih kutusu ve kaydırıcı kendi tuşlarını kullanır
  if (e.target.type === 'date' || (e.target.type === 'range' && e.key.startsWith('Arrow'))) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const dk = e.shiftKey ? 60 : 10;
  if (e.key === 'ArrowLeft') git(S.t - dk * 60000);
  else if (e.key === 'ArrowRight') git(S.t + dk * 60000);
  else if (e.key === 'ArrowUp') git(S.t + 86400000, tarihBicim.format(S.t + 86400000));
  else if (e.key === 'ArrowDown') git(S.t - 86400000, tarihBicim.format(S.t - 86400000));
  else if (e.key === 'n' || e.key === 'N') { canliYap(true); ciz(); }
  else if (e.code === 'Space' && !e.target.closest('button')) durDegis();
  else if (['1', '2', '3', '4'].includes(e.key)) hizSec([1, 60, 600, 3600][Number(e.key) - 1]);
  else if (e.key === 's' || e.key === 'S') indir();
  else return;
  e.preventDefault();
});
addEventListener('hashchange', () => { const y = adresOku(location.hash); if (adresYaz(y) !== adresYaz(S).replaceAll('%3A', ':')) { Object.assign(S, y); canliYap(S.canli); ciz(); } });

// ── Döngü: hareket azaltılmışsa yalnız dakikada bir yeniden çizilir ──
let onceki = performance.now(), sonCizim = 0;
function dongu(simdi) {
  const fark = simdi - onceki; onceki = simdi;
  if (S.canli) S.t = Date.now();
  else if (!S.dur && !surukle) S.t += fark * S.hiz;
  const aralik = azalt.matches ? (S.canli || S.dur ? 30000 : 250) : 33;
  if (simdi - sonCizim >= aralik) { sonCizim = simdi; ciz(simdi); }
  requestAnimationFrame(dongu);
}
addEventListener('resize', kur);
canliYap(S.canli); if (!S.canli) hizDugmeleri();
kur();
requestAnimationFrame(dongu);
