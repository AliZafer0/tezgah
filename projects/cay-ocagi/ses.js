// Çay Ocağı sesleri (Web Audio, örnek dosya yok).
// Döküm: süzgeçten geçen gürültü. Bardaktaki hava sütunu kısaldıkça tını yükselir (çeyrek dalga: f = c / 4L).
// Şıngırtı: camın uyumsuz kısmi titreşimleri + sıvı sütununun kipi (kabarcıkla kalınlaşır).
import { sinirla } from './fizik.js';

export class Ses {
  constructor() { this.ac = null; this.acik = true; this.dokme = null; }

  hazir() {
    if (!this.acik) return null;
    try { this.ac ??= new AudioContext(); } catch { return null; }
    if (this.ac.state === 'suspended') this.ac.resume();
    if (!this.cikis) {
      this.cikis = this.ac.createDynamicsCompressor();
      this.cikis.threshold.value = -18;
      this.cikis.connect(this.ac.destination);
      const n = this.ac.sampleRate * 2;
      this.gurultu = this.ac.createBuffer(1, n, this.ac.sampleRate);
      const d = this.gurultu.getChannelData(0);
      let b = 0;
      for (let i = 0; i < n; i++) { b = b * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = b; }
    }
    return this.ac;
  }

  // Akış sürerken her karede çağrılır. debi: ml/s, hava: bardakta sıvının üstündeki boşluk (cm).
  dok(debi, hava, kalin) {
    if (!this.acik || debi <= 0) { this.dokmeDur(); return; }
    const ac = this.hazir(); if (!ac) return;
    if (!this.dokme) {
      const src = ac.createBufferSource(); src.buffer = this.gurultu; src.loop = true;
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 7;
      const bp2 = ac.createBiquadFilter(); bp2.type = 'bandpass'; bp2.Q.value = 3;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
      const g = ac.createGain(); g.gain.value = 0;
      const g2 = ac.createGain(); g2.gain.value = 0;
      src.connect(bp).connect(g).connect(this.cikis);
      src.connect(bp2).connect(g);
      src.connect(lp).connect(g2).connect(this.cikis);
      src.start();
      this.dokme = { src, bp, bp2, g, g2 };
    }
    const t = ac.currentTime;
    const L = hava + 1.2;                         // uç düzeltmesi
    const f = sinirla(34300 / (4 * L), 500, 7000);
    this.dokme.bp.frequency.setTargetAtTime(f, t, 0.04);
    this.dokme.bp2.frequency.setTargetAtTime(f * 2.1, t, 0.04);
    const g = sinirla(debi / 30, 0, 1);
    // küçük titreşim: akışın çırpınması
    this.dokme.g.gain.setTargetAtTime(g * (0.32 + Math.random() * 0.12), t, 0.03);
    this.dokme.g2.gain.setTargetAtTime(g * (kalin ? 0.5 : 0.3) * (0.6 + Math.random() * 0.4), t, 0.02);
  }

  dokmeDur() {
    if (!this.dokme || !this.ac) return;
    const d = this.dokme; this.dokme = null;
    const t = this.ac.currentTime;
    d.g.gain.setTargetAtTime(0, t, 0.05); d.g2.gain.setTargetAtTime(0, t, 0.05);
    d.src.stop(t + 0.4);
  }

  // Kaşık cama değdi. fCam: cam kipi, fSivi: sıvı sütunu kipi (yoksa 0), guc 0–1
  cin(fCam, fSivi, guc = 0.6) {
    const ac = this.hazir(); if (!ac) return;
    const t = ac.currentTime;
    const kismi = [[1, 1, 0.9], [2.32, 0.45, 0.5], [4.25, 0.22, 0.3], [6.1, 0.08, 0.2]];
    for (const [o, a, s] of kismi) this.ton(fCam * o * (1 + (Math.random() - 0.5) * 0.004), a * guc * 0.22, s, t);
    if (fSivi > 0) this.ton(fSivi, guc * 0.16, 0.18, t, 'triangle');
  }

  ton(f, a, sure, t, tur = 'sine') {
    const o = this.ac.createOscillator(); o.type = tur; o.frequency.value = f;
    const g = this.ac.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    o.connect(g).connect(this.cikis); o.start(t); o.stop(t + sure + 0.05);
  }

  // Şeker sıvıya düştü: kısa kalın "blup"
  blup(guc = 1) {
    const ac = this.hazir(); if (!ac) return;
    const t = ac.currentTime;
    const o = ac.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(260, t + 0.09);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22 * guc, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    o.connect(g).connect(this.cikis); o.start(t); o.stop(t + 0.2);
  }

  // Kuru tık: şeker tabağa, bardak tabağa
  tik(f = 2400, a = 0.12) {
    const ac = this.hazir(); if (!ac) return;
    const t = ac.currentTime;
    const src = ac.createBufferSource(); src.buffer = this.gurultu;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 4;
    const g = ac.createGain();
    g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    src.connect(bp).connect(g).connect(this.cikis); src.start(t, Math.random()); src.stop(t + 0.08);
  }

  // Yudum: kısa emme sesi
  yudum() {
    const ac = this.hazir(); if (!ac) return;
    const t = ac.currentTime;
    const src = ac.createBufferSource(); src.buffer = this.gurultu;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2;
    bp.frequency.setValueAtTime(700, t); bp.frequency.linearRampToValueAtTime(1500, t + 0.35);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.08); g.gain.linearRampToValueAtTime(0, t + 0.4);
    src.connect(bp).connect(g).connect(this.cikis); src.start(t, Math.random()); src.stop(t + 0.45);
  }
}
