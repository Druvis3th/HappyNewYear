/**
 * 现代新中式民乐「短调」Web Audio 实时合成引擎（v3 精准音准丝竹小调版）
 *
 * 调式：G 宫五声音阶（G / A / B / D / E，全五声透明协和，无半音冲突）
 * 律动：108 BPM 轻快二拍短调（16 小节 A - A' - B - C 起承转合，有附点、气口与记忆点）
 * 声学设计：
 *  - 废弃存在整数采样误差的粗略延迟线，改用高精度多泛音物理衰减合成（0 音分跑调）
 *  - 主奏：清甜温润古筝（1-6 次谐波分层衰减 + 极轻木质触弦瞬态）
 *  - 伴奏：暖中阮纯净五度/宫商骨架 + 仅在乐句气口处轻拂古筝内音填补，绝不撞音
 *  - 呼应：竹笛在 A'/B/C 段与主旋律同音和鸣（轻气息、自然微颤）
 */

export type SfxKind =
  | 'tab'
  | 'tear'
  | 'shake'
  | 'fortune'
  | 'toast'
  | 'firework'
  | 'wish';

type PluckVoice = 'guzheng' | 'ruan';

// G 宫五声音阶（1=G4, 2=A4, 3=B4, 5=D5, 6=E5, 1'=G5, 2'=A5, 3'=B5）
const NOTE_FREQ = {
  G2: 98.0,
  A2: 110.0,
  B2: 123.47,
  D3: 146.83,
  E3: 164.81,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  D4: 293.66,
  E4: 329.63,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  D5: 587.33,
  E5: 659.25,
  G5: 783.99,
  A5: 880.0,
  B5: 987.77,
  D6: 1174.66,
} as const;

type NoteName = keyof typeof NOTE_FREQ;

interface LeadEvent {
  note: NoteName;
  vel?: number;
  /** 极柔和的前倚音（滑润起句） */
  grace?: NoteName;
}

interface FluteEvent {
  note: NoteName;
  durSteps: number;
  vel?: number;
}

// 108 BPM：轻快愉悦、松弛耐听的江南丝竹短调速度，每小节 2 拍 = 8 个十六分音符，16 小节 = 128 步
const BPM = 108;
const STEP_SEC = 60 / BPM / 4; // ~0.1389s，一轮约 17.78s
const TOTAL_STEPS = 128;

/**
 * 主旋律（古筝清弹）
 *
 * 简谱（1 = G4）：
 * A  (0..31):   5 65 3 5 | 6 1' 5 - | 3 5 2 3 | 1 6, 2 - |
 * A' (32..63):  5 65 3 5 | 6 1' 2' - | 1' 6 5 3 | 2 3 1 - |
 * B  (64..95):  1'.2' 1' 6 | 5 6 1' - | 2' 3' 2' 1' | 6 5 6 - |
 * C  (96..127): 1' 65 3 5 | 6 1' 5 - | 3 5 6 53 | 2 32 1 - |
 */
