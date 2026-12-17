// Web Audio로 합성하는 효과음. 파일을 쓰지 않는다. 광산철도와 항구 미션이 함께 쓴다.

type Ctx = AudioContext;

export class Synth {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  muted = false;

  /** 사용자 입력(탭, 키) 안에서 불러야 브라우저가 소리를 허용한다. */
  resume() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.02);
  }

  get ready() {
    return !!this.ctx && !!this.master;
  }

  tone(freq: number, dur: number, opts: { type?: OscillatorType; gain?: number; slideTo?: number; delay?: number } = {}) {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + (opts.delay ?? 0);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = opts.type ?? "sine";
    o.frequency.setValueAtTime(freq, t0);
    if (opts.slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.slideTo), t0 + dur);
    const peak = opts.gain ?? 0.25;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  noise(dur: number, opts: { freq?: number; q?: number; gain?: number; type?: BiquadFilterType; slideTo?: number; delay?: number } = {}) {
    if (!this.ctx || !this.master || !this.noiseBuf) return;
    const t0 = this.ctx.currentTime + (opts.delay ?? 0);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = opts.type ?? "bandpass";
    f.frequency.setValueAtTime(opts.freq ?? 1200, t0);
    if (opts.slideTo) f.frequency.exponentialRampToValueAtTime(opts.slideTo, t0 + dur);
    f.Q.value = opts.q ?? 1;
    const g = this.ctx.createGain();
    const peak = opts.gain ?? 0.3;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  /** 끊기지 않는 바퀴/물소리 바탕. update로 높낮이와 세기를 바꾼다. */
  loop(kind: "wheels" | "water" | "whirl"): { update: (speed01: number, extra?: number) => void; stop: () => void } {
    if (!this.ctx || !this.master || !this.noiseBuf) return { update: () => {}, stop: () => {} };
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = kind === "wheels" ? "bandpass" : "lowpass";
    f.Q.value = kind === "wheels" ? 2 : 0.7;
    const g = ctx.createGain();
    g.gain.value = 0;
    // 바퀴: 왼쪽/오른쪽 소리 분리를 위해 스테레오 팬
    const pan = ctx.createStereoPanner();
    src.connect(f).connect(g).connect(pan).connect(this.master);
    src.start();
    const base = kind === "wheels" ? 180 : kind === "water" ? 500 : 260;
    return {
      update: (s, extra = 0) => {
        const t = ctx.currentTime;
        f.frequency.setTargetAtTime(base + s * (kind === "wheels" ? 900 : 700), t, 0.05);
        g.gain.setTargetAtTime(kind === "wheels" ? 0.02 + s * 0.12 : 0.03 + s * 0.1 + extra * 0.1, t, 0.05);
        pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, extra)), t, 0.05);
      },
      stop: () => {
        g.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
        window.setTimeout(() => {
          try {
            src.stop();
          } catch {
            /* 이미 멈춤 */
          }
        }, 200);
      },
    };
  }

  // --- 광산철도 소리
  clack(speed01: number) {
    this.noise(0.05, { freq: 900 + speed01 * 1200, q: 4, gain: 0.07 + speed01 * 0.05 });
  }
  jump() {
    this.noise(0.28, { freq: 500, slideTo: 2600, q: 0.8, gain: 0.18 });
    this.tone(320, 0.18, { type: "triangle", slideTo: 620, gain: 0.1 });
  }
  land() {
    this.noise(0.12, { freq: 220, type: "lowpass", gain: 0.35 });
    this.noise(0.18, { freq: 4200, q: 2, gain: 0.12 });
  }
  warn(kind: "jump" | "hill" | "tilt") {
    if (kind === "jump") this.tone(880, 0.09, { type: "square", gain: 0.08 });
    if (kind === "hill") this.tone(220, 0.16, { type: "square", gain: 0.1 });
    if (kind === "tilt") {
      this.tone(1040, 0.08, { type: "square", gain: 0.08 });
      this.tone(1320, 0.08, { type: "square", gain: 0.08, delay: 0.1 });
    }
  }
  thud() {
    this.noise(0.3, { freq: 160, type: "lowpass", gain: 0.5 });
    this.tone(110, 0.3, { type: "sine", slideTo: 55, gain: 0.35 });
  }
  mash() {
    this.tone(520 + Math.random() * 80, 0.05, { type: "triangle", gain: 0.1 });
  }
  chime() {
    [784, 988, 1175].forEach((f, i) => this.tone(f, 0.45, { gain: 0.14, delay: i * 0.09 }));
  }
  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.5, { type: "triangle", gain: 0.16, delay: i * 0.12 }));
  }
  fail() {
    [330, 262, 196].forEach((f, i) => this.tone(f, 0.35, { type: "sawtooth", gain: 0.1, delay: i * 0.14 }));
  }

  // --- 배 소리
  splash(strength = 1) {
    this.noise(0.22, { freq: 900, slideTo: 300, q: 0.7, gain: 0.22 * strength });
  }
  bump() {
    this.thud();
  }
  gulp() {
    this.tone(420, 0.3, { slideTo: 180, gain: 0.12, type: "sine" });
  }
  petal() {
    this.tone(1318, 0.18, { gain: 0.1 });
    this.tone(1760, 0.22, { gain: 0.08, delay: 0.07 });
  }
  roar() {
    this.tone(90, 0.5, { type: "sawtooth", slideTo: 60, gain: 0.18 });
    this.noise(0.5, { freq: 300, type: "lowpass", gain: 0.2 });
  }
}

export function vibrate(ms: number) {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(ms);
}
