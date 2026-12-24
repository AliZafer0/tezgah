import { PERDELER, PERDE_SAYISI, TELLER, DIZILER, konum, esitPerdeler, frekans, sinif, sinifAdi, diziPerdeleri } from './perde.js';
import { cift } from './ks.js';

const tuval = document.getElementById('saz');
const ana = tuval.getContext('2d');
let g = ana; // çizim işlevleri bunu kullanır; sabit katman önbelleğe çizilirken geçici olarak değişir
const $ = (id) => document.getElementById(id);
const durumEl = $('durum');
const hareketAz = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- durum ----------

const basili = [0, 0, 0];            // her telde basılı perde (0 = boş)
const imlec = { tel: 2, perde: 0 };   // klavye imleci
const titresim = TELLER.map(() => ({ t0: -1e9, A: 0, tau: 1, perde: 0 }));
const ayar = { sure: 4, parlak: 0.6, tezene: 0.12, oda: 0.2, esit: false, yazi: 'ad', dizi: null };
let geo = null;           // yerleşim
let statik = null;        // sap ve perdelerin önbelleği
let uzerinde = null;      // { tel, perde } fare altında
let ciziliyor = false;

// ---------- ses ----------

let ses = null;
const sesler = TELLER.map(() => null);

function sesKur() {
  if (ses) return ses;
  const ctx = new AudioContext({ latencyHint: 'interactive' });
  const giris = ctx.createGain();
  giris.gain.value = 0.55;
  // gövde: kapağın ve teknenin iki belirgin yankısı, tiz uçta yumuşama
  const govde1 = ctx.createBiquadFilter();
  govde1.type = 'peaking'; govde1.frequency.value = 190; govde1.Q.value = 1.3; govde1.gain.value = 5;
  const govde2 = ctx.createBiquadFilter();
  govde2.type = 'peaking'; govde2.frequency.value = 440; govde2.Q.value = 1.6; govde2.gain.value = 3;
  const tiz = ctx.createBiquadFilter();
  tiz.type = 'highshelf'; tiz.frequency.value = 5000; tiz.gain.value = -6;
  const sikistir = ctx.createDynamicsCompressor();
  sikistir.threshold.value = -14; sikistir.ratio.value = 3; sikistir.attack.value = 0.004; sikistir.release.value = 0.2;
  giris.connect(govde1).connect(govde2).connect(tiz).connect(sikistir).connect(ctx.destination);
  // oda: üstel sönen gürültüden kısa bir yankı
  const yanki = ctx.createConvolver();
  const uz = Math.round(ctx.sampleRate * 1.6);
  const ir = ctx.createBuffer(2, uz, ctx.sampleRate);
  for (let k = 0; k < 2; k++) {
    const d = ir.getChannelData(k);
    for (let i = 0; i < uz; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.32));
  }
  yanki.buffer = ir;
  const islak = ctx.createGain();
  islak.gain.value = ayar.oda;
  tiz.connect(yanki).connect(islak).connect(sikistir);
  ses = { ctx, giris, islak };
  return ses;
}

async function sesAc() {
  const s = sesKur();
  if (s.ctx.state === 'suspended') await s.ctx.resume();
  return s;
}

/**
 * Teli çalar. `bagla`: tel yeniden çekilmeden perde değişti (çekiç / çekme): yumuşak uyarım, kısa giriş.
 * `ne zaman`: ses saati (dizi çalarken ileri zamanlama).
 */