const LEAD_TRACK: Record<number, LeadEvent> = {
  // === A 段：明快起兴 ===
  // Bar 0: 5 65 3 5
  0: { note: 'D5', vel: 0.9, grace: 'B4' },
  2: { note: 'E5', vel: 0.78 },
  3: { note: 'D5', vel: 0.74 },
  4: { note: 'B4', vel: 0.84 },
  6: { note: 'D5', vel: 0.86 },

  // Bar 1: 6 1' 5 -
  8: { note: 'E5', vel: 0.88 },
  10: { note: 'G5', vel: 0.92 },
  12: { note: 'D5', vel: 0.9 },

  // Bar 2: 3 5 2 3
  16: { note: 'B4', vel: 0.84 },
  18: { note: 'D5', vel: 0.86 },
  20: { note: 'A4', vel: 0.82 },
  22: { note: 'B4', vel: 0.8 },

  // Bar 3: 1 6, 2 - (半终止，留出期待感)
  24: { note: 'G4', vel: 0.86 },
  26: { note: 'E4', vel: 0.76 },
  28: { note: 'A4', vel: 0.88 },

  // === A' 段：呼应上扬、圆满归宫 ===
  // Bar 4: 5 65 3 5
  32: { note: 'D5', vel: 0.9, grace: 'B4' },
  34: { note: 'E5', vel: 0.78 },
  35: { note: 'D5', vel: 0.74 },
  36: { note: 'B4', vel: 0.84 },
  38: { note: 'D5', vel: 0.86 },

  // Bar 5: 6 1' 2' - (向上扬起)
  40: { note: 'E5', vel: 0.88 },
  42: { note: 'G5', vel: 0.92 },
  44: { note: 'A5', vel: 0.94, grace: 'G5' },

  // Bar 6: 1' 6 5 3 (如流水轻落)
  48: { note: 'G5', vel: 0.88 },
  50: { note: 'E5', vel: 0.84 },
  52: { note: 'D5', vel: 0.86 },
  54: { note: 'B4', vel: 0.8 },

  // Bar 7: 2 3 1 - (稳归宫音)
  56: { note: 'A4', vel: 0.84 },
  58: { note: 'B4', vel: 0.82 },
  60: { note: 'G4', vel: 0.92 },

  // === B 段：高区欢腾、灯火明丽 ===
  // Bar 8: 1'. 2' 1' 6 (附点跳跃)
  64: { note: 'G5', vel: 0.92, grace: 'E5' },
  67: { note: 'A5', vel: 0.82 },
  68: { note: 'G5', vel: 0.88 },
  70: { note: 'E5', vel: 0.82 },

  // Bar 9: 5 6 1' -
  72: { note: 'D5', vel: 0.86 },
  74: { note: 'E5', vel: 0.84 },
  76: { note: 'G5', vel: 0.92 },

  // Bar 10: 2' 3' 2' 1' (全曲亮眼小高潮)
  80: { note: 'A5', vel: 0.92 },
  82: { note: 'B5', vel: 0.94 },
  84: { note: 'A5', vel: 0.88 },
  86: { note: 'G5', vel: 0.84 },

  // Bar 11: 6 5 6 - (羽音回旋)
  88: { note: 'E5', vel: 0.86 },
  90: { note: 'D5', vel: 0.8 },
  92: { note: 'E5', vel: 0.88 },

  // === C 段：圆润收束、无缝归宫 ===
  // Bar 12: 1' 65 3 5
  96: { note: 'G5', vel: 0.9 },
  98: { note: 'E5', vel: 0.78 },
  99: { note: 'D5', vel: 0.74 },
  100: { note: 'B4', vel: 0.84 },
  102: { note: 'D5', vel: 0.86 },

  // Bar 13: 6 1' 5 -
  104: { note: 'E5', vel: 0.88 },
  106: { note: 'G5', vel: 0.9 },
  108: { note: 'D5', vel: 0.88 },

  // Bar 14: 3 5 6 53
  112: { note: 'B4', vel: 0.84 },
  114: { note: 'D5', vel: 0.86 },
  116: { note: 'E5', vel: 0.88 },
  118: { note: 'D5', vel: 0.76 },
  119: { note: 'B4', vel: 0.74 },

  // Bar 15: 2 32 1 - (柔和归宫，余韵接回 A 段)
  120: { note: 'A4', vel: 0.86 },
  122: { note: 'B4', vel: 0.76 },
  123: { note: 'A4', vel: 0.74 },
  124: { note: 'G4', vel: 0.94 },
};

/**
 * 乐句气口轻拂（仅在长音留白时轻拨 1 个协和内音，像古筝左手轻托，绝不杂乱抢戏）
 */
const BREATH_FILL_TRACK: Record<number, { note: NoteName; vel: number }> = {
  14: { note: 'B4', vel: 0.42 },
  30: { note: 'D4', vel: 0.44 },
  46: { note: 'D5', vel: 0.44 },
  62: { note: 'D4', vel: 0.45 },
  78: { note: 'D5', vel: 0.44 },
  94: { note: 'B4', vel: 0.42 },
  110: { note: 'B4', vel: 0.42 },
  126: { note: 'D4', vel: 0.44 },
};

/**
 * 16 小节暖中阮低音骨架（纯净宫/商/羽/徵和声，严格对齐每小节旋律，零撞音）
 */
