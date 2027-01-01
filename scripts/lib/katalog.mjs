// Katalog bilgisi: kategori, teknik ve README özeti.
//
// Deneylerin playground.json dosyalarına dokunmadan çalışır. Kategori etiketlerden,
// teknikler deneyin kendi kaynak kodundan çıkarılır; bir deney isterse
// "kategori" alanıyla çıkarımı ezebilir. README'den yalnızca metin alınır ve
// yapılandırılmış bloklar olarak (HTML değil) galeriye gönderilir.
import fs from 'node:fs/promises';
import path from 'node:path';

/** Galerideki sekme sırası. */
export const KATEGORILER = [
  { id: 'sanat', ad: 'Sanat', aciklama: 'Desen, hat, ebru, kilim, tezhip: el sanatlarının kuralları kodda.' },
  { id: 'muzik', ad: 'Müzik', aciklama: 'Makam, usul, çalgı ve ses sentezi.' },
  { id: 'geometri', ad: 'Geometri', aciklama: 'Simetri, izdüşüm, mukarnas ve döşeme.' },
  { id: 'fizik', ad: 'Fizik', aciklama: 'Kuvvet, akış, ışık ve akustik benzetimleri.' },
  { id: 'bilim', ad: 'Bilim', aciklama: 'Gökbilim, doğa, olasılık ve algoritmalar.' },
  { id: 'kultur', ad: 'Kültür', aciklama: 'Şehir, oyun, zanaat ve gündelik hayat.' },
];
export const KATEGORI_IDLERI = KATEGORILER.map((k) => k.id);
// Eşit puanda öne geçen kategori: özgül olan genelden önce (müzik > geometri > fizik > sanat > kültür > bilim).
const ESITLIK_SIRASI = ['muzik', 'geometri', 'fizik', 'sanat', 'kultur', 'bilim'];

const ETIKET_KATEGORI = {
  sanat: ['generatif sanat', 'yaratıcı kodlama', 'desen', 'ebru', 'kilim', 'çini', 'hat', 'nakış', 'minyatür', 'tezhip', 'telkari', 'yazma', 'mozaik', 'tipografi', 'kompozisyon', 'varak', 'mermer', 'kumaş', 'baskı', 'çizim', 'yazı', 'karakter animasyonu'],
  muzik: ['müzik', 'makam', 'usul', 'ritim', 'ney', 'sentez', 'modal sentez', 'plak', 'gramofon'],
  geometri: ['geometri', 'simetri', 'perspektif', 'izdüşüm', 'voronoi', 'lloyd', 'mukarnas', 'spiral'],
  fizik: ['fizik', 'fiziksel-model', 'akışkan', 'balistik', 'mekanik', 'statik', 'katı cisim', 'verlet', 'akustik', 'ışın izleme', 'ışın yürütme', 'kum', 'itki çizgisi', 'ışık'],
  bilim: ['bilim', 'astronomi', 'gökbilim', 'simülasyon', 'hücresel otomat', 'olasılık', 'kuramoto', 'eşzamanlama', 'tepkime-yayınım', 'jeoloji', 'doğa', 'boids', 'sürü', 'yapay zekâ', 'alfa-beta', 'arama', 'yol bulma', 'a*', 'çözücü', 'veri', 'coğrafya', 'hava', 'şekil algılama', 'ay evresi', 'güneş'],
  kultur: ['kültür', 'geleneksel', 'istanbul', 'hamam', 'çarşı', 'kahve', 'fal', 'çay', 'takvim', 'hicri', 'rumi', 'mangala', 'okey', 'tavla', 'gölge oyunu', 'telgraf', 'mors', 'matbaa', 'daktilo', 'f klavye', 'türkçe', 'fener', 'ulaşım', 'zanaat', 'mimari', 'bakır', 'usturlap', 'saat', 'uçurtma', 'havai fişek', 'kış'],
};

/**
 * Etiketlerden kategori çıkarır. Dönen `kategoriler` eşleşen bütün kategorilerdir
 * (süzgeçte hepsi geçerli); `kategori` en çok etiketle eşleşen, yoksa "sanat".
 */