function cal(tel, perde, { guc = 0.8, bagla = false, ne = 0 } = {}) {
  const s = sesKur();
  const { ctx } = s;
  const f = frekans(tel, perde);
  const t60 = ayar.sure * (220 / f) ** 0.35;
  const sure = Math.min(9.5, t60 * 1.15 + 0.3);
  const veri = cift(f, ctx.sampleRate, {
    sure, t60,
    parlak: bagla ? ayar.parlak * 0.6 : ayar.parlak,
    tezene: bagla ? 0.3 : ayar.tezene,
    guc: bagla ? 0.4 : guc,
  }, TELLER[tel].cift);
  const tampon = ctx.createBuffer(1, veri.length, ctx.sampleRate);
  tampon.copyToChannel(veri, 0);
  const kaynak = ctx.createBufferSource();
  kaynak.buffer = tampon;
  const kazanc = ctx.createGain();
  const t = Math.max(ctx.currentTime + 0.005, ne);
  kazanc.gain.setValueAtTime(bagla ? 0 : 1, t);
  if (bagla) kazanc.gain.linearRampToValueAtTime(1, t + 0.006);
  kaynak.connect(kazanc).connect(s.giris);
  // teldeki önceki ses susar: aynı teli yeniden çekmek ya da perde değiştirmek öncekini keser
  const eski = sesler[tel];
  if (eski) {
    eski.kazanc.gain.setTargetAtTime(0, t, bagla ? 0.004 : 0.012);
    eski.kaynak.stop(t + 0.15);
  }
  kaynak.start(t);
  const v = { kaynak, kazanc };
  sesler[tel] = v;
  kaynak.onended = () => { if (sesler[tel] === v) sesler[tel] = null; };

  const gecikme = Math.max(0, (t - ctx.currentTime) * 1000);
  const goster = () => {
    titresim[tel] = { t0: performance.now(), A: bagla ? 0.45 : 0.4 + 0.6 * guc, tau: Math.min(2.5, t60 / 3), perde };
    bildir(tel, perde, f);
    ciz();
  };
  if (gecikme > 8) setTimeout(goster, gecikme); else goster();
}

function sustur() {
  if (!ses) return;
  const t = ses.ctx.currentTime;
  sesler.forEach((v, i) => {
    if (!v) return;
    v.kazanc.gain.setTargetAtTime(0, t, 0.02);
    v.kaynak.stop(t + 0.2);
    sesler[i] = null;
  });
  titresim.forEach((v) => { v.A = 0; });
  diziDur();
}

/** Tezene: telleri sırayla, kısa aralıkla vurur. Aşağı vuruş üst telden başlar. */
async function tezeneVur(asagi = true, guc = 0.8) {
  await sesAc();
  const sira = asagi ? [0, 1, 2] : [2, 1, 0];
  const t = ses.ctx.currentTime + 0.01;
  sira.forEach((tel, i) => cal(tel, basili[tel], { guc: guc * (1 - i * 0.08), ne: t + i * 0.014 }));
}

// ---------- dizi çalma ----------

let diziZamanlayicilar = [];
function diziDur() {
  diziZamanlayicilar.forEach(clearTimeout);
  diziZamanlayicilar = [];
  $('dizi-cal').textContent = 'Diziyi çal';
}

async function diziCal() {
  if (diziZamanlayicilar.length) { diziDur(); return; }
  if (!ayar.dizi) return;
  await sesAc();
  const perdeler = diziPerdeleri(ayar.dizi, 2);
  const sira = [...perdeler, ...perdeler.slice(0, -1).reverse()];
  const adim = 0.36;
  const t0 = ses.ctx.currentTime + 0.08;
  sira.forEach((p, i) => {
    cal(2, p, { guc: i === 0 || i === sira.length - 1 ? 0.85 : 0.65, ne: t0 + i * adim });
    diziZamanlayicilar.push(setTimeout(() => { basili[2] = p; imlec.tel = 2; imlec.perde = p; ciz(); }, (t0 - ses.ctx.currentTime + i * adim) * 1000));
  });
  diziZamanlayicilar.push(setTimeout(diziDur, (t0 - ses.ctx.currentTime + sira.length * adim) * 1000));
  $('dizi-cal').textContent = 'Durdur';
}

// ---------- bilgi satırı ----------

function bildir(tel, perde, f) {
  const p = PERDELER[perde];
  const s = sinif(tel, perde);
  const ad = sinifAdi(s);
  const telSent = p.sent;
  const bati = Math.round(telSent / 100) * 100;
  const fark = Math.round(telSent - bati);
  const farkYazi = fark === 0 ? 'Batı perdesiyle aynı' : `en yakın eşit perdeden ${fark > 0 ? '+' : '−'}${Math.abs(fark)} sent`;
  durumEl.textContent = `${TELLER[tel].ad} tel · ${perde === 0 ? 'boş' : `${perde}. perde`} · ${ad} · ${Math.round(telSent)} sent (${p.koma} koma) · ${f.toFixed(1)} Hz · ${farkYazi}`;
}

// ---------- yerleşim ----------

const SAP_SONU = konum(PERDELER[PERDE_SAYISI].sent) + 0.012; // son perdenin biraz ötesi
const GOVDE_BAS = SAP_SONU - 0.01;
const TEZENE_BAS = 0.69;
const TEZENE_SON = 0.95;
const BAS_U = -0.07; // burgu kutusu

