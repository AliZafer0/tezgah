// Deney ayrıntısı: #/deney/<slug>. Kapak, açıklama, nasıl kullanılır, nasıl çalışır,
// kaynak bağlantısı ve ilgili deneyler. README özeti /katalog/<slug>.json'dan yalnız açılınca
// yüklenir; bloklar DOM düğümü olarak kurulur (innerHTML yok).
import { hexToRgb, monogram, signature } from './data.js';
import { detayAdresi, tarihYaz } from './gallery.js';

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.filter((c) => c !== null && c !== undefined && c !== ''));
  return node;
}

/** Satır içi parçalar: m (metin), b (kalın), k (kod), a (yalnız https bağlantı). */
function satir(parcalar = []) {
  return parcalar.map((p) => {
    if (p.t === 'b') return el('strong', { text: p.v });
    if (p.t === 'k') return el('code', { text: p.v });
    if (p.t === 'a' && /^https:\/\//.test(p.h)) return el('a', { href: p.h, target: '_blank', rel: 'noopener noreferrer', text: p.v });
    return document.createTextNode(p.v ?? '');
  });
}

function bloklar(liste = [], { baslikSeviye = 'h4' } = {}) {
  return liste.map((b) => {
    if (b.t === 'h') return el(baslikSeviye, {}, satir(b.r));
    if (b.t === 'p') return el('p', {}, satir(b.r));
    if (b.t === 'ul') return el('ul', {}, b.o.map((m) => el('li', {}, satir(m))));
    if (b.t === 'tablo') {
      const [bas, ...satirlar] = b.s;
      return el('div', { class: 'detay-tablo', role: 'region', tabindex: '0', 'aria-label': 'Tablo' }, [
        el('table', {}, [
          el('thead', {}, [el('tr', {}, bas.map((h) => el('th', { scope: 'col' }, satir(h))))]),
          el('tbody', {}, satirlar.map((s) => el('tr', {}, s.map((h) => el('td', {}, satir(h)))))),
        ]),
      ]);
    }
    return null;
  }).filter(Boolean);
}

/** İlgili deneyler: ortak etiket, kategori ve teknik puanı; eşitlikte daha yeni olan. */
export function ilgiliDeneyler(proje, hepsi, adet = 4) {
  const puan = (p) => {
    const ortak = (a = [], b = []) => a.filter((x) => b.includes(x)).length;
    return ortak(p.tags, proje.tags) * 3 + ortak(p.kategoriler, proje.kategoriler) * 2 + ortak(p.teknikler, proje.teknikler) + (p.kategori === proje.kategori ? 1 : 0);
  };
  return hepsi
    .filter((p) => p.slug !== proje.slug && p.status === 'ready')
    .map((p) => ({ p, s: puan(p) }))
    .filter((x) => x.s > 1)
    .sort((a, b) => b.s - a.s || (b.p.created ?? '').localeCompare(a.p.created ?? ''))
    .slice(0, adet)
    .map((x) => x.p);
}

export function createDetail(dialog, { kategoriAdi, projeler, onPreview, onDetail, onClose }) {
  const icerik = dialog.querySelector('[data-detay-icerik]');
  const onbellek = new Map();
  let current = null;
  let istek = 0;
  let donus = null;

  async function detayGetir(slug) {
    if (onbellek.has(slug)) return onbellek.get(slug);
    const res = await fetch(`/katalog/${encodeURIComponent(slug)}.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const veri = await res.json();
    onbellek.set(slug, veri);
    return veri;
  }

  function bolum(baslik, id, govde) {
    return el('section', { class: 'detay-bolum', 'aria-labelledby': id }, [el('h3', { id, text: baslik }), ...govde]);
  }

  function iskelet(p) {
    const sig = signature(p);
    const kapak = p.cover
      ? el('img', { src: p.cover, alt: `${p.title} deneyinden bir görüntü`, width: '1280', height: '800', decoding: 'async' })
      : el('div', { class: 'cover-gen' }, [el('span', { class: 'cover-mono', 'aria-hidden': 'true', text: monogram(p.title) })]);
    const ilgili = ilgiliDeneyler(p, projeler());
    const govde = el('article', { class: 'detay-govde' }, [
      el('div', { class: 'detay-kapak' }, [kapak]),
      el('header', { class: 'detay-bas' }, [
        el('p', { class: 'card-meta' }, [
          el('span', { class: 'card-kategori', text: kategoriAdi(p.kategori) }),
          p.created ? el('time', { datetime: p.created, text: tarihYaz(p.created) }) : null,
          p.status === 'draft' ? el('span', { class: 'status-badge', dataset: { status: 'draft' }, text: 'Taslak' }) : null,
        ]),
        el('h2', { id: 'detay-baslik', text: p.title }),
        el('p', { class: 'detay-ozet', text: p.description }),
        el('div', { class: 'detay-eylem' }, [
          el('button', { type: 'button', class: 'button', dataset: { detayOnizle: p.slug } }, ['Burada dene']),
          el('a', { class: 'button button-quiet', href: p.url, target: '_blank', rel: 'noopener' }, ['Kendi sayfasında aç', el('span', { class: 'visually-hidden', text: ' (yeni sekmede)' })]),
          el('a', { class: 'button button-quiet', href: `https://github.com/AliZafer0/tezgah/tree/main/projects/${encodeURIComponent(p.slug)}`, target: '_blank', rel: 'noopener noreferrer', dataset: { kaynak: '' } }, ['Kaynak kod', el('span', { class: 'visually-hidden', text: ' (GitHub, yeni sekmede)' })]),
        ]),
        el('dl', { class: 'detay-kunye' }, [
          p.teknikler?.length ? el('div', {}, [el('dt', { text: 'Teknik' }), el('dd', { text: p.teknikler.join(' · ') })]) : null,
          p.tags.length ? el('div', {}, [el('dt', { text: 'Etiketler' }), el('dd', { text: p.tags.join(', ') })]) : null,
          p.permissions?.length ? el('div', {}, [el('dt', { text: 'İzinler' }), el('dd', { text: p.permissions.map((x) => ({ autoplay: 'ses çalma', microphone: 'mikrofon', camera: 'kamera', fullscreen: 'tam ekran', 'pointer-lock': 'imleç kilidi' }[x] ?? x)).join(', ') })]) : null,
        ]),
      ]),
      el('div', { class: 'detay-metin', 'aria-busy': 'true', dataset: { detayMetin: '' } }, [el('p', { class: 'detay-yukleniyor', text: 'Açıklama yükleniyor…' })]),
      ilgili.length ? el('section', { class: 'detay-ilgili', 'aria-labelledby': 'detay-ilgili-baslik' }, [
        el('h3', { id: 'detay-ilgili-baslik', text: 'İlgili deneyler' }),
        el('ul', { role: 'list' }, ilgili.map((q) => {
          const a = el('a', { href: detayAdresi(q.slug), dataset: { detay: q.slug } }, [
            q.cover ? el('img', { src: q.cover, alt: '', loading: 'lazy', decoding: 'async', width: '160', height: '100' }) : null,
            el('span', {}, [el('strong', { text: q.title }), el('span', { text: kategoriAdi(q.kategori) })]),
          ]);
          const [r, g, b] = hexToRgb(signature(q).accent);
          a.style.setProperty('--accent-soft', `rgb(${r} ${g} ${b} / 0.28)`);
          return el('li', {}, [a]);
        })),
      ]) : null,
    ]);
    const [r, g, b] = hexToRgb(sig.accent);
    dialog.style.setProperty('--accent', sig.accent);
    dialog.style.setProperty('--accent-soft', `rgb(${r} ${g} ${b} / 0.28)`);
    return govde;
  }

  async function metniDoldur(p, no) {
    const kutu = icerik.querySelector('[data-detay-metin]');
    try {
      const d = await detayGetir(p.slug);
      if (no !== istek) return;
      const kaynak = icerik.querySelector('[data-kaynak]');
      if (kaynak && /^https:\/\/github\.com\//.test(d.kaynak ?? '')) kaynak.href = d.kaynak;
      const parcalar = [];
      const kullanim = [...(d.neYapar ?? []), ...(d.kontroller ?? [])];
      if (kullanim.length) parcalar.push(bolum('Ne yapar, nasıl kullanılır?', 'detay-kullanim', bloklar(kullanim)));
      if (d.nasil?.length) parcalar.push(bolum('Nasıl çalışır?', 'detay-nasil', bloklar(d.nasil)));
      if (!parcalar.length) parcalar.push(el('p', { class: 'detay-yukleniyor', text: 'Bu deney için ayrıntılı açıklama henüz yazılmadı.' }));
      kutu.replaceChildren(...parcalar);
    } catch {
      if (no !== istek) return;
      kutu.replaceChildren(el('p', { class: 'detay-hata' }, [
        'Açıklama yüklenemedi. ',
        el('button', { type: 'button', class: 'button button-quiet', dataset: { detayYeniden: p.slug }, text: 'Yeniden dene' }),
      ]));
    }
    kutu.setAttribute('aria-busy', 'false');
  }

  function open(p) {
    if (!dialog.open) donus = document.activeElement;
    current = p;
    const no = ++istek;
    icerik.replaceChildren(iskelet(p));
    icerik.scrollTop = 0;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('[data-action="close-detail"]').focus({ preventScroll: true });
    metniDoldur(p, no);
  }

  function close() {
    if (!dialog.open) return;
    dialog.close();
  }

  dialog.addEventListener('close', () => {
    const p = current;
    current = null;
    istek++;
    onClose?.(p);
    if (donus?.isConnected) donus.focus({ preventScroll: true });
    donus = null;
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) return void close(); // perdeye tıklama
    if (e.target.closest('[data-action="close-detail"]')) return void close();
    const onizle = e.target.closest('[data-detay-onizle]');
    if (onizle) return void onPreview(onizle.dataset.detayOnizle);
    const yeniden = e.target.closest('[data-detay-yeniden]');
    if (yeniden && current) return void metniDoldur(current, istek);
    const diger = e.target.closest('[data-detay]');
    if (diger && !(e.ctrlKey || e.metaKey || e.shiftKey)) {
      e.preventDefault();
      onDetail(diger.dataset.detay);
    }
  });

  return {
    open,
    close,
    get current() { return current; },
  };
}
