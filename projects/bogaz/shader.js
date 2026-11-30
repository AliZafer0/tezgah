// Boğaz · tek parça fragment shader: gökyüzü, şehir silueti, Gerstner dalgalı su, vapur ve köpük izi.
// Kamera su yüzünün ~20 m üstünde (kıyıdaki bir yamaçtan), batıya (güneşe) bakar. Su yer değiştirmez; dalgalar yalnız normali bükerek
// görünür (analitik Gerstner türevleri), bu yüzden her piksel tek bir ışın–düzlem kesişimiyle çözülür.
export const VERT = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

export const FRAG = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform vec2 res; uniform float t; uniform float sunH; uniform float waveAmp; uniform float yaw;
uniform vec2 ferry; uniform float ferryDir; uniform float lightsOn;

const float PI = 3.14159265;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for(int i=0;i<5;i++){ s += a*noise(p); p *= 2.03; a *= 0.5; } return s; }

vec3 sunDir(){ return normalize(vec3(0.0, sunH, -1.0)); }

// Gökyüzü: ufukta turuncu-pembe, yukarıda mor-lacivert; güneş diski ve halesi; ince bulut bantları.
vec3 sky(vec3 d){
  vec3 s = sunDir();
  float h = max(d.y, 0.0);
  float day = smoothstep(-0.12, 0.25, sunH);
  vec3 top = mix(vec3(0.07, 0.07, 0.2), vec3(0.18, 0.32, 0.55), day);
  vec3 hor = mix(vec3(0.55, 0.22, 0.25), vec3(1.0, 0.55, 0.25), smoothstep(-0.08, 0.12, sunH));
  vec3 col = mix(hor, top, pow(h, 0.45));
  float sd = max(dot(d, s), 0.0);
  col += vec3(1.0, 0.55, 0.25) * pow(sd, 8.0) * 0.6 * (0.5 + day);
  col += vec3(1.0, 0.85, 0.6) * pow(sd, 400.0) * 6.0 * step(0.0, sunH + 0.03);
  vec2 cp = d.xz / max(d.y, 0.03) * 0.6 + vec2(t * 0.004, 0.0);
  float c = smoothstep(0.55, 0.85, fbm(cp * vec2(0.6, 2.2)));
  vec3 cloud = mix(vec3(0.35, 0.18, 0.25), vec3(1.0, 0.6, 0.4), pow(sd, 2.0));
  col = mix(col, cloud, c * smoothstep(0.0, 0.15, d.y) * 0.85);
  return col;
}

// Şehir silueti: ufuk açısına (az) göre yükseklik. Tepeler + kubbeler + minareler + kule + köprü.
// Genel biçimler; belirli bir yapının kopyası değildir.
float dome(float x, float c, float r){ float d = (x - c) / r; return abs(d) < 1.0 ? r * sqrt(1.0 - d*d) : 0.0; }
float minaret(float x, float c, float w, float h){ float d = abs(x - c); return d < w ? h - smoothstep(0.0, w, d) * 0.0 + (d < w*0.5 ? w*3.0 : 0.0) : 0.0; }
float skyline(float az, out float lit){
  lit = 0.0;
  float x = az;
  float hill = 0.018 + 0.012 * sin(x * 3.1) + 0.008 * sin(x * 9.0 + 1.0) + 0.004 * fbm(vec2(x * 30.0, 0.0));
  float h = hill;
  // sol yaka: kubbeli yapılar ve minareler
  for (int i = 0; i < 3; i++){
    float c = -0.55 + float(i) * 0.22;
    float base = hill + 0.012;
    h = max(h, base + dome(x, c, 0.028 - float(i)*0.004));
    h = max(h, base * step(abs(x - c), 0.045));
    // minareler: ince gövde, şerefe çıkıntısı, sivri külah
    for (int m = 0; m < 2; m++){
      float mc = c + (m == 0 ? 0.05 : -0.05);
      float mh = base + (m == 0 ? 0.072 : 0.066);
      float d = abs(x - mc);
      if (d < 0.0026) h = max(h, mh);
      if (d < 0.0042) h = max(h, min(mh - 0.018, max(h, mh - 0.018)));
      if (d < 0.0026) h = max(h, mh + (0.0026 - d) * 6.0);
    }
  }
  // yuvarlak kule, konik külah
  float tc = 0.18;
  if (abs(x - tc) < 0.012) h = max(h, hill + 0.07 + (0.012 - abs(x - tc)) * 2.2);
  // köprü: iki kule ve aralarında ince tabliye, sarkan kablo
  float b0 = 0.42, b1 = 0.72;
  if (abs(x - b0) < 0.003 || abs(x - b1) < 0.003) h = max(h, 0.075);
  if (x > b0 - 0.12 && x < b1 + 0.12) {
    float deck = 0.032;
    h = max(h, deck + 0.0015);
    lit = step(abs(h - deck), 0.002);
  }
  // pencere ışıkları: alçak yapılarda rastgele noktalar
  return h;
}
float cable(float x, float y){
  float b0 = 0.42, b1 = 0.72;
  if (x < b0 || x > b1) return 0.0;
  float u = (x - b0) / (b1 - b0);
  float yc = 0.075 - 0.04 * 4.0 * u * (1.0 - u);
  return smoothstep(0.0012, 0.0, abs(y - yc));
}

