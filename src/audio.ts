// Sound effects, synthesised with Web Audio.
import { settings, volume } from './settings.ts';
let audioCtx: AudioContext | null = null,
  masterGain: GainNode | null = null;
const SOUND_GAIN = 0.24;
// The setting changed: every way out follows it.
export function soundVolumeChanged() {
  if (masterGain) masterGain.gain.value = SOUND_GAIN * volume('sound');
  if (blastOut) blastOut.gain.value = BLAST_LEVEL * volume('sound');
}
// Effects and music share one context. Browsers start it only after a click or key press; without Web Audio there is none.
export function audioContext(): AudioContext | null {
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null;
    audioCtx ||= new Context();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch (e) {
    return null;
  }
}
// The blast: the old ingredients (triangle falling, held noise, a square underneath) with a thump in front, longer and
// denser. It leaves through its own soft clipper, past the limiter of the small effects, so it stays the loudest thing.
// The big ball adds a low rumble and rings on for about a second.
const BLAST_LEVEL = 0.316,
  BLAST_DRIVE = 4.5,
  BLAST_GAP = 0.045,
  CHAIN_GAP = 0.25,
  CHAIN_MAX = 7;
let blastIn: GainNode | null = null,
  blastOut: GainNode | null = null,
  chain = 0;
const lastBlast = { small: -Infinity, big: -Infinity },
  held = new Map<number, AudioBuffer>();
