// Pamukkale — çizim. Saf fonksiyonlar: tarayıcıda ImageData'ya, testte bir arabelleğe yazar.
//
// 1) renkHaritasi: her hücrenin rengi. Traverten taze çöktüyse kar beyazı, eskidikçe kirli krem ve griye döner;
//    çıplak kaya toprak rengidir. Işık, yükseklik eğiminden çıkan normalle hesaplanır. Su derinliğine göre
//    turkuaz (sığ havuz açık, derin havuz koyu), ince su örtüsü yalnız ıslak parıltı verir. Gökyüzü yansıması
//    bakış açısına göre (Fresnel) eklenir.
// 2) perspektif: yamaca etekten bakan "voksel uzayı" çizimi. Her ekran sütunu için ışın arazide uzaklaşır,
//    görünen her parça bir önceki en yüksek noktadan yukarı doğru boyanır (y-arabelleği). Uzak parçalara pus.
// 3) ustten: haritanın kendisi (ölçeklemeyi tarayıcı yapar).

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** Gün ışığı: açı (derece, 0 = kuzeyden) ve yükseklik. Gün batımına yakın ışık sıcaklaşır. */
export function gunes(aci = 220, yukseklik = 38) {
  const a = (aci * Math.PI) / 180;
  const e = (yukseklik * Math.PI) / 180;
  const sicak = clamp(1 - yukseklik / 40, 0, 1);
  return {
    x: Math.sin(a) * Math.cos(e),
    y: -Math.cos(a) * Math.cos(e),
    z: Math.sin(e),
    renk: [1, 1 - 0.12 * sicak, 1 - 0.3 * sicak],
    gok: [0.55 + 0.25 * sicak, 0.72 + 0.04 * sicak, 0.9 - 0.15 * sicak],
  };
}

/**
 * @param {import('./sim.js').Traverten} s
 * @param {Uint8ClampedArray} out RGBA, W*H*4
 * @param {ReturnType<typeof gunes>} isik
 */
export function renkHaritasi(s, out, isik, kuru = null) {
  const { W, H, kaya, trav, su, yas, zaman, hiz } = s;
  const yuk = (x, y) => {
    const i = clamp(y, 0, H - 1) * W + clamp(x, 0, W - 1);
    return kaya[i] + trav[i];
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      // normal (ızgara aralığı 1, yükseklik ölçeği 1)
      const nx = (yuk(x - 1, y) - yuk(x + 1, y)) * 0.5;
      const ny = (yuk(x, y - 1) - yuk(x, y + 1)) * 0.5;
      const nl = Math.hypot(nx, ny, 1);
      const lam = Math.max(0, (nx * isik.x + ny * isik.y + isik.z) / nl);
      const ort = 0.22 + 0.1 * (1 / nl); // düz yer gökten daha çok ışık alır
      // yüzey rengi
      const t = trav[i];
      const kalin = clamp(t / 0.8, 0, 1);
      const taze = clamp(1 - (zaman - yas[i]) / 900, 0, 1);
      // zemin: binlerce yıllık eski traverten, yosun ve tozla kirlenmiş bej-gri; yeni çökelen önce kar beyazı,
      // zamanla kreme döner. Yamacın iki yanında toprak ve çalı (kızılımsı).
      const kenar = clamp((Math.abs(x / (W - 1) - 0.5) - 0.36) * 9, 0, 1);
      let r = 0.68 - 0.1 * kenar, g = 0.64 - 0.12 * kenar, b = 0.56 - 0.13 * kenar;
      const er = 0.86, eg = 0.84, eb = 0.79;
      r += (er - r) * kalin; g += (eg - g) * kalin; b += (eb - b) * kalin;
      const tz = taze * kalin;
      r += (0.97 - r) * tz; g += (0.97 - g) * tz; b += (0.95 - b) * tz;
      // gök ışığı yarı yarıya beyaz: gölgeler hafif maviye çalsın ama yüzey griye dönmesin
      let R = r * (isik.renk[0] * lam * 0.92 + (0.5 + 0.5 * isik.gok[0]) * ort);
      let G = g * (isik.renk[1] * lam * 0.92 + (0.5 + 0.5 * isik.gok[1]) * ort);
      let B = b * (isik.renk[2] * lam * 0.92 + (0.5 + 0.5 * isik.gok[2]) * ort);
      if (kuru) {
        // setin dik yüzü: su olmadan, gölgede kalan traverten (perspektifte havuz duvarları için)
        const o = i * 4;
        kuru[o] = Math.min(255, R * 255 * 0.86 + 14);
        kuru[o + 1] = Math.min(255, G * 255 * 0.86 + 16);
        kuru[o + 2] = Math.min(255, B * 255 * 0.86 + 20);
      }
      // su
      const w = su[i];
      if (w > 0.004) {
        const d = clamp(w / 1.4, 0, 1);
        const islak = clamp(w / 0.05, 0, 1);
        // ıslak yüzey koyulaşır
        R *= 1 - 0.18 * islak; G *= 1 - 0.12 * islak; B *= 1 - 0.06 * islak;
        // turkuaz: süt gibi kalsit parçacıkları ışığı saçar
        const a = clamp(0.25 + d * 1.1, 0, 0.94) * islak;
        // sığda açık camgöbeği, derinde koyu turkuaz
        const sr = 0.12 + 0.36 * (1 - d), sg = 0.66 + 0.22 * (1 - d), sb = 0.76 + 0.14 * (1 - d);
        const isikSu = 0.55 + 0.45 * isik.z;
        R += (sr * isikSu - R) * a;
        G += (sg * isikSu - G) * a;
        B += (sb * isikSu - B) * a;
        // gök yansıması ve akan suyun köpüğü
        const ref = 0.12 * islak;
        R += (isik.gok[0] - R) * ref; G += (isik.gok[1] - G) * ref; B += (isik.gok[2] - B) * ref;
        const kopuk = clamp((hiz[i] - 0.7) * 0.5, 0, 0.35) * islak * (1 - d);
        R += (1 - R) * kopuk; G += (1 - G) * kopuk; B += (1 - B) * kopuk;
      }
      const o = i * 4;
      out[o] = R * 255;
      out[o + 1] = G * 255;
      out[o + 2] = B * 255;
      out[o + 3] = 255;
    }
  }
}