// Gerstner dalgaları: yalnız normal (türevler). Yön, dalga boyu, dik.
vec3 waveNormal(vec2 p, float dist){
  vec2 dirs[6] = vec2[6](vec2(1.0, 0.3), vec2(0.7, -0.6), vec2(-0.3, 1.0), vec2(0.9, 0.9), vec2(-1.0, 0.4), vec2(0.2, -1.0));
  float lens[6] = float[6](18.0, 11.0, 7.0, 4.3, 2.7, 1.6);
  vec3 n = vec3(0.0, 1.0, 0.0);
  for (int i = 0; i < 6; i++){
    vec2 dir = normalize(dirs[i]);
    float k = 2.0 * PI / lens[i];
    float c = sqrt(9.8 / k);
    float a = waveAmp * lens[i] * 0.0075;
    // uzakta ince dalgalar ortalanır (aliasing olmasın)
    a *= smoothstep(lens[i] * 40.0, lens[i] * 6.0, dist);
    float f = k * (dot(dir, p) - c * t);
    n.xz -= dir * k * a * cos(f);
    n.y -= 0.5 * k * a * sin(f);
  }
  return normalize(n);
}

// Vapur: ufka dik bir düzlemde siluet (gövde, alt bant, kamaralar, baca, pencere ışıkları).
vec4 ferryAt(vec3 ro, vec3 rd, out float tHit){
  tHit = 1e9;
  float tz = (ferry.y - ro.z) / rd.z;
  if (tz < 0.0) return vec4(0.0);
  vec3 q = ro + rd * tz;
  float lx = (q.x - ferry.x) * ferryDir;
  float y = q.y;
  float L = 32.0;
  if (abs(lx) > L * 0.6 || y < -0.5 || y > 12.0) return vec4(0.0);
  // gövde: pruva ve kıç eğimli
  float hull = step(-0.5, y) * step(y, 3.2) * step(abs(lx) + max(0.0, 1.2 - y) * 1.6, L * 0.5);
  float band = step(y, 1.0);
  float deck1 = step(3.2, y) * step(y, 5.6) * step(abs(lx + 1.0), L * 0.38);
  float deck2 = step(5.6, y) * step(y, 7.6) * step(abs(lx + 2.0), L * 0.24);
  float chim = step(7.6, y) * step(y, 10.8) * step(abs(lx - 1.5), 1.1);
  float mast = step(7.6, y) * step(y, 13.5) * step(abs(lx + 9.0), 0.18);
  float shape = max(max(hull, deck1), max(max(deck2, chim), mast));
  if (shape < 0.5) return vec4(0.0);
  tHit = tz;
  vec3 sd = sunDir();
  float day = smoothstep(-0.1, 0.2, sunH);
  vec3 white = mix(vec3(0.55, 0.5, 0.58), vec3(1.0, 0.93, 0.86), day);
  vec3 col = white;
  if (hull > 0.5) col = mix(vec3(0.06, 0.06, 0.09), white * 0.9, step(1.9, y));
  if (mast > 0.5) col = vec3(0.12);
  if (chim > 0.5) col = mix(vec3(0.15), vec3(0.65, 0.12, 0.1), step(9.6, y) * (1.0 - step(10.4, y)));
  // pencereler
  float win = (deck1 + deck2) * step(0.35, fract(lx * 0.45)) * step(fract(lx * 0.45), 0.8) * step(0.3, fract(y * 0.45)) * step(fract(y * 0.45), 0.7);
  col = mix(col, mix(vec3(0.2, 0.25, 0.3), vec3(1.0, 0.8, 0.45), lightsOn), win);
  // güneşe karşı arka ışık
  col *= 0.7 + 0.3 * day;
  return vec4(col, 1.0);
}

