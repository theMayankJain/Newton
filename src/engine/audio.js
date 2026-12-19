/**
 * Lightweight Web Audio API cartoon SFX synthesizer (zero external audio files required).
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicMuted = localStorage.getItem("newton_music_muted") === "true";
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopVoice();
      this.stopAmbience();
    }
    this._applyMusicVol();
    return this.muted;
  }

  toggleMusicMute() {
    this.musicMuted = !this.musicMuted;
    localStorage.setItem("newton_music_muted", String(this.musicMuted));
    this._applyMusicVol();
    return this.musicMuted;
  }

  _tone(freqStart, freqEnd, duration, type = "square", volume = 0.16, delay = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  thwack() {
    // Dodgeball rubbery smack
    this._tone(240, 85, 0.11, "triangle", 0.28);
    this._tone(520, 180, 0.06, "square", 0.12);
  }

  wallBounce() {
    this._tone(340, 220, 0.06, "sine", 0.14);
  }

  powerup() {
    this._tone(440, 660, 0.09, "square", 0.12, 0);
    this._tone(660, 880, 0.12, "square", 0.12, 0.08);
  }

  scoreGood() {
    this._tone(523, 523, 0.08, "triangle", 0.18, 0);
    this._tone(659, 784, 0.16, "triangle", 0.2, 0.08);
  }

  scoreBad() {
    this._tone(240, 140, 0.18, "sawtooth", 0.15, 0);
    this._tone(160, 90, 0.22, "sawtooth", 0.15, 0.14);
  }

  gavelRigged() {
    // Dramatic Royal Society "independent investigation" fanfare
    this._tone(293, 293, 0.12, "sawtooth", 0.16, 0);
    this._tone(370, 370, 0.12, "sawtooth", 0.16, 0.12);
    this._tone(440, 440, 0.12, "sawtooth", 0.18, 0.24);
    this._tone(587, 587, 0.35, "square", 0.2, 0.36);
  }

  speakBlip(pitch = 300) {
    this._tone(pitch, pitch * 1.15, 0.045, "square", 0.07);
  }

  victory(delay = 0) {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => this._tone(n, n, 0.14, "triangle", 0.18, delay + i * 0.11));
  }

  cameraShutter() {
    if (this.muted || !this.ctx) return;
    // Two-click mechanical shutter burst ("ka-chik!")
    [0, 0.055].forEach((offset, idx) => {
      this._noiseBurst(idx === 0 ? 0.032 : 0.045, "bandpass", idx === 0 ? 2200 : 3100, idx === 0 ? 1800 : 2400, 0.28, offset);
    });
  }

  _noiseBurst(dur, filterType, freqStart, freqEnd, gainVal, delay = 0) {
    if (this.muted || !this.ctx) return;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.3));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    const t0 = this.ctx.currentTime + delay;
    filter.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + dur);
    }
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(g).connect(this.ctx.destination);
    src.start(t0);
  }

  bloop() {
    this._tone(320, 680, 0.075, "sine", 0.08);
  }

  paperSnap() {
    this._noiseBurst(0.075, "bandpass", 2200, 950, 0.24);
  }

  paperScratch(strokes = 1) {
    if (this.muted || !this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    let startTime = this.ctx.currentTime;

    for (let s = 0; s < strokes; s++) {
      const duration = 0.08 + Math.random() * 0.06;
      const bufferSize = Math.floor(sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
      const data = buffer.getChannelData(0);

      let b0 = 0, b1 = 0, grainEnv = 0;
      for (let i = 0; i < bufferSize; i++) {
        const t = i / bufferSize;
        const strokeEnv = Math.sin(Math.PI * Math.pow(t, 0.75));
        if (Math.random() < 0.1) grainEnv = 0.45 + Math.random() * 0.55;
        grainEnv *= 0.965;

        const white = Math.random() * 2 - 1;
        b0 = 0.97 * b0 + white * 0.03;
        b1 = 0.90 * b1 + white * 0.10;
        const warmNoise = white * 0.45 + b1 * 1.4 + b0 * 1.2;
        data[i] = warmNoise * strokeEnv * grainEnv;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = 2.4;
      const isForward = (s + Math.floor(Math.random() * 2)) % 2 === 0;
      const lowFreq = 1850 + Math.random() * 350;
      const highFreq = 3100 + Math.random() * 500;
      filter.frequency.setValueAtTime(isForward ? lowFreq : highFreq, startTime);
      filter.frequency.exponentialRampToValueAtTime(isForward ? highFreq : lowFreq, startTime + duration);

      const body = this.ctx.createBiquadFilter();
      body.type = "peaking";
      body.frequency.value = 950;
      body.Q.value = 2.2;
      body.gain.value = 5;

      const highpass = this.ctx.createBiquadFilter();
      highpass.type = "highpass";
      highpass.frequency.value = 650;

      const lowpass = this.ctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.value = 5500;

      const gainNode = this.ctx.createGain();
      gainNode.gain.value = 0.45 + Math.random() * 0.2;

      noise.connect(filter);
      filter.connect(body);
      body.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(gainNode);
      gainNode.connect(this.ctx.destination);

      noise.start(startTime);
      startTime += duration * 0.82;
    }
  }

  stampThud() {
    this._tone(145, 42, 0.2, "triangle", 0.38);
    this._noiseBurst(0.075, "bandpass", 1050, 320, 0.3);
  }

  slipWhistle() {
    this._tone(420, 1320, 0.18, "sine", 0.14, 0);
    this._tone(1320, 260, 0.22, "sine", 0.14, 0.16);
  }

  puddingSplat() {
    this._noiseBurst(0.16, "bandpass", 1200, 260, 0.28);
    this._tone(190, 68, 0.14, "sine", 0.2);
  }

  bonk() {
    this._tone(410, 195, 0.09, "triangle", 0.26);
    this._tone(210, 300, 0.07, "sine", 0.14, 0.04);
  }

  twang() {
    this._tone(180, 440, 0.09, "triangle", 0.18);
    this._tone(440, 260, 0.11, "triangle", 0.14, 0.07);
  }

  crateCrack() {
    this._noiseBurst(0.09, "bandpass", 1500, 420, 0.26);
    this._tone(160, 58, 0.1, "triangle", 0.22);
  }

  prismChime() {
    this._tone(1320, 1320, 0.12, "sine", 0.11, 0);
    this._tone(1760, 1760, 0.14, "sine", 0.1, 0.035);
    this._tone(2340, 2340, 0.16, "sine", 0.08, 0.07);
  }

  jump() {
    this._tone(210, 590, 0.12, "sine", 0.18);
    this._tone(340, 490, 0.07, "triangle", 0.08, 0.06);
  }

  swingWhoosh() {
    this._noiseBurst(0.085, "bandpass", 420, 1550, 0.16);
  }

  punchHit(heavy = false) {
    this._tone(heavy ? 160 : 210, 48, heavy ? 0.16 : 0.12, "triangle", 0.34);
    this._noiseBurst(0.07, "bandpass", heavy ? 1400 : 1800, 380, 0.28);
  }

  tiptoePluck(step = 0) {
    const notes = [784, 988, 880, 1046];
    const f = notes[step % notes.length];
    this._tone(f, f * 0.94, 0.05, "triangle", 0.11);
  }

  playVoice(filename, opts = {}) {
    this.stopVoice();
    if (this.muted || !filename) {
      if (opts.onEnded) opts.onEnded();
      return null;
    }
    this._duckMusic(true);
    const audio = new Audio(`assets/voice/${filename}`);
    audio.volume = opts.volume ?? 0.95;
    this._activeVoice = audio;
    this._activeVoiceName = filename;
    const finish = () => {
      if (this._activeVoice === audio) {
        this._activeVoice = null;
        this._activeVoiceName = null;
        this._duckMusic(false);
      }
      if (opts.onEnded) opts.onEnded();
    };
    audio.addEventListener("ended", finish, { once: true });
    audio.addEventListener("error", finish, { once: true });
    audio.play().catch(finish);
    return audio;
  }

  stopVoice() {
    if (this._activeVoice) {
      try {
        this._activeVoice.pause();
        this._activeVoice.currentTime = 0;
      } catch {}
      this._activeVoice = null;
      this._activeVoiceName = null;
    }
    this._duckMusic(false);
  }

  playMusic(filename, volume = 0.22) {
    if (this._musicFile === filename && this._musicAudio) {
      this._musicBaseVol = volume;
      this._applyMusicVol();
      if (!this.muted && this._musicAudio.paused) {
        this._musicAudio.play().catch(() => {});
      }
      return;
    }
    this.stopMusic();
    if (!filename) return;
    const a = new Audio(`assets/music/${filename}`);
    a.loop = true;
    this._musicAudio = a;
    this._musicFile = filename;
    this._musicBaseVol = volume;
    this._applyMusicVol();
    if (!this.muted) a.play().catch(() => {});
  }

  stopMusic() {
    if (this._musicAudio) {
      try {
        this._musicAudio.pause();
        this._musicAudio.currentTime = 0;
      } catch {}
      this._musicAudio = null;
      this._musicFile = null;
    }
  }

  _duckMusic(ducked) {
    this._musicDucked = Boolean(ducked);
    this._applyMusicVol();
  }

  _applyMusicVol() {
    if (!this._musicAudio) return;
    if (this.muted || this.musicMuted) {
      this._musicAudio.volume = 0;
    } else {
      const base = this._musicBaseVol ?? 0.22;
      this._musicAudio.volume = this._musicDucked ? base * 0.35 : base;
    }
  }

  isVoicePlaying() {
    return Boolean(this._activeVoice && !this._activeVoice.paused && !this._activeVoice.ended);
  }

  getActiveVoiceName() {
    return this.isVoicePlaying() ? this._activeVoiceName : null;
  }

  getVoiceProgress() {
    const v = this._activeVoice;
    if (!v || !Number.isFinite(v.duration) || v.duration <= 0) return null;
    return { current: v.currentTime, duration: v.duration };
  }

  crickets() {
    if (this.muted) return;
    if (this._cricketsAudio) {
      try { this._cricketsAudio.pause(); this._cricketsAudio.currentTime = 0; } catch {}
    }
    const a = new Audio("assets/sfx/crickets.mp3");
    a.volume = 0.65;
    this._cricketsAudio = a;
    a.play().catch(() => {});
    setTimeout(() => {
      if (this._cricketsAudio === a) {
        try { a.pause(); a.currentTime = 0; } catch {}
      }
    }, 1850);
  }

  playAmbience(filename, volume = 0.35) {
    if (this._ambienceFile === filename && this._ambienceAudio) {
      this._ambienceBaseVol = volume;
      if (!this.muted && this._ambienceAudio.paused) {
        this._ambienceAudio.play().catch(() => {});
      }
      return;
    }
    this.stopAmbience();
    if (!filename || this.muted) return;
    const a = new Audio(`assets/sfx/${filename}`);
    a.loop = true;
    a.volume = volume;
    this._ambienceAudio = a;
    a.play().catch(() => {});
  }

  stopAmbience() {
    if (this._ambienceAudio) {
      try {
        this._ambienceAudio.pause();
        this._ambienceAudio.currentTime = 0;
      } catch {}
      this._ambienceAudio = null;
      this._ambienceFile = null;
    }
  }

  waterPour() {
    if (this.muted || !this.ctx) return;
    // Soft trickling water pour using swept bandpass noise + tiny glugs
    this._noiseBurst(0.65, "bandpass", 950, 1850, 0.14, 0);
    this._tone(420, 680, 0.08, "sine", 0.06, 0.08);
    this._tone(480, 740, 0.08, "sine", 0.06, 0.24);
    this._tone(520, 820, 0.07, "sine", 0.05, 0.42);
  }
}

export const sfx = new SoundEngine();
