// Procedural Web Audio API Sound Engine (zero external MP3 dependencies)

class WorldSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private skidSource: AudioBufferSourceNode | null = null;
  private skidGain: GainNode | null = null;
  private weatherSource: AudioBufferSourceNode | null = null;
  private weatherFilter: BiquadFilterNode | null = null;
  private weatherGain: GainNode | null = null;
  private currentWeather: "breeze" | "rain" | "snow" | "clear" = "breeze";

  public setEnabled(val: boolean) {
    this.enabled = val;
    if (!val && this.ctx) {
      if (this.engineGain) this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      if (this.skidGain) this.skidGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      if (this.weatherGain) this.weatherGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    } else if (val) {
      this.setWeatherAmbience(this.currentWeather);
    }
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === "undefined") return null;
    try {
      if (!this.ctx) {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return null;
        this.ctx = new Ctx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public startContinuousAudio() {
    const ctx = this.ensureContext();
    if (!ctx || this.engineOsc) return;

    // Subtle Engine RPM hum (filtered sawtooth)
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = 52;
    filter.type = "lowpass";
    filter.frequency.value = 180;
    gain.gain.value = 0.0;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    this.engineOsc = osc;
    this.engineFilter = filter;
    this.engineGain = gain;

    // Tire Skid Noise loop
    const bufferSize = ctx.sampleRate * 1.5;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const skidFilter = ctx.createBiquadFilter();
    skidFilter.type = "bandpass";
    skidFilter.frequency.value = 1100;
    skidFilter.Q.value = 3.5;

    const skidGain = ctx.createGain();
    skidGain.gain.value = 0;

    noise.connect(skidFilter);
    skidFilter.connect(skidGain);
    skidGain.connect(ctx.destination);
    noise.start();

    this.skidSource = noise;
    this.skidGain = skidGain;

    // Gentle Weather & Wind Noise Bed
    const weatherNoise = ctx.createBufferSource();
    weatherNoise.buffer = buffer;
    weatherNoise.loop = true;

    const weatherFilter = ctx.createBiquadFilter();
    weatherFilter.type = "lowpass";
    weatherFilter.frequency.value = 520;

    const weatherGain = ctx.createGain();
    weatherGain.gain.value = 0;

    weatherNoise.connect(weatherFilter);
    weatherFilter.connect(weatherGain);
    weatherGain.connect(ctx.destination);
    weatherNoise.start();

    this.weatherSource = weatherNoise;
    this.weatherFilter = weatherFilter;
    this.weatherGain = weatherGain;
    this.setWeatherAmbience(this.currentWeather);
  }

  public setWeatherAmbience(mode: "breeze" | "rain" | "snow" | "clear") {
    this.currentWeather = mode;
    if (!this.ctx || !this.weatherGain || !this.weatherFilter) return;
    const t = this.ctx.currentTime;
    if (!this.enabled || mode === "clear") {
      this.weatherGain.gain.setTargetAtTime(0, t, 0.25);
      return;
    }
    if (mode === "rain") {
      this.weatherFilter.frequency.setTargetAtTime(1600, t, 0.25);
      this.weatherGain.gain.setTargetAtTime(0.024, t, 0.25);
    } else if (mode === "breeze") {
      this.weatherFilter.frequency.setTargetAtTime(420, t, 0.25);
      this.weatherGain.gain.setTargetAtTime(0.008, t, 0.25);
    } else {
      this.weatherFilter.frequency.setTargetAtTime(280, t, 0.25);
      this.weatherGain.gain.setTargetAtTime(0.005, t, 0.25);
    }
  }

  public updateDrivingAudio(
    kmh: number,
    throttle: boolean,
    boost: boolean,
    sliding: boolean,
    offRoad = false
  ) {
    if (!this.enabled || !this.ctx || !this.engineOsc || !this.engineGain || !this.engineFilter) return;
    const t = this.ctx.currentTime;
    const norm = Math.min(1, kmh / 85);
    const targetFreq = 48 + norm * 85 + (boost ? 22 : 0) + (throttle ? 8 : 0);
    const targetFilter = 160 + norm * 420 + (boost ? 200 : 0);
    const targetGain = throttle || kmh > 1 ? (boost ? 0.055 : 0.036) : 0.015;

    this.engineOsc.frequency.setTargetAtTime(targetFreq, t, 0.08);
    this.engineFilter.frequency.setTargetAtTime(targetFilter, t, 0.08);
    this.engineGain.gain.setTargetAtTime(targetGain, t, 0.08);

    if (this.skidGain) {
      const skidTarget = sliding && kmh > 8 ? 0.048 : offRoad && kmh > 18 ? 0.018 : 0;
      this.skidGain.gain.setTargetAtTime(skidTarget, t, 0.06);
    }
  }

  public playHorn() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [415, 523].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  public playTone(freq: number, duration = 0.14, type: OscillatorType = "triangle", volume = 0.07, endMultiplier = 1.35) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * endMultiplier), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playImpact(strength: number) {
    this.playTone(85 + Math.min(40, strength * 2), 0.11, "sine", Math.min(0.14, strength * 0.012), 0.6);
  }

  /**
   * Layered vehicle collision / accident crash sound effect (sub-thud + metallic crunch noise burst)
   */
  public playCrashSound(severity: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const norm = Math.max(0.25, Math.min(1.0, severity / 14));
    const now = ctx.currentTime;

    // 1. Deep chassis thud
    this.playTone(115 - norm * 30, 0.18 + norm * 0.14, "sawtooth", 0.08 + norm * 0.12, 0.35);
    // 2. Metallic crunch / bumper scrape burst
    const bufSize = Math.floor(ctx.sampleRate * (0.14 + norm * 0.22));
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 1.8);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(920 + norm * 520, now);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08 + norm * 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16 + norm * 0.2);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    // 3. Subtle debris clink for heavy accidents
    if (norm > 0.52) {
      setTimeout(() => this.playTone(540 + Math.random() * 180, 0.09, "square", 0.032, 0.65), 45);
    }
  }

  public playOrb() {
    this.playTone(720, 0.14, "triangle", 0.075, 1.5);
  }

  public playZoneDiscover() {
    this.playTone(480, 0.16, "triangle", 0.07, 1.4);
  }

  public playCheckpoint(cpIndex: number) {
    this.playTone(500 + cpIndex * 42, 0.12, "triangle", 0.07, 1.25);
  }

  public playFanfare() {
    [523, 659, 784, 1046].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.18, "triangle", 0.075, 1.05), idx * 90);
    });
  }

  public playStrike() {
    [440, 554, 659, 880].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.2, "sine", 0.08, 1.15), idx * 70);
    });
  }

  public playBoostPad() {
    this.playTone(280, 0.24, "sawtooth", 0.055, 2.1);
  }

  public playClick() {
    this.playTone(620, 0.045, "sine", 0.035, 1.1);
  }

  public playError() {
    this.playTone(190, 0.15, "sawtooth", 0.05, 0.75);
  }

  public playExplosion() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Deep sub-bass boom
    this.playTone(120, 0.48, "sawtooth", 0.16, 0.28);
    // Filtered debris blast noise
    const bufSize = Math.floor(ctx.sampleRate * 0.55);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) ch[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(110, now + 0.52);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  public playGoal() {
    [523, 659, 784, 1046, 1318].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.18, "triangle", 0.09, 1.08), idx * 75);
    });
  }

  public playSpeedTrap() {
    this.playTone(980, 0.09, "sine", 0.08, 1.15);
    setTimeout(() => this.playTone(1320, 0.12, "sine", 0.08, 1.1), 90);
  }

  public playThemeSwitch() {
    this.playTone(440, 0.14, "sine", 0.06, 1.45);
    setTimeout(() => this.playTone(660, 0.16, "triangle", 0.05, 1.2), 65);
  }

  public playConfettiPop() {
    this.playTone(260, 0.08, "triangle", 0.08, 2.4);
  }

  public playWaterSplash() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufSize = Math.floor(ctx.sampleRate * 0.24);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) ch[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(480, now + 0.22);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  public playWoodTap(pitchShift = 0) {
    this.playTone(320 + pitchShift * 18, 0.065, "triangle", 0.06, 0.72);
  }

  public playCountdownBeep(isGo = false) {
    this.playTone(isGo ? 880 : 440, isGo ? 0.28 : 0.14, "triangle", 0.09, isGo ? 1.1 : 1.0);
  }

  public playSuspensionTap() {
    this.playTone(145, 0.11, "sine", 0.08, 0.55);
  }

  public dispose() {
    try {
      this.engineOsc?.stop();
      this.skidSource?.stop();
      this.weatherSource?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.engineOsc = null;
    this.skidSource = null;
    this.weatherSource = null;
    this.ctx = null;
  }
}

export const soundEngine = new WorldSoundEngine();