export function kategoriBul(tags = [], elle = null) {
  const puan = new Map(KATEGORI_IDLERI.map((id) => [id, 0]));
  for (const t of tags) {
    for (const [id, liste] of Object.entries(ETIKET_KATEGORI)) if (liste.includes(t)) puan.set(id, puan.get(id) + 1);
  }
  const eslesen = ESITLIK_SIRASI.filter((id) => puan.get(id) > 0);
  let kategori = elle && KATEGORI_IDLERI.includes(elle) ? elle : null;
  if (!kategori) kategori = eslesen.length ? eslesen.reduce((a, b) => (puan.get(b) > puan.get(a) ? b : a)) : 'sanat';
  const digerleri = KATEGORI_IDLERI.filter((id) => id !== kategori && puan.get(id) > 0);
  return { kategori, kategoriler: [kategori, ...digerleri] };
}

/** Kaynak kodda aranan teknikler; ad galeride gösterilir. */
const TEKNIK_KURALLARI = [
  ['WebGL', /getContext\(\s*['"](?:webgl2?|experimental-webgl)['"]/],
  ['Canvas 2D', /getContext\(\s*['"]2d['"]/],
  ['Web Audio', /\b(?:AudioContext|webkitAudioContext|OfflineAudioContext)\b/],
  ['SVG', /<svg[\s>]|createElementNS\([^)]*svg/],
  ['Mikrofon', /getUserMedia\s*\(/],
  ['Web Worker', /new\s+Worker\s*\(/],
  ['CSS 3B dönüşüm', /perspective\s*:|preserve-3d/],
];
const TEKNIK_ETIKET = { 'web audio': 'Web Audio', webgl: 'WebGL', webgl2: 'WebGL', shader: 'WebGL', gölgelendirici: 'WebGL', canvas: 'Canvas 2D', svg: 'SVG', mikrofon: 'Mikrofon', openstreetmap: 'OpenStreetMap' };
const KAYNAK_UZANTI = new Set(['.js', '.mjs', '.html', '.htm', '.css']);
const KAYNAK_SINIRI = 1_500_000; // bayt; çok büyük derleme çıktılarında taramayı sınırlar

async function kaynakMetni(kok) {
  let toplam = 0;
  const parcalar = [];
  async function gez(dir, derinlik) {
    let girdiler;
    try { girdiler = await fs.readdir(dir, { withFileTypes: true }); } catch { return; }
    for (const g of girdiler.sort((a, b) => a.name.localeCompare(b.name))) {
      if (toplam >= KAYNAK_SINIRI || g.name.startsWith('.') || g.name === 'node_modules') continue;
      const yol = path.join(dir, g.name);
      if (g.isDirectory() && derinlik < 2) await gez(yol, derinlik + 1);
      else if (g.isFile() && KAYNAK_UZANTI.has(path.extname(g.name).toLowerCase())) {
        const metin = await fs.readFile(yol, 'utf8').catch(() => '');
        toplam += metin.length;
        parcalar.push(metin);
      }
    }
  }
  await gez(kok, 0);
  return parcalar.join('\n');
}

export async function teknikBul(tags, kok) {
  const bulunan = new Set();
  for (const t of tags) if (TEKNIK_ETIKET[t]) bulunan.add(TEKNIK_ETIKET[t]);
  const metin = await kaynakMetni(kok);
  for (const [ad, re] of TEKNIK_KURALLARI) if (re.test(metin)) bulunan.add(ad);
  const sira = ['WebGL', 'Canvas 2D', 'SVG', 'Web Audio', 'Mikrofon', 'Web Worker', 'OpenStreetMap', 'CSS 3B dönüşüm'];
  return [...bulunan].sort((a, b) => sira.indexOf(a) - sira.indexOf(b));
}

// ---------- README özeti ----------

const BOLUMLER = { 'Ne yapar?': 'neYapar', Kontroller: 'kontroller', 'Nasıl çalışır?': 'nasil' };
const SINIR = { blok: 40, metin: 1200 };

/** Satır içi Markdown'ı güvenli parçalara böler: düz metin, kalın, kod, (yalnız https) bağlantı. */
export function satirIci(metin) {
  const parcalar = [];
  const re = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|!\[[^\]]*\]\([^)]*\)/g;
  let son = 0;
  let m;
  const ekle = (p) => { if (p.v) parcalar.push(p); };
  while ((m = re.exec(metin))) {
    ekle({ t: 'm', v: metin.slice(son, m.index) });
    if (m[1] !== undefined) ekle({ t: 'b', v: m[1].replace(/`/g, '') });
    else if (m[2] !== undefined) ekle({ t: 'k', v: m[2] });
    else if (m[3] !== undefined) {
      const metinKismi = m[3].replace(/`/g, '');
      ekle(/^https:\/\/[^\s]+$/.test(m[4]) ? { t: 'a', v: metinKismi, h: m[4] } : { t: 'm', v: metinKismi });
    }
    son = re.lastIndex;
  }
  ekle({ t: 'm', v: metin.slice(son) });
  return parcalar.map((p) => ({ ...p, v: p.v.replace(/\*(\S[^*]*?)\*/g, '$1').slice(0, SINIR.metin) }));
}

/** README metninden "Ne yapar?", "Kontroller" ve "Nasıl çalışır?" bölümlerini bloklara çevirir. */
export function readmeOzet(md) {
  const sonuc = { neYapar: [], kontroller: [], nasil: [] };
  if (typeof md !== 'string') return sonuc;
  let hedef = null;
  let paragraf = [];
  let liste = null;
  let tablo = null;
  let kodIcinde = false;
  const bitir = () => {
    if (!hedef) { paragraf = []; liste = null; tablo = null; return; }
    if (paragraf.length) hedef.push({ t: 'p', r: satirIci(paragraf.join(' ')) });
    if (liste) hedef.push({ t: 'ul', o: liste });
    if (tablo && tablo.length > 1) hedef.push({ t: 'tablo', s: tablo });
    paragraf = [];
    liste = null;
    tablo = null;
  };
  for (const ham of md.split(/\r?\n/)) {
    const satir = ham.trimEnd();
    if (/^```/.test(satir)) { kodIcinde = !kodIcinde; bitir(); continue; }
    if (kodIcinde) continue;
    const h2 = /^##\s+(.+)$/.exec(satir);
    if (h2) {
      bitir();
      const anahtar = BOLUMLER[h2[1].trim()];
      hedef = anahtar ? sonuc[anahtar] : null;
      continue;
    }
    if (/^#\s/.test(satir)) { bitir(); hedef = null; continue; }
    if (!hedef) continue;
    const h3 = /^###\s+(.+)$/.exec(satir);
    if (h3) { bitir(); hedef.push({ t: 'h', r: satirIci(h3[1].trim()) }); continue; }
    if (/^\s*$/.test(satir)) { bitir(); continue; }
    if (/^\s*>/.test(satir) || /^!\[/.test(satir)) continue;
    const madde = /^\s*(?:[-*]|\d+\.)\s+(.+)$/.exec(satir);
    if (madde) {
      if (paragraf.length || tablo) bitir();
      (liste ??= []).push(satirIci(madde[1]));
      continue;
    }
    if (/^\s*\|/.test(satir)) {
      if (paragraf.length || liste) bitir();
      if (/^\s*\|[\s:|-]+\|\s*$/.test(satir)) continue; // ayraç satırı
      const hucreler = satir.trim().replace(/^\||\|$/g, '').split('|').map((h) => satirIci(h.trim()));
      (tablo ??= []).push(hucreler.slice(0, 6));
      continue;
    }
    if (liste && /^\s{2,}\S/.test(ham)) { // liste maddesinin devam satırı
      const sonMadde = liste.at(-1);
      sonMadde.push({ t: 'm', v: ' ' }, ...satirIci(satir.trim()));
      continue;
    }
    if (liste || tablo) bitir();
    paragraf.push(satir.trim());
  }
  bitir();
  for (const k of Object.keys(sonuc)) sonuc[k] = sonuc[k].slice(0, SINIR.blok);
  return sonuc;
}

/** Galeri detay sayfasının verisi: README özeti. */
export async function deneyDetayi(project) {
  const md = await fs.readFile(path.join(project.dir, 'README.md'), 'utf8').catch(() => null);
  return {
    slug: project.slug,
    ...readmeOzet(md),
    kaynak: `https://github.com/AliZafer0/tezgah/tree/main/projects/${encodeURIComponent(path.basename(project.dir))}`,
  };
}
