import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kategoriBul, readmeOzet, satirIci } from '../scripts/lib/katalog.mjs';
import { validateMetadata } from '../scripts/lib/projects.mjs';

test('kategori etiketlerden çıkarılır, elle verilen kategori öne geçer', () => {
  assert.equal(kategoriBul(['müzik', 'web audio']).kategori, 'muzik');
  assert.equal(kategoriBul(['oyun', 'okey', 'geleneksel', 'çözücü', 'arama']).kategori, 'kultur');
  assert.equal(kategoriBul([]).kategori, 'sanat');
  const elle = kategoriBul(['fizik', 'simülasyon'], 'kultur');
  assert.equal(elle.kategori, 'kultur');
  assert.deepEqual(elle.kategoriler, ['kultur', 'fizik', 'bilim']);
});

test('satır içi Markdown yalnız https bağlantıyı bağlantı yapar', () => {
  const p = satirIci('**Kalın** `kod` [iyi](https://ornek.org) [kötü](javascript:alert(1)) [göreli](perde.js) ![r](a.png)');
  assert.deepEqual(p.filter((x) => x.t === 'a').map((x) => x.h), ['https://ornek.org']);
  assert.ok(p.some((x) => x.t === 'b' && x.v === 'Kalın'));
  assert.ok(p.some((x) => x.t === 'k' && x.v === 'kod'));
  assert.ok(!JSON.stringify(p).includes('javascript:'));
  assert.ok(!JSON.stringify(p).includes('a.png'));
});

test('README özeti bölümleri, listeyi ve tabloyu ayırır; kod bloğunu atlar', () => {
  const md = [
    '# Başlık', '', '> alıntı', '', '## Ne yapar?', '', 'Bir paragraf', 'devamı.', '', '- bir', '- iki', '',
    '| Tuş | İş |', '| --- | --- |', '| A | çal |', '', '## Nasıl çalışır?', '', '### Ses', '', '```js', 'gizli()', '```', 'Son.',
    '## Dosyalar', '', 'atlanır',
  ].join('\n');
  const o = readmeOzet(md);
  assert.deepEqual(o.neYapar.map((b) => b.t), ['p', 'ul', 'tablo']);
  assert.equal(o.neYapar[0].r[0].v, 'Bir paragraf devamı.');
  assert.deepEqual(o.nasil.map((b) => b.t), ['h', 'p']);
  assert.ok(!JSON.stringify(o).includes('gizli'));
  assert.ok(!JSON.stringify(o).includes('atlanır'));
  assert.deepEqual(readmeOzet(null), { neYapar: [], kontroller: [], nasil: [] });
});

test('isteğe bağlı kategori ve seri alanları doğrulanır', () => {
  const base = { title: 'x', slug: 'x-y', description: 'a', status: 'ready' };
  assert.equal(validateMetadata({ ...base, kategori: 'muzik' }).data.kategori, 'muzik');
  const kotu = validateMetadata({ ...base, kategori: 'yok', seri: { id: 'X', bolum: 0 } });
  assert.equal(kotu.data.kategori, null);
  assert.equal(kotu.data.seri, null);
  assert.equal(kotu.warnings.length, 2);
  assert.deepEqual(validateMetadata({ ...base, seri: { id: 'hikayeler-2027', bolum: 3 } }).data.seri, { id: 'hikayeler-2027', bolum: 3 });
});