const BAR_BASS: Array<[NoteName, NoteName]> = [
  // A 段
  ['G2', 'D3'], // Bar 0: G
  ['E3', 'D3'], // Bar 1: Em -> D5
  ['G2', 'D3'], // Bar 2: G -> D
  ['A2', 'D3'], // Bar 3: Am -> D (半终止)
  // A' 段
  ['G2', 'D3'], // Bar 4: G
  ['E3', 'D3'], // Bar 5: Em -> D
  ['G2', 'E3'], // Bar 6: G -> Em
  ['D3', 'G2'], // Bar 7: D -> G (完满归宫)
  // B 段
  ['G2', 'E3'], // Bar 8: G -> Em
  ['D3', 'G2'], // Bar 9: D -> G
  ['D3', 'G3'], // Bar 10: D -> G (明亮高潮)
  ['E3', 'B3'], // Bar 11: Em (羽音空灵)
  // C 段
  ['G2', 'D3'], // Bar 12: G
  ['E3', 'D3'], // Bar 13: Em -> D
  ['G2', 'E3'], // Bar 14: G -> Em
  ['D3', 'G2'], // Bar 15: D -> G (归宫)
];

/**
 * 柔和竹笛弦管和鸣（与主旋律完全同音呼应，A' 段轻起、B 段明亮舒展、C 段温柔收尾）
 */
const FLUTE_TRACK: Record<number, FluteEvent> = {
  // A' 段后半句轻起接唱
  40: { note: 'E5', durSteps: 2, vel: 0.48 },
  42: { note: 'G5', durSteps: 2, vel: 0.52 },
  44: { note: 'A5', durSteps: 3.5, vel: 0.56 },
  48: { note: 'G5', durSteps: 2, vel: 0.5 },
  50: { note: 'E5', durSteps: 2, vel: 0.48 },
  52: { note: 'D5', durSteps: 2, vel: 0.46 },
  54: { note: 'B4', durSteps: 2, vel: 0.42 },

  // B 段欢腾舒展
  64: { note: 'G5', durSteps: 2.8, vel: 0.58 },
  67: { note: 'A5', durSteps: 1, vel: 0.52 },
  68: { note: 'G5', durSteps: 2, vel: 0.56 },
  70: { note: 'E5', durSteps: 2, vel: 0.5 },
  72: { note: 'D5', durSteps: 2, vel: 0.52 },
  74: { note: 'E5', durSteps: 2, vel: 0.52 },
  76: { note: 'G5', durSteps: 3.5, vel: 0.58 },

  80: { note: 'A5', durSteps: 2, vel: 0.58 },
  82: { note: 'B5', durSteps: 2, vel: 0.6 },
  84: { note: 'A5', durSteps: 2, vel: 0.56 },
  86: { note: 'G5', durSteps: 2, vel: 0.52 },
  88: { note: 'E5', durSteps: 2, vel: 0.52 },
  90: { note: 'D5', durSteps: 2, vel: 0.48 },
  92: { note: 'E5', durSteps: 3.5, vel: 0.52 },

  // C 段末句轻声托底收束
  104: { note: 'E5', durSteps: 2, vel: 0.48 },
  106: { note: 'G5', durSteps: 2, vel: 0.52 },
  108: { note: 'D5', durSteps: 3.5, vel: 0.5 },
  124: { note: 'G4', durSteps: 3.6, vel: 0.42 },
};

/**
 * 高精度多泛音物理衰减弹拨合成（Modal Synthesis）
 * - 100% 精确十二平均律音高（0 音分误差，彻底杜绝跑调）
 * - 各阶谐波独立指数衰减：高次泛音快衰，基频清润绵长，还原真实古筝与中阮的木质共鸣
 */