function yerlesim() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  const W = tuval.clientWidth;
  const H = tuval.clientHeight;
  tuval.width = Math.round(W * dpr);
  tuval.height = Math.round(H * dpr);
  const dikey = W < H * 0.85;
  const uzun = dikey ? H : W;
  const kisa = dikey ? W : H;
  const m = Math.max(14, uzun * 0.02) + (dikey ? 14 : 22); // tel adlarına yer
  // u: 0 eşik, 1 köprü (tel boyu). Burgu kutusu için başta yer bırakılır.
  const L = (uzun - 2 * m) / (1 - BAS_U + 0.03);
  const u0 = m - BAS_U * L;
  const sapEn = Math.min(kisa * (dikey ? 0.2 : 0.3), dikey ? 80 : 150);
  const merkez = dikey ? W * 0.42 : H * 0.44;
  geo = { W, H, dpr, dikey, L, u0, sapEn, merkez, govdeEn: Math.min(kisa * (dikey ? 0.8 : 0.86), sapEn * 4.2) };
  statik = null;
}

// sap koordinatları (u boyuna, v enine −1..1) ↔ ekran
function ekran(u, v) {
  const a = geo.u0 + u * geo.L;
  const b = geo.merkez + v * geo.sapEn / 2;
  return geo.dikey ? [b, a] : [a, b];
}
function sapa(x, y) {
  const a = geo.dikey ? y : x;
  const b = geo.dikey ? x : y;
  return [(a - geo.u0) / geo.L, (b - geo.merkez) / (geo.sapEn / 2)];
}
const telV = (tel) => (tel - 1) * 0.62; // üst −, orta 0, alt +
function sapGenisligi(u) {
  // sap köprüye doğru hafifçe genişler
  return 1 + 0.18 * Math.min(1, Math.max(0, u / SAP_SONU));
}
function perdeU(p) { return konum(PERDELER[p].sent); }
/** Parmağın bastığı yer: perde telinin hemen gerisi. */
function parmakU(p) {
  if (p === 0) return BAS_U * 0.45;
  const a = perdeU(p - 1);
  const b = perdeU(p);
  return b - Math.min((b - a) * 0.45, 0.012);
}
function perdeBul(u) {
  if (u < 0.004) return 0;
  for (let p = 1; p <= PERDE_SAYISI; p++) if (u <= perdeU(p) + 0.0015) return p;
  return PERDE_SAYISI;
}

// ---------- çizim ----------

function yol(noktalar) {
  g.beginPath();
  noktalar.forEach(([u, v], i) => {
    const [x, y] = ekran(u, v);
    if (i) g.lineTo(x, y); else g.moveTo(x, y);
  });
}

