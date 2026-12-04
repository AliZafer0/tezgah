// GLSL ES 3.00 gölgelendiricileri. Benzetim: ping-pong iki RGBA16F doku (R = A, G = B). Görüntü: B'den taş ve damar.
// Gürültüler gölgelendiricide değil JS'te bir kez hesaplanır (gs.js): her adımda ve karede yeniden üretmek zayıf GPU'yu yorar.

export const VERT = `#version 300 es
in vec2 p;
out vec2 uv;
void main() { uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

export const ADIM = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 o;
uniform sampler2D durum;
uniform vec2 hucre;      // 1 / ızgara boyutu
uniform float F, K, Da, Db;
uniform vec2 akis;       // akış yönünde ve ona dik yayınım çarpanları
uniform sampler2D yonler; // akış alanı: hücre başına (cos, sin)
uniform vec2 en;         // ızgaranın en/boy (gürültü ölçeği için)
uniform vec4 firca;      // x, y (uv), yarıçap (uv, yatay), kip (1 tohum, −1 sil, 0 yok)
void main() {
  vec2 ab = texture(durum, uv).rg;
  // Yerel akış yönü (akış alanından): damarlar bu yöne uzar, kıvrılarak ilerler
  vec2 u = texture(yonler, uv).rg;
  vec2 e1 = u * hucre, e2 = vec2(-u.y, u.x) * hucre;
  vec2 l1 = texture(durum, uv + e1).rg + texture(durum, uv - e1).rg - 2.0 * ab;
  vec2 l2 = texture(durum, uv + e2).rg + texture(durum, uv - e2).rg - 2.0 * ab;
  vec2 lap = akis.x * l1 + akis.y * l2;
  float a = ab.r, b = ab.g, abb = a * b * b;
  a += Da * lap.r - abb + F * (1.0 - a);
  b += Db * lap.g + abb - (K + F) * b;
  if (firca.w != 0.0) {
    vec2 d = (uv - firca.xy) * vec2(1.0, en.y / en.x);
    if (length(d) < firca.z) { if (firca.w > 0.0) { a = 0.5; b = 0.25; } else { a = 1.0; b = 0.0; } }
  }
  o = vec4(clamp(a, 0.0, 1.0), clamp(b, 0.0, 1.0), 0.0, 1.0);
}`;

export const GORUNTU = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 o;
uniform sampler2D durum;
uniform vec2 hucre;
uniform vec2 en;
uniform vec3 acik, koyu, damar;
uniform float bant;      // 1: B'nin kıyısı ince damar (mermer), 0: B dolgu (post, mercan)
uniform sampler2D zemin; // R: taşın bulutu, G: damar tonu (bir kez hesaplanır, bkz. gs.js tasZemini)
float B(vec2 p) { return texture(durum, p).g; }
void main() {
  // Damarları hafifçe bük: B, taşın gürültüsüyle kaydırılmış noktadan okunur
  vec2 z0 = texture(zemin, uv).rg;
  vec2 uv = uv + (z0 - 0.5) * hucre * (bant > 0.5 ? 5.0 : 1.5);
  float b = B(uv);
  vec2 g = vec2(B(uv + vec2(hucre.x, 0)) - B(uv - vec2(hucre.x, 0)), B(uv + vec2(0, hucre.y)) - B(uv - vec2(0, hucre.y)));
  // Taşın zemini: bulutlu, iki tonlu; çok hafif ince damarcıklar
  vec2 z = texture(zemin, uv).rg;
  float bulut = z.r;
  vec3 tas = mix(koyu, acik, smoothstep(0.25, 0.8, bulut));
  float m;
  if (bant > 0.5) {
    // B ≈ 0,2 kıyısında ince bir çizgi; yoğunluğu taşın damar tonuna göre çok değişir:
    // bazı damarlar belirgin, çoğu zemine karışır (gerçek mermerdeki gibi)
    float kiyi = 1.0 - smoothstep(0.0, 0.07, abs(b - 0.2));
    // yumuşak hale: B'nin geniş çevresinde zemini hafifçe bulandıran gölge
    float hale = 0.0;
    for (int i = 0; i < 6; i++) { float a = float(i) * 1.047; hale += B(uv + vec2(cos(a), sin(a)) * hucre * 3.0); }
    hale = smoothstep(0.05, 0.25, hale / 6.0) * 0.1;
    float ton = z.g * z.g * 1.6;
    m = clamp(kiyi * (0.12 + 0.88 * clamp(ton, 0.0, 1.0)) + hale, 0.0, 1.0);
  } else {
    m = smoothstep(0.12, 0.26, b);
  }
  vec3 renk = mix(tas, damar, m);
  // Cilalı yüzey: B'nin eğiminden hafif kabartma ve parlama
  vec3 n = normalize(vec3(-g * (bant > 0.5 ? 0.8 : 2.5), 1.0));
  vec3 isik = normalize(vec3(-0.4, 0.5, 0.75));
  float dif = 0.85 + 0.15 * dot(n, isik);
  float par = pow(max(dot(reflect(-isik, n), vec3(0, 0, 1)), 0.0), 60.0) * 0.12;
  // Geniş, yumuşak bir pencere yansıması: cilalı taş hissi
  float pencere = smoothstep(0.75, 0.0, length((uv - vec2(0.3, 0.75)) * vec2(1.0, 1.6))) * 0.06;
  o = vec4(renk * dif + par + pencere, 1.0);
}`;
