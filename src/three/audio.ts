// Procedural Web Audio API sound engine — zero external assets

export class SpatialAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private droneOscA: OscillatorNode | null = null;
  private droneOscB: OscillatorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = false;
  private unlocked = false;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public async unlock(): Promise<void> {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.88 : 0;
      this.masterGain.connect(this.ctx.destination);

      // Pre-bake 1.2s white noise buffer for mechanical/pneumatic transients
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 1.2);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;

      this.initAmbientDrone();
    }

    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        // Ignore resume rejection if not triggered by gesture
      }
    }
    this.unlocked = true;
    this.syncDroneGain();
  }

  private initAmbientDrone(): void {
    if (!this.ctx || !this.masterGain || this.droneOscA) return;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 148;
    filter.Q.value = 0.85;

    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0;

    // Subtle 55 Hz + 82.4 Hz deep-space harmonic drone
    this.droneOscA = this.ctx.createOscillator();
    this.droneOscA.type = 'sine';
    this.droneOscA.frequency.value = 55;

    this.droneOscB = this.ctx.createOscillator();
    this.droneOscB.type = 'triangle';
    this.droneOscB.frequency.value = 82.41;

    const subGainB = this.ctx.createGain();
    subGainB.gain.value = 0.28;

    this.droneOscA.connect(filter);
    this.droneOscB.connect(subGainB);
    subGainB.connect(filter);
    filter.connect(this.droneGain);
    this.droneGain.connect(this.masterGain);

    this.droneOscA.start();
    this.droneOscB.start();
  }

  private syncDroneGain(): void {
    if (!this.ctx || !this.droneGain || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.enabled ? 0.88 : 0, now, 0.06);
    this.droneGain.gain.cancelScheduledValues(now);
    this.droneGain.gain.setTargetAtTime(this.enabled && this.unlocked ? 0.055 : 0, now, 0.35);
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next && !this.unlocked) {
      void this.unlock();
    } else {
      this.syncDroneGain();
    }
  }

  public async toggleAsync(): Promise<boolean> {
    const next = !this.enabled;
    this.enabled = next;
    if (next) {
      await this.unlock();
      this.playPowerOnChord();
    } else {
      this.playPowerOffTick();
      this.syncDroneGain();
    }
    return this.enabled;
  }

  // Crisp spatial harmonic activation chord when Sound is toggled ON
  public playPowerOnChord(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [220, 329.63, 440, 659.25];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      const start = now + idx * 0.038;
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.052, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.36);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.38);
    });
  }

  // Subtle descending detent when Sound is toggled OFF
  private playPowerOffTick(): void {
    if (!this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.09);

    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  // Tactile mechanical latch/servo click when 3D modules lock into place
  public playLatchClick(moduleIndex = 0): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 680 + moduleIndex * 115;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(140 + moduleIndex * 20, now + 0.055);

    oscGain.gain.setValueAtTime(0.0001, now);
    oscGain.gain.linearRampToValueAtTime(0.08, now + 0.004);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.075);

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2100 + moduleIndex * 320;
      bp.Q.value = 3.2;

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.055, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.032);
    }
  }

  // Pneumatic sweep when the 3D engineering core scatters apart
  public playScatterSweep(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(280, now);
      bp.frequency.exponentialRampToValueAtTime(1550, now + 0.38);
      bp.Q.value = 1.6;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.09);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.52);
    }

    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(196, now);
    osc.frequency.exponentialRampToValueAtTime(369.99, now + 0.42);

    oGain.gain.setValueAtTime(0.0001, now);
    oGain.gain.linearRampToValueAtTime(0.032, now + 0.12);
    oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);

    osc.connect(oGain);
    oGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  // Ultra-crisp micro-tick for clean non-dragging hovers
  public playHoverTick(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2200, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.018);

    gain.gain.setValueAtTime(0.028, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.025);
  }

  // Precision click tick for UI / 3D selection
  public playClickTick(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1320, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.032);

    gain.gain.setValueAtTime(0.058, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  // Crisp mechanical terminal key tick
  public playKeyTick(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(920 + Math.random() * 140, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.016);

    gain.gain.setValueAtTime(0.018, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.022);
  }

  // Cinematic harmonic swell on primary CTA & spatial transitions
  public playCtaSwell(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const freqs = [110, 164.81, 220];
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(260, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.32);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.9);

    const swellGain = this.ctx.createGain();
    swellGain.gain.setValueAtTime(0.0001, now);
    swellGain.gain.linearRampToValueAtTime(0.068, now + 0.18);
    swellGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);

    filter.connect(swellGain);
    swellGain.connect(this.masterGain);

    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + 0.98);
    }
  }

  public dispose(): void {
    try {
      this.droneOscA?.stop();
      this.droneOscB?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore audio teardown errors
    }
    this.ctx = null;
    this.unlocked = false;
  }
}
