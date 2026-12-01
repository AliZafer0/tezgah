// Tavla Zarı: örneksiz sesler. Çarpma: süzülmüş kısa gürültü (ahşap ya da zar–zar), kutlama: telli arpej.
let ac = null, noise = null, master = null;
export function audio() {
  if (ac) {
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  ac = new (window.AudioContext || window.webkitAudioContext)();
  master = ac.createGain();
  master.gain.value = 0.7;
  master.connect(ac.destination);
  const n = Math.round(ac.sampleRate * 0.12);
  noise = ac.createBuffer(1, n, ac.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.09));
  return ac;
}
let last = 0;
/** kind: 'floor' | 'wall' | 'dice'; speed: çarpma hızı (birim/s) */
export function hit(kind, speed) {
  if (!ac) return;
  const now = ac.currentTime;
  if (now - last < 0.018) return; // aynı anda onlarca köşe çarpışırsa tek ses
  last = now;
  const s = ac.createBufferSource();
  s.buffer = noise;
  s.playbackRate.value = kind === 'dice' ? 1.6 : kind === 'wall' ? 0.8 : 1.05 + Math.random() * 0.1;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = kind === 'dice' ? 3400 : kind === 'wall' ? 900 : 1900;
  f.Q.value = kind === 'wall' ? 2.2 : 4;
  const g = ac.createGain();
  g.gain.value = Math.min(0.9, (speed / 12) ** 1.3) * (kind === 'wall' ? 1.2 : 1);
  s.connect(f).connect(g).connect(master);
  s.start(now);
}
/** Şeşbeş ve düşeş için kısa telli arpej (Karplus–Strong yerine basit sönümlü üçgen dalga). */
export function celebrate() {
  if (!ac) return;
  const notes = [293.66, 349.23, 392.0, 440.0, 587.33]; // re fa sol la re: sade bir yükseliş
  notes.forEach((hz, i) => {
    const t = ac.currentTime + i * 0.085;
    const o = ac.createOscillator();
    o.type = 'triangle';
    o.frequency.value = hz;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 0.75);
  });
}
export function setVolume(on) {
  if (master) master.gain.value = on ? 0.7 : 0;
}
