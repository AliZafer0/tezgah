// Pamukkale — traverten simülasyonu.
// Yamaç bir yükseklik ızgarasıdır. Su "sanal boru" yöntemiyle akar (Mei, Decaudin, Hu 2007):
// her hücre dört komşusuna bir akı tutar; akı su yüzeyi farkıyla hızlanır, hücrede olandan fazlası gidemez.
// Suda çözünmüş kireç (Ca(HCO3)2) akıyla taşınır. Su hızlandıkça CO2 kaçar ve kalsit çöker: çökelme
// yerel hızla orantılıdır. Taşma kenarında su incelip hızlanır, kenar en çok orada büyür; havuz içinde su
// yavaştır, taban az büyür. Bu olumlu geri besleme kenarları set yapar, setlerin ardında havuzlar kalır.

/** Küçük, tohumlanabilir sözde rastgele üreteç (mulberry32). */
export function rastgele(tohum) {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Değer gürültüsünden fbm; ızgara boyunca sürekli. */
function gurultuAlani(W, H, tohum, olcek, oktav) {
  const r = rastgele(tohum);
  const G = 64;
  const kafes = new Float32Array(G * G).map(() => r());
  const deger = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const k = (i, j) => kafes[((j & (G - 1)) * G) + (i & (G - 1))];
    const a = k(xi, yi), b = k(xi + 1, yi), c = k(xi, yi + 1), d = k(xi + 1, yi + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  const out = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let t = 0, g = 1, f = 1 / olcek, top = 0;
      for (let o = 0; o < oktav; o++) {
        t += g * deger(x * f + o * 17.3, y * f + o * 9.1);
        top += g;
        g *= 0.5;
        f *= 2;
      }
      out[y * W + x] = t / top - 0.5;
    }
  }
  return out;
}

export const VARSAYILAN = {
  debi: 2, // kaynak başına birim zamanda giren su
  kirec: 1, // kaynak suyundaki kireç doygunluğu (0–1.5)
  cokelme: 1, // çökelme hızı çarpanı
  buharlasma: 1, // sığ suyun buharlaşması
};

export class Traverten {
  /**
   * @param {number} W genişlik (hücre)
   * @param {number} H uzunluk (hücre); y = 0 yamacın tepesi
   * @param {number} tohum arazi tohumu
   */
  constructor(W, H, tohum = 1) {
    this.W = W;
    this.H = H;
    this.tohum = tohum;
    const N = W * H;
    this.kaya = new Float32Array(N); // ilk arazi
    this.trav = new Float32Array(N); // biriken traverten kalınlığı
    this.su = new Float32Array(N);
    this.ca = new Float32Array(N); // çözünmüş kireç kütlesi (derişim × su)
    this.fL = new Float32Array(N);
    this.fR = new Float32Array(N);
    this.fU = new Float32Array(N);
    this.fD = new Float32Array(N);
    this.hiz = new Float32Array(N); // akış hızı büyüklüğü (gösterim ve çökelme için)
    this.yas = new Float32Array(N); // son çökelmenin zamanı: taze traverten daha beyaz
    this.kaynaklar = [];
    this.zaman = 0;
    this.toplamTrav = 0;
    this.arazi(tohum);
  }

  /** Yamaç: tepede düzlük, sonra hafifçe dikleşen eğim, iki ölçekte gürültü, ortası hafif tümsek. */
  arazi(tohum) {
    const { W, H } = this;
    const kaba = gurultuAlani(W, H, tohum, 48, 3);
    const ince = gurultuAlani(W, H, tohum + 101, 9, 3);
    for (let y = 0; y < H; y++) {
      const t = y / (H - 1);
      // tepe düzlüğü (kaynakların çıktığı yer), sonra dışbükey yamaç
      const egim = t < 0.12 ? 0.02 * t : 0.0024 + (t - 0.12) * (0.2 + 0.06 * (t - 0.12));
      for (let x = 0; x < W; x++) {
        const u = x / (W - 1) - 0.5;
        const i = y * W + x;
        const g = Math.min(1, t / 0.25); // tepe düzlüğünde kapalı çukur olmasın
        this.kaya[i] = -egim * H * 0.3 + (kaba[i] * 7 + ince[i] * 1.1) * (0.25 + 0.75 * g) - u * u * 6 - (t < 0.12 ? t * 6 : 0.72);
        this.trav[i] = 0;
        this.su[i] = 0;
        this.ca[i] = 0;
        this.fL[i] = this.fR[i] = this.fU[i] = this.fD[i] = 0;
        this.yas[i] = -1e9;
      }
    }
    this.zaman = 0;
    this.toplamTrav = 0;
  }

