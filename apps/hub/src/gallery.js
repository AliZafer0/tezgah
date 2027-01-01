// Galeri: kartlar, kategori/teknik/etiket süzgeçleri, arama, sıralama, yeni eklenenler ve boş durumlar.
// Bütün DOM güncellemeleri createElement + textContent ile yapılır; manifest metni HTML olarak yorumlanmaz.
import { glyphTexture, hexToRgb, monogram, normalize, signature } from './data.js';
import { SERILER } from './seriler.js';

const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children);
  return node;
}

export function statusLabel(status) {
  return status === 'draft' ? 'Taslak' : 'Hazır';
}

const AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
/** "2026-12-25" → "25 Ara 2026" (yerel saat dilimine kaymadan). */
export function tarihYaz(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '');
  return m ? `${Number(m[3])} ${AYLAR[Number(m[2]) - 1]} ${m[1]}` : '';
}
const YENI_GUN = 10;
export function yeniMi(iso, simdi = Date.now()) {
  const t = Date.parse(`${iso}T00:00:00`);
  return Number.isFinite(t) && simdi - t < YENI_GUN * 86_400_000 && simdi >= t;
}
export const detayAdresi = (slug) => `#/deney/${encodeURIComponent(slug)}`;

function setAccentVars(node, accent) {
  const [r, g, b] = hexToRgb(accent);
  node.style.setProperty('--accent', accent);
  node.style.setProperty('--accent-soft', `rgb(${r} ${g} ${b} / 0.28)`);
  node.style.setProperty('--accent-glow', `rgb(${r} ${g} ${b} / 0.4)`);
}

function coverFor(project, sig) {
  const cover = el('div', { class: 'card-cover' });
  const generated = () => el('div', { class: 'cover-gen' }, [
    el('pre', { class: 'cover-glyphs', 'aria-hidden': 'true', text: glyphTexture(sig.seed) }),
    el('span', { class: 'cover-mono', 'aria-hidden': 'true', text: monogram(project.title) }),
  ]);
  if (project.cover) {
    const img = el('img', { src: project.cover, alt: '', loading: 'lazy', decoding: 'async' });
    img.addEventListener('error', () => img.replaceWith(generated()), { once: true });
    cover.append(img);
  } else {
    cover.append(generated());
  }
  cover.append(el('span', { class: 'status-badge', dataset: { status: project.status }, text: statusLabel(project.status) }));
  return cover;
}

function renderCard(project, kategoriAdi) {
  const sig = signature(project);
  const descId = `desc-${project.slug}`;
  const open = el('button', { type: 'button', class: 'card-open', 'aria-describedby': descId, dataset: { open: project.slug } }, [
    project.title,
    el('span', { class: 'visually-hidden', text: `, ${statusLabel(project.status).toLocaleLowerCase('tr')}, önizlemeyi aç` }),
  ]);
  const tags = project.tags.length
    ? el('ul', { class: 'card-tags', 'aria-label': 'Etiketler' }, project.tags.map((t) => el('li', { text: t })))
    : el('span');
  const ust = el('p', { class: 'card-meta' }, [
    el('span', { class: 'card-kategori', text: kategoriAdi(project.kategori) }),
    project.created ? el('time', { datetime: project.created, text: tarihYaz(project.created) }) : '',
    yeniMi(project.created) ? el('span', { class: 'yeni-rozet', text: 'Yeni' }) : '',
  ]);
  const card = el('article', { class: 'card', dataset: { status: project.status } }, [
    coverFor(project, sig),
    el('div', { class: 'card-body' }, [
      ust,
      el('h3', { class: 'card-title' }, [open]),
      el('p', { class: 'card-desc', id: descId, text: project.description }),
      el('div', { class: 'card-foot' }, [
        tags,
        el('span', { class: 'card-links' }, [
          el('a', { class: 'card-direct', href: detayAdresi(project.slug), dataset: { detay: project.slug } }, [
            'Ayrıntılar',
            el('span', { class: 'visually-hidden', text: `: ${project.title}` }),
          ]),
          el('a', { class: 'card-direct', href: project.url, target: '_blank', rel: 'noopener' }, [
            'Doğrudan aç',
            el('span', { class: 'visually-hidden', text: ' (yeni sekmede)' }),
          ]),
        ]),
      ]),
    ]),
  ]);
  setAccentVars(card, sig.accent);
  const item = el('li', { class: 'card-item', dataset: { slug: project.slug } }, [card]);
  item._search = normalize(`${project.title} ${project.description} ${project.tags.join(' ')} ${(project.teknikler ?? []).join(' ')}`);
  return item;
}

