export class StormAudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.initialized = false;
    this.masterGain = null;
    this.rainFilter = null;
    this.rainGain = null;
    this.windFilter = null;
    this.windGain = null;
    this.surfGain = null;
    this.noiseBuffer = null;
    this.pinkBuffer = null;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.72;
    this.masterGain.connect(this.ctx.destination);

    // Pre-generate 4s white & pink noise buffers
    const sampleRate = this.ctx.sampleRate;
    const len = sampleRate * 4;
    this.noiseBuffer = this.ctx.createBuffer(1, len, sampleRate);
    this.pinkBuffer = this.ctx.createBuffer(1, len, sampleRate);
    const wData = this.noiseBuffer.getChannelData(0);
    const pData = this.pinkBuffer.getChannelData(0);

    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      wData[i] = white;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      pData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }

    // 1. Continuous Rain Bed
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = this.pinkBuffer;
    rainSrc.loop = true;

    const rainHP = this.ctx.createBiquadFilter();
    rainHP.type = 'highpass';
    rainHP.frequency.value = 320;

    this.rainFilter = this.ctx.createBiquadFilter();
    this.rainFilter.type = 'lowpass';
    this.rainFilter.frequency.value = 3400;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.24;

    rainSrc.connect(rainHP);
    rainHP.connect(this.rainFilter);
    this.rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    rainSrc.start();

    // 2. Howling Coastal Wind (Bandpass Resonator)
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = this.pinkBuffer;
    windSrc.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 380;
    this.windFilter.Q.value = 4.2;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.18;

    windSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    windSrc.start();

    // 3. Atlantic Ocean Surf Sub-Rumble
    const surfSrc = this.ctx.createBufferSource();
    surfSrc.buffer = this.pinkBuffer;
    surfSrc.loop = true;

    const surfLP = this.ctx.createBiquadFilter();
    surfLP.type = 'lowpass';
    surfLP.frequency.value = 165;

    this.surfGain = this.ctx.createGain();
    this.surfGain.gain.value = 0.16;

    surfSrc.connect(surfLP);
    surfLP.connect(this.surfGain);
    this.surfGain.connect(this.masterGain);
    surfSrc.start();

    this.initialized = true;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.08);
    }
    return this.muted;
  }

  // shelterFactor: 0 = exposed on dune, 1 = cozy inside the blue Impala!
  // oceanProximity: 0 = top turnout, 1 = bottom campsite hollow
  updateAtmosphere(time, windStrength, shelterFactor, oceanProximity) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Rain shifts to warm muffled cabin patter when sheltered inside the station wagon
    const targetRainCutoff = 3800 * (1 - shelterFactor * 0.85) + 420 * shelterFactor;
    this.rainFilter.frequency.setTargetAtTime(targetRainCutoff, now, 0.25);
    this.rainGain.gain.setTargetAtTime(0.22 + windStrength * 0.14 - shelterFactor * 0.05, now, 0.2);

    // Wind pitch howls higher during gusts
    const howlFreq = 260 + windStrength * 440 + Math.sin(time * 1.4) * 55;
    this.windFilter.frequency.setTargetAtTime(howlFreq, now, 0.15);
    this.windGain.gain.setTargetAtTime((0.12 + windStrength * 0.36) * (1 - shelterFactor * 0.65), now, 0.18);

    // Rhythmic Atlantic surf swells
    const waveSwell = 0.55 + 0.45 * Math.sin(time * 0.68);
    this.surfGain.gain.setTargetAtTime((0.10 + oceanProximity * 0.18) * waveSwell * (1 - shelterFactor * 0.55), now, 0.25);
  }

  playThunder(intensity = 0.8, pan = 0, delaySec = 0.5) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const start = this.ctx.currentTime + delaySec;

    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;
    src.loop = true;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520 + intensity * 460, start);
    lp.frequency.exponentialRampToValueAtTime(75, start + 3.8);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(0.55 * intensity, start + 0.06);
    env.gain.exponentialRampToValueAtTime(0.28 * intensity, start + 0.45);
    env.gain.linearRampToValueAtTime(0.36 * intensity, start + 0.85); // Secondary rolling boom!
    env.gain.exponentialRampToValueAtTime(0.001, start + 4.4);

    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = pan;
      src.connect(lp);
      lp.connect(env);
      env.connect(panner);
      panner.connect(this.masterGain);
    } else {
      src.connect(lp);
      lp.connect(env);
      env.connect(this.masterGain);
    }

    src.start(start);
    src.stop(start + 4.5);
  }

  playFootstep(firmness = 0.8) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 520 + firmness * 520 + Math.random() * 180;
    bp.Q.value = 1.6;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.095, now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    src.connect(bp);
    bp.connect(env);
    env.connect(this.masterGain);
    src.start(now, Math.random() * 2.0, 0.16);
  }

  playCarLatch(isClose = true) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    // Solid vintage heavy steel station wagon door/tailgate thump
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isClose ? 125 : 175, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.32, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playWarmChord(isFinale = false) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    // Gentle warm nostalgic Fmaj9 / Cmaj9 memory chord
    const freqs = isFinale ? [174.61, 220.0, 261.63, 329.63, 392.0] : [220.0, 277.18, 329.63, 440.0];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;

      const env = this.ctx.createGain();
      const t0 = now + idx * 0.09;
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(isFinale ? 0.065 : 0.045, t0 + 0.35);
      env.gain.exponentialRampToValueAtTime(0.0008, t0 + (isFinale ? 5.2 : 2.6));

      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + (isFinale ? 5.4 : 2.8));
    });
  }
}
