// Emberwood — sound: tiny WebAudio synth blips, no audio files.
// Everything is generated, so the game ships with zero network requests.
export function createAudio() {
  const audio = {
    ctx: null, enabled: true, muted: false,
    ensure() {
      if (!this.ctx) {
        try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* no audio */ }
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    blip(freq, dur, type = 'sine', vol = 0.12) {
      if (this.muted) return;
      const ctx = this.ensure(); if (!ctx) return;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      o.connect(g).connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + dur);
    },
    chop() { this.blip(180, 0.09, 'triangle', 0.16); this.blip(90, 0.07, 'square', 0.06); },
    pickup() { this.blip(520, 0.08, 'sine', 0.1); setTimeout(() => this.blip(780, 0.1, 'sine', 0.1), 70); },
    build() { this.blip(240, 0.12, 'triangle', 0.14); setTimeout(() => this.blip(360, 0.14, 'triangle', 0.14), 110); },
    cook() { this.blip(440, 0.1, 'sine', 0.1); setTimeout(() => this.blip(587, 0.12, 'sine', 0.1), 120); },
    hurt() { this.blip(140, 0.18, 'sawtooth', 0.12); },
    howl() {
      if (this.muted) return;
      const ctx = this.ensure(); if (!ctx) return;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(620, ctx.currentTime);
      o.frequency.linearRampToValueAtTime(880, ctx.currentTime + 0.5);
      o.frequency.linearRampToValueAtTime(520, ctx.currentTime + 1.1);
      g.gain.setValueAtTime(0.05, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
      o.connect(g).connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 1.2);
    },
    dawn() { this.blip(523, 0.15, 'sine', 0.09); setTimeout(() => this.blip(659, 0.2, 'sine', 0.09), 140); },
    gameover() { this.blip(392, 0.3, 'triangle', 0.12); setTimeout(() => this.blip(262, 0.5, 'triangle', 0.12), 280); },
  };
  return audio;
}
