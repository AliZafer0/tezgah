// AudioWorklet: ney modelini ses iş parçacığında çalıştırır. Ana iş parçacığından {f, nefes} alır, ~20 kez/sn seviye bildirir.
import { Ney } from './ney-dsp.js';

class NeyIslemci extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ney = new Ney(sampleRate, 12345);
    this.nefes = 0; this.top = 0; this.say = 0;
    this.port.onmessage = (e) => {
      const m = e.data;
      if (typeof m.f === 'number') this.ney.ayarlaFrekans(m.f);
      if (typeof m.nefes === 'number') this.nefes = m.nefes;
    };
  }
  process(_girdi, cikti) {
    const kanal = cikti[0];
    const sol = kanal[0];
    const hedef = Ney.basinc(this.nefes);
    for (let i = 0; i < sol.length; i++) {
      const x = this.ney.tick(hedef);
      sol[i] = x;
      this.top += x * x;
    }
    for (let k = 1; k < kanal.length; k++) kanal[k].set(sol);
    this.say += sol.length;
    if (this.say >= 2400) { this.port.postMessage({ seviye: Math.sqrt(this.top / this.say) }); this.top = 0; this.say = 0; }
    return true;
  }
}
registerProcessor('ney', NeyIslemci);