void main(){
  vec2 p = (uv * res - 0.5 * res) / res.y;
  vec3 ro = vec3(0.0, 20.0, 0.0);
  float cy = cos(yaw), sy = sin(yaw);
  vec3 rd = normalize(vec3(p.x, p.y + 0.02, -1.25));
  rd = vec3(rd.x * cy - rd.z * sy, rd.y, rd.x * sy + rd.z * cy);
  vec3 col;
  float tf;
  vec4 fer = ferryAt(ro, rd, tf);
  float horizonDist = 4000.0;
  if (rd.y > 0.0) {
    // gökyüzü ve siluet
    float az = atan(rd.x, -rd.z);
    float lit;
    float sh = skyline(az, lit);
    col = sky(rd);
    if (rd.y < sh) {
      vec3 sil = mix(vec3(0.12, 0.06, 0.12), vec3(0.22, 0.14, 0.2), smoothstep(-0.1, 0.2, sunH));
      // pencere ve köprü ışıkları
      vec2 cell = floor(vec2(az * 260.0, rd.y * 300.0));
      vec2 fc = fract(vec2(az * 260.0, rd.y * 300.0));
      float wl = step(0.86, hash(cell)) * step(0.25, fc.x) * step(fc.x, 0.75) * step(0.2, fc.y) * step(fc.y, 0.7) * step(rd.y, min(sh, 0.045) - 0.003) * lightsOn;
      sil += vec3(1.0, 0.75, 0.4) * wl * 0.9 + vec3(1.0, 0.85, 0.5) * lit * lightsOn;
      col = mix(sil, col, smoothstep(0.0, 0.004, rd.y - sh + 0.004) * 0.0);
    }
    col += vec3(0.25, 0.12, 0.16) * cable(az, rd.y);
    // ufuk sisi
    col = mix(col, sky(normalize(vec3(rd.x, 0.01, rd.z))), exp(-rd.y * 60.0) * 0.35);
  } else {
    float tw = -ro.y / rd.y;
    vec3 hit = ro + rd * tw;
    vec3 n = waveNormal(hit.xz, tw);
    vec3 rr = reflect(rd, n);
    rr.y = abs(rr.y);
    vec3 refl = sky(rr);
    // siluetin yansıması
    float az = atan(rr.x, -rr.z);
    float lit;
    float sh = skyline(az, lit);
    // siluetin yansıması yumuşak sınırlı (dalgalı yüzeyde kırık kırık görünür, sert lekeler olmaz)
    vec3 silR = mix(vec3(0.1, 0.05, 0.1), vec3(0.22, 0.13, 0.19), smoothstep(-0.1, 0.2, sunH)) + vec3(1.0, 0.8, 0.45) * lit * lightsOn;
    refl = mix(refl, silR, smoothstep(sh + 0.012, sh - 0.012, rr.y) * smoothstep(20.0, 120.0, tw));
    float fres = 0.02 + 0.98 * pow(1.0 - max(dot(-rd, n), 0.0), 5.0);
    vec3 deep = mix(vec3(0.02, 0.05, 0.08), vec3(0.05, 0.16, 0.2), smoothstep(-0.1, 0.3, sunH));
    col = mix(deep, refl, fres);
    // güneş parıltısı
    vec3 h = normalize(sunDir() - rd);
    col += vec3(1.0, 0.7, 0.4) * pow(max(dot(n, h), 0.0), 600.0) * 3.0 * smoothstep(-0.05, 0.05, sunH);
    // vapurun yansıması (ayna ışını)
    float tfr; vec4 fr = ferryAt(hit, rr, tfr);
    if (fr.a > 0.5) col = mix(col, fr.rgb * 0.6, 0.55);
    // köpük izi: vapurun arkasında, Kelvin açısıyla (~19,5°) açılan kenarlar ve dalgalı orta iz
    vec2 rel = hit.xz - ferry;
    float back = -rel.x * ferryDir;
    float lat = rel.y;
    if (back > 0.0) {
      float spread = back * 0.354 + 3.0;
      float edge = exp(-pow((abs(lat) - spread) / (1.5 + back * 0.02), 2.0));
      float center = exp(-pow(lat / (2.5 + back * 0.05), 2.0)) * 0.8;
      float fade = exp(-back / 220.0);
      float foam = (edge * 0.7 + center) * fade;
      foam *= smoothstep(0.2, 0.6, fbm(hit.xz * 0.35 + vec2(t * 0.3 * ferryDir, 0.0)) + foam * 0.45);
      col = mix(col, vec3(0.92, 0.9, 0.88) * (0.5 + 0.5 * smoothstep(-0.1, 0.2, sunH)), clamp(foam, 0.0, 1.0) * 0.9);
    }
    // pruva köpüğü
    float bow = exp(-pow((rel.x * ferryDir - 16.0) / 3.0, 2.0) - pow(lat / 4.0, 2.0));
    col = mix(col, vec3(0.9), bow * 0.6 * smoothstep(0.4, 0.7, fbm(hit.xz * 0.8 + t)));
    // uzak sis
    col = mix(col, sky(normalize(vec3(rd.x, 0.01, rd.z))), smoothstep(400.0, horizonDist, tw) * 0.8);
    if (fer.a > 0.5 && tf < tw) col = fer.rgb;
  }
  if (fer.a > 0.5 && rd.y > 0.0) col = fer.rgb;
  // ton eşleme ve kenar karartma
  col = col / (1.0 + col * 0.25);
  col *= 1.0 - 0.25 * dot(uv - 0.5, uv - 0.5);
  o = vec4(pow(col, vec3(0.92)), 1.0);
}`;
