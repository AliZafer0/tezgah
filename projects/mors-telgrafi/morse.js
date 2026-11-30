// Türkçe mors alfabesi, metni zaman çizelgesine çevirme ve vuruşları harfe çözme (DOM'suz).

export const TABLE = {
  A: '.-', B: '-...', C: '-.-.', 'Ç': '-.-..', D: '-..', E: '.', F: '..-.', G: '--.', 'Ğ': '--.-.',
  H: '....', I: '..', 'İ': '.-..-', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---',
  'Ö': '---.', P: '.--.', Q: '--.-', R: '.-.', S: '...', 'Ş': '.--..', T: '-', U: '..-', 'Ü': '..--',
  V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-',
  ':': '---...', '=': '-...-', '+': '.-.-.', '-': '-....-', '"': '.-..-.', '@': '.--.-.',
};
export const LETTERS = 'ABCÇDEFGĞHIİJKLMNOÖPQRSŞTUÜVWXYZ'.split('');
const BACK = Object.fromEntries(Object.entries(TABLE).map(([k, v]) => [v, k]));
export const decodeCode = (code) => BACK[code] ?? null;
export const isErase = (code) => /^\.{8,}$/.test(code);

// Dakikada söz (PARIS ölçüsü): bir birim = 1200 / wpm milisaniye
export const unitOf = (wpm) => 1200 / wpm;

// Metni öğelere çevirir: { ch, code } ya da { space: true }. Alfabede olmayan karakterler atlanır.
export function encode(text) {
  const out = [];
  for (const raw of text.toLocaleUpperCase('tr')) {
    if (/\s/.test(raw)) {
      if (out.length && !out[out.length - 1].space) out.push({ space: true });
    } else if (TABLE[raw]) out.push({ ch: raw, code: TABLE[raw] });
  }
  while (out.length && out[out.length - 1].space) out.pop();
  return out;
}

// Zaman çizelgesi: tuşun basılı olduğu aralıklar [a, b] (ms). Nokta 1, çizgi 3, öğe arası 1,
// harf arası 3, söz arası 7 birim. Farnsworth: harfler hızlı, aralar `gap` kat uzun.
export function timeline(text, unit, gap = 1) {
  const marks = [];
  let t = 0;
  const items = encode(text);
  items.forEach((it, i) => {
    if (it.space) return void (t += 4 * unit * gap); // 3 + 4 = 7
    [...it.code].forEach((s, j) => {
      if (j) t += unit;
      const d = s === '.' ? unit : 3 * unit;
      marks.push([t, t + d]);
      t += d;
    });
    if (i < items.length - 1) t += 3 * unit * gap;
  });
  return { marks, end: t, items };
}

// Vuruş çözücü: nokta ve çizgi sürelerini iki ayrı küme olarak izler. Eşik, iki kümenin
// geometrik ortasıdır; böylece vuran ayardan hızlı ya da yavaş olsa da birkaç vuruşta eline uyar.
// Sessizlik 2 birimi geçince harf, 5 birimi geçince söz biter (1/3 ve 3/7 aralıklarının ortası).
export function createDecoder(unit = 100) {
  return { unit, dot: unit, dash: 3 * unit, adaptive: true, buf: '', downAt: null, upAt: null, spaced: true };
}
export function setUnit(d, unit) {
  d.unit = d.dot = unit;
  d.dash = 3 * unit;
}
export function press(d, t) {
  d.downAt = t;
}
export function release(d, t) {
  if (d.downAt == null) return null;
  const ms = t - d.downAt;
  d.downAt = null;
  d.upAt = t;
  if (ms < 12) return null; // kontak sıçraması
  const dash = ms > Math.sqrt(d.dot * d.dash);
  d.buf += dash ? '-' : '.';
  if (d.adaptive) {
    const k = 0.3;
    if (dash) {
      d.dash += (ms - d.dash) * k;
      d.dot += (d.dash / 3 - d.dot) * 0.1;
    } else {
      d.dot += (ms - d.dot) * k;
      d.dash += (3 * d.dot - d.dash) * 0.1;
    }
    d.dot = Math.min(400, Math.max(30, d.dot));
    d.dash = Math.min(1200, Math.max(2 * d.dot, d.dash));
    d.unit = (d.dot + d.dash / 3) / 2;
  }
  return dash ? '-' : '.';
}
// Zaman ilerledikçe çağrılır; sonuç { letter }, { erase }, { space } ya da null.
export function tick(d, t) {
  if (d.downAt != null || d.upAt == null) return null;
  const quiet = t - d.upAt;
  if (d.buf && quiet > 2 * d.unit) {
    const code = d.buf;
    d.buf = '';
    d.spaced = false;
    if (isErase(code)) return { erase: true, code };
    return { letter: decodeCode(code) ?? '*', code };
  }
  if (!d.buf && !d.spaced && quiet > 5 * d.unit) {
    d.spaced = true;
    return { space: true };
  }
  return null;
}
