// Synthesised sound: engine hum, drift squeal, shard chime, the forge clang,
// countdown beeps and a little victory fanfare. No audio files, no network.
// Browsers require a user gesture before audio; everything here is lazy and
// fails silently in headless / screenshot mode.

export class GameAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.driftOsc = null;
    this.driftGain = null;
  }

  ensure() {
    if (this.ctx || typeof window === 'undefined' || !window.AudioContext) return;
    try {
      this.ctx = new window.AudioContext();
      const ctx = this.ctx;
      this.master = ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(ctx.destination);
      // Engine: two detuned saws through a lowpass, pitch follows speed.
      this.engineOsc = ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 70;
      this.engineOsc2 = ctx.createOscillator();
      this.engineOsc2.type = 'square';
      this.engineOsc2.frequency.value = 35;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      this.engineGain = ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(filter);
      this.engineOsc2.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(this.master);
      this.engineOsc.start();
      this.engineOsc2.start();
      // Drift squeal.
      this.driftOsc = ctx.createOscillator();
      this.driftOsc.type = 'sine';
      this.driftOsc.frequency.value = 880;
      this.driftGain = ctx.createGain();
      this.driftGain.gain.value = 0;
      this.driftOsc.connect(this.driftGain);
      this.driftGain.connect(this.master);
      this.driftOsc.start();
    } catch (err) {
      this.ctx = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  engine(speedRatio, drifting, racing) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const freq = 62 + speedRatio * 190;
    this.engineOsc.frequency.setTargetAtTime(freq, t, 0.06);
    this.engineOsc2.frequency.setTargetAtTime(freq / 2, t, 0.06);
    this.engineGain.gain.setTargetAtTime(racing ? 0.055 + speedRatio * 0.05 : 0, t, 0.1);
    this.driftGain.gain.setTargetAtTime(drifting && racing ? 0.018 : 0, t, 0.05);
    if (drifting) {
      this.driftOsc.frequency.setTargetAtTime(760 + speedRatio * 420, t, 0.05);
    }
  }

  tone(freq, seconds, type, gain, when, slideTo) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    g.gain.setValueAtTime(gain || 0.16, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(g);
    g.connect(this.master);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  noise(seconds, gain, freq) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq || 900;
    const g = ctx.createGain();
    g.gain.value = gain || 0.12;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start();
  }

  shard() {
    this.tone(1318, 0.16, 'sine', 0.14);
    this.tone(1760, 0.22, 'sine', 0.12, 0.06);
    this.tone(2637, 0.3, 'triangle', 0.08, 0.12);
  }

  forge() {
    // The anvil clang: inharmonic partials + a hammer thud.
    this.tone(523, 0.7, 'triangle', 0.22);
    this.tone(1244, 0.55, 'sine', 0.14);
    this.tone(2093, 0.4, 'sine', 0.1);
    this.tone(156, 0.35, 'sine', 0.26, 0, 72);
    this.noise(0.18, 0.1, 2400);
    this.tone(784, 0.5, 'triangle', 0.12, 0.14);
    this.tone(1046, 0.6, 'triangle', 0.12, 0.28);
  }

  boost(tier) {
    this.noise(0.4, 0.12, tier >= 2 ? 1400 : 900);
    this.tone(320, 0.4, 'sawtooth', 0.05, 0, 920);
  }

  bump() {
    this.tone(110, 0.14, 'sine', 0.2, 0, 60);
    this.noise(0.08, 0.08, 500);
  }

  countBeep(final) {
    this.tone(final ? 1046 : 523, final ? 0.55 : 0.2, 'square', 0.09);
  }

  lap() {
    this.tone(880, 0.14, 'triangle', 0.12);
    this.tone(1174, 0.2, 'triangle', 0.12, 0.1);
  }

  fanfare() {
    const notes = [523, 659, 784, 1046, 784, 1046];
    notes.forEach((n, i) => this.tone(n, 0.42, 'triangle', 0.15, i * 0.16));
    this.noise(0.8, 0.05, 3000);
  }
}