function statikCiz() {
  const c = document.createElement('canvas');
  c.width = tuval.width; c.height = tuval.height;
  g = c.getContext('2d');
  g.setTransform(geo.dpr, 0, 0, geo.dpr, 0, 0);
  const { dikey } = geo;
  const enSapU = geo.sapEn / 2;
  const kat = geo.govdeEn / geo.sapEn; // gövde enin sap enine oranı

  // gövde (tekne): armut biçimi, köprüye doğru genişleyip yuvarlanır
  const govde = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const u = GOVDE_BAS + t * (1.06 - GOVDE_BAS);
    const w = Math.sin(Math.PI * Math.min(1, t * 1.08)) ** 0.75 * kat * (0.55 + 0.45 * t) + sapGenisligi(u) * (1 - t) ** 6;
    govde.push([u, -w]);
  }
  for (let i = 60; i >= 0; i--) govde.push([govde[i][0], -govde[i][1]]);
  yol(govde);
  g.closePath();
  const [gx0, gy0] = ekran(GOVDE_BAS, 0);
  const [gx1, gy1] = ekran(1, 0);
  const dut = g.createLinearGradient(gx0, gy0, gx1, gy1);
  dut.addColorStop(0, '#5a3418'); dut.addColorStop(0.6, '#6f421f'); dut.addColorStop(1, '#4d2b13');
  g.fillStyle = dut;
  g.fill();
  g.strokeStyle = 'rgba(255, 220, 170, 0.18)';
  g.lineWidth = 1;
  g.stroke();
  // kapak (ladin): gövdenin üstünde daha açık, damarlı yüzey
  const kapak = govde.map(([u, v]) => [Math.max(u, TEZENE_BAS - 0.06), v * 0.86]);
  yol(kapak);
  g.closePath();
  g.fillStyle = '#c99a5e';
  g.fill();
  g.save();
  g.clip();
  g.strokeStyle = 'rgba(120, 75, 30, 0.22)';
  g.lineWidth = 0.8;
  for (let v = -kat; v <= kat; v += 0.09) {
    yol([[TEZENE_BAS - 0.07, v], [1.08, v + 0.04 * Math.sin(v * 13)]]);
    g.stroke();
  }
  g.restore();
  // tezene alanı (vuruş yeri) için hafif aşınma izi
  const [ax, ay] = ekran((TEZENE_BAS + TEZENE_SON) / 2 + 0.03, 0);
  const iz = g.createRadialGradient(ax, ay, 0, ax, ay, geo.sapEn * 1.4);
  iz.addColorStop(0, 'rgba(70, 40, 15, 0.28)'); iz.addColorStop(1, 'rgba(70, 40, 15, 0)');
  g.fillStyle = iz;
  g.fill();

  // sap
  const sap = [];
  for (let i = 0; i <= 20; i++) { const u = (i / 20) * (GOVDE_BAS + 0.02); sap.push([u, -sapGenisligi(u)]); }
  for (let i = 20; i >= 0; i--) { const u = (i / 20) * (GOVDE_BAS + 0.02); sap.push([u, sapGenisligi(u)]); }
  yol(sap);
  g.closePath();
  const [sx0, sy0] = ekran(0, -1);
  const [sx1, sy1] = ekran(0, 1);
  const ceviz = g.createLinearGradient(sx0, sy0, sx1, sy1);
  ceviz.addColorStop(0, '#2c180b'); ceviz.addColorStop(0.5, '#4a2a14'); ceviz.addColorStop(1, '#2a160a');
  g.fillStyle = ceviz;
  g.fill();

  // burgu kutusu ve burgular
  yol([[BAS_U, -0.9], [0, -1], [0, 1], [BAS_U, 0.9]]);
  g.closePath();
  g.fillStyle = '#331c0d';
  g.fill();
  g.fillStyle = '#d7c3a0';
  for (let i = 0; i < 7; i++) {
    const u = BAS_U + 0.006 + i * (-BAS_U - 0.012) / 6;
    const [x, y] = ekran(u, i % 2 ? -1.15 : 1.15);
    g.beginPath(); g.arc(x, y, Math.max(2.5, geo.sapEn * 0.06), 0, Math.PI * 2); g.fill();
  }

  // eşik
  yol([[0, -1.02], [0, 1.02]]);
  g.strokeStyle = '#eadcc0';
  g.lineWidth = 3;
  g.stroke();

  // 12 eşit perde (karşılaştırma)
  if (ayar.esit) {
    g.setLineDash([3, 4]);
    g.strokeStyle = 'rgba(120, 200, 255, 0.75)';
    g.lineWidth = 1.2;
    for (const u of esitPerdeler(PERDELER[PERDE_SAYISI].sent)) {
      const w = sapGenisligi(u) * 1.22;
      yol([[u, -w], [u, w]]);
      g.stroke();
    }
    g.setLineDash([]);
  }

  // perdeler: misina bağı (gerçek sazda sapa sarılmış naylon)
  for (let p = 1; p <= PERDE_SAYISI; p++) {
    const u = perdeU(p);
    const w = sapGenisligi(u);
    yol([[u, -w], [u, w]]);
    g.strokeStyle = PERDELER[p].koma % 53 === 0 ? '#f6e6c4' : '#cdbb98';
    g.lineWidth = PERDELER[p].koma % 53 === 0 ? 2.2 : 1.4;
    g.stroke();
  }
  // perde yazıları: iki sıra, sıkışık yerlerde sırayla
  const boy = Math.max(9, Math.min(12, geo.sapEn * 0.17));
  g.font = `${boy}px ui-monospace, Menlo, monospace`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let sonA = -Infinity;
  let sonB = -Infinity;
  for (let p = 1; p <= PERDE_SAYISI; p++) { // boş tel: adı burgu kutusunda
    const u = (perdeU(p - 1) + perdeU(p)) / 2;
    const yazi = perdeYazisi(2, p);
    const sira = p % 2;
    const v = sapGenisligi(u) + (sira ? 0.55 : 0.3) * (dikey ? 2.2 : 1.6) * (boy / enSapU) * 1.5;
    const [x, y] = ekran(u, v);
    const kon = dikey ? y : x;
    const gen = dikey ? boy * 1.2 : g.measureText(yazi).width + 6;
    if (sira ? kon - sonB < gen : kon - sonA < gen) continue;
    if (sira) sonB = kon; else sonA = kon;
    g.fillStyle = PERDELER[p].koma % 53 === 0 ? '#f3e8da' : '#b7a48f';
    if (dikey) { g.textAlign = 'left'; g.fillText(yazi, x - boy * 0.6, y); } else g.fillText(yazi, x, y);
  }
  g.textAlign = 'center';
  // tel adları
  g.font = `600 ${Math.max(9, boy - 1)}px ui-monospace, Menlo, monospace`;
  g.fillStyle = '#e9b768';
  TELLER.forEach((t, i) => {
    const [x, y] = ekran(BAS_U - 0.012, telV(i));
    g.textAlign = dikey ? 'center' : 'right';
    g.fillText(t.nota, dikey ? x : x, dikey ? y - 4 : y);
  });
  g.textAlign = 'center';
  // eşik (köprü) ve tel bağı
  yol([[1, -1.1], [1, 1.1]]);
  g.strokeStyle = '#2b1a0c';
  g.lineWidth = 5;
  g.stroke();
  yol([[1.035, -0.5], [1.035, 0.5]]);
  g.strokeStyle = '#d7c3a0';
  g.lineWidth = 3;
  g.stroke();

  g = ana;
  statik = c;
}