/**
 * Yamaca etekten bakış. kamera: { x, y, z (yükseklik), aci (radyan; 0 = yokuş yukarı), egim (ufuk kayması), olcek }
 * @param {import('./sim.js').Traverten} s
 * @param {Uint8ClampedArray} renk renkHaritasi çıktısı
 * @param {Uint8ClampedArray} buf RGBA, bw*bh*4
 */
export function perspektif(s, renk, buf, bw, bh, kamera, isik, kuru = null) {
  const { W, H, kaya, trav, su } = s;
  const gok = isik.gok;
  // gök: yukarıdan aşağı açılan degrade
  for (let y = 0; y < bh; y++) {
    const t = y / bh;
    const r = (gok[0] * 0.85 + 0.15 * t) * 255, g = (gok[1] * 0.9 + 0.1 * t) * 255, b = (gok[2] + 0.05 * t) * 255;
    for (let x = 0; x < bw; x++) {
      const o = (y * bw + x) * 4;
      buf[o] = r; buf[o + 1] = g; buf[o + 2] = b; buf[o + 3] = 255;
    }
  }
  const { x: cx, y: cy, z: cz, aci, ufuk, olcek } = kamera;
  const ab = kamera.abarti ?? 1;
  const sin = Math.sin(aci), cos = Math.cos(aci);
  const ybuf = new Int32Array(bw).fill(bh);
  const uzak = menzil(W, H, cx, cy);
  const pus = [gok[0] * 255, gok[1] * 255, gok[2] * 255];
  const odak = bw * 0.62;
  const merkez = bw * (kamera.merkez ?? 0.5);
  const X1 = W - 1.001, Y1 = H - 1.001;
  for (let sx = 0; sx < bw; sx++) {
    // ışın yönü: kameranın sağ-sol ekseni boyunca yayılır
    const u = (sx - merkez) / odak;
    const dx = sin + cos * u;
    const dy = -cos + sin * u;
    let z = 1;
    let dz = 0.25;
    let onceki = -1e9; // ışın boyunca bir önceki örneğin yüksekliği
    while (z < uzak) {
      const px = cx + dx * z, py = cy + dy * z;
      // ızgaranın dışı: kenardaki yükseklikten aşağı inen ova, tarlalar (ızgara kenarı duvar gibi görünmesin)
      const qx = px < 0 ? 0 : px > X1 ? X1 : px;
      const qy = py < 0 ? 0 : py > Y1 ? Y1 : py;
      const disari = Math.hypot(px - qx, py - qy);
      // çift doğrusal yükseklik (su yüzeyi dahil): kenarlar basamaklı görünmesin
      const x0 = qx | 0, y0 = qy | 0, fx = qx - x0, fy = qy - y0;
      const i = y0 * W + x0;
      const h00 = kaya[i] + trav[i] + su[i], h10 = kaya[i + 1] + trav[i + 1] + su[i + 1];
      const h01 = kaya[i + W] + trav[i + W] + su[i + W], h11 = kaya[i + W + 1] + trav[i + W + 1] + su[i + W + 1];
      let h = h00 + (h10 - h00) * fx + (h01 - h00) * fy + (h00 - h10 - h01 + h11) * fx * fy;
      if (disari > 0) h -= Math.min(disari * 0.9, 6 + disari * 0.08);
      const sicrama = h - onceki; // düzgün eğimde küçük, set kenarında büyük
      onceki = h;
      const ey = (((cz - h * ab) * olcek) / z + ufuk) | 0;
      if (ey < ybuf[sx]) {
        // renk de çift doğrusal: yakında hücre kareleri görünmesin
        const o0 = i * 4, o1 = o0 + 4, o2 = o0 + W * 4, o3 = o2 + 4;
        const w0 = (1 - fx) * (1 - fy), w1 = fx * (1 - fy), w2 = (1 - fx) * fy, w3 = fx * fy;
        let rr = renk[o0] * w0 + renk[o1] * w1 + renk[o2] * w2 + renk[o3] * w3;
        let gg = renk[o0 + 1] * w0 + renk[o1 + 1] * w1 + renk[o2 + 1] * w2 + renk[o3 + 1] * w3;
        let bb = renk[o0 + 2] * w0 + renk[o1 + 2] * w1 + renk[o2 + 2] * w2 + renk[o3 + 2] * w3;
        if (disari > 0) {
          const [tr, tg, tb] = tarla(px, py);
          const k = 1 - Math.exp(-disari / 4);
          rr += (tr - rr) * k; gg += (tg - gg) * k; bb += (tb - bb) * k;
        }
        const p = clamp((z - uzak * 0.3) / (uzak * 0.8), 0, 0.75);
        const r = rr + (pus[0] - rr) * p;
        const g = gg + (pus[1] - gg) * p;
        const b = bb + (pus[2] - bb) * p;
        const ust = Math.max(0, ey);
        // Bu parça bir öncekinin önünde yükseliyorsa aradaki pikseller dik yüzdür (set duvarı): üstteki 1–2 piksel
        // yüzeyin rengini, altı suyu olmayan traverten rengini alır. Havuzun önü mavi blok değil beyaz duvar olur.
        let duvar = ybuf[sx];
        if (kuru && disari === 0 && ybuf[sx] - ust > 2 && sicrama > 0.2 + 0.05 * dz) {
          duvar = ust + 2;
          let kr = kuru[o0] * w0 + kuru[o1] * w1 + kuru[o2] * w2 + kuru[o3] * w3;
          let kg = kuru[o0 + 1] * w0 + kuru[o1 + 1] * w1 + kuru[o2 + 1] * w2 + kuru[o3 + 1] * w3;
          let kb = kuru[o0 + 2] * w0 + kuru[o1 + 2] * w1 + kuru[o2 + 2] * w2 + kuru[o3 + 2] * w3;
          kr += (pus[0] - kr) * p; kg += (pus[1] - kg) * p; kb += (pus[2] - kb) * p;
          const boy = ybuf[sx] - duvar;
          for (let yy = duvar; yy < ybuf[sx]; yy++) {
            // duvarın dibi biraz koyu: set dibindeki gölge
            const k = 1 - 0.16 * ((yy - duvar) / boy);
            const q = (yy * bw + sx) * 4;
            buf[q] = kr * k; buf[q + 1] = kg * k; buf[q + 2] = kb * k;
          }
        }
        for (let yy = ust; yy < duvar; yy++) {
          const q = (yy * bw + sx) * 4;
          buf[q] = r; buf[q + 1] = g; buf[q + 2] = b;
        }
        ybuf[sx] = ust;
        if (ust === 0) break;
      }
      z += dz;
      dz *= 1.006; // uzakta seyrek örnek
    }
  }
}

