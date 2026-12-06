/**
 * Procedural Layered Motorsport WebAudio Engine
 * Continuous RPM synth, turbo blow-off/boost, drift tire squeal, rain ambience,
 * gear-shift pops & crash crunch with clean teardown and autoplay compliance.
 */
export class RacingAudioEngine {
  constructor(portalSound = null, { vehicleClass = 'hypercar' } = {}) {
    this.portalSound = portalSound;
    this.vehicleClass = vehicleClass;
    this.ctx = null;
    this.started = false;
    this.stopped = false;

    this.vols = {
      master: Number(localStorage.getItem('va_audio_master') ?? 0.55),
      sfx: Number(localStorage.getItem('va_audio_sfx') ?? 0.75),
      ambient: Number(localStorage.getItem('va_audio_ambient') ?? 0.45)
    };
    this.muted = portalSound?.isMuted?.() ?? false;

    this.nodes = {};
  }

  _ensureContext() {
    if (this.stopped) return false;
    if (this.portalSound?.init) {
      this.portalSound.init();
      this.ctx = this.portalSound.ctx;
    }
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  start() {
    if (this.started || this.stopped) return;
    if (!this._ensureContext()) return;
    const ctx = this.ctx;
    try {
      const master = ctx.createGain();
      const sfxGain = ctx.createGain();
      const ambGain = ctx.createGain();
      master.gain.value = this.muted ? 0 : this.vols.master;
      sfxGain.gain.value = this.vols.sfx * 0.28;
      ambGain.gain.value = this.vols.ambient * 0.16;
      sfxGain.connect(master);
      ambGain.connect(master);
      master.connect(ctx.destination);

      // Dual-oscillator sports engine through dynamic lowpass
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const engFilter = ctx.createBiquadFilter();
      const engGain = ctx.createGain();

      osc1.type = this.vehicleClass === 'hyperloop' ? 'sine' : 'sawtooth';
      osc2.type = 'triangle';
      const baseHz = this.vehicleClass === 'moto' ? 92 : (this.vehicleClass === 'truck' ? 42 : 68);
      osc1.frequency.value = baseHz;
      osc2.frequency.value = baseHz * 2;
      engFilter.type = 'lowpass';
      engFilter.frequency.value = 380;
      engFilter.Q.value = 2.4;
      engGain.gain.value = 0.28;

      osc1.connect(engFilter);
      osc2.connect(engFilter);
      engFilter.connect(engGain);
      engGain.connect(sfxGain);

      // Shared white-noise buffer for tire screech & rain/wind
      const bufSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const out = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) out[i] = Math.random() * 2 - 1;

      const tireSrc = ctx.createBufferSource();
      tireSrc.buffer = noiseBuf;
      tireSrc.loop = true;
      const tireFilter = ctx.createBiquadFilter();
      tireFilter.type = 'bandpass';
      tireFilter.frequency.value = 1450;
      tireFilter.Q.value = 4.2;
      const tireGain = ctx.createGain();
      tireGain.gain.value = 0;
      tireSrc.connect(tireFilter);
      tireFilter.connect(tireGain);
      tireGain.connect(sfxGain);

      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuf;
      rainSrc.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'lowpass';
      rainFilter.frequency.value = 1100;
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0.04;
      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(ambGain);

      osc1.start();
      osc2.start();
      tireSrc.start();
      rainSrc.start();

      this.nodes = { master, sfxGain, ambGain, osc1, osc2, engFilter, engGain, tireSrc, tireGain, rainSrc, rainFilter, rainGain, baseHz };
      this.started = true;
    } catch (_) {
      this.started = false;
    }
  }

  update({ speedRatio = 0, rpmRatio = 0.2, braking = false, drifting = false, boosting = false, rain = false } = {}) {
    this.muted = this.portalSound?.isMuted?.() ?? this.muted;
    if (!this.started || !this.ctx || !this.nodes.master) return;
    const now = this.ctx.currentTime;
    this.nodes.master.gain.setTargetAtTime(this.muted ? 0 : this.vols.master, now, 0.04);

    const f1 = this.nodes.baseHz * (0.8 + rpmRatio * 2.75 + (boosting ? 0.55 : 0));
    this.nodes.osc1.frequency.setTargetAtTime(f1, now, 0.035);
    this.nodes.osc2.frequency.setTargetAtTime(f1 * 1.98, now, 0.035);
    this.nodes.engFilter.frequency.setTargetAtTime(320 + rpmRatio * 1800 + (boosting ? 900 : 0), now, 0.04);
    this.nodes.engGain.gain.setTargetAtTime(0.18 + speedRatio * 0.22 + (boosting ? 0.14 : 0), now, 0.04);

    const screech = (drifting && speedRatio > 0.25) ? Math.min(0.45, 0.25 + speedRatio * 0.2) : (braking && speedRatio > 0.55 ? 0.14 : 0);
    this.nodes.tireGain.gain.setTargetAtTime(screech, now, 0.03);
    this.nodes.rainGain.gain.setTargetAtTime(rain ? 0.55 : (0.08 + speedRatio * 0.22), now, 0.08);
    this.nodes.rainFilter.frequency.setTargetAtTime(rain ? 2100 : 520 + speedRatio * 800, now, 0.08);
  }

  playTone(freqStart = 520, freqEnd = 780, dur = 0.08, type = 'triangle', vol = 0.22) {
    if (this.muted || !this._ensureContext() || !this.ctx) return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
      g.gain.setValueAtTime(vol * this.vols.master * this.vols.sfx, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    } catch (_) {}
  }

  playShift() { this.playTone(260, 140, 0.07, 'sawtooth', 0.18); }
  playCheckpoint() { this.playTone(620, 980, 0.14, 'triangle', 0.24); }
  playPickup() { this.playTone(760, 1320, 0.11, 'sine', 0.22); }
  playCrash() { this.playTone(150, 38, 0.22, 'sawtooth', 0.36); }
  playVictory() {
    this.playTone(523, 659, 0.14, 'triangle', 0.26);
    setTimeout(() => this.playTone(784, 1046, 0.24, 'triangle', 0.28), 110);
  }

  setVolumes({ master, sfx, ambient } = {}) {
    if (master != null) { this.vols.master = master; localStorage.setItem('va_audio_master', String(master)); }
    if (sfx != null) { this.vols.sfx = sfx; localStorage.setItem('va_audio_sfx', String(sfx)); }
    if (ambient != null) { this.vols.ambient = ambient; localStorage.setItem('va_audio_ambient', String(ambient)); }
    if (this.nodes.sfxGain) this.nodes.sfxGain.gain.value = this.vols.sfx * 0.28;
    if (this.nodes.ambGain) this.nodes.ambGain.gain.value = this.vols.ambient * 0.16;
  }

  toggleMute() {
    this.muted = this.portalSound?.toggleMute ? this.portalSound.toggleMute() : !this.muted;
    return this.muted;
  }

  stop() {
    this.stopped = true;
    this.started = false;
    for (const k of ['osc1', 'osc2', 'tireSrc', 'rainSrc']) {
      try { this.nodes[k]?.stop(); this.nodes[k]?.disconnect(); } catch (_) {}
    }
    try { this.nodes.master?.disconnect(); } catch (_) {}
    this.nodes = {};
  }
}