function perdeYazisi(tel, p) {
  if (ayar.yazi === 'sent') return String(Math.round(PERDELER[p].sent));
  if (ayar.yazi === 'koma') return String(PERDELER[p].koma);
  return sinifAdi(sinif(tel, p));
}

function ciz() {
  if (ciziliyor) return;
  ciziliyor = true;
  requestAnimationFrame(kare);
}

function kare() {
  ciziliyor = false;
  if (!geo) return;
  if (!statik) statikCiz();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, tuval.width, tuval.height);
  g.drawImage(statik, 0, 0);
  g.setTransform(geo.dpr, 0, 0, geo.dpr, 0, 0);
  const simdi = performance.now();
  let devam = false;

  // dizi noktaları: her telde dizinin seslerine düşen perdeler
  if (ayar.dizi) {
    const kume = new Set(ayar.dizi.koma.map((k) => k % 53));
    for (let tel = 0; tel < 3; tel++) {
      for (let p = 0; p <= PERDE_SAYISI; p++) {
        const s = sinif(tel, p);
        if (!kume.has(s)) continue;
        const [x, y] = ekran(parmakU(p), telV(tel));
        g.beginPath();
        g.arc(x, y, Math.max(3.2, geo.sapEn * 0.075), 0, Math.PI * 2);
        g.fillStyle = s === 0 ? 'rgba(255, 120, 90, 0.95)' : 'rgba(233, 183, 104, 0.85)';
        g.fill();
      }
    }
  }

  // teller
  for (let tel = 0; tel < 3; tel++) {
    const t = titresim[tel];
    const gecen = (simdi - t.t0) / 1000;
    const A = hareketAz.matches ? 0 : t.A * Math.exp(-gecen / t.tau);
    if (A > 0.01) devam = true;
    const uBas = basili[tel] ? parmakU(basili[tel]) + 0.006 : 0;
    const v0 = telV(tel);
    const kalinlar = TELLER[tel].cift === 'bam' ? [1.7, 0.9] : [1, 1];
    [-0.07, 0.07].forEach((ayrik, k) => {
      const nokta = [[BAS_U * 0.15, v0 + ayrik * 0.8]];
      const n = 40;
      for (let i = 0; i <= n; i++) {
        const w = i / n;
        const u = uBas + w * (1 - uBas);
        const sal = A * Math.sin(Math.PI * w) * Math.sin(gecen * 2 * Math.PI * (9 + tel * 2.3) + k * 1.3) * 0.32;
        nokta.push([u, v0 + ayrik + sal]);
      }
      yol(nokta);
      g.strokeStyle = A > 0.01 ? '#fff4dc' : '#d9d0c0';
      g.lineWidth = kalinlar[k];
      g.stroke();
    });
    // basılı perde: parmak
    if (basili[tel]) {
      const [x, y] = ekran(parmakU(basili[tel]), v0);
      g.beginPath();
      g.arc(x, y, Math.max(5, geo.sapEn * 0.12), 0, Math.PI * 2);
      g.fillStyle = 'rgba(255, 228, 190, 0.9)';
      g.fill();
      g.strokeStyle = '#5a3418';
      g.lineWidth = 1.5;
      g.stroke();
    }
  }

  // fare altı ve klavye imleci
  const isaret = (sec, renk) => {
    const [x, y] = ekran(parmakU(sec.perde), telV(sec.tel));
    g.beginPath();
    g.arc(x, y, Math.max(7, geo.sapEn * 0.15), 0, Math.PI * 2);
    g.strokeStyle = renk;
    g.lineWidth = 2;
    g.stroke();
  };
  if (uzerinde) isaret(uzerinde, 'rgba(255, 255, 255, 0.55)');
  if (document.activeElement === tuval) isaret(imlec, '#e9b768');

  if (devam) ciz();
}