// Noise whose value changes `rate` times a second: the coarse grain of the old effect, the same at every sample rate.
function heldNoise(ctx: AudioContext, rate: number): AudioBuffer {
  let buf = held.get(rate);
  if (buf) return buf;
  buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.2), ctx.sampleRate);
  const a = buf.getChannelData(0),
    hold = Math.max(1, Math.round(ctx.sampleRate / rate));
  let v = 0;
  for (let i = 0; i < a.length; i++) {
    if (i % hold === 0) v = Math.random() * 2 - 1;
    a[i] = v;
  }
  held.set(rate, buf);
  return buf;
}
function blast(ctx: AudioContext, t: number, big: boolean) {
  const size = big ? 'big' : 'small';
  if (t - lastBlast[size] < BLAST_GAP) return;
  // Blasts in quick succession are a chain reaction: each link sounds a semitone higher.
  chain = t - Math.max(lastBlast.small, lastBlast.big) < CHAIN_GAP ? Math.min(chain + 1, CHAIN_MAX) : 0;
  lastBlast[size] = t;
  if (!blastIn) {
    blastIn = ctx.createGain();
    blastOut = ctx.createGain();
    const shaper = ctx.createWaveShaper(),
      curve = new Float32Array(8193);
    for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(BLAST_DRIVE * (i / 4096 - 1)) / Math.tanh(BLAST_DRIVE);
    shaper.curve = curve;
    shaper.oversample = '2x';
    blastOut.gain.value = BLAST_LEVEL * volume('sound');
    blastIn.connect(shaper);
    shaper.connect(blastOut);
    blastOut.connect(ctx.destination);
  }
  const out = blastIn,
    k = 2 ** ((chain + (Math.random() * 2 - 1) * 0.4) / 12);
  const fade = (g: GainNode, amp: number, attack: number, tau: number) => {
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(amp, t + attack);
    g.gain.setTargetAtTime(0, t + attack, tau);
  };
  // A tone that falls from `from` towards `to`; `drop` is how fast.
  const fall = (type: OscillatorType, from: number, to: number, drop: number, amp: number, tau: number) => {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from * k, t);
    o.frequency.setTargetAtTime(to * k, t, drop);
    fade(g, amp, 0.003, tau);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + tau * 7);
  };
  const rush = (rate: number, from: number, to: number, amp: number, attack: number, tau: number) => {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      g = ctx.createGain();
    src.buffer = heldNoise(ctx, rate);
    filter.type = 'lowpass';
    filter.Q.value = 0.7;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.setTargetAtTime(to, t, tau * 1.2);
    fade(g, amp, attack, tau);
    src.connect(filter);
    filter.connect(g);
    g.connect(out);
    src.start(t, Math.random() * 0.1);
    src.stop(t + attack + tau * 7);
  };
  if (big) {
    fall('sine', 330, 50, 0.028, 1.1, 0.17);
    fall('triangle', 165, 44, 0.08, 0.55, 0.14);
    rush(4800, 1900, 150, 0.7, 0.002, 0.13);
    rush(1200, 420, 90, 0.7, 0.03, 0.24);
  } else {
    fall('sine', 330, 52, 0.028, 0.9, 0.1);
    fall('triangle', 170, 42, 0.09, 0.7, 0.12);
    fall('square', 95, 40, 0.05, 0.2, 0.06);
    rush(4800, 2100, 170, 0.8, 0.002, 0.12);
  }
}
// Original procedural effects from v0.1, remixed with short layered retro waveforms.
export function sound(kind: string, level = 1) {
  if (!settings.sound.on) return;
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    if (!masterGain) {
      masterGain = audioCtx.createGain();
      masterGain.gain.value = SOUND_GAIN * volume('sound');
      const limiter = audioCtx.createDynamicsCompressor();
      limiter.threshold.value = -16;
      limiter.ratio.value = 5;
      masterGain.connect(limiter);
      limiter.connect(audioCtx.destination);
    }
    const t = audioCtx.currentTime;
    const tone = (freq: number, end: number, dur: number, type: OscillatorType = 'square', amp = 0.13, delay = 0) => {
      const o = audioCtx!.createOscillator(),
        g = audioCtx!.createGain(),
        at = t + delay;
      o.type = type;
      o.frequency.setValueAtTime(freq, at);
      o.frequency.exponentialRampToValueAtTime(Math.max(30, end), at + dur);
      g.gain.setValueAtTime(0.001, at);
      g.gain.linearRampToValueAtTime(amp * level, at + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, at + dur);
      o.connect(g);
      g.connect(masterGain!);
      o.start(at);
      o.stop(at + dur + 0.01);
    };
    if (kind === 'burst' || kind === 'megaburst') {
      blast(audioCtx, t, kind === 'megaburst');
    } else if (kind === 'place') {
      tone(330, 145, 0.085, 'triangle', 0.22);
      tone(720, 460, 0.045, 'square', 0.07);
    } else if (kind === 'pick') {
      tone(740, 860, 0.075, 'square', 0.14);
      tone(1040, 1320, 0.1, 'triangle', 0.24, 0.045);
    } else if (kind === 'hit') {
      tone(370, 130, 0.18, 'square', 0.1);
      tone(520, 175, 0.14, 'triangle', 0.22);
    } else if (kind === 'laser') {
      tone(1250, 330, 0.18, 'square', 0.09);
      tone(560, 200, 0.15, 'triangle', 0.1);
    } else if (kind === 'throw') {
      tone(520, 900, 0.09, 'triangle', 0.14);
    } else if (kind === 'stun') {
      tone(880, 440, 0.12, 'square', 0.08);
      tone(660, 330, 0.16, 'triangle', 0.16, 0.05);
    } else if (kind === 'flap') {
      tone(300, 520, 0.05, 'square', 0.08);
      tone(520, 300, 0.07, 'triangle', 0.16, 0.05);
    } else if (kind === 'mega') {
      tone(220, 110, 0.14, 'triangle', 0.26);
      tone(880, 1320, 0.12, 'square', 0.07, 0.03);
    } else if (kind === 'curse') {
      tone(620, 310, 0.16, 'square', 0.08);
      tone(466, 233, 0.2, 'triangle', 0.16, 0.07);
    } else if (kind === 'kick') {
      tone(260, 150, 0.06, 'triangle', 0.22);
      tone(640, 420, 0.05, 'square', 0.07, 0.015);
    } else if (kind === 'nudge') {
      tone(210, 120, 0.07, 'triangle', 0.2);
      tone(420, 300, 0.05, 'square', 0.05, 0.02);
    } else if (kind === 'bark') {
      tone(160, 77, 0.105, 'triangle', 0.18);
      tone(250, 110, 0.07, 'square', 0.09, 0.05);
    } else if (kind === 'win') {
      tone(480, 720, 0.16, 'triangle', 0.19);
      tone(840, 1020, 0.2, 'square', 0.1, 0.12);
    } else {
      tone(500, 820, 0.09, 'square', 0.12);
    }
  } catch (e) {}
}
