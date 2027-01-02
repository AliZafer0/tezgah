// Tezgâh: bütün çalışmaların gerçek tarayıcı turu (başsız Chromium, CDP, bağımlılıksız).
//   npm run build && CHROME_BIN=… npm run test:smoke
// Ortam: SMOKE_FILTRE (virgüllü slug listesi), EKRAN_DIZINI (ekran görüntüleri), CHROME_NO_SANDBOX=1 (yalnız gerekirse).
//
// Üç tur: (1) masaüstü 1280×800, WebGL açık (yazılım çizici); (2) telefon 390×844; (3) WebGL kapalı (--disable-3d-apis).
// Her çalışmada: yakalanmamış istisna, console.error, başarısız istek yok; yatay taşma yok; sayfa çizilmiş.
// WebGL kapalı turda WebGL isteyen çalışma yedek mesajını göstermeli ve denetimlerini kapatmalı.
// 2027-01-02 denetimindeki kanit/tezgah-smoke.mjs betiğinden türetildi.
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdirSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tarayiciAc, calistirici, esit, dogru } from './cdp.mjs';

const KOK = fileURLToPath(new URL('../../', import.meta.url));
if (!existsSync(join(KOK, 'dist', 'index.html'))) {
  console.error('dist/ yok: önce npm run build');
  process.exit(2);
}
const EKRAN = process.env.EKRAN_DIZINI;
if (EKRAN) mkdirSync(EKRAN, { recursive: true });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const bosPort = () => new Promise((r) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });

const filtre = process.env.SMOKE_FILTRE?.split(',').map((s) => s.trim()).filter(Boolean);
const projeler = readdirSync(join(KOK, 'dist', 'projects'), { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith('_') && existsSync(join(KOK, 'dist', 'projects', d.name, 'index.html')))
  .map((d) => d.name)
  .filter((s) => !filtre || filtre.includes(s))
  .sort();

const port = await bosPort();
const ADRES = `http://127.0.0.1:${port}`;
const sunucu = spawn(process.execPath, ['scripts/server.mjs'], { cwd: KOK, stdio: 'ignore', env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' } });
for (let i = 0; i < 100; i++) {
  try { await fetch(ADRES + '/'); break; } catch { await bekle(100); }
}

const t = calistirici();
const D2 = ['bogaz', 'mermer-damari', 'nazar-boncugu', 'kapadokya', 'sedef-kakma', 'comlek'];
const DURUM = `JSON.stringify({
  metin: (document.body?.innerText || '').trim().length,
  oge: document.querySelectorAll('body *').length,
  tasma: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  webgl2: !!document.createElement('canvas').getContext('webgl2'),
  yedek: [...document.querySelectorAll('#nogl, #yok, .nogl, .yok, [data-webgl-yok]')].some((e) => !e.hidden && e.getClientRects().length > 0),
  yedekMetin: [...document.querySelectorAll('#nogl, #yok, .nogl, .yok')].filter((e) => !e.hidden).map((e) => e.textContent.trim()).join(' ') || [...document.querySelectorAll('#status, #durum, [role=status], [aria-live]')].map((e) => e.textContent.trim()).filter(Boolean).join(' '),
  etkinDenetim: [...document.querySelectorAll('button, input, select, textarea')].filter((e) => !e.disabled).length,
})`;

async function tur(ad, tarayiciSecenek, sayfaSecenek, denetle) {
  const tarayici = await tarayiciAc(tarayiciSecenek);
  const sonuc = {};
  for (const slug of projeler) {
    await t.dene(`${ad} · ${slug}`, async () => {
      const s = await tarayici.sayfa(sayfaSecenek);
      try {
        await s.git(`${ADRES}/projects/${slug}/`);
        await bekle(1500);
        // etkileşim: ortaya tıkla, boşluk
        const { genislik = 1280, yukseklik = 800 } = sayfaSecenek;
        await s.fare(genislik / 2, yukseklik / 2, ['mouseMoved', 'mousePressed', 'mouseReleased']);
        await s.tus(' ');
        await bekle(500);
        const d = JSON.parse(await s.js(DURUM));
        sonuc[slug] = d;
        if (EKRAN) await s.ekran(join(EKRAN, `${ad}-${slug}.png`));
        dogru(d.oge > 5 && d.metin > 10, 'sayfa çizilmedi');
        esit(d.tasma, 0, 'yatay taşma');
        await denetle?.(slug, d, s);
        esit(s.hatalar, [], 'konsol/ağ hatası');
      } finally {
        await s.kapat();
      }
    });
  }
  await tarayici.kapat();
  return sonuc;
}

// (1) masaüstü, WebGL açık (başsız Chromium'da yazılım çizici)
const webgl = await tur('masaustu', { ekArg: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] }, { genislik: 1280, yukseklik: 800 });
// (2) telefon
await tur('telefon', { ekArg: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] }, { genislik: 390, yukseklik: 844, mobil: true, olcek: 2 });
// (3) WebGL kapalı: çalışmalar hata fırlatmadan yedek mesaj göstermeli; WebGL isteyenlerde denetimler kapalı
const gpusuz = await tur('webglsiz', { ekArg: ['--disable-3d-apis'] }, { genislik: 1280, yukseklik: 800 }, (slug, d) => {
  esit(d.webgl2, false, 'WebGL kapatılamadı');
  // D2 (2027-01-02 denetimi): ilk beşi WebGL yokken hata fırlatıyor, Çömlek denetimleri etkin bırakıyordu
  if (D2.includes(slug) || d.yedek) {
    esit(d.etkinDenetim, 0, 'WebGL yokken etkin denetim');
    dogru(/webgl/i.test(d.yedekMetin), `WebGL mesajı görünmüyor: "${d.yedekMetin}"`);
  }
});
const webglli = Object.values(webgl).filter((d) => d.webgl2).length;
console.log(`\nWebGL açık turda WebGL2 olan sayfa: ${webglli}/${Object.keys(webgl).length}`);
const yedekli = Object.entries(gpusuz).filter(([, d]) => d.yedek).map(([s]) => s);
console.log(`\nWebGL kapalıyken yedek mesaj gösteren çalışmalar (${yedekli.length}): ${yedekli.join(', ') || '–'}`);

sunucu.kill('SIGTERM');
const { basarisiz } = t.ozet();
process.exit(basarisiz ? 1 : 0);
