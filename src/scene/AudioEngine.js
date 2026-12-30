/**
 * Synthesized Realistic Billiards Sound Engine (Web Audio API)
 * Zero external asset latency; unlocks cleanly on first mobile touch.
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.noiseBuffer = null;
    this.lastBallSoundTime = 0;
    this.lastCushionSoundTime = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this._createNoiseBuffer();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _createNoiseBuffer() {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 0.25;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  play(event) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const intensity = Math.max(0.05, Math.min(1, event.intensity || 0.5));

    switch (event.type) {
      case 'ball':
        // Prevent audio overload during 15-ball break cluster
        if (now - this.lastBallSoundTime < 0.014) return;
        this.lastBallSoundTime = now;
        this._playBallClick(now, intensity);
        break;
      case 'cue':
        this._playCueStrike(now, intensity);
        break;
      case 'miscue':
        this._playMiscue(now, intensity);
        break;
      case 'cushion':
        if (now - this.lastCushionSoundTime < 0.025) return;
        this.lastCushionSoundTime = now;
        this._playCushionThud(now, intensity);
        break;
      case 'pocket':
        this._playPocketDrop(now, intensity);
        break;
    }
  }

  _playBallClick(now, intensity) {
    const ctx = this.ctx;
    // Phenolic resin balls produce a razor-sharp ~3.6kHz + ~5.8kHz impulse click
    const gain = ctx.createGain();
    const vol = 0.14 + intensity * 0.58;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
    gain.connect(ctx.destination);

    // Primary resonant mode
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    const baseFreq = 3150 + Math.random() * 350 + intensity * 450;
    osc1.frequency.setValueAtTime(baseFreq, now);
    osc1.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, now + 0.025);
    osc1.connect(gain);
    osc1.start(now);
    osc1.stop(now + 0.034);

    // Sharp transient noise burst (bandpassed high)
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(4800, now);
      bp.Q.setValueAtTime(2.5, now);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(vol * 0.85, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);

      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.018);
    }
  }

  _playCueStrike(now, intensity) {
    const ctx = this.ctx;
    // Warm maple shaft + leather tip pop
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const vol = 0.18 + intensity * 0.45;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340 + intensity * 180, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.055);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);

    // Crisp leather tip transient
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600 + intensity * 900, now);
      bp.Q.setValueAtTime(1.8, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(vol * 0.6, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.03);
    }
  }

  _playMiscue(now, intensity) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.07);
    gain.gain.setValueAtTime(0.25 * intensity + 0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  _playCushionThud(now, intensity) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const vol = 0.12 + intensity * 0.36;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135 + intensity * 55, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.085);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  _playPocketDrop(now, intensity) {
    const ctx = this.ctx;
    // Two soft sequential thuds as ball drops into leather basket
    [0, 0.085].forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const vol = (idx === 0 ? 0.22 : 0.14) * (0.5 + intensity * 0.5);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(idx === 0 ? 220 : 150, t);
      osc.frequency.exponentialRampToValueAtTime(62, t + 0.07);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.085);
    });
  }
}