function createPluckedBuffer(
  ctx: AudioContext,
  freq: number,
  voice: PluckVoice
): AudioBuffer {
  const sr = ctx.sampleRate;
  const duration = voice === 'guzheng' ? 1.85 : 1.15;
  const totalSamples = Math.floor(sr * duration);
  const buffer = ctx.createBuffer(1, totalSamples, sr);
  const data = buffer.getChannelData(0);

  // 泛音振幅与衰减速率（高音自然缩短余韵，贴近真实琴弦物理特性）
  const pitchFactor = Math.pow(freq / 440, 0.36);
  const harmonics =
    voice === 'guzheng'
      ? [
          { mult: 1, amp: 1.0, decay: 1.75 * pitchFactor },
          { mult: 2, amp: 0.42, decay: 3.2 * pitchFactor },
          { mult: 3, amp: 0.21, decay: 5.4 * pitchFactor },
          { mult: 4, amp: 0.11, decay: 8.6 * pitchFactor },
          { mult: 5, amp: 0.055, decay: 13.0 * pitchFactor },
          { mult: 6, amp: 0.025, decay: 18.0 * pitchFactor },
        ]
      : [
          // 暖中阮：饱满温厚的低中频共鸣，高频收敛
          { mult: 1, amp: 1.0, decay: 2.6 * pitchFactor },
          { mult: 2, amp: 0.36, decay: 4.8 * pitchFactor },
          { mult: 3, amp: 0.14, decay: 8.5 * pitchFactor },
          { mult: 4, amp: 0.05, decay: 14.0 * pitchFactor },
        ];

  // 只保留奈奎斯特频率以内的泛音，防止混叠杂音
  const activeHarmonics = harmonics.filter((h) => freq * h.mult < Math.min(sr * 0.45, 7200));

  const twoPi = Math.PI * 2;
  const attackSamples = Math.max(16, Math.floor(sr * (voice === 'guzheng' ? 0.0055 : 0.0085)));
  const transientSamples = Math.floor(sr * 0.016);

  // 极轻木质拨弦触感（二阶平滑滤波噪声，只出现在起音前 16ms）
  let n1 = 0;
  let n2 = 0;
  const transientLevel = voice === 'guzheng' ? 0.08 : 0.06;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sr;

    let sample = 0;
    for (let hIdx = 0; hIdx < activeHarmonics.length; hIdx++) {
      const h = activeHarmonics[hIdx];
      // 微弱物理非谐性（极小量，增加真实丝弦鲜活度但不偏音）
      const f = freq * h.mult * (1 + 0.00008 * h.mult * h.mult);
      sample += h.amp * Math.exp(-h.decay * t) * Math.sin(twoPi * f * t);
    }

    if (i < transientSamples) {
      const raw = Math.random() * 2 - 1;
      n1 = n1 * 0.82 + raw * 0.18;
      n2 = n2 * 0.78 + n1 * 0.22;
      const tEnv = 1 - i / transientSamples;
      sample += n2 * tEnv * tEnv * transientLevel;
    }

    // 平滑起音与尾音淡出
    let env = 1;
    if (i < attackSamples) {
      const k = i / attackSamples;
      env = k * k * (3 - 2 * k);
    } else if (i > totalSamples - 1200) {
      env = (totalSamples - i) / 1200;
    }

    data[i] = sample * env;
  }

  // 峰值归一化
  let peak = 0;
  for (let i = 0; i < totalSamples; i++) {
    const a = Math.abs(data[i]);
    if (a > peak) peak = a;
  }
  if (peak > 0.001) {
    const scale = 0.84 / peak;
    for (let i = 0; i < totalSamples; i++) {
      data[i] *= scale;
    }
  }

  return buffer;
}

/** 暖木雅室短混响脉冲（0.78s，丝滑柔和，将古筝、中阮、竹笛融合在同一空间） */
function createWarmRoomImpulse(ctx: AudioContext): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * 0.78);
  const impulse = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const arr = impulse.getChannelData(ch);
    let lp1 = 0;
    let lp2 = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.pow(1 - t, 2.4);
      const n = (Math.random() * 2 - 1) * env;
      lp1 = lp1 * 0.76 + n * 0.24;
      lp2 = lp2 * 0.64 + lp1 * 0.36;
      arr[i] = lp2 * 0.52;
    }
  }
  return impulse;
}

function createNoiseBuffer(ctx: AudioContext, seconds = 0.6): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * seconds);
  const buf = ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    d[i] = Math.random() * 2 - 1;
  }
  return buf;
}

class FolkShortTuneEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private wetBus: GainNode | null = null;
  private pluckCache = new Map<string, AudioBuffer>();
  private noiseBuffer: AudioBuffer | null = null;

  private playing = false;
  private pausedByHidden = false;
  private userMuted = false;

  private stepIndex = 0;
  private nextStepTime = 0;
  private schedulerId: number | null = null;

  private listeners = new Set<(playing: boolean) => void>();

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibility);
    }
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  get hasUserMuted(): boolean {
    return this.userMuted;
  }

  subscribe(fn: (playing: boolean) => void): () => void {
    this.listeners.add(fn);
    fn(this.playing);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private notify() {
    for (const fn of this.listeners) {
      fn(this.playing);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      // 柔和温润总线处理：微抬中频木质共鸣，轻缓滚降极高频
      const warmthEq = ctx.createBiquadFilter();
      warmthEq.type = 'peaking';
      warmthEq.frequency.value = 420;
      warmthEq.Q.value = 0.85;
      warmthEq.gain.value = 1.6;

      const silkLowpass = ctx.createBiquadFilter();
      silkLowpass.type = 'lowpass';
      silkLowpass.frequency.value = 3800;
      silkLowpass.Q.value = 0.5;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 20;
      compressor.ratio.value = 2.4;
      compressor.attack.value = 0.012;
      compressor.release.value = 0.22;

      const master = ctx.createGain();
      master.gain.value = 0.0001;

      master.connect(warmthEq);
      warmthEq.connect(silkLowpass);
      silkLowpass.connect(compressor);
      compressor.connect(ctx.destination);
      this.masterGain = master;

      const dry = ctx.createGain();
      dry.gain.value = 0.82;
      dry.connect(master);
      this.dryBus = dry;

      const convolver = ctx.createConvolver();
      convolver.buffer = createWarmRoomImpulse(ctx);
      const wet = ctx.createGain();
      wet.gain.value = 0.28;
      wet.connect(convolver);
      convolver.connect(master);
      this.wetBus = wet;

      this.noiseBuffer = createNoiseBuffer(ctx, 0.7);
    }
    return this.ctx;
  }

  private getPluckBuffer(note: NoteName, voice: PluckVoice): AudioBuffer | null {
    const ctx = this.ctx;
    if (!ctx) return null;
    const key = `${voice}:${note}`;
    let buf = this.pluckCache.get(key);
    if (!buf) {
      buf = createPluckedBuffer(ctx, NOTE_FREQ[note], voice);
      this.pluckCache.set(key, buf);
    }
    return buf;
  }

  async start(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }

    this.userMuted = false;
    this.pausedByHidden = false;

    if (this.playing) return true;

    this.playing = true;
    this.stepIndex = 0;
    this.nextStepTime = ctx.currentTime + 0.06;

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.42, now + 0.32);

    this.startScheduler();
    this.notify();
    return true;
  }

  stop(markUserMuted = true) {
    if (markUserMuted) {
      this.userMuted = true;
    }
    if (!this.playing) return;

    this.playing = false;
    this.stopScheduler();

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    }
    this.notify();
  }

  async toggle(): Promise<boolean> {
    if (this.playing) {
      this.stop(true);
      return false;
    }
    return this.start();
  }

  async startIfNotMuted(): Promise<boolean> {
    if (this.userMuted || this.playing) return this.playing;
    return this.start();
  }

  private handleVisibility = () => {
    if (document.hidden) {
      if (this.playing) {
        this.pausedByHidden = true;
        this.stop(false);
      }
    } else if (this.pausedByHidden && !this.userMuted) {
      this.pausedByHidden = false;
      void this.start();
    }
  };

  private startScheduler() {
    this.stopScheduler();
    this.schedulerId = window.setInterval(() => {
      if (!this.ctx || !this.playing) return;
      const horizon = this.ctx.currentTime + 0.14;
      while (this.nextStepTime < horizon) {
        this.scheduleStep(this.stepIndex, this.nextStepTime);
        this.nextStepTime += STEP_SEC;
        this.stepIndex = (this.stepIndex + 1) % TOTAL_STEPS;
      }
    }, 35);
  }

  private stopScheduler() {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private scheduleStep(step: number, time: number) {
    const bar = Math.floor(step / 8);
    const beatStep = step % 8;

    // 1) 主旋律：清甜温润古筝
    const lead = LEAD_TRACK[step];
    if (lead) {
      if (lead.grace) {
        this.triggerPluck(lead.grace, 'guzheng', time - 0.045, (lead.vel ?? 0.86) * 0.2, -0.05);
      }
      this.triggerPluck(lead.note, 'guzheng', time, (lead.vel ?? 0.86) * 0.34, 0.07);
    }

    // 2) 乐句气口轻拂（仅在长音留白时点染 1 声协和内音）
    const fill = BREATH_FILL_TRACK[step];
    if (fill) {
      this.triggerPluck(fill.note, 'guzheng', time, fill.vel * 0.24, -0.14);
    }

    // 3) 暖中阮低音骨架（纯净二拍支撑）
    const bassPair = BAR_BASS[bar];
    if (bassPair) {
      if (beatStep === 0) {
        this.triggerPluck(bassPair[0], 'ruan', time, 0.25, -0.1);
      } else if (beatStep === 4) {
        this.triggerPluck(bassPair[1], 'ruan', time, 0.19, -0.05);
      }
    }

    // 4) 克制打击乐：温软堂鼓 + 轻细木鱼点缀
    if (beatStep === 0) {
      this.triggerDrum(time, bar % 4 === 0 ? 0.18 : 0.12);
    }
    if (beatStep === 6 && bar % 2 === 0) {
      this.triggerWoodblock(time, 0.055, 780);
    }
    if (step === 0 || step === 64 || step === 124) {
      this.triggerSmallBell(time, 0.032);
    }

    // 5) 柔和竹笛弦管和鸣
    const flute = FLUTE_TRACK[step];
    if (flute) {
      this.triggerFlute(
        flute.note,
        time,
        flute.durSteps * STEP_SEC * 0.94,
        (flute.vel ?? 0.52) * 0.2
      );
    }
  }

  private triggerPluck(
    note: NoteName,
    voice: PluckVoice,
    time: number,
    gainLevel: number,
    panValue = 0
  ) {
    const ctx = this.ctx;
    if (!ctx || !this.dryBus || !this.wetBus) return;
    const buf = this.getPluckBuffer(note, voice);
    if (!buf) return;

    const start = Math.max(ctx.currentTime, time);
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainLevel, start);
    src.connect(gain);

    let tailNode: AudioNode = gain;
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = panValue;
      tailNode.connect(panner);
      tailNode = panner;
    }

    tailNode.connect(this.dryBus);
    tailNode.connect(this.wetBus);
    src.start(start);
  }

  private triggerFlute(
    note: NoteName,
    time: number,
    duration: number,
    gainLevel: number
  ) {
    const ctx = this.ctx;
    if (!ctx || !this.dryBus || !this.wetBus) return;
    const start = Math.max(ctx.currentTime, time);
    const freq = NOTE_FREQ[note];

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, start);

    // 轻柔自然气息颤音（只在中后段微微浮现）
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vib.frequency.value = 5.0;
    vibGain.gain.setValueAtTime(0, start);
    vibGain.gain.linearRampToValueAtTime(freq * 0.0038, start + Math.min(0.16, duration * 0.65));
    vib.connect(vibGain);
    vibGain.connect(osc1.frequency);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, start);
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = 0.12;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2400;

    const env = ctx.createGain();
    const attack = Math.min(0.045, duration * 0.28);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gainLevel, start + attack);
    env.gain.setValueAtTime(gainLevel * 0.85, start + Math.max(attack + 0.02, duration - 0.07));
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc1.connect(filter);
    osc2.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(env);
    env.connect(this.dryBus);
    env.connect(this.wetBus);

    if (this.noiseBuffer) {
      const breath = ctx.createBufferSource();
      breath.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq * 1.95;
      bp.Q.value = 6.5;
      const bGain = ctx.createGain();
      bGain.gain.setValueAtTime(0.0001, start);
      bGain.gain.linearRampToValueAtTime(gainLevel * 0.09, start + 0.022);
      bGain.gain.exponentialRampToValueAtTime(0.0001, start + Math.min(0.08, duration * 0.55));
      breath.connect(bp);
      bp.connect(bGain);
      bGain.connect(this.dryBus);
      breath.start(start);
      breath.stop(start + 0.09);
    }

    osc1.start(start);
    osc2.start(start);
    vib.start(start);
    osc1.stop(start + duration + 0.03);
    osc2.stop(start + duration + 0.03);
    vib.stop(start + duration + 0.03);
  }

  private triggerDrum(time: number, gainLevel: number) {
    const ctx = this.ctx;
    if (!ctx || !this.dryBus) return;
    const start = Math.max(ctx.currentTime, time);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, start);
    osc.frequency.exponentialRampToValueAtTime(68, start + 0.1);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 300;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(gainLevel, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.17);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.dryBus);
    osc.start(start);
    osc.stop(start + 0.18);
  }

  private triggerWoodblock(time: number, gainLevel: number, baseFreq: number) {
    const ctx = this.ctx;
    if (!ctx || !this.dryBus || !this.wetBus) return;
    const start = Math.max(ctx.currentTime, time);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, start);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, start + 0.032);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = baseFreq * 1.04;
    bp.Q.value = 2.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(gainLevel, start + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.048);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(this.dryBus);
    gain.connect(this.wetBus);
    osc.start(start);
    osc.stop(start + 0.055);
  }

  private triggerSmallBell(time: number, gainLevel: number) {
    const ctx = this.ctx;
    if (!ctx || !this.dryBus || !this.wetBus) return;
    const start = Math.max(ctx.currentTime, time);
    // 与 G 宫协和的玉磬泛音（G6 = 1567.98Hz, D7 = 2349.32Hz）
    const freqs = [1567.98, 2349.32];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);

      const g = ctx.createGain();
      const peak = gainLevel / (idx + 1);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(peak, start + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.52 - idx * 0.14);

      osc.connect(g);
      g.connect(this.dryBus!);
      g.connect(this.wetBus!);
      osc.start(start);
      osc.stop(start + 0.54);
    });
  }

  playSfx(kind: SfxKind) {
    if (!this.playing || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    switch (kind) {
      case 'tab':
        this.triggerWoodblock(now, 0.095, 820);
        break;
      case 'tear':
        this.triggerWoodblock(now, 0.085, 900);
        this.triggerPluck('D5', 'guzheng', now + 0.04, 0.28, 0.08);
        this.triggerPluck('G5', 'guzheng', now + 0.12, 0.3, -0.08);
        break;
      case 'shake':
        this.triggerWoodblock(now, 0.095, 960);
        this.triggerWoodblock(now + 0.08, 0.08, 840);
        this.triggerWoodblock(now + 0.16, 0.095, 1000);
        this.triggerWoodblock(now + 0.24, 0.075, 820);
        break;
      case 'fortune':
        this.triggerPluck('G4', 'guzheng', now, 0.26, -0.12);
        this.triggerPluck('B4', 'guzheng', now + 0.065, 0.28, 0);
        this.triggerPluck('D5', 'guzheng', now + 0.13, 0.3, 0.08);
        this.triggerPluck('G5', 'guzheng', now + 0.195, 0.34, 0.14);
        this.triggerSmallBell(now + 0.21, 0.05);
        break;
      case 'toast':
        this.triggerSmallBell(now, 0.065);
        this.triggerPluck('G5', 'guzheng', now + 0.03, 0.22, 0);
        break;
      case 'firework':
        this.triggerFireworkPop(now);
        break;
      case 'wish': {
        const notes: NoteName[] = ['G4', 'B4', 'D5', 'E5', 'G5'];
        notes.forEach((n, i) => {
          this.triggerPluck(n, 'guzheng', now + i * 0.058, 0.28, (i - 2) * 0.1);
        });
        this.triggerSmallBell(now + 0.28, 0.048);
        break;
      }
    }
  }

  private triggerFireworkPop(now: number) {
    const ctx = this.ctx;
    if (!ctx || !this.dryBus || !this.wetBus || !this.noiseBuffer) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(460, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 0.36);
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.016);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.dryBus);
    gain.connect(this.wetBus);
    src.start(now);
    src.stop(now + 0.44);

    this.triggerSmallBell(now + 0.03, 0.03);
  }
}

export const folkAudio = new FolkShortTuneEngine();
