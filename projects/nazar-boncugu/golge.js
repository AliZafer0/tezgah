// Nazar Boncuğu: ışın yürütmeli gölgelendirici (WebGL2).
// Boncuk bir uzaklık alanıdır: gerilmiş küre + sarkma + kabarık damlalar. Maşa düz bir silindir.
// Cam: Fresnel yansıma, kırılan ışının analitik kalınlığıyla Beer–Lambert soğurması (kırılma taklidi),
// sıcakken kara cisim ışıması; çatlaklar küre uzayında Voronoi kenarları.

export const KOSE = `#version 300 es
in vec2 k;
void main() { gl_Position = vec4(k, 0.0, 1.0); }`;

export const PARCA = `#version 300 es
precision highp float;
out vec4 cikis;
uniform vec2 uCoz;        // tuval boyu (px)
uniform vec2 uMerkez;     // boncuğun ekrandaki yeri (px)
uniform float uZaman;
uniform vec3 uKamPos, uKamS, uKamY, uKamI;   // kamera konumu, sağ, yukarı, ileri
uniform float uTeta, uR, uLip, uT, uAtes, uCatlak, uCatlakTohum, uOpak;
uniform mat3 uBters;
uniform vec3 uSark, uGovde;
uniform int uN;
uniform vec4 uDamla[12];    // yön (küre uzayı) + cos(açı)
uniform vec4 uDamlaR[12];   // renk + kabarıklık
uniform float uDamlaO[12];  // matlık

const vec3 ANAISIK = normalize(vec3(-0.55, 0.75, 0.55));
const vec3 FIRIN = normalize(vec3(0.9, -0.15, -0.4));

vec3 yerel(vec3 p) { float c = cos(uTeta), s = sin(uTeta); return vec3(p.x, c * p.y + s * p.z, -s * p.y + c * p.z); }

vec3 kure(vec3 p) {
  vec3 q = yerel(p);
  float sl = length(uSark);
  if (sl > 1e-4) { float w = clamp(dot(q, uSark / sl) / (uR * 2.0) + 0.5, 0.0, 1.0); q -= uSark * w * w; }
  return uBters * q;
}

float boncuk(vec3 p) {
  vec3 e = kure(p);
  float l = length(e);
  vec3 n = e / max(l, 1e-5);
  float d = l - uR;
  for (int i = 0; i < 12; i++) {
    if (i >= uN) break;
    float kb = uDamlaR[i].w;
    if (kb < 1e-4) continue;
    float ca = uDamla[i].w;
    float t = clamp((dot(n, uDamla[i].xyz) - ca) / (1.0 - ca + 1e-4), 0.0, 1.0);
    d -= kb * t * (2.0 - t);
  }
  return d * uLip * 0.75;
}

float masa(vec3 p) {
  float r = length(p.yz) - 0.045;
  float x = max(p.x - uR * 1.25 - 0.12, -p.x - 7.0);
  return max(r, x);
}

vec2 harita(vec3 p) {
  float a = boncuk(p), b = masa(p);
  return a < b ? vec2(a, 1.0) : vec2(b, 2.0);
}

vec3 normal(vec3 p) {
  vec2 h = vec2(0.0015, 0.0);
  return normalize(vec3(harita(p + h.xyy).x - harita(p - h.xyy).x, harita(p + h.yxy).x - harita(p - h.yxy).x, harita(p + h.yyx).x - harita(p - h.yyx).x));
}

// Atölye: üstte yumuşak ışık kutusu, sağ altta fırın ağzı, koyu duvarlar.
vec3 ortam(vec3 d) {
  vec3 c = mix(vec3(0.03, 0.022, 0.02), vec3(0.075, 0.06, 0.055), smoothstep(-0.3, 0.7, d.y));
  float k = max(dot(d, ANAISIK), 0.0);
  c += vec3(1.0, 0.97, 0.92) * (pow(k, 90.0) * 5.0 + pow(k, 9.0) * 0.35);
  float f = max(dot(d, FIRIN), 0.0);
  c += vec3(1.0, 0.42, 0.12) * (pow(f, 6.0) * (0.55 + uAtes * 0.8) + pow(f, 60.0) * 2.0);
  c += vec3(0.5, 0.6, 0.75) * pow(max(dot(d, normalize(vec3(0.7, 0.35, 0.6))), 0.0), 30.0) * 0.6;
  return c;
}

vec3 karaCisim(float t) {
  float k = (t + 273.0) / 1000.0;
  float g = clamp((k - 0.75) * 1.1, 0.0, 1.0);
  vec3 c = vec3(1.0, g * g * 0.62, clamp((k - 1.3) * 1.5, 0.0, 1.0) * 0.5);
  return c * pow(clamp((k - 0.74) / 0.75, 0.0, 1.0), 2.0) * 2.6;
}

vec3 karma3(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
  return fract(sin(p) * 43758.5453);
}
// Voronoi: F2 − F1 küçükse hücre kenarındayız.
float catlak(vec3 p) {
  vec3 b = floor(p), f = fract(p);
  float d1 = 9.0, d2 = 9.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 g = vec3(x, y, z), o = karma3(b + g + uCatlakTohum);
    float d = length(g + o - f);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return 1.0 - smoothstep(0.0, 0.05, d2 - d1);
}

// Pürmüz alevi: memeden boncuğa doğru bir doğru parçasına uzaklıkla çizilir.
vec3 alev(vec3 ro, vec3 rd, float tMax) {
  if (uAtes < 0.01) return vec3(0.0);
  vec3 a = vec3(0.35, -2.1, 0.55), b = vec3(0.05, -0.15, 0.1);
  vec3 ba = b - a, oa = ro - a;
  float bb = dot(ba, ba), bd = dot(ba, rd), od = dot(oa, rd), ob = dot(oa, ba);
  float den = bb - bd * bd;
  float s = clamp((ob - od * bd) / den, 0.0, 1.0);   // parça üstünde
  float t = max((s * bd - od), 0.0);                  // ışın üstünde (bd·s − od)
  vec3 p = ro + rd * t, q = a + ba * s;
  if (t > tMax + 0.3) return vec3(0.0);
  float gen = mix(0.05, 0.32, s);
  float r = length(p - q);
  float titre = 0.75 + 0.25 * sin(uZaman * 23.0 + s * 9.0) * sin(uZaman * 17.0 - s * 5.0);
  float yog = exp(-r * r / (gen * gen)) * smoothstep(1.0, 0.55, s) * smoothstep(0.0, 0.08, s) * titre;
  vec3 ic = vec3(0.25, 0.45, 1.0), dis = vec3(1.0, 0.5, 0.12);
  return mix(ic * 1.6, dis * 1.5, smoothstep(0.15, 0.6, s)) * yog * uAtes * 1.8;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - uMerkez) / uCoz.y;
  vec3 ro = uKamPos, rd = normalize(uKamI * 1.9 + uKamS * uv.x + uKamY * uv.y);

  // arka plan
  vec2 sv = gl_FragCoord.xy / uCoz;
  vec3 renk = mix(vec3(0.02, 0.016, 0.016), vec3(0.07, 0.05, 0.045), sv.y);
  renk += vec3(0.9, 0.35, 0.08) * pow(clamp(1.0 - length((sv - vec2(1.05, -0.1)) * vec2(1.2, 1.0)), 0.0, 1.0), 2.2) * (0.35 + uAtes * 0.45);

  float t = 0.0, id = 0.0;
  for (int i = 0; i < 110; i++) {
    vec2 h = harita(ro + rd * t);
    if (h.x < 0.0008) { id = h.y; break; }
    t += h.x;
    if (t > 9.0) break;
  }

  if (id > 0.5) {
    vec3 p = ro + rd * t, n = normal(p), v = -rd;
    float nv = max(dot(n, v), 0.0);
    float fres = 0.04 + 0.96 * pow(1.0 - nv, 5.0);
    vec3 yans = ortam(reflect(rd, n));
    if (id < 1.5) {
      vec3 e = kure(p), ne = normalize(e);
      vec3 c = uGovde; float opak = uOpak;
      for (int i = 0; i < 12; i++) {
        if (i >= uN) break;
        float ca = uDamla[i].w;
        float m = smoothstep(ca - 0.006, ca + 0.006, dot(ne, uDamla[i].xyz));
        c = mix(c, uDamlaR[i].rgb, m); opak = mix(opak, uDamlaO[i], m);
      }
      // kalınlık: kırılan ışının gerilmiş küreden çıkış uzaklığı (küre uzayında doğrusal, analitik)
      vec3 ri = refract(rd, n, 1.0 / 1.5);
      vec3 oe = kure(p), de = uBters * yerel(ri);
      float aa = dot(de, de), bb2 = dot(oe, de), cc = dot(oe, oe) - uR * uR;
      float kal = max(0.0, (-bb2 + sqrt(max(bb2 * bb2 - aa * cc, 0.0))) / aa);
      vec3 gecen = ortam(normalize(ri + rd * 0.6)) * exp(-(1.0 - c) * kal * 7.0) * 1.3 + c * 0.04;
      float dif = max(dot(n, ANAISIK), 0.0);
      vec3 mat = c * (0.08 + 0.78 * dif) + c * ortam(n) * 0.5;
      vec3 cam = mix(gecen, mat, opak);
      cam = mix(cam, yans, fres) + vec3(1.0) * pow(max(dot(reflect(rd, n), ANAISIK), 0.0), 140.0) * 3.0;
      if (uCatlak > 0.01) {
        float cz = catlak(ne * 3.0) * smoothstep(0.45, 0.7, karma3(floor(ne * 2.0) + uCatlakTohum).x + 0.15);
        cam = mix(cam, cam * 0.2 + yans * 0.9 + vec3(0.15), cz * uCatlak);
      }
      // sıcak cam kendi ışığıyla parlar; renkler ancak soğuyunca ortaya çıkar
      vec3 isi = karaCisim(uT);
      float sicak = smoothstep(560.0, 860.0, uT);
      renk = mix(cam, isi * (0.5 + 0.5 * nv) * (0.92 + 0.16 * sin(dot(ne, vec3(7.0, 5.0, 9.0)) + uZaman * 0.7)) + yans * 0.12, sicak) + isi * 0.45 * (1.0 - sicak);
    } else {
      // çelik maşa; boncuğa yakın yeri ısınır
      float bt = 25.0 + (uT - 25.0) * exp(-max(abs(p.x) - uR, 0.0) / 0.35);
      renk = yans * vec3(0.5, 0.52, 0.56) + vec3(0.03) * max(dot(n, ANAISIK), 0.0) + karaCisim(bt) * 0.7;
      renk += vec3(1.0) * pow(max(dot(reflect(rd, n), ANAISIK), 0.0), 60.0) * 0.8;
    }
  } else t = 9.0;

  renk += alev(ro, rd, t);
  renk = 1.0 - exp(-renk * 1.25);
  renk *= 1.0 - 0.35 * pow(length(sv - 0.5) * 1.25, 2.0);
  cikis = vec4(pow(renk, vec3(1.0 / 2.2)), 1.0);
}`;
