/* Procedural Web Audio Synthesizer for tactile foil tearing, stamps, alarms, and chimes */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playClick() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.045);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playStamp() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Heavy rubber stamp thud
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.09);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playFoilTick(progress = 0.5) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.042;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 1.8);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200 + progress * 2600, now);
    filter.Q.value = 3.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08 + progress * 0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
  }

  playFoilRip(tier = 'TETH') {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const isHigh = tier === 'WAW' || tier === 'ALEPH';
    const dur = isHigh ? 0.44 : 0.34;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      const crinkle = Math.sin(t * 280) * 0.35 + 0.65;
      data[i] = (Math.random() * 2 - 1) * crinkle * Math.pow(1 - t * 0.52, 1.25);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(6200, now + dur);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(isHigh ? 0.28 : 0.22, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);

    // Subtle sealed-pouch air pop / sub impact at tear completion
    const pop = ctx.createOscillator();
    const popGain = ctx.createGain();
    pop.type = 'sine';
    pop.frequency.setValueAtTime(isHigh ? 145 : 190, now + 0.08);
    pop.frequency.exponentialRampToValueAtTime(isHigh ? 38 : 62, now + 0.24);
    popGain.gain.setValueAtTime(0.001, now + 0.08);
    popGain.gain.linearRampToValueAtTime(isHigh ? 0.22 : 0.12, now + 0.1);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    pop.connect(popGain).connect(ctx.destination);
    pop.start(now + 0.08);
    pop.stop(now + 0.3);
  }

  playCardWhoosh() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.22;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      const env = Math.sin(t * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(1650, now + dur * 0.65);
    filter.frequency.exponentialRampToValueAtTime(780, now + dur);
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
  }

  playReveal(tier = 'TETH') {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chords = {
      ZAYIN: [392, 493.88, 587.33],
      SUPPLY: [349.23, 440, 523.25],
      TETH: [392, 493.88, 587.33, 783.99],
      HE: [329.63, 440, 554.37, 659.25, 880],
      WAW: [220, 329.63, 440, 554.37, 659.25, 880, 1108.73],
      ALEPH: [146.83, 293.66, 440, 554.37, 659.25, 880, 1174.66, 1479.98],
    };
    const notes = chords[tier] || chords.TETH;
    const isHigh = tier === 'WAW' || tier === 'ALEPH';
    const spacing = tier === 'ALEPH' ? 0.052 : 0.06;

    // Resonant low swell for WAW / ALEPH
    if (isHigh) {
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(tier === 'ALEPH' ? 73.42 : 110, now);
      sub.frequency.exponentialRampToValueAtTime(tier === 'ALEPH' ? 65.41 : 98, now + 0.85);
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(tier === 'ALEPH' ? 0.18 : 0.13, now + 0.05);
      subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.95);
      sub.connect(subGain).connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 1.0);
    }

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      const start = now + i * spacing;
      osc.frequency.setValueAtTime(freq, start);
      const peak = isHigh ? 0.095 : 0.085;
      const tail = isHigh ? 0.9 : 0.65;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.022);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + tail);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + tail + 0.05);
    });
  }

  playAlarm() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const start = now + i * 0.28;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, start);
      osc.frequency.linearRampToValueAtTime(360, start + 0.22);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.08, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.25);
    }
  }

  playUnlock() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const s = now + idx * 0.05;
      osc.frequency.setValueAtTime(freq, s);
      gain.gain.setValueAtTime(0.07, s);
      gain.gain.exponentialRampToValueAtTime(0.001, s + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(s);
      osc.stop(s + 0.24);
    });
  }

  playMnesticPulse() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Crystalline teal-gold mnestic sonar sweep
    [330, 495, 660, 990].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      const s = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, s);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.06, s + 0.36);
      gain.gain.setValueAtTime(0.001, s);
      gain.gain.linearRampToValueAtTime(0.075, s + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, s + 0.44);
      osc.connect(gain).connect(ctx.destination);
      osc.start(s);
      osc.stop(s + 0.48);
    });
  }

  playMemeticGlitch() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.setValueAtTime(118, now + 0.03);
    osc.frequency.setValueAtTime(245, now + 0.06);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 920;
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }
}

export const sound = new SoundEngine();