// ---------- giriş ----------

let surukle = null; // { tur: 'sap' | 'tezene', tel, perde, v, kim }

function konumAl(e) {
  const r = tuval.getBoundingClientRect();
  return sapa(e.clientX - r.left, e.clientY - r.top);
}

function sapNoktasi(u, v) {
  if (u > SAP_SONU || u < BAS_U - 0.01) return null;
  const w = sapGenisligi(Math.max(0, u));
  if (Math.abs(v) > w * 1.35) return null;
  let tel = 0;
  for (let i = 1; i < 3; i++) if (Math.abs(v - telV(i)) < Math.abs(v - telV(tel))) tel = i;
  return { tel, perde: u < 0 ? 0 : perdeBul(u) };
}

tuval.addEventListener('pointerdown', async (e) => {
  tuval.focus({ preventScroll: true });
  const [u, v] = konumAl(e);
  const sap = sapNoktasi(u, v);
  await sesAc();
  if (sap) {
    tuval.setPointerCapture(e.pointerId);
    basili[sap.tel] = sap.perde;
    imlec.tel = sap.tel; imlec.perde = sap.perde;
    cal(sap.tel, sap.perde);
    surukle = { tur: 'sap', ...sap, kim: e.pointerId };
  } else if (u > GOVDE_BAS && u < 1.08) {
    tuval.setPointerCapture(e.pointerId);
    surukle = { tur: 'tezene', v, gecti: false, kim: e.pointerId, t: performance.now() };
  }
  ciz();
});

tuval.addEventListener('pointermove', (e) => {
  const [u, v] = konumAl(e);
  if (surukle && surukle.kim === e.pointerId) {
    if (surukle.tur === 'sap') {
      const yeni = sapNoktasi(u, v);
      if (yeni && (yeni.perde !== surukle.perde || yeni.tel !== surukle.tel)) {
        const ayniTel = yeni.tel === surukle.tel;
        basili[yeni.tel] = yeni.perde;
        imlec.tel = yeni.tel; imlec.perde = yeni.perde;
        cal(yeni.tel, yeni.perde, ayniTel ? { bagla: true } : {});
        Object.assign(surukle, yeni);
      }
    } else {
      // tezene: geçilen her tel çalınır, hız vuruşun gücünü belirler
      const simdi = performance.now();
      const hiz = Math.abs(v - surukle.v) / Math.max(4, simdi - surukle.t);
      const guc = Math.min(1, 0.45 + hiz * 6);
      for (let tel = 0; tel < 3; tel++) {
        const tv = telV(tel);
        if ((surukle.v - tv) * (v - tv) < 0) { cal(tel, basili[tel], { guc }); surukle.gecti = true; }
      }
      surukle.v = v;
      surukle.t = simdi;
    }
    return;
  }
  const yeni = sapNoktasi(u, v);
  const degisti = (yeni?.tel ?? -1) !== (uzerinde?.tel ?? -1) || (yeni?.perde ?? -1) !== (uzerinde?.perde ?? -1);
  uzerinde = yeni;
  if (degisti) ciz();
});

