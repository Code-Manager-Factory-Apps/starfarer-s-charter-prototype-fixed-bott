/** Web Audio synthesizer for engine hum and combat/UI effects. */
export const AudioSys = {
  ctx: null,
  muted: false,
  humGain: null,
  humOsc: null,

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
    if (!AC) return;
    this.ctx = new AC();
    try {
      this.humOsc = this.ctx.createOscillator();
      this.humGain = this.ctx.createGain();
      this.humOsc.type = 'triangle';
      this.humOsc.frequency.value = 56;
      this.humGain.gain.value = 0;
      this.humOsc.connect(this.humGain);
      this.humGain.connect(this.ctx.destination);
      this.humOsc.start();
    } catch (_) {}
  },

  setEngine(thrustRatio) {
    if (!this.ctx || !this.humGain || !this.humOsc) return;
    const now = this.ctx.currentTime;
    const target = this.muted ? 0 : Math.min(0.045, thrustRatio * 0.045);
    this.humGain.gain.setTargetAtTime(target, now, 0.08);
    this.humOsc.frequency.setTargetAtTime(52 + thrustRatio * 42, now, 0.08);
  },

  playLaser() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(680, now);
    o.frequency.exponentialRampToValueAtTime(190, now + 0.11);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    o.connect(g);
    g.connect(this.ctx.destination);
    o.start(now);
    o.stop(now + 0.12);
  },

  playHit() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(160, now);
    o.frequency.exponentialRampToValueAtTime(55, now + 0.14);
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    o.connect(g);
    g.connect(this.ctx.destination);
    o.start(now);
    o.stop(now + 0.15);
  },

  playChime() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, now + idx * 0.06);
      g.gain.setValueAtTime(0.055, now + idx * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.22);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(now + idx * 0.06);
      o.stop(now + idx * 0.06 + 0.24);
    });
  }
};