  yukseklik(i) {
    return this.kaya[i] + this.trav[i];
  }

  /**
   * Bir zaman adımı. dt sabit tutulur; hız için adım sayısı artırılır.
   * @param {typeof VARSAYILAN} p
   */
  adim(p = VARSAYILAN) {
    const { W, H, kaya, trav, su, ca, fL, fR, fU, fD, hiz } = this;
    const dt = 0.25;
    const G = 0.9; // g·A/l: akının yüzey farkına tepkisi
    const SON = 0.985; // akı sönümü: havuzlarda çalkantı birikmesin
    const N = W * H;

    // 1) kaynaklar: su ve doygun kireç gir
    for (const k of this.kaynaklar) {
      const r = 2;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const x = k.x + dx, y = k.y + dy;
          if (x < 0 || y < 0 || x >= W || y >= H || dx * dx + dy * dy > r * r + 1) continue;
          const i = y * W + x;
          const v = (p.debi * dt) / 13;
          su[i] += v;
          ca[i] += v * p.kirec;
        }
      }
    }

    // 2) akılar
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const w = su[i];
        const h = kaya[i] + trav[i] + w;
        // Kenarlar açık: ızgaranın dışı aynı zeminde kuru sayılır, su yalnız kendi derinliğiyle dışarı akar.
        // Alt kenar yamacın eteğidir, dışı biraz daha aşağıdadır.
        const zemin = h - w;
        const hl = x > 0 ? kaya[i - 1] + trav[i - 1] + su[i - 1] : zemin;
        const hr = x < W - 1 ? kaya[i + 1] + trav[i + 1] + su[i + 1] : zemin;
        const hu = y > 0 ? kaya[i - W] + trav[i - W] + su[i - W] : zemin;
        const hd = y < H - 1 ? kaya[i + W] + trav[i + W] + su[i + W] : zemin - 1;
        let l = Math.max(0, fL[i] * SON + dt * G * (h - hl));
        let r = Math.max(0, fR[i] * SON + dt * G * (h - hr));
        let u = Math.max(0, fU[i] * SON + dt * G * (h - hu));
        let d = Math.max(0, fD[i] * SON + dt * G * (h - hd));
        const top = (l + r + u + d) * dt;
        if (top > w && top > 0) {
          const k = w / top;
          l *= k; r *= k; u *= k; d *= k;
        }
        fL[i] = l; fR[i] = r; fU[i] = u; fD[i] = d;
      }
    }

    // 3) su ve kireç taşınımı (kireç, giden suyla aynı oranda gider)
    const yeniSu = this._ys || (this._ys = new Float32Array(N));
    const yeniCa = this._yc || (this._yc = new Float32Array(N));
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const w = su[i];
        const cik = (fL[i] + fR[i] + fU[i] + fD[i]) * dt;
        const c = w > 1e-6 ? ca[i] / w : 0;
        let gir = 0, girCa = 0;
        if (x > 0) { const f = fR[i - 1] * dt; gir += f; girCa += f * (su[i - 1] > 1e-6 ? ca[i - 1] / su[i - 1] : 0); }
        if (x < W - 1) { const f = fL[i + 1] * dt; gir += f; girCa += f * (su[i + 1] > 1e-6 ? ca[i + 1] / su[i + 1] : 0); }
        if (y > 0) { const f = fD[i - W] * dt; gir += f; girCa += f * (su[i - W] > 1e-6 ? ca[i - W] / su[i - W] : 0); }
        if (y < H - 1) { const f = fU[i + W] * dt; gir += f; girCa += f * (su[i + W] > 1e-6 ? ca[i + W] / su[i + W] : 0); }
        const ws = Math.max(0, w - cik + gir);
        yeniSu[i] = ws;
        yeniCa[i] = Math.max(0, ca[i] - cik * c + girCa);
        // hız: hücreden geçen ortalama akı / derinlik
        const vx = ((x > 0 ? fR[i - 1] : 0) - fL[i] + fR[i] - (x < W - 1 ? fL[i + 1] : 0)) * 0.5;
        const vy = ((y > 0 ? fD[i - W] : 0) - fU[i] + fD[i] - (y < H - 1 ? fU[i + W] : 0)) * 0.5;
        const dd = (w + ws) * 0.5;
        hiz[i] = dd > 0.0005 ? Math.sqrt(vx * vx + vy * vy) / Math.max(dd, 0.003) : 0;
      }
    }

    // 4) çökelme ve buharlaşma
    const kd = 0.001 * p.cokelme;
    // hız ölçeği; hıza bağlılığın kuvveti (2: kararsızlığı besler); durgun suda kalan pay; kireç başına traverten; dolma
    const VMAX = 6, US = 2, TABAN = 0.03, KAZANC = 6, DOLMA = 0.6;
    let biriken = 0;
    for (let i = 0; i < N; i++) {
      let w = yeniSu[i];
      let m = yeniCa[i];
      if (w > 1e-5 && m > 0) {
        const c = m / w;
        // hız arttıkça CO2 daha çok kaçar; ince örtüde (taşma kenarı) en hızlı, derin havuzda yavaş
        const v = Math.min(hiz[i], VMAX) / VMAX;
        const sig = 1 / (1 + w); // derin havuzun tabanı da büyür, ama yavaş
        let dep = kd * dt * c * (TABAN + Math.pow(v, US)) * sig;
        // dolma: derin havuzda asılı kalsit dibe çöker, havuz kendiliğinden sığlaşır (derinlik ~1'de dengelenir)
        if (w > 1) dep += kd * dt * c * DOLMA * (w - 1);
        if (dep > m * 0.5) dep = m * 0.5;
        m -= dep;
        trav[i] += dep * KAZANC;
        biriken += dep * KAZANC;
        if (dep > 1e-6) this.yas[i] = this.zaman;
      }
      // buharlaşma: çok sığ su yavaşça kaybolur (kireç yerinde kalır: kuruyan yüzey)
      const e = 0.00005 * dt * p.buharlasma;
      if (w > 0) {
        const kayip = Math.min(w, e);
        w -= kayip;
        if (w <= 1e-6) {
          trav[i] += m * 0.08; // kuruyan ince örtünün kirecinin çoğu tozlaşıp gider
          m = 0;
          w = 0;
        }
      }
      su[i] = w;
      ca[i] = m;
    }
    this.toplamTrav += biriken;
    this.zaman += dt;
  }

  kaynakEkle(x, y) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 1 || y < 1 || x >= this.W - 1 || y >= this.H - 1) return false;
    if (this.kaynaklar.some((k) => Math.hypot(k.x - x, k.y - y) < 4)) return false;
    this.kaynaklar.push({ x, y });
    return true;
  }

  kaynakSil(x, y) {
    const i = this.kaynaklar.findIndex((k) => Math.hypot(k.x - x, k.y - y) < 6);
    if (i >= 0) this.kaynaklar.splice(i, 1);
    return i >= 0;
  }

  /** Bir noktadan geçen suyu kesmek ya da açmak için traverteni kazır / set örer. */
  kaz(x, y, r, miktar) {
    const { W, H } = this;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const xx = Math.round(x + dx), yy = Math.round(y + dy);
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const d = Math.hypot(dx, dy) / r;
        if (d > 1) continue;
        const i = yy * W + xx;
        const k = (1 - d * d) * miktar;
        this.trav[i] = Math.max(-2, this.trav[i] + k);
      }
    }
  }

  /** Islak alan oranı ve en derin havuz: panel için. */
  ozet() {
    let islak = 0, havuz = 0;
    for (let i = 0; i < this.su.length; i++) {
      if (this.su[i] > 0.02) islak++;
      if (this.su[i] > 0.35 && this.hiz[i] < 0.6) havuz++;
    }
    return { islak: islak / this.su.length, havuz: havuz / this.su.length, traverten: this.toplamTrav };
  }
}
