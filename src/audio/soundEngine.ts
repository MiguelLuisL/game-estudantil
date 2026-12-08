class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.7;
  private droneGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneLfo: OscillatorNode | null = null;
  private windSrc: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicActive = false;
  private musicIsNightmare = false;
  private musicIsChased = false;
  private musicIsIllusion = false;
  private musicStepIdx = 0;
  private lastHeartbeatAt = 0;
  private lastLilyBreathAt = 0;
  private lastFootstepAt = 0;
  private lastStalkerStepAt = 0;

  private tetrisMusicActive = false;
  private tetrisMusicPaused = false;
  private tetrisMusicLevel = 1;
  private tetrisMusicStep = 0;
  private tetrisMusicTimer: number | null = null;

  private unlockAttached = false;
  private silentPrimed = false;

  private primeSilentBuffer(ctx: AudioContext) {
    if (this.silentPrimed) return;
    try {
      const buf = ctx.createBuffer(1, 1, ctx.sampleRate || 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
      this.silentPrimed = true;
    } catch {
      // Ignore if context is not yet ready
    }
  }

  private attachMobileUnlock() {
    if (this.unlockAttached || typeof window === 'undefined') return;
    this.unlockAttached = true;
    const unlock = () => {
      if (!this.ctx && !this.muted) {
        try {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (AudioCtx) this.ctx = new AudioCtx();
        } catch {}
      }
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx
            .resume()
            .then(() => {
              if (this.ctx && this.ctx.state === 'running') {
                this.primeSilentBuffer(this.ctx);
              }
            })
            .catch(() => {});
        } else if (this.ctx.state === 'running') {
          this.primeSilentBuffer(this.ctx);
        }
      }
    };
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('touchend', unlock, { passive: true });
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('click', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) {
          if (this.ctx.state === 'running') {
            this.ctx.suspend().catch(() => {});
          }
        } else if (!this.muted && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      });
    }
    window.addEventListener('pagehide', () => {
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    });
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    this.attachMobileUnlock();
    if (!this.ctx) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          if (this.ctx && this.ctx.state === 'running') {
            this.primeSilentBuffer(this.ctx);
          }
        })
        .catch(() => {});
    } else if (this.ctx.state === 'running') {
      this.primeSilentBuffer(this.ctx);
    }
    return this.ctx;
  }

  public setSettings(muted: boolean, volume: number) {
    this.muted = muted;
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.droneGain && this.ctx) {
      this.droneGain.gain.setTargetAtTime(
        this.muted ? 0 : (this.musicIsNightmare ? 0.058 : 0.042) * this.volume,
        this.ctx.currentTime,
        0.18
      );
    }
    if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(
        this.muted ? 0 : (this.musicIsNightmare ? 0.036 : 0.022) * this.volume,
        this.ctx.currentTime,
        0.2
      );
    }
    if (this.muted) {
      this.stopAmbientDrone();
      this.stopSlenderTerror();
      this.stopKartAudio();
      this.stopTetrisMusic();
    }
  }

  public updateMusicState(isChased: boolean, isIllusion: boolean) {
    this.musicIsChased = isChased;
    this.musicIsIllusion = isIllusion;
  }

  private scheduleHauntedMusicNote() {
    if (!this.musicActive) return;

    const ctx = this.ensureContext();
    if (ctx && !this.muted && ctx.state === 'running') {
      // Unsettling D harmonic minor + tritone motif (haunted abandoned school music box & cello)
      const motif = [293.66, 349.23, 415.3, 440.0, 277.18, 329.63, 466.16, 220.0];
      const baseNote = motif[this.musicStepIdx % motif.length];
      this.musicStepIdx += 1;

      const detune = this.musicIsIllusion ? 0.94 + Math.random() * 0.12 : this.musicIsNightmare ? 0.975 : 1.0;
      const freq = baseNote * detune;
      const now = ctx.currentTime;

      // Ghostly piano / celesta primary chime
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const gain = ctx.createGain();
      const lpf = ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 0.992, now + 2.4);

      harm.type = 'sine';
      harm.frequency.setValueAtTime(freq * 2.004, now);

      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(this.musicIsIllusion ? 1450 : 1050, now);

      const noteVol = (this.musicIsChased ? 0.068 : this.musicIsIllusion ? 0.075 : 0.048) * this.volume;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.001, noteVol), now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 2.6);

      osc.connect(lpf);
      harm.connect(lpf);
      lpf.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      harm.start(now);
      osc.stop(now + 2.65);
      harm.stop(now + 2.65);

      // Every 2nd step or during chase/illusion, strike a low ominous octave toll
      if (this.musicStepIdx % 2 === 0 || this.musicIsChased || this.musicIsIllusion) {
        const bass = ctx.createOscillator();
        const bGain = ctx.createGain();
        bass.type = 'sine';
        const bFreq = (this.musicStepIdx % 4 === 0 ? 73.42 : 69.3) * (this.musicIsIllusion ? 0.96 : 1);
        bass.frequency.setValueAtTime(bFreq, now);
        bGain.gain.setValueAtTime(0.0001, now);
        bGain.gain.linearRampToValueAtTime(
          Math.max(0.001, (this.musicIsChased ? 0.085 : 0.055) * this.volume),
          now + 0.14
        );
        bGain.gain.exponentialRampToValueAtTime(0.0005, now + 2.8);
        bass.connect(bGain);
        bGain.connect(ctx.destination);
        bass.start(now);
        bass.stop(now + 2.85);
      }
    }

    const delayMs = this.musicIsChased
      ? 1150 + Math.random() * 550
      : this.musicIsIllusion
        ? 1350 + Math.random() * 650
        : this.musicIsNightmare
          ? 2000 + Math.random() * 1100
          : 2500 + Math.random() * 1300;
    this.musicTimer = window.setTimeout(() => this.scheduleHauntedMusicNote(), delayMs);
  }

  public startAmbientDrone(isNightmare: boolean) {
    this.musicIsNightmare = isNightmare;
    this.musicActive = true;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.droneOsc1) {
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = isNightmare ? 155 : 190;

      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.value = isNightmare ? 46.25 : 55;

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = isNightmare ? 49.0 : 58.27;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = isNightmare ? 0.24 : 0.14;
      lfoGain.gain.value = 55;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      // Eerie cold hallway wind bed
      const bufSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.025 * white) / 1.025;
        lastOut = data[i];
      }
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = isNightmare ? 480 : 390;
      windFilter.Q.value = 1.4;

      const windGain = ctx.createGain();
      windGain.gain.value = 0.0001;
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ctx.destination);

      osc1.start();
      osc2.start();
      lfo.start();
      windSrc.start();

      gain.gain.exponentialRampToValueAtTime(
        Math.max(0.001, (isNightmare ? 0.058 : 0.042) * this.volume),
        ctx.currentTime + 1.4
      );
      windGain.gain.exponentialRampToValueAtTime(
        Math.max(0.001, (isNightmare ? 0.036 : 0.022) * this.volume),
        ctx.currentTime + 1.8
      );

      this.droneGain = gain;
      this.droneOsc1 = osc1;
      this.droneOsc2 = osc2;
      this.droneLfo = lfo;
      this.windSrc = windSrc;
      this.windGain = windGain;
    }

    if (this.musicTimer === null) {
      this.musicTimer = window.setTimeout(() => this.scheduleHauntedMusicNote(), 800);
    }
  }

  public stopAmbientDrone() {
    this.musicActive = false;
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
    [this.droneOsc1, this.droneOsc2, this.droneLfo, this.windSrc].forEach((node) => {
      if (node) {
        try {
          node.stop();
          node.disconnect();
        } catch {}
      }
    });
    this.droneOsc1 = null;
    this.droneOsc2 = null;
    this.droneLfo = null;
    this.windSrc = null;

    if (this.droneGain) {
      try {
        this.droneGain.disconnect();
      } catch {}
      this.droneGain = null;
    }
    if (this.windGain) {
      try {
        this.windGain.disconnect();
      } catch {}
      this.windGain = null;
    }
  }

  public playIllusionPhantomCue() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Unsettling spectral violet hallucination sweep
    [196, 207.65, 311.13, 622.25].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f * 1.08, now + idx * 0.04);
      osc.frequency.exponentialRampToValueAtTime(f * 0.82, now + 0.95);
      gain.gain.setValueAtTime(0.001, now + idx * 0.04);
      gain.gain.linearRampToValueAtTime(0.065 * this.volume, now + idx * 0.04 + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 1.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.04);
      osc.stop(now + 1.15);
    });
  }

  public playUiClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + 0.06);
    gain.gain.setValueAtTime(0.08 * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.075);
  }

  /**
   * Heavy sudden dull thud of an overturned desk or heavy textbook falling in an empty corridor
   */
  public playObjectDrop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    
    // Low sub thud
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.28);
    gain.gain.setValueAtTime(0.18 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.35);

    // Resonant wooden cabinet rattle
    const rattleOsc = ctx.createOscillator();
    const rattleGain = ctx.createGain();
    rattleOsc.type = 'sawtooth';
    rattleOsc.frequency.setValueAtTime(95, now + 0.04);
    rattleOsc.frequency.exponentialRampToValueAtTime(45, now + 0.22);
    rattleGain.gain.setValueAtTime(0.08 * this.volume, now + 0.04);
    rattleGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.25);
    rattleOsc.connect(rattleGain);
    rattleGain.connect(ctx.destination);
    rattleOsc.start(now + 0.04);
    rattleOsc.stop(now + 0.27);
  }

  /**
   * Eerie binaural spectral whisper / chill sweeping past
   */
  public playGhostWhisper() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufSize = Math.floor(ctx.sampleRate * 0.9);
    const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufSize) * Math.PI);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(650, now + 0.85);
    filter.Q.value = 4.5;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08 * this.volume, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.88);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + 0.9);

    // Complementary eerie micro harmonic
    const tone = ctx.createOscillator();
    const toneGain = ctx.createGain();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(587.33, now); // D5
    tone.frequency.exponentialRampToValueAtTime(554.37, now + 0.75); // C#5 minor dissonance
    toneGain.gain.setValueAtTime(0.001, now);
    toneGain.gain.linearRampToValueAtTime(0.035 * this.volume, now + 0.2);
    toneGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.85);
    tone.connect(toneGain);
    toneGain.connect(ctx.destination);
    tone.start(now);
    tone.stop(now + 0.9);
  }

  /**
   * Slow dragging wood friction creak of a desk or chair moving by itself
   */
  public playDeskCreak() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(84, now);
    osc.frequency.linearRampToValueAtTime(142, now + 0.22);
    osc.frequency.linearRampToValueAtTime(76, now + 0.48);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075 * this.volume, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.52);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.55);
  }

  /**
   * 50Hz/60Hz fluorescent tube buzzing with intermittent micro pop
   */
  public playLightTubeBuzz() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(100, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(280, now);
    filter.Q.value = 3.0;

    gain.gain.setValueAtTime(0.04 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.38);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  /**
   * Faint flutter rustle of scattered papers or aged documents
   */
  public playPaperRustle() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufSize = Math.floor(ctx.sampleRate * 0.32);
    const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.3;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(2200, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.045 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.3);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.32);
  }

  public playStartBell() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const freqs = [220, 277.18, 329.63, 440];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, ctx.currentTime + idx * 0.04);
      gain.gain.setValueAtTime(0.09 * this.volume, ctx.currentTime + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 1.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.04);
      osc.stop(ctx.currentTime + 1.85);
    });
  }

  public playDialogueBlip(
    speaker:
      | 'player'
      | 'stalker'
      | 'narrator'
      | 'yumo'
      | 'blonde_ghost'
      | 'lucy'
      | 'guardian_ghost'
      | 'first_victim'
      | 'sebastian'
      | 'janitor'
      | 'mateus_1984'
      | 'night_guard'
      | 'mother'
      | 'red_girl'
      | 'fg_puppet'
      | 'fg_teacher'
      | 'wl_milita'
      | 'wl_spirit'
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type =
      speaker === 'stalker' || speaker === 'janitor' || speaker === 'red_girl' || speaker === 'fg_puppet'
        ? 'sawtooth'
        : speaker === 'blonde_ghost' ||
            speaker === 'yumo' ||
            speaker === 'lucy' ||
            speaker === 'guardian_ghost' ||
            speaker === 'first_victim' ||
            speaker === 'mother' ||
            speaker === 'wl_milita' ||
            speaker === 'wl_spirit'
          ? 'sine'
          : 'triangle';
    const base =
      speaker === 'stalker'
        ? 115
        : speaker === 'janitor'
          ? 92
          : speaker === 'fg_puppet'
            ? 172
            : speaker === 'fg_teacher'
              ? 340
              : speaker === 'wl_milita'
                ? 560
                : speaker === 'wl_spirit'
                  ? 665
                  : speaker === 'red_girl'
            ? 740
            : speaker === 'night_guard'
              ? 185
              : speaker === 'guardian_ghost'
                ? 210
                : speaker === 'first_victim'
                  ? 245
                  : speaker === 'blonde_ghost'
                    ? 690
                    : speaker === 'lucy'
                      ? 610
                      : speaker === 'yumo'
                        ? 540
                        : speaker === 'mother'
                          ? 485
                          : speaker === 'mateus_1984'
                            ? 415
                            : speaker === 'sebastian'
                              ? 395
                              : speaker === 'player'
                                ? 420
                                : 280;
    osc.frequency.setValueAtTime(base + Math.random() * 45, ctx.currentTime);
    if (
      speaker === 'blonde_ghost' ||
      speaker === 'red_girl' ||
      speaker === 'fg_puppet' ||
      speaker === 'wl_spirit' ||
      speaker === 'guardian_ghost' ||
      speaker === 'first_victim'
    ) {
      osc.frequency.exponentialRampToValueAtTime(base * 0.78, ctx.currentTime + 0.045);
    }
    gain.gain.setValueAtTime(0.03 * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  }

  public playFootstep(sprinting: boolean) {
    const now = performance.now();
    const interval = sprinting ? 230 : 370;
    if (now - this.lastFootstepAt < interval) return;
    this.lastFootstepAt = now;

    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(95 + Math.random() * 25, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(42, ctx.currentTime + 0.055);
    gain.gain.setValueAtTime((sprinting ? 0.07 : 0.035) * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.065);
  }

  public updateHeartbeat(stalkerDistance: number, isNightmare: boolean) {
    if (stalkerDistance > 360) return;
    const now = performance.now();
    const proximity = Math.max(0, Math.min(1, 1 - stalkerDistance / 360));
    const interval = 950 - proximity * 600;
    if (now - this.lastHeartbeatAt < interval) return;
    this.lastHeartbeatAt = now;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const intensity = (0.05 + proximity * (isNightmare ? 0.24 : 0.16)) * this.volume;

    // Lub-dub double thump
    [0, 0.14].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(i === 0 ? 64 : 52, ctx.currentTime + offset);
      osc.frequency.exponentialRampToValueAtTime(28, ctx.currentTime + offset + 0.11);
      gain.gain.setValueAtTime(intensity * (i === 0 ? 1 : 0.72), ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.13);
    });
  }

  /** Plays one slow, close-mic inhale/exhale while the janitor's ghost is nearby. */
  public updateLilyBreathing(proximity: number) {
    const level = Math.max(0, Math.min(1, proximity));
    if (level < 0.12) return;
    const nowMs = performance.now();
    const interval = 2700 - level * 330;
    if (nowMs - this.lastLilyBreathAt < interval) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.lastLilyBreathAt = nowMs;

    const now = ctx.currentTime;
    const duration = 2.05;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < sampleCount; index++) {
      samples[index] = (Math.random() * 2 - 1) * (0.72 + Math.random() * 0.28);
    }
    const breath = ctx.createBufferSource();
    breath.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(460 - level * 110, now);
    filter.Q.setValueAtTime(0.62, now);
    const gain = ctx.createGain();
    const peak = (0.035 + level * 0.12) * this.volume;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.42);
    gain.gain.linearRampToValueAtTime(peak * 0.12, now + 0.88);
    gain.gain.linearRampToValueAtTime(0.0001, now + 1.08);
    gain.gain.linearRampToValueAtTime(peak * 0.66, now + 1.43);
    gain.gain.linearRampToValueAtTime(peak * 0.44, now + 1.7);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    breath.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    breath.start(now);
    breath.stop(now + duration + 0.02);
  }

  public playChaseSting() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    [311.13, 329.63, 466.16].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, ctx.currentTime + 0.55);
      gain.gain.setValueAtTime(0.06 * this.volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.58);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    });
  }

  public playHitDamage() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(34, ctx.currentTime + 0.32);
    gain.gain.setValueAtTime(0.22 * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  }

  public playItemPickup() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    [523.25, 659.25, 783.99].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, ctx.currentTime + idx * 0.065);
      gain.gain.setValueAtTime(0.08 * this.volume, ctx.currentTime + idx * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.065 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.065);
      osc.stop(ctx.currentTime + idx * 0.065 + 0.27);
    });
  }

  public playSecretPassage() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Stone grinding rumble + eerie high chime
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(70, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(48, ctx.currentTime + 0.8);
    gain.gain.setValueAtTime(0.14 * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.85);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.9);

    const chime = ctx.createOscillator();
    const cGain = ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(587.33, ctx.currentTime + 0.25);
    cGain.gain.setValueAtTime(0.08 * this.volume, ctx.currentTime + 0.25);
    cGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.1);
    chime.connect(cGain);
    cGain.connect(ctx.destination);
    chime.start(ctx.currentTime + 0.25);
    chime.stop(ctx.currentTime + 1.15);
  }

  public playPianoNotes() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [293.66, 349.23, 440, 415.3, 329.63];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, ctx.currentTime + idx * 0.22);
      gain.gain.setValueAtTime(0.09 * this.volume, ctx.currentTime + idx * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.22 + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.22);
      osc.stop(ctx.currentTime + idx * 0.22 + 0.7);
    });
  }

  public playDoorCreak() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(195, ctx.currentTime + 0.12);
    osc.frequency.linearRampToValueAtTime(110, ctx.currentTime + 0.22);
    gain.gain.setValueAtTime(0.07 * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  }

  public playLockerRattle() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.11, 0.23].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'square' : 'sawtooth';
      osc.frequency.setValueAtTime(110 + idx * 18, now + offset);
      osc.frequency.exponentialRampToValueAtTime(52, now + offset + 0.08);
      gain.gain.setValueAtTime(0.085 * this.volume, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.1);
    });
  }

  public playStalkerFootstep(chasing: boolean, distance: number) {
    if (distance > 460) return;
    const nowMs = performance.now();
    const interval = chasing ? 290 : 480;
    if (nowMs - this.lastStalkerStepAt < interval) return;
    this.lastStalkerStepAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;
    const proximity = Math.max(0.08, Math.min(1, 1 - distance / 460));
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(chasing ? 74 : 58, now);
    osc.frequency.exponentialRampToValueAtTime(26, now + 0.09);
    gain.gain.setValueAtTime((chasing ? 0.12 : 0.07) * proximity * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playThunderFlash() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(92, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(28, ctx.currentTime + 1.15);
    gain.gain.setValueAtTime(0.24 * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.25);
  }

  public playYumoSacrifice() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Heavy slash + tragic descending dissonant bell chord
    [130.81, 138.59, 65.41].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 2 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, ctx.currentTime + 1.4);
      gain.gain.setValueAtTime(0.18 * this.volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.5);
    });
  }

  public playBellToll() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    [196, 293.66, 392].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime((0.14 / (idx + 1)) * this.volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 2.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 2.15);
    });
  }

  // --- CRISHDOOM: procedural retro shooter sound effects ---
  private playCrishTone(startHz: number, endHz: number, duration: number, wave: OscillatorType, level: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(Math.max(1, startHz), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, endHz), now + duration);
    gain.gain.setValueAtTime(Math.max(0.001, level * this.volume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  private playCrishNoise(duration: number, level: number, cutoff: number, resonance = 0.7) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    source.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    filter.Q.value = resonance;
    gain.gain.setValueAtTime(Math.max(0.001, level * this.volume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
    source.stop(now + duration + 0.01);
  }

  public playCrishShot(weaponLevel: number) {
    const multiplier = weaponLevel === 0 ? 1 : weaponLevel === 1 ? 1.7 : 2.2;
    this.playCrishTone(weaponLevel === 0 ? 220 : 125, 48, weaponLevel === 2 ? 0.24 : 0.16, 'sawtooth', 0.12 * multiplier);
    this.playCrishNoise(weaponLevel === 0 ? 0.045 : 0.11, 0.075 * multiplier, weaponLevel === 0 ? 1500 : 760);
  }

  public playCrishDryFire() {
    this.playCrishTone(620, 180, 0.055, 'square', 0.045);
  }

  public playCrishEnemyAttack(kind: string) {
    const base = kind === 'keeper' ? 78 : kind === 'witch' ? 410 : kind === 'demon' ? 105 : 190;
    this.playCrishTone(base, base * 0.52, kind === 'keeper' ? 0.32 : 0.2, kind === 'witch' ? 'sawtooth' : 'triangle', 0.08);
    if (kind === 'witch' || kind === 'keeper') this.playCrishNoise(0.12, 0.035, 980);
  }

  public playCrishEnemyHit(kind: string) {
    this.playCrishTone(kind === 'keeper' ? 155 : 280, kind === 'keeper' ? 54 : 90, 0.11, 'square', 0.075);
    this.playCrishNoise(0.055, 0.05, 1250);
  }

  public playCrishDoor(open: boolean) {
    this.playCrishTone(open ? 190 : 125, open ? 48 : 63, open ? 0.52 : 0.18, 'triangle', open ? 0.11 : 0.07);
    this.playCrishNoise(open ? 0.38 : 0.08, open ? 0.055 : 0.035, open ? 520 : 340);
  }

  public playCrishSecret() {
    this.playCrishTone(720, 185, 0.42, 'sine', 0.075);
    this.playCrishNoise(0.3, 0.035, 1450);
  }

  public playCrishPickup(kind: string) {
    if (kind === 'goldKey') {
      [523.25, 659.25, 987.77].forEach((frequency, index) =>
        this.playCrishTone(frequency, frequency * 1.02, 0.2, 'triangle', 0.085 / (index + 1))
      );
    } else {
      const base = kind === 'health' ? 430 : kind === 'armor' ? 290 : kind === 'shotgun' ? 520 : kind === 'superShotgun' ? 660 : 760;
      this.playCrishTone(base, base * 1.45, 0.16, 'square', 0.065);
    }
  }

  public playCrishKeyDrop() {
    this.playCrishTone(980, 245, 0.28, 'sine', 0.09);
    this.playCrishNoise(0.14, 0.035, 2200);
  }

  public playCrishVictory() {
    [392, 523.25, 659.25, 783.99].forEach((frequency, index) =>
      this.playCrishTone(frequency, frequency, 0.42, 'triangle', 0.075 / (index * 0.3 + 1))
    );
  }

  public playCrishDeath() {
    this.playCrishTone(210, 38, 0.85, 'sawtooth', 0.11);
    this.playCrishNoise(0.48, 0.045, 520);
  }

  // --- MINIGAME 1: KART 3D REALISTIC ENGINE & RACING AUDIO ---
  private kartAudioActive = false;
  private kartMasterGain: GainNode | null = null;
  private kartEngineOscMain: OscillatorNode | null = null;
  private kartEngineOscSub: OscillatorNode | null = null;
  private kartEngineOscHarm: OscillatorNode | null = null;
  private kartEngineFilter: BiquadFilterNode | null = null;
  private kartEngineGain: GainNode | null = null;
  private kartScreechSrc: AudioBufferSourceNode | null = null;
  private kartScreechGain: GainNode | null = null;
  private kartScreechFilter: BiquadFilterNode | null = null;
  private kartRoadNoiseSrc: AudioBufferSourceNode | null = null;
  private kartRoadNoiseGain: GainNode | null = null;
  private kartRoadNoiseFilter: BiquadFilterNode | null = null;
  private lastCurbAt = 0;

  public startKartAudio() {
    if (this.muted || this.kartAudioActive) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);

    // Multi-harmonic 2-stroke / 4-stroke racing kart engine synth
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 280;
    engineFilter.Q.value = 2.4;

    const engineGain = ctx.createGain();
    engineGain.gain.value = 0.08 * this.volume;

    const oscMain = ctx.createOscillator();
    oscMain.type = 'sawtooth';
    oscMain.frequency.value = 48;

    const oscSub = ctx.createOscillator();
    oscSub.type = 'triangle';
    oscSub.frequency.value = 24;

    const oscHarm = ctx.createOscillator();
    oscHarm.type = 'sawtooth';
    oscHarm.frequency.value = 97;

    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.42;

    const subGain = ctx.createGain();
    subGain.gain.value = 0.85;

    oscMain.connect(engineFilter);
    oscSub.connect(subGain);
    subGain.connect(engineFilter);
    oscHarm.connect(harmGain);
    harmGain.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(master);

    // Tire screech noise loop
    const bufLen = ctx.sampleRate * 2;
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    const screechSrc = ctx.createBufferSource();
    screechSrc.buffer = noiseBuf;
    screechSrc.loop = true;

    const screechFilter = ctx.createBiquadFilter();
    screechFilter.type = 'bandpass';
    screechFilter.frequency.value = 1220;
    screechFilter.Q.value = 5.5;

    const screechGain = ctx.createGain();
    screechGain.gain.value = 0.0001;

    screechSrc.connect(screechFilter);
    screechFilter.connect(screechGain);
    screechGain.connect(master);

    // A softer filtered tyre/road bed gives speed a sense of contact and motion,
    // while the sharper screech remains reserved for sustained drifts.
    const roadNoiseSrc = ctx.createBufferSource();
    roadNoiseSrc.buffer = noiseBuf;
    roadNoiseSrc.loop = true;
    const roadNoiseFilter = ctx.createBiquadFilter();
    roadNoiseFilter.type = 'lowpass';
    roadNoiseFilter.frequency.value = 280;
    const roadNoiseGain = ctx.createGain();
    roadNoiseGain.gain.value = 0.0001;
    roadNoiseSrc.connect(roadNoiseFilter);
    roadNoiseFilter.connect(roadNoiseGain);
    roadNoiseGain.connect(master);

    oscMain.start();
    oscSub.start();
    oscHarm.start();
    screechSrc.start();
    roadNoiseSrc.start();

    master.gain.exponentialRampToValueAtTime(Math.max(0.001, 0.9 * this.volume), ctx.currentTime + 0.25);

    this.kartMasterGain = master;
    this.kartEngineOscMain = oscMain;
    this.kartEngineOscSub = oscSub;
    this.kartEngineOscHarm = oscHarm;
    this.kartEngineFilter = engineFilter;
    this.kartEngineGain = engineGain;
    this.kartScreechSrc = screechSrc;
    this.kartScreechGain = screechGain;
    this.kartScreechFilter = screechFilter;
    this.kartRoadNoiseSrc = roadNoiseSrc;
    this.kartRoadNoiseGain = roadNoiseGain;
    this.kartRoadNoiseFilter = roadNoiseFilter;
    this.kartAudioActive = true;
  }

  public updateKartAudio(
    speedRatio: number,
    throttle: boolean,
    boosting: boolean,
    driftIntensity: number
  ) {
    if (this.muted) {
      if (this.kartAudioActive) this.stopKartAudio();
      return;
    }
    if (!this.kartAudioActive) {
      this.startKartAudio();
    }
    const ctx = this.ctx;
    if (!ctx || !this.kartAudioActive) return;

    const clampedSpeed = Math.max(0, Math.min(1.5, speedRatio));
    const rpmBase = 44 + clampedSpeed * 112 + (throttle ? 12 : 0) + (boosting ? 26 : 0);
    const now = ctx.currentTime;

    this.kartEngineOscMain?.frequency.setTargetAtTime(rpmBase, now, 0.05);
    this.kartEngineOscSub?.frequency.setTargetAtTime(rpmBase * 0.5, now, 0.05);
    this.kartEngineOscHarm?.frequency.setTargetAtTime(rpmBase * 2.02, now, 0.05);

    const cutoff = 240 + clampedSpeed * 1350 + (throttle ? 420 : 0) + (boosting ? 650 : 0);
    this.kartEngineFilter?.frequency.setTargetAtTime(cutoff, now, 0.06);

    const engVol = (0.045 + clampedSpeed * 0.06 + (throttle ? 0.025 : 0) + (boosting ? 0.03 : 0)) * this.volume;
    this.kartEngineGain?.gain.setTargetAtTime(Math.max(0.001, engVol), now, 0.05);

    const drift = Math.max(0, Math.min(1, driftIntensity));
    const screechVol = drift > 0.15 ? drift * 0.07 * this.volume : 0.0001;
    this.kartScreechGain?.gain.setTargetAtTime(screechVol, now, 0.04);
    this.kartScreechFilter?.frequency.setTargetAtTime(1050 + drift * 520, now, 0.05);

    const roadNoiseVol = clampedSpeed > 0.06
      ? (0.004 + Math.min(1, clampedSpeed) * 0.025) * (1 - drift * 0.28) * this.volume
      : 0.0001;
    this.kartRoadNoiseGain?.gain.setTargetAtTime(roadNoiseVol, now, 0.12);
    this.kartRoadNoiseFilter?.frequency.setTargetAtTime(260 + clampedSpeed * 820, now, 0.12);
  }

  public stopKartAudio() {
    [
      this.kartEngineOscMain,
      this.kartEngineOscSub,
      this.kartEngineOscHarm,
      this.kartScreechSrc,
      this.kartRoadNoiseSrc,
    ].forEach((node) => {
      if (node) {
        try {
          node.stop();
          node.disconnect();
        } catch {}
      }
    });
    [
      this.kartEngineFilter,
      this.kartEngineGain,
      this.kartScreechFilter,
      this.kartScreechGain,
      this.kartRoadNoiseFilter,
      this.kartRoadNoiseGain,
      this.kartMasterGain,
    ].forEach((node) => {
      if (node) {
        try {
          node.disconnect();
        } catch {}
      }
    });
    this.kartEngineOscMain = null;
    this.kartEngineOscSub = null;
    this.kartEngineOscHarm = null;
    this.kartEngineFilter = null;
    this.kartEngineGain = null;
    this.kartScreechSrc = null;
    this.kartScreechFilter = null;
    this.kartScreechGain = null;
    this.kartRoadNoiseSrc = null;
    this.kartRoadNoiseFilter = null;
    this.kartRoadNoiseGain = null;
    this.kartMasterGain = null;
    this.kartAudioActive = false;
  }

  public playKartCurbRumble() {
    const now = performance.now();
    if (now - this.lastCurbAt < 70) return;
    this.lastCurbAt = now;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(58 + Math.random() * 14, ctx.currentTime);
    gain.gain.setValueAtTime(0.045 * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.065);
  }

  public playKartCountdown(go: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const freqs = go ? [523.25, 659.25, 783.99] : [392];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = go ? 'triangle' : 'square';
      osc.frequency.setValueAtTime(f, ctx.currentTime + idx * 0.03);
      gain.gain.setValueAtTime((go ? 0.12 : 0.08) * this.volume, ctx.currentTime + idx * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (go ? 0.45 : 0.2));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.03);
      osc.stop(ctx.currentTime + (go ? 0.48 : 0.22));
    });
  }

  public playKartBoost() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(720, ctx.currentTime + 0.3);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(600, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(2200, ctx.currentTime + 0.28);
    gain.gain.setValueAtTime(0.1 * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.32);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.34);
  }

  public playKartBump() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(135, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(34, ctx.currentTime + 0.16);
    gain.gain.setValueAtTime(0.16 * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.17);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  }

  public playKartLap() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    [523.25, 659.25, 987.77].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, ctx.currentTime + idx * 0.07);
      gain.gain.setValueAtTime(0.1 * this.volume, ctx.currentTime + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.07 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.07);
      osc.stop(ctx.currentTime + idx * 0.07 + 0.24);
    });
  }

  // --- MINIGAME 2: CANDY HUNT SOUNDS ---
  public playCandyCollect(combo: number, golden: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const base = 440 * Math.pow(1.06, Math.min(12, combo));
    const notes = golden ? [base, base * 1.25, base * 1.5, base * 2] : [base, base * 1.33];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = golden ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, ctx.currentTime + idx * 0.045);
      gain.gain.setValueAtTime((golden ? 0.11 : 0.09) * this.volume, ctx.currentTime + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.045 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.045);
      osc.stop(ctx.currentTime + idx * 0.045 + 0.2);
    });
  }

  public playCandyTrap() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(72, ctx.currentTime + 0.26);
    gain.gain.setValueAtTime(0.15 * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  }

  public playTimerTick(urgent: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(urgent ? 880 : 620, ctx.currentTime);
    gain.gain.setValueAtTime((urgent ? 0.08 : 0.045) * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  }

  // --- MINIGAME 3: SPOOKY TETRIS SOUNDS ---
  public playTetrisMove() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, ctx.currentTime);
    gain.gain.setValueAtTime(0.035 * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.035);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.04);
  }

  public playTetrisRotate() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(620, ctx.currentTime + 0.075);
    gain.gain.setValueAtTime(0.065 * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.085);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.09);
  }

  public playTetrisDrop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(48, ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.11 * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  }

  public playTetrisClear(lines: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes =
      lines >= 4
        ? [329.63, 440, 554.37, 659.25, 880]
        : [392, 493.88, 587.33].slice(0, Math.max(1, lines));
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = lines >= 4 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, ctx.currentTime + idx * 0.055);
      gain.gain.setValueAtTime(0.08 * this.volume, ctx.currentTime + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.055 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.055);
      osc.stop(ctx.currentTime + idx * 0.055 + 0.3);
    });
  }

  private scheduleTetrisMusicStep() {
    if (!this.tetrisMusicActive || this.tetrisMusicPaused) return;

    const lvl = Math.max(1, this.tetrisMusicLevel);
    const stepMs = Math.max(105, Math.round(325 * Math.pow(0.885, lvl - 1)));
    const noteDur = Math.max(0.11, (stepMs / 1000) * 1.12);

    const ctx = this.ensureContext();
    if (ctx && !this.muted && ctx.state === 'running') {
      const now = ctx.currentTime;
      // 32-step eerie gothic D harmonic minor / tritone arpeggio
      const melody = [
        587.33, 440.0, 466.16, 554.37, 587.33, 466.16, 440.0, 415.3,
        349.23, 440.0, 587.33, 554.37, 466.16, 440.0, 392.0, 349.23,
        329.63, 392.0, 466.16, 587.33, 554.37, 466.16, 440.0, 415.3,
        440.0, 554.37, 659.25, 392.0, 349.23, 329.63, 293.66, 277.18,
      ];
      const bassLine = [
        73.42, 73.42, 73.42, 73.42, 58.27, 58.27, 58.27, 58.27,
        49.0, 49.0, 49.0, 49.0, 55.0, 55.0, 55.0, 55.0,
      ];

      const step = this.tetrisMusicStep % melody.length;
      const freq = melody[step];
      const urgency = Math.min(1, (lvl - 1) / 9);
      const detuneDrift = (step % 7 === 3 ? 0.988 : 1.0) * (1 + (Math.random() - 0.5) * 0.008 * (1 + urgency));

      // Haunted music-box / pipe-organ lead
      const lead = ctx.createOscillator();
      const ghost = ctx.createOscillator();
      const lpf = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      lead.type = lvl >= 5 ? 'sawtooth' : 'triangle';
      lead.frequency.setValueAtTime(freq * detuneDrift, now);

      ghost.type = 'sine';
      ghost.frequency.setValueAtTime(freq * (step % 4 === 2 ? 1.498 : 2.006), now);

      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(980 + urgency * 1250, now);
      lpf.Q.value = 1.6 + urgency * 1.4;

      const leadVol = (0.042 + urgency * 0.014) * this.volume;
      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.001, leadVol), now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + noteDur);

      lead.connect(lpf);
      ghost.connect(lpf);
      lpf.connect(gain);
      gain.connect(ctx.destination);

      lead.start(now);
      ghost.start(now);
      lead.stop(now + noteDur + 0.02);
      ghost.stop(now + noteDur + 0.02);

      // Ominous pulsing sub-bass every 2 steps
      if (step % 2 === 0) {
        const bFreq = bassLine[Math.floor(step / 2) % bassLine.length];
        const bass = ctx.createOscillator();
        const bGain = ctx.createGain();
        bass.type = 'triangle';
        bass.frequency.setValueAtTime(bFreq, now);
        const bassVol = (0.058 + urgency * 0.015) * this.volume;
        bGain.gain.setValueAtTime(0.0005, now);
        bGain.gain.linearRampToValueAtTime(Math.max(0.001, bassVol), now + 0.015);
        bGain.gain.exponentialRampToValueAtTime(0.0005, now + noteDur * 1.65);
        bass.connect(bGain);
        bGain.connect(ctx.destination);
        bass.start(now);
        bass.stop(now + noteDur * 1.7);
      } else {
        // Subtle ghostly clockwork tick on offbeat (intensifies at higher levels)
        const tick = ctx.createOscillator();
        const tGain = ctx.createGain();
        tick.type = 'square';
        tick.frequency.setValueAtTime(1120 + urgency * 420, now);
        tGain.gain.setValueAtTime((0.011 + urgency * 0.01) * this.volume, now);
        tGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.032);
        tick.connect(tGain);
        tGain.connect(ctx.destination);
        tick.start(now);
        tick.stop(now + 0.036);
      }

      this.tetrisMusicStep = (this.tetrisMusicStep + 1) % melody.length;
    }

    this.tetrisMusicTimer = window.setTimeout(() => this.scheduleTetrisMusicStep(), stepMs);
  }

  public startTetrisMusic(level = 1) {
    this.tetrisMusicLevel = Math.max(1, level);
    this.tetrisMusicPaused = false;
    if (this.tetrisMusicActive) return;
    this.tetrisMusicActive = true;
    this.tetrisMusicStep = 0;
    this.ensureContext();
    this.scheduleTetrisMusicStep();
  }

  public setTetrisMusicLevel(level: number) {
    const clamped = Math.max(1, level);
    if (clamped === this.tetrisMusicLevel) return;
    this.tetrisMusicLevel = clamped;
  }

  public setTetrisMusicPaused(paused: boolean) {
    if (this.tetrisMusicPaused === paused) return;
    this.tetrisMusicPaused = paused;
    if (paused) {
      if (this.tetrisMusicTimer !== null) {
        clearTimeout(this.tetrisMusicTimer);
        this.tetrisMusicTimer = null;
      }
    } else if (this.tetrisMusicActive && this.tetrisMusicTimer === null) {
      this.scheduleTetrisMusicStep();
    }
  }

  public stopTetrisMusic() {
    this.tetrisMusicActive = false;
    this.tetrisMusicPaused = false;
    if (this.tetrisMusicTimer !== null) {
      clearTimeout(this.tetrisMusicTimer);
      this.tetrisMusicTimer = null;
    }
  }

  // --- MINIGAME 4: ENDLESS RUNNER SOUNDS ---
  public playRunnerJump(doubleJump: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = doubleJump ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(doubleJump ? 340 : 220, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(doubleJump ? 680 : 480, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.08 * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.14);
  }

  public playRunnerSlide() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(95, ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.06 * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  }

  public playRunnerSpeedUp() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    [440, 554.37, 659.25].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, ctx.currentTime + idx * 0.05);
      gain.gain.setValueAtTime(0.075 * this.volume, ctx.currentTime + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.05 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.05);
      osc.stop(ctx.currentTime + idx * 0.05 + 0.2);
    });
  }

  public playRunnerShieldBreak() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [740, 520, 310].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.04);
      osc.frequency.exponentialRampToValueAtTime(f * 0.65, now + idx * 0.04 + 0.14);
      gain.gain.setValueAtTime(0.1 * this.volume, now + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.17);
    });
  }

  public playRunnerMagnet() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392, 587.33, 783.99].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.045);
      gain.gain.setValueAtTime(0.08 * this.volume, now + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.17);
    });
  }

  // --- MINIGAME 5: ANGRY HAUNT (SLINGSHOT) SOUNDS ---
  private lastCreakAt = 0;

  public playSlingshotStretch() {
    const now = performance.now();
    if (now - this.lastCreakAt < 140) return;
    this.lastCreakAt = now;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160 + Math.random() * 40, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(135, ctx.currentTime + 0.06);
    gain.gain.setValueAtTime(0.04 * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.075);
  }

  public playSlingshotLaunch() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(175, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(560, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.12 * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.23);
  }

  public playPhysicsImpact(material: 'wood' | 'stone' | 'glass', intensity: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const vol = Math.max(0.02, Math.min(0.18, intensity * 0.15)) * this.volume;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (material === 'glass') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1180 + Math.random() * 260, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(640, ctx.currentTime + 0.14);
    } else if (material === 'stone') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(95, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(36, ctx.currentTime + 0.13);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(230, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(88, ctx.currentTime + 0.09);
    }
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  }

  public playTargetPop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    [392, 659.25].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, ctx.currentTime + idx * 0.045);
      gain.gain.setValueAtTime(0.11 * this.volume, ctx.currentTime + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.045 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.045);
      osc.stop(ctx.currentTime + idx * 0.045 + 0.2);
    });
  }

  public playMinigameVictory() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    [440, 554.37, 659.25, 880].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, ctx.currentTime + idx * 0.09);
      gain.gain.setValueAtTime(0.11 * this.volume, ctx.currentTime + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.09 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.09);
      osc.stop(ctx.currentTime + idx * 0.09 + 0.48);
    });
  }

  public playMinigameFail() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    [293.66, 261.63, 220, 146.83].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, ctx.currentTime + idx * 0.12);
      gain.gain.setValueAtTime(0.08 * this.volume, ctx.currentTime + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.12 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.12);
      osc.stop(ctx.currentTime + idx * 0.12 + 0.38);
    });
  }

  // --- MINIGAME 6: SLENDER INFINITE LIBRARY SOUNDS ---
  private slenderTerrorGain: GainNode | null = null;
  private slenderNoiseGain: GainNode | null = null;
  private slenderOscA: OscillatorNode | null = null;
  private slenderOscB: OscillatorNode | null = null;
  private slenderNoiseSrc: AudioBufferSourceNode | null = null;
  private lastSlenderPulseAt = 0;

  public playSlenderBookPickup(count: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Escalating ominous chime + deep library thump per book (1..12)
    const pitchScale = 1 + (count - 1) * 0.045;
    [293.66 * pitchScale, 415.3 * pitchScale, 587.33 * pitchScale].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 1 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, ctx.currentTime + idx * 0.06);
      gain.gain.setValueAtTime((idx === 1 ? 0.05 : 0.1) * this.volume, ctx.currentTime + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.06 + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.06);
      osc.stop(ctx.currentTime + idx * 0.06 + 0.45);
    });

    const bass = ctx.createOscillator();
    const bGain = ctx.createGain();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(72 + count * 3, ctx.currentTime);
    bass.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.35);
    bGain.gain.setValueAtTime(0.18 * this.volume, ctx.currentTime);
    bGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.38);
    bass.connect(bGain);
    bGain.connect(ctx.destination);
    bass.start();
    bass.stop(ctx.currentTime + 0.4);
  }

  public playSlenderLibraryVictory() {
    this.stopSlenderTerror();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Warm low cathedral organ fifth foundation (D3 + A3)
    [146.83, 220.0].forEach((freq) => {
      const osc = ctx.createOscillator();
      const lpf = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + 0.04);
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(760, now + 0.04);
      gain.gain.setValueAtTime(0.001, now + 0.04);
      gain.gain.linearRampToValueAtTime(0.075 * this.volume, now + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.25);
      osc.connect(lpf);
      lpf.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + 0.04);
      osc.stop(now + 2.3);
    });

    // Triumphant rising gothic chime & bell fanfare (D4 -> F#4 -> A4 -> D5 -> F#5 -> A5)
    const melody: [number, number, number, OscillatorType, number][] = [
      [293.66, 0.0, 0.55, 'triangle', 0.13],
      [369.99, 0.11, 0.55, 'triangle', 0.13],
      [440.0, 0.22, 0.65, 'triangle', 0.14],
      [587.33, 0.34, 1.35, 'triangle', 0.16],
      [739.99, 0.46, 1.45, 'sine', 0.12],
      [880.0, 0.58, 1.65, 'sine', 0.13],
      [1174.66, 0.7, 1.7, 'sine', 0.08],
    ];

    melody.forEach(([freq, offset, dur, type, amp]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + offset;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(amp * this.volume, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    });
  }

  public startOrUpdateSlenderTerror(proximity: number, lookingAt: boolean) {
    if (this.muted || proximity <= 0.04) {
      if (this.slenderTerrorGain && this.ctx) {
        this.slenderTerrorGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.18);
      }
      if (this.slenderNoiseGain && this.ctx) {
        this.slenderNoiseGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.slenderOscA) {
      // Create continuous dissonant drone + filtered static hiss
      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.0001;

      const oscA = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.value = 55;

      const oscB = ctx.createOscillator();
      oscB.type = 'sawtooth';
      oscB.frequency.value = 77.78; // Dissonant tritone

      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.value = 280;

      oscA.connect(lpf);
      oscB.connect(lpf);
      lpf.connect(droneGain);
      droneGain.connect(ctx.destination);

      // White noise buffer for Slender static crackle
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;

      const bpf = ctx.createBiquadFilter();
      bpf.type = 'bandpass';
      bpf.frequency.value = 1800;
      bpf.Q.value = 0.8;

      const noiseGain = ctx.createGain();
      noiseGain.gain.value = 0.0001;

      noiseSrc.connect(bpf);
      bpf.connect(noiseGain);
      noiseGain.connect(ctx.destination);

      oscA.start();
      oscB.start();
      noiseSrc.start();

      this.slenderOscA = oscA;
      this.slenderOscB = oscB;
      this.slenderTerrorGain = droneGain;
      this.slenderNoiseSrc = noiseSrc;
      this.slenderNoiseGain = noiseGain;
    }

    const p = Math.max(0, Math.min(1, proximity));
    const droneVol = (0.04 + p * 0.2) * this.volume;
    const noiseVol = (lookingAt ? p * 0.16 : p * p * 0.09) * this.volume;

    this.slenderTerrorGain?.gain.setTargetAtTime(Math.max(0.0001, droneVol), ctx.currentTime, 0.1);
    this.slenderNoiseGain?.gain.setTargetAtTime(Math.max(0.0001, noiseVol), ctx.currentTime, 0.08);
    if (this.slenderOscB) {
      this.slenderOscB.frequency.setTargetAtTime(76 + p * 14 + (lookingAt ? 18 : 0), ctx.currentTime, 0.1);
    }

    // Heavy terror bass thump pulse when close
    const now = performance.now();
    const interval = Math.max(240, 820 - p * 540);
    if (p > 0.32 && now - this.lastSlenderPulseAt > interval) {
      this.lastSlenderPulseAt = now;
      const thump = ctx.createOscillator();
      const tGain = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(62 + p * 18, ctx.currentTime);
      thump.frequency.exponentialRampToValueAtTime(26, ctx.currentTime + 0.14);
      tGain.gain.setValueAtTime((0.08 + p * 0.2) * this.volume, ctx.currentTime);
      tGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      thump.connect(tGain);
      tGain.connect(ctx.destination);
      thump.start();
      thump.stop(ctx.currentTime + 0.16);
    }
  }

  public stopSlenderTerror() {
    [this.slenderOscA, this.slenderOscB, this.slenderNoiseSrc].forEach((node) => {
      if (node) {
        try {
          node.stop();
          node.disconnect();
        } catch {}
      }
    });
    if (this.slenderTerrorGain) {
      try {
        this.slenderTerrorGain.disconnect();
      } catch {}
    }
    if (this.slenderNoiseGain) {
      try {
        this.slenderNoiseGain.disconnect();
      } catch {}
    }
    this.slenderOscA = null;
    this.slenderOscB = null;
    this.slenderNoiseSrc = null;
    this.slenderTerrorGain = null;
    this.slenderNoiseGain = null;
  }

  public playSlenderJumpScare() {
    this.stopSlenderTerror();
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Loud harsh screech + sub slam
    [110, 155.56, 311.13, 622.25].forEach((f) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(f * 0.78, ctx.currentTime + 0.75);
      gain.gain.setValueAtTime(0.14 * this.volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.85);
    });
  }

  public playBloodJumpscare() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Abrupt discordant shriek
    [220, 311.13, 622.25, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(freq * 1.15, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + 0.55);
      gain.gain.setValueAtTime(0.09 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.6);
    });

    // Sub impact thump
    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(95, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.35);
    sGain.gain.setValueAtTime(0.32 * this.volume, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    sub.connect(sGain);
    sGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.4);
  }

  public playMirrorTransport() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [392, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.08;
      osc.frequency.setValueAtTime(f * 0.92, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.06, t + 0.75);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.08 * this.volume, t + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.95);
    });
  }

  public playCodeBeep(ok?: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    if (ok === true) {
      [523.25, 659.25, 783.99].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.07;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.11 * this.volume, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.26);
      });
    } else if (ok === false) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.linearRampToValueAtTime(95, now + 0.26);
      gain.gain.setValueAtTime(0.1 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      gain.gain.setValueAtTime(0.07 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    }
  }

  public playAchievementUnlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Crisp dark-academia crystalline arpeggio (A4 - C#5 - E5 - A5)
    [440, 554.37, 659.25, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 3 ? 'sine' : 'triangle';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.095 * this.volume, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  public playCertificateFanfare() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Grand ceremonial chord progression for 100% completion
    const sequence: [number, number, number][] = [
      [261.63, 0, 0.7],
      [329.63, 0.08, 0.7],
      [392.0, 0.16, 0.75],
      [523.25, 0.25, 1.15],
      [659.25, 0.34, 1.2],
      [783.99, 0.43, 1.3],
      [1046.5, 0.54, 1.55],
    ];
    sequence.forEach(([freq, offset, dur]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + offset;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11 * this.volume, t + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });
  }

  public playMirrorShatter() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Crystalline glass shatter burst + spectral shriek fade
    const freqs = [1760, 2349, 2793, 3136, 1396, 987];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      const t = now + idx * 0.032;
      osc.frequency.setValueAtTime(f + Math.random() * 180, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.65, t + 0.28);
      gain.gain.setValueAtTime(0.08 * this.volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.35);
    });
    const ghostWail = ctx.createOscillator();
    const gGain = ctx.createGain();
    ghostWail.type = 'sawtooth';
    ghostWail.frequency.setValueAtTime(620, now);
    ghostWail.frequency.exponentialRampToValueAtTime(160, now + 0.75);
    gGain.gain.setValueAtTime(0.06 * this.volume, now);
    gGain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    ghostWail.connect(gGain);
    gGain.connect(ctx.destination);
    ghostWail.start(now);
    ghostWail.stop(now + 0.8);
  }

  public playPistolShot() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Punchy silver-salt gunshot crack + metallic chamber ring
    const bufSize = Math.floor(ctx.sampleRate * 0.24);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.exp(-i / (ctx.sampleRate * 0.045));
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1450, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.22);
    filter.Q.value = 1.1;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.32 * this.volume, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    const punch = ctx.createOscillator();
    const pGain = ctx.createGain();
    punch.type = 'triangle';
    punch.frequency.setValueAtTime(240, now);
    punch.frequency.exponentialRampToValueAtTime(42, now + 0.16);
    pGain.gain.setValueAtTime(0.24 * this.volume, now);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    punch.connect(pGain);
    pGain.connect(ctx.destination);
    punch.start(now);
    punch.stop(now + 0.19);
  }

  public playTrapSnap() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [320, 620, 145].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 2 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.48, now + 0.22);
      gain.gain.setValueAtTime(0.12 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    });
  }

  public playTrapBreakFree() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392, 523.25, 659.25].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.09 * this.volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playMirrorWhisperScare() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Cold rushing breath behind the neck + eerie high glass harmonic
    const bufSize = Math.floor(ctx.sampleRate * 0.85);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const t = i / ctx.sampleRate;
      const env = Math.sin(Math.min(1, t / 0.85) * Math.PI);
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const breath = ctx.createBufferSource();
    breath.buffer = buf;

    const bpf = ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.setValueAtTime(1600, now);
    bpf.frequency.linearRampToValueAtTime(780, now + 0.8);
    bpf.Q.value = 3.2;

    const bGain = ctx.createGain();
    bGain.gain.setValueAtTime(0.22 * this.volume, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.84);
    breath.connect(bpf);
    bpf.connect(bGain);
    bGain.connect(ctx.destination);
    breath.start(now);

    [587.33, 622.25].forEach((f) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.linearRampToValueAtTime(f * 0.88, now + 0.75);
      gain.gain.setValueAtTime(0.07 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.8);
    });
  }

  public playPainScream() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Sharp violent strike thud
    const strikeOsc = ctx.createOscillator();
    const strikeGain = ctx.createGain();
    strikeOsc.type = 'sawtooth';
    strikeOsc.frequency.setValueAtTime(140, now);
    strikeOsc.frequency.exponentialRampToValueAtTime(28, now + 0.38);
    strikeGain.gain.setValueAtTime(0.32 * this.volume, now);
    strikeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    strikeOsc.connect(strikeGain);
    strikeGain.connect(ctx.destination);
    strikeOsc.start(now);
    strikeOsc.stop(now + 0.45);

    // Layered agonizing vocal scream formants + breathless rasp
    const screamFormants = [
      { f1: 720, f2: 390, type: 'sawtooth' as OscillatorType, gain: 0.19 },
      { f1: 1120, f2: 520, type: 'sawtooth' as OscillatorType, gain: 0.14 },
      { f1: 1480, f2: 680, type: 'triangle' as OscillatorType, gain: 0.11 },
    ];
    screamFormants.forEach(({ f1, f2, type, gain: gLvl }) => {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const bpf = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(f1 * 0.85, now + 0.04);
      osc.frequency.linearRampToValueAtTime(f1, now + 0.22);
      osc.frequency.exponentialRampToValueAtTime(f2, now + 2.15);

      lfo.frequency.value = 18;
      lfoGain.gain.value = 34;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      bpf.type = 'bandpass';
      bpf.frequency.setValueAtTime(1150, now);
      bpf.frequency.linearRampToValueAtTime(580, now + 2.1);
      bpf.Q.value = 1.6;

      g.gain.setValueAtTime(0.001, now + 0.03);
      g.gain.linearRampToValueAtTime(gLvl * this.volume, now + 0.16);
      g.gain.setValueAtTime(gLvl * 0.9 * this.volume, now + 0.85);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 2.25);

      osc.connect(bpf);
      bpf.connect(g);
      g.connect(ctx.destination);
      osc.start(now + 0.03);
      lfo.start(now + 0.03);
      osc.stop(now + 2.3);
      lfo.stop(now + 2.3);
    });

    // Harsh ragged breath noise burst during the scream
    const bufSize = Math.floor(ctx.sampleRate * 1.9);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.exp(-i / (ctx.sampleRate * 0.85));
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.setValueAtTime(1400, now);
    nFilter.frequency.exponentialRampToValueAtTime(420, now + 1.8);
    nFilter.Q.value = 1.8;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.2 * this.volume, now + 0.05);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.9);
    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now + 0.05);
  }

  public playVintageJumpscare() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Piercing dissonant metallic screech + 1985 projector snap + sub-bass jolt
    [554.37, 587.33, 830.61, 1174.66].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.62, now + 0.55);
      gain.gain.setValueAtTime((0.11 / (idx * 0.4 + 1)) * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.6);
    });

    const slam = ctx.createOscillator();
    const sGain = ctx.createGain();
    slam.type = 'sine';
    slam.frequency.setValueAtTime(115, now);
    slam.frequency.exponentialRampToValueAtTime(28, now + 0.42);
    sGain.gain.setValueAtTime(0.3 * this.volume, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    slam.connect(sGain);
    sGain.connect(ctx.destination);
    slam.start(now);
    slam.stop(now + 0.45);
  }

  public playRpgSwordSlash(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.16);
    gain.gain.setValueAtTime(0.18 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);

    const ring = ctx.createOscillator();
    const rGain = ctx.createGain();
    ring.type = 'triangle';
    ring.frequency.setValueAtTime(1320, now + 0.03);
    ring.frequency.exponentialRampToValueAtTime(990, now + 0.24);
    rGain.gain.setValueAtTime(0.1 * this.volume, now + 0.03);
    rGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    ring.connect(rGain);
    rGain.connect(ctx.destination);
    ring.start(now + 0.03);
    ring.stop(now + 0.26);
  }

  public playRpgDefend(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    gain.gain.setValueAtTime(0.16 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playRpgMagicCast(kind: 'light' | 'flame' | 'seal' | 'heal'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes =
      kind === 'light'
        ? [587.33, 880, 1174.66]
        : kind === 'flame'
          ? [220, 330, 440]
          : kind === 'seal'
            ? [392, 523.25, 349.23]
            : [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'flame' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);
      gain.gain.setValueAtTime(0.13 * this.volume, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.3);
    });
  }

  public playRpgEnemyCharge(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.linearRampToValueAtTime(148, now + 0.35);
    gain.gain.setValueAtTime(0.16 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playRpgVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.1);
      gain.gain.setValueAtTime(0.16 * this.volume, now + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 0.58);
    });
  }

  public playCarDeparture(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const engine = ctx.createOscillator();
    const eGain = ctx.createGain();
    engine.type = 'sawtooth';
    engine.frequency.setValueAtTime(62, now);
    engine.frequency.exponentialRampToValueAtTime(128, now + 0.5);
    engine.frequency.linearRampToValueAtTime(92, now + 0.9);
    eGain.gain.setValueAtTime(0.14 * this.volume, now);
    eGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    engine.connect(eGain);
    eGain.connect(ctx.destination);
    engine.start(now);
    engine.stop(now + 0.98);
  }

  // --- DLC 3: JOGO FINAL (SAW TRIALS & 2D FIGHTER) ---
  public playSawBuzz(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.linearRampToValueAtTime(84, now + 0.25);
    gain.gain.setValueAtTime(0.14 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playFightHit(heavy = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(heavy ? 185 : 240, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 42 : 70, now + (heavy ? 0.16 : 0.09));
    gain.gain.setValueAtTime((heavy ? 0.2 : 0.14) * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.17 : 0.1));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (heavy ? 0.19 : 0.11));
  }

  public playFightBlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.07);
    gain.gain.setValueAtTime(0.09 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playFightSpecial(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [293.66, 440, 587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + idx * 0.035);
      gain.gain.setValueAtTime(0.11 * this.volume, now + idx * 0.035);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.035 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.035);
      osc.stop(now + idx * 0.035 + 0.24);
    });
  }

  public playFightKO(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392, 311.13, 261.63, 130.81].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);
      gain.gain.setValueAtTime(0.16 * this.volume, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.38);
    });
  }

  public playJailDoorClank(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.22);
    gain.gain.setValueAtTime(0.16 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playWhiteDayChime(level: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const scale = [392.0, 440.0, 493.88, 523.25, 587.33, 659.25];
    const idx = Math.max(0, Math.min(scale.length - 1, Math.round(level) - 1));
    const freq = scale[idx];
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11 * this.volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);

    osc.connect(gain);
    harm.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    harm.start(now);
    osc.stop(now + 0.58);
    harm.stop(now + 0.58);
  }
}

export const soundEngine = new SoundEngine();