function birak(e) {
  if (!surukle || surukle.kim !== e.pointerId) return;
  if (surukle.tur === 'tezene' && !surukle.gecti) {
    // dokunup bırakma: en yakın tel çalınır
    let tel = 0;
    for (let i = 1; i < 3; i++) if (Math.abs(surukle.v - telV(i)) < Math.abs(surukle.v - telV(tel))) tel = i;
    cal(tel, basili[tel]);
  }
  surukle = null;
}
tuval.addEventListener('pointerup', birak);
tuval.addEventListener('pointercancel', (e) => { if (surukle?.kim === e.pointerId) surukle = null; });
tuval.addEventListener('pointerleave', () => { if (uzerinde) { uzerinde = null; ciz(); } });

tuval.addEventListener('keydown', async (e) => {
  const k = e.key;
  let yap = true;
  if (k === 'ArrowRight' || k === 'ArrowLeft') {
    imlec.perde = Math.min(PERDE_SAYISI, Math.max(0, imlec.perde + (k === 'ArrowRight' ? 1 : -1)));
  } else if (k === 'ArrowUp' || k === 'ArrowDown') {
    imlec.tel = Math.min(2, Math.max(0, imlec.tel + (k === 'ArrowDown' ? 1 : -1)));
  } else if (k === ' ' || k === 'Enter') {
    await sesAc();
    basili[imlec.tel] = imlec.perde;
    cal(imlec.tel, imlec.perde, { bagla: e.shiftKey });
  } else if (k === 't' || k === 'T') {
    tezeneVur(!e.shiftKey);
  } else if (k === 'Escape') {
    sustur();
    basili.fill(0);
  } else yap = false;
  if (yap) {
    e.preventDefault();
    if (k.startsWith('Arrow')) {
      const p = PERDELER[imlec.perde];
      durumEl.textContent = `İmleç: ${TELLER[imlec.tel].ad} tel · ${imlec.perde ? `${imlec.perde}. perde` : 'boş'} · ${sinifAdi(sinif(imlec.tel, imlec.perde))} · ${Math.round(p.sent)} sent`;
    }
    ciz();
  }
});
tuval.addEventListener('focus', ciz);
tuval.addEventListener('blur', ciz);

// ---------- denetimler ----------

const diziSec = $('dizi');
for (const d of DIZILER) diziSec.add(new Option(d.ad, d.id));
function diziAyarla(id) {
  ayar.dizi = DIZILER.find((d) => d.id === id) ?? null;
  diziSec.value = ayar.dizi?.id ?? '';
  $('dizi-cal').disabled = !ayar.dizi;
  $('dizi-not').textContent = ayar.dizi ? `${ayar.dizi.not} Kırmızı nokta karar (La).` : '';
  diziDur();
  history.replaceState(null, '', ayar.dizi ? `#${ayar.dizi.id}` : location.pathname + location.search);
  ciz();
}
diziSec.addEventListener('change', () => diziAyarla(diziSec.value));
$('dizi-cal').addEventListener('click', diziCal);

$('yazi').addEventListener('change', (e) => { ayar.yazi = e.target.value; statik = null; ciz(); });
$('esit').addEventListener('click', (e) => {
  ayar.esit = !ayar.esit;
  e.currentTarget.setAttribute('aria-pressed', String(ayar.esit));
  statik = null;
  ciz();
});

const kaydirac = (id, yaz, uygula) => {
  const el = $(id);
  const o = $(`${id}-o`);
  const guncelle = () => { const v = Number(el.value); o.textContent = yaz(v); uygula(v); };
  el.addEventListener('input', guncelle);
  guncelle();
};
kaydirac('sure', (v) => `${v} s`, (v) => { ayar.sure = v; });
kaydirac('parlak', (v) => `%${Math.round(v * 100)}`, (v) => { ayar.parlak = v; });
kaydirac('tezene', (v) => (v < 0.1 ? 'köprü dibi' : v < 0.2 ? 'köprüye yakın' : v < 0.32 ? 'kapak ortası' : 'sapa yakın'), (v) => { ayar.tezene = v; });
kaydirac('oda', (v) => `%${Math.round(v / 0.6 * 100)}`, (v) => { ayar.oda = v; if (ses) ses.islak.gain.setTargetAtTime(v, ses.ctx.currentTime, 0.05); });

$('tezene-vur').addEventListener('click', () => tezeneVur(true));
$('bosalt').addEventListener('click', () => { sustur(); basili.fill(0); imlec.perde = 0; durumEl.textContent = 'Bütün teller boşta.'; ciz(); });

new ResizeObserver(() => { yerlesim(); ciz(); }).observe(tuval);
diziAyarla(location.hash.slice(1));