/** Kameradan ızgaranın en uzak köşesine (ve biraz ötesine) uzaklık: ışın yamacın üst ucuna yetişsin. */
function menzil(W, H, cx, cy) {
  return Math.max(Math.hypot(cx, cy), Math.hypot(W - cx, cy), Math.hypot(cx, H - cy), Math.hypot(W - cx, H - cy)) + 40;
}

/** Ovanın rengi: yumuşak geçişli zeytinlik, saman ve toprak lekeleri (keskin parsel kenarı perspektifte titrer). */
function tarla(x, y) {
  const a = Math.sin(x * 0.11 + Math.sin(y * 0.07) * 1.7) + Math.sin(y * 0.13 - x * 0.05);
  const t = clamp(0.5 + a * 0.3, 0, 1);
  return [146 + 30 * t, 146 + 12 * t, 104 + 8 * t];
}

/** Ekrandaki noktanın ızgaradaki karşılığı (perspektifte ışın arazide yürütülür). */
export function ekranDanHucre(s, sx, sy, bw, bh, kamera) {
  const { W, H, kaya, trav, su } = s;
  const { x: cx, y: cy, z: cz, aci, ufuk, olcek } = kamera;
  const ab = kamera.abarti ?? 1;
  const sin = Math.sin(aci), cos = Math.cos(aci);
  const u = (sx - bw * (kamera.merkez ?? 0.5)) / (bw * 0.62);
  const dx = sin + cos * u, dy = -cos + sin * u;
  let z = 1, dz = 0.25;
  const uzak = menzil(W, H, cx, cy);
  while (z < uzak) {
    const px = cx + dx * z, py = cy + dy * z;
    if (px >= 0 && py >= 0 && px < W && py < H) {
      const i = (py | 0) * W + (px | 0);
      const ey = ((cz - (kaya[i] + trav[i] + su[i]) * ab) * olcek) / z + ufuk;
      if (ey <= sy) return { x: px, y: py };
    }
    z += dz;
    dz *= 1.006;
  }
  return null;
}