/** Kart eğimi: yalnızca hassas işaretçide ve hareket azaltılmamışsa. */
function attachTilt(list) {
  let frame = 0;
  let pending = null;
  const apply = () => {
    frame = 0;
    if (!pending) return;
    const { card, x, y } = pending;
    card.style.setProperty('--rx', `${(-y * 5).toFixed(2)}deg`);
    card.style.setProperty('--ry', `${(x * 6).toFixed(2)}deg`);
  };
  const onMove = (e) => {
    if (!finePointer.matches || reducedMotion.matches) return;
    const card = e.target.closest?.('.card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    pending = { card, x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 };
    frame ||= requestAnimationFrame(apply);
  };
  const reset = (e) => {
    const card = e.target.closest?.('.card');
    if (!card || card.contains(e.relatedTarget)) return;
    if (pending?.card === card) pending = null;
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
  };
  list.addEventListener('pointermove', onMove);
  list.addEventListener('pointerout', reset);
  return () => {
    list.removeEventListener('pointermove', onMove);
    list.removeEventListener('pointerout', reset);
    cancelAnimationFrame(frame);
  };
}

export function createGallery(root, { onOpen, onFocusProject, onDetail }) {
  const list = root.querySelector('[data-cards]');
  const search = root.querySelector('#search');
  const tagsBox = root.querySelector('[data-tags]');
  const tagsWrap = root.querySelector('[data-tags-wrap]');
  const tagCount = root.querySelector('[data-tag-count]');
  const katBox = root.querySelector('[data-kategoriler]');
  const teknikSec = root.querySelector('#teknik');
  const siraSec = root.querySelector('#siralama');
  const controls = root.querySelector('[data-controls]');
  const count = root.querySelector('[data-result-count]');
  const navCount = document.querySelector('[data-count]');
  const noResults = root.querySelector('[data-no-results]');
  const empty = root.querySelector('[data-empty]');
  const loadError = root.querySelector('[data-load-error]');
  const issuesBox = root.querySelector('[data-issues]');
  const yeniBox = document.querySelector('[data-yeni]');

  const state = { projects: [], kategoriler: [], query: '', tags: new Set(), kategori: '', teknik: '', sira: 'yeni', items: new Map() };
  const kategoriAdi = (id) => state.kategoriler.find((k) => k.id === id)?.ad ?? '';

  // Süzgeç durumu adres satırında (?kategori=&teknik=&q=&sira=) tutulur; bağlantı paylaşılabilir.
  function adresOku() {
    const p = new URLSearchParams(location.search);
    state.kategori = p.get('kategori') ?? '';
    state.teknik = p.get('teknik') ?? '';
    state.query = p.get('q') ?? '';
    state.sira = ['yeni', 'eski', 'ad'].includes(p.get('sira')) ? p.get('sira') : 'yeni';
    search.value = state.query;
  }
  function adresYaz() {
    const p = new URLSearchParams(location.search);
    const ayarla = (k, v, varsayilan = '') => (v && v !== varsayilan ? p.set(k, v) : p.delete(k));
    ayarla('kategori', state.kategori);
    ayarla('teknik', state.teknik);
    ayarla('q', state.query.trim());
    ayarla('sira', state.sira, 'yeni');
    const qs = p.toString();
    history.replaceState(history.state, '', `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`);
  }

  function renderKategoriler() {
    const sayi = (id) => state.projects.filter((p) => !id || (p.kategoriler ?? [p.kategori]).includes(id)).length;
    if (state.kategori && !state.kategoriler.some((k) => k.id === state.kategori)) state.kategori = '';
    katBox.replaceChildren(...[{ id: '', ad: 'Tümü' }, ...state.kategoriler].map((k) => el('button', {
      type: 'button', class: 'kat', 'aria-pressed': String(state.kategori === k.id), dataset: { kategori: k.id }, title: k.aciklama,
    }, [k.ad, el('span', { class: 'kat-sayi', text: String(sayi(k.id)) })])));
    katBox.hidden = state.kategoriler.length === 0;
  }

  function renderTeknikler() {
    const sayac = new Map();
    for (const p of state.projects) for (const tk of p.teknikler ?? []) sayac.set(tk, (sayac.get(tk) ?? 0) + 1);
    const liste = [...sayac].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr'));
    if (state.teknik && !sayac.has(state.teknik)) state.teknik = '';
    teknikSec.replaceChildren(el('option', { value: '', text: 'Bütün teknikler' }), ...liste.map(([ad, n]) => el('option', { value: ad, text: `${ad} (${n})` })));
    teknikSec.value = state.teknik;
    teknikSec.closest('label').hidden = liste.length === 0;
    siraSec.value = state.sira;
  }

  function renderTags() {
    const all = [...new Set(state.projects.flatMap((p) => p.tags))].sort((a, b) => a.localeCompare(b, 'tr'));
    for (const t of [...state.tags]) if (!all.includes(t)) state.tags.delete(t);
    tagsBox.replaceChildren(...all.map((t) => el('button', {
      type: 'button', class: 'tag', 'aria-pressed': String(state.tags.has(t)), dataset: { tag: t }, text: t,
    })));
    tagsWrap.hidden = all.length === 0;
    tagSayisi();
  }
  function tagSayisi() {
    tagCount.textContent = state.tags.size ? `${state.tags.size} seçili` : '';
    if (state.tags.size) tagsWrap.open = true;
  }

  function renderYeni() {
    if (!yeniBox) return;
    const son = state.projects.filter((p) => p.created && p.status === 'ready').slice(0, 4);
    yeniBox.hidden = son.length < 2;
    yeniBox.querySelector('[data-yeni-liste]').replaceChildren(...son.map((p) => {
      const a = el('a', { class: 'yeni-kart', href: detayAdresi(p.slug), dataset: { detay: p.slug } }, [
        p.cover ? el('img', { src: p.cover, alt: '', loading: 'lazy', decoding: 'async', width: '160', height: '100' }) : el('span', { class: 'yeni-bos', 'aria-hidden': 'true', text: monogram(p.title) }),
        el('span', { class: 'yeni-yazi' }, [
          el('strong', { text: p.title }),
          el('span', { text: `${kategoriAdi(p.kategori)} · ${tarihYaz(p.created)}` }),
        ]),
      ]);
      setAccentVars(a, signature(p).accent);
      return el('li', {}, [a]);
    }));
  }

  // Seri bölümü (ör. Tezgâh Hikâyeleri): yalnız yayımlanmış bölüm varsa görünür.
  const seriBox = document.querySelector('[data-seri]');
  function renderSeri() {
    if (!seriBox) return;
    const [id, seri] = Object.entries(SERILER).find(([sid]) => state.projects.some((p) => p.seri?.id === sid)) ?? [];
    seriBox.hidden = !seri;
    if (!seri) return;
    const bolumler = state.projects.filter((p) => p.seri?.id === id).sort((a, b) => a.seri.bolum - b.seri.bolum);
    seriBox.querySelector('[data-seri-baslik]').textContent = seri.ad;
    seriBox.querySelector('[data-seri-aciklama]').textContent = `${seri.aciklama} ${bolumler.length} / ${seri.bolumSayisi} bölüm yayında.`;
    seriBox.querySelector('[data-seri-liste]').replaceChildren(...bolumler.map((p) => el('li', {}, [
      el('a', { href: detayAdresi(p.slug), dataset: { detay: p.slug } }, [
        el('span', { class: 'seri-no', text: `Bölüm ${p.seri.bolum}` }),
        el('strong', { text: p.title }),
      ]),
    ])));
  }

  function renderIssues(issues) {
    issuesBox.hidden = issues.length === 0;
    if (!issues.length) return;
    const errors = issues.filter((i) => i.level === 'error').length;
    const warnings = issues.length - errors;
    const parts = [];
    if (errors) parts.push(`${errors} klasör galeride gösterilemiyor`);
    if (warnings) parts.push(`${warnings} projede uyarı var`);
    issuesBox.querySelector('[data-issues-summary]').textContent = parts.join(', ');
    issuesBox.querySelector('[data-issues-list]').replaceChildren(...issues.map((i) => el('li', {}, [
      el('code', { text: `${i.dir}/` }),
      el('ul', { class: 'issue-messages' }, i.messages.map((m) => el('li', { text: m }))),
    ])));
  }

  function siraliProjeler() {
    const liste = [...state.projects];
    if (state.sira === 'eski') liste.reverse();
    else if (state.sira === 'ad') liste.sort((a, b) => a.title.localeCompare(b.title, 'tr'));
    return liste;
  }

  function applyFilters({ animate = false, siraDegisti = false } = {}) {
    const q = normalize(state.query.trim());
    let visible = 0;
    if (siraDegisti) list.append(...siraliProjeler().map((p) => state.items.get(p.slug)));
    for (const p of state.projects) {
      const item = state.items.get(p.slug);
      const match = (!q || item._search.includes(q))
        && (state.tags.size === 0 || p.tags.some((t) => state.tags.has(t)))
        && (!state.kategori || (p.kategoriler ?? [p.kategori]).includes(state.kategori))
        && (!state.teknik || (p.teknikler ?? []).includes(state.teknik));
      const wasHidden = item.hidden;
      item.hidden = !match;
      if (match) {
        visible++;
        if (animate && wasHidden && !reducedMotion.matches) {
          item.classList.remove('is-entering');
          void item.offsetWidth; // aynı animasyonu yeniden başlatmak için
          item.classList.add('is-entering');
        }
      }
    }
    const total = state.projects.length;
    const filtered = q || state.tags.size || state.kategori || state.teknik;
    count.textContent = total === 0 ? '' : filtered ? `${visible} / ${total} deney` : `${total} deney`;
    noResults.hidden = !(total > 0 && visible === 0);
    for (const b of katBox.querySelectorAll('[data-kategori]')) b.setAttribute('aria-pressed', String(b.dataset.kategori === state.kategori));
    adresYaz();
  }

  function setData({ projects, issues, kategoriler = [] }) {
    state.projects = projects;
    state.kategoriler = kategoriler;
    loadError.hidden = true;
    const keep = new Map();
    const items = projects.map((p) => {
      // Aynı slug ve içerikteki kartı koru (odak ve animasyon kaybolmasın).
      const key = JSON.stringify(p);
      const old = state.items.get(p.slug);
      const item = old && old._key === key ? old : renderCard(p, kategoriAdi);
      item._key = key;
      keep.set(p.slug, item);
      return item;
    });
    const focusedSlug = document.activeElement?.closest?.('.card-item')?.dataset.slug;
    state.items = keep;
    list.replaceChildren(...siraliProjeler().map((p) => keep.get(p.slug)));
    if (focusedSlug && keep.has(focusedSlug)) keep.get(focusedSlug).querySelector('.card-open')?.focus({ preventScroll: true });
    list.setAttribute('aria-busy', 'false');
    controls.hidden = projects.length === 0;
    empty.hidden = projects.length > 0;
    navCount.textContent = projects.length ? String(projects.length) : '';
    document.querySelector('[data-action="focus-search"]').hidden = projects.length === 0;
    renderKategoriler();
    renderTeknikler();
    renderTags();
    renderYeni();
    renderSeri();
    renderIssues(issues);
    applyFilters();
  }

  function showLoadError() {
    list.setAttribute('aria-busy', 'false');
    loadError.hidden = false;
    count.textContent = '';
  }

  function clearFilters() {
    state.query = '';
    search.value = '';
    state.tags.clear();
    state.kategori = '';
    state.teknik = '';
    teknikSec.value = '';
    renderTags();
    applyFilters({ animate: true });
    search.focus();
  }

  adresOku();

  search.addEventListener('input', () => {
    state.query = search.value;
    applyFilters({ animate: true });
  });
  search.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && search.value) {
      e.stopPropagation();
      search.value = '';
      state.query = '';
      applyFilters({ animate: true });
    }
  });

  katBox.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-kategori]');
    if (!btn) return;
    state.kategori = btn.dataset.kategori;
    applyFilters({ animate: true });
  });
  teknikSec.addEventListener('change', () => {
    state.teknik = teknikSec.value;
    applyFilters({ animate: true });
  });
  siraSec.addEventListener('change', () => {
    state.sira = siraSec.value;
    applyFilters({ siraDegisti: true });
  });

  tagsBox.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tag]');
    if (!btn) return;
    const t = btn.dataset.tag;
    if (state.tags.has(t)) state.tags.delete(t);
    else state.tags.add(t);
    btn.setAttribute('aria-pressed', String(state.tags.has(t)));
    tagSayisi();
    applyFilters({ animate: true });
  });

  list.addEventListener('click', (e) => {
    const detay = e.target.closest('[data-detay]');
    if (detay && onDetail) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      onDetail(detay.dataset.detay);
      return;
    }
    const btn = e.target.closest('[data-open]');
    if (btn) onOpen(btn.dataset.open, btn.closest('.card'));
  });
  for (const kutu of [yeniBox, seriBox]) kutu?.addEventListener('click', (e) => {
    const detay = e.target.closest('[data-detay]');
    if (!detay || !onDetail || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onDetail(detay.dataset.detay);
  });

  // Kartın üzerine gelmek veya odaklanmak sahneyi o projeye ayarlar.
  let hoverTimer = 0;
  const focusFrom = (target) => {
    const slug = target?.closest?.('.card-item')?.dataset.slug ?? null;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => onFocusProject(state.projects.find((p) => p.slug === slug) ?? null), slug ? 60 : 220);
  };
  list.addEventListener('pointerover', (e) => { if (e.pointerType !== 'touch') focusFrom(e.target); });
  list.addEventListener('pointerleave', () => focusFrom(null));
  list.addEventListener('focusin', (e) => focusFrom(e.target));
  list.addEventListener('focusout', (e) => { if (!list.contains(e.relatedTarget)) focusFrom(null); });

  const detachTilt = attachTilt(list);

  return {
    setData,
    showLoadError,
    clearFilters,
    focusSearch() {
      search.focus();
      search.select();
    },
    cardFor(slug) {
      return state.items.get(slug)?.querySelector('.card') ?? null;
    },
    project(slug) {
      return state.projects.find((p) => p.slug === slug) ?? null;
    },
    projects: () => state.projects,
    kategoriAdi,
    destroy() {
      detachTilt();
      clearTimeout(hoverTimer);
    },
  };
}
