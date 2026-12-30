// Sound effects, synthesised with Web Audio.
import { settings, volume } from './settings.ts';
let audioCtx: AudioContext | null = null,
  masterGain: GainNode | null = null;
const SOUND_GAIN = 0.24;
// The setting changed: every way out follows it.
export function soundVolumeChanged() {
  if (masterGain) masterGain.gain.value = SOUND_GAIN * volume('sound');
  for (const [name, w] of ways) w.out.gain.value = WAYS[name].level * volume('sound');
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
// The effects that carry the game leave through a soft clipper of their own, past the limiter of the small ones:
// it makes them denser, and the blast stays the loudest thing. drive is how hard it clips, level what comes out.
const WAYS = {
  blast: { drive: 4.5, level: 0.316 },
  hit: { drive: 3, level: 0.242 },
  place: { drive: 2.2, level: 0.219 },
  mega: { drive: 2.6, level: 0.258 },
  stun: { drive: 2.2, level: 0.446 },
  curse: { drive: 2.2, level: 0.316 },
  kick: { drive: 2.2, level: 0.431 },
  nudge: { drive: 2.2, level: 0.304 },
  bark: { drive: 3, level: 0.118 },
  growl: { drive: 3, level: 0.116 },
  out: { drive: 2.2, level: 0.327 },
};
// Old effects that stay as they are and are only raised to sit with the others.
const LIFT = { laser: 2.6, flap: 2.2, throw: 2.6 };
type Way = keyof typeof WAYS;
const ways = new Map<Way, { input: GainNode; out: GainNode }>();
function way(ctx: AudioContext, name: Way): GainNode {
  let w = ways.get(name);
  if (!w) {
    const { drive, level } = WAYS[name],
      shaper = ctx.createWaveShaper(),
      curve = new Float32Array(8193);
    w = { input: ctx.createGain(), out: ctx.createGain() };
    for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(drive * (i / 4096 - 1)) / Math.tanh(drive);
    shaper.curve = curve;
    shaper.oversample = '2x';
    w.out.gain.value = level * volume('sound');
    w.input.connect(shaper);
    shaper.connect(w.out);
    w.out.connect(ctx.destination);
    ways.set(name, w);
  }
  return w.input;
}
// No two alike: up to `semitones` higher or lower.
const bend = (semitones: number) => 2 ** (((Math.random() * 2 - 1) * semitones) / 12);
const fade = (g: GainNode, t: number, amp: number, attack: number, tau: number) => {
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(amp, t + attack);
  g.gain.setTargetAtTime(0, t + attack, tau);
};
// A tone that falls from `from` towards `to`; `drop` is how fast. With a sine and a quick drop it is a thump.
function fall(
  ctx: AudioContext,
  out: AudioNode,
  t: number,
  type: OscillatorType,
  from: number,
  to: number,
  drop: number,
  amp: number,
  tau: number,
) {
  const o = ctx.createOscillator(),
    g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.setTargetAtTime(to, t, drop);
  fade(g, t, amp, 0.003, tau);
  o.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + tau * 7);
}
// Held noise through a low-pass that closes from `from` to `to`.
function rush(
  ctx: AudioContext,
  out: AudioNode,
  t: number,
  rate: number,
  from: number,
  to: number,
  amp: number,
  attack: number,
  tau: number,
) {
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    g = ctx.createGain();
  src.buffer = heldNoise(ctx, rate);
  filter.type = 'lowpass';
  filter.Q.value = 0.7;
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.setTargetAtTime(to, t, tau * 1.2);
  fade(g, t, amp, attack, tau);
  src.connect(filter);
  filter.connect(g);
  g.connect(out);
  src.start(t, Math.random() * 0.1);
  src.stop(t + attack + tau * 7);
}
// A triangle whose pitch trembles `rate` times a second by `depth` Hz while it sinks: dizzy.
function tremble(
  ctx: AudioContext,
  out: AudioNode,
  t: number,
  from: number,
  to: number,
  dur: number,
  amp: number,
  rate: number,
  depth: number,
) {
  const o = ctx.createOscillator(),
    lfo = ctx.createOscillator(),
    swing = ctx.createGain(),
    g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  lfo.frequency.value = rate;
  swing.gain.value = depth;
  lfo.connect(swing);
  swing.connect(o.frequency);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(amp, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(out);
  o.start(t);
  lfo.start(t);
  o.stop(t + dur + 0.01);
  lfo.stop(t + dur + 0.01);
}
// The blast: the old ingredients (triangle falling, held noise, a square underneath) with a thump in front, longer and
// denser. The big ball adds a low rumble and rings on for about a second.
const BLAST_GAP = 0.045,
  CHAIN_GAP = 0.25,
  CHAIN_MAX = 7;
let chain = 0;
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
  const out = way(ctx, 'blast'),
    k = 2 ** (chain / 12) * bend(0.4);
  if (big) {
    fall(ctx, out, t, 'sine', 330 * k, 50 * k, 0.028, 1.1, 0.17);
    fall(ctx, out, t, 'triangle', 165 * k, 44 * k, 0.08, 0.55, 0.14);
    rush(ctx, out, t, 4800, 1900, 150, 0.7, 0.002, 0.13);
    rush(ctx, out, t, 1200, 420, 90, 0.7, 0.03, 0.24);
  } else {
    fall(ctx, out, t, 'sine', 330 * k, 52 * k, 0.028, 0.9, 0.1);
    fall(ctx, out, t, 'triangle', 170 * k, 42 * k, 0.09, 0.7, 0.12);
    fall(ctx, out, t, 'square', 95 * k, 40 * k, 0.05, 0.2, 0.06);
    rush(ctx, out, t, 4800, 2100, 170, 0.8, 0.002, 0.12);
  }
}
// The dog's voice box: what goes in comes out through two resonances, like a mouth shaping a sound.
function muzzle(ctx: AudioContext, out: AudioNode, form: number, spread: number, q: number): GainNode {
  const input = ctx.createGain(),
    low = ctx.createBiquadFilter(),
    high = ctx.createBiquadFilter(),
    half = ctx.createGain();
  low.type = high.type = 'bandpass';
  low.frequency.value = form;
  high.frequency.value = form * spread;
  low.Q.value = q;
  high.Q.value = 3;
  half.gain.value = 0.5;
  input.connect(low);
  input.connect(high);
  low.connect(out);
  high.connect(half);
  half.connect(out);
  return input;
}
// A deep woof: a sawtooth that jumps up and drops, with a breath of noise at the start.
function woof(ctx: AudioContext, out: AudioNode, t: number, k: number, amp: number) {
  const dur = 0.16,
    form = 520,
    o = ctx.createOscillator(),
    g = ctx.createGain(),
    src = ctx.createBufferSource(),
    air = ctx.createBiquadFilter(),
    breath = ctx.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(170 * k, t);
  o.frequency.linearRampToValueAtTime(250 * k, t + dur * 0.25);
  o.frequency.exponentialRampToValueAtTime(105 * k, t + dur);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(amp, t + 0.006);
  g.gain.setValueAtTime(amp, t + dur * 0.35);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(muzzle(ctx, out, form, 2.3, 3));
  src.buffer = heldNoise(ctx, 4800);
  air.type = 'bandpass';
  air.frequency.value = form * 1.5;
  air.Q.value = 1;
  breath.gain.setValueAtTime(0.3 * amp, t);
  breath.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.6);
  src.connect(air);
  air.connect(breath);
  breath.connect(out);
  o.start(t);
  o.stop(t + dur + 0.01);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur);
}
// A short growl: a very low sawtooth and some noise, swelling and ebbing about 25 times a second.
function growl(ctx: AudioContext, out: AudioNode, t: number, k: number, amp: number) {
  const dur = 0.38,
    form = 430,
    depth = 0.75,
    o = ctx.createOscillator(),
    wobble = ctx.createOscillator(),
    drift = ctx.createGain(),
    pulse = ctx.createOscillator(),
    swing = ctx.createGain(),
    throb = ctx.createGain(),
    g = ctx.createGain(),
    chest = ctx.createBiquadFilter(),
    body = ctx.createGain(),
    src = ctx.createBufferSource(),
    air = ctx.createBiquadFilter(),
    breath = ctx.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(92 * k, t);
  o.frequency.linearRampToValueAtTime(78 * k, t + dur);
  wobble.frequency.value = 7;
  drift.gain.value = 4;
  wobble.connect(drift);
  drift.connect(o.frequency);
  pulse.type = 'triangle';
  pulse.frequency.setValueAtTime(24, t);
  pulse.frequency.linearRampToValueAtTime(31, t + dur);
  throb.gain.value = 1 - depth / 2;
  swing.gain.value = depth / 2;
  pulse.connect(swing);
  swing.connect(throb.gain);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(amp, t + 0.05);
  g.gain.setValueAtTime(amp, t + dur - 0.12);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  chest.type = 'lowpass';
  chest.frequency.value = 260;
  body.gain.value = 0.35;
  src.buffer = heldNoise(ctx, 4800);
  air.type = 'bandpass';
  air.frequency.value = form * 1.6;
  air.Q.value = 1;
  breath.gain.value = 0.22;
  o.connect(throb);
  src.connect(air);
  air.connect(breath);
  breath.connect(throb);
  throb.connect(g);
  g.connect(muzzle(ctx, out, form, 2.6, 2));
  g.connect(chest);
  chest.connect(body);
  body.connect(out);
  for (const x of [o, wobble, pulse]) {
    x.start(t);
    x.stop(t + dur + 0.02);
  }
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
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
    const tone = (
      freq: number,
      end: number,
      dur: number,
      type: OscillatorType = 'square',
      amp = 0.13,
      delay = 0,
      out: AudioNode = masterGain!,
    ) => {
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
      g.connect(out);
      o.start(at);
      o.stop(at + dur + 0.01);
    };
    if (kind === 'burst' || kind === 'megaburst') {
      blast(audioCtx, t, kind === 'megaburst');
    } else if (kind === 'place') {
      // the old plop with a small thump underneath
      const out = way(audioCtx, 'place'),
        k = bend(0.3);
      tone(330 * k, 145 * k, 0.085, 'triangle', 0.22, 0, out);
      tone(720 * k, 460 * k, 0.045, 'square', 0.07, 0, out);
      fall(audioCtx, out, t, 'sine', 260 * k, 85 * k, 0.016, 0.14 * level, 0.03);
    } else if (kind === 'pick') {
      tone(740, 860, 0.075, 'square', 0.14);
      tone(1040, 1320, 0.1, 'triangle', 0.24, 0.045);
    } else if (kind === 'hit') {
      // the old falling cry with a thump and a short rush of noise
      const out = way(audioCtx, 'hit'),
        k = bend(0.3);
      tone(370 * k, 130 * k, 0.18, 'square', 0.1, 0, out);
      tone(520 * k, 175 * k, 0.14, 'triangle', 0.22, 0, out);
      fall(audioCtx, out, t, 'sine', 250 * k, 70 * k, 0.02, 0.18 * level, 0.045);
      rush(audioCtx, out, t, 4800, 2600, 400, 0.2 * level, 0.002, 0.04);
    } else if (kind === 'out') {
      // after the hit that did it: three falling notes
      const out = way(audioCtx, 'out'),
        k = bend(0.3);
      [523, 392, 262].forEach((f, i) => {
        tone(f * k, f * k * 0.94, 0.11, 'triangle', 0.22, 0.12 + i * 0.1, out);
        tone(f * 2 * k, f * 2 * k * 0.94, 0.07, 'square', 0.06, 0.12 + i * 0.1, out);
      });
    } else if (kind === 'laser') {
      tone(1250, 330, 0.18, 'square', 0.09 * LIFT.laser);
      tone(560, 200, 0.15, 'triangle', 0.1 * LIFT.laser);
    } else if (kind === 'throw') {
      tone(520, 900, 0.09, 'triangle', 0.14 * LIFT.throw);
    } else if (kind === 'stun') {
      // the old sound with a small impact and a short tremble after it
      const out = way(audioCtx, 'stun'),
        k = bend(0.3);
      tone(880 * k, 440 * k, 0.12, 'square', 0.08, 0, out);
      tone(660 * k, 330 * k, 0.16, 'triangle', 0.16, 0.05, out);
      fall(audioCtx, out, t, 'sine', 240 * k, 80 * k, 0.018, 0.14 * level, 0.035);
      tremble(audioCtx, out, t + 0.12, 520 * k, 440 * k, 0.24, 0.1 * level, 16, 45);
    } else if (kind === 'flap') {
      tone(300, 520, 0.05, 'square', 0.08 * LIFT.flap);
      tone(520, 300, 0.07, 'triangle', 0.16 * LIFT.flap, 0.05);
    } else if (kind === 'mega') {
      // the old sound with a heavier thump and a short low rumble: what the big blast will bring
      const out = way(audioCtx, 'mega'),
        k = bend(0.3);
      tone(220 * k, 110 * k, 0.14, 'triangle', 0.26, 0, out);
      tone(880 * k, 1320 * k, 0.12, 'square', 0.07, 0.03, out);
      fall(audioCtx, out, t, 'sine', 300 * k, 60 * k, 0.022, 0.22 * level, 0.06);
      rush(audioCtx, out, t, 1200, 420, 90, 0.22 * level, 0.02, 0.09);
    } else if (kind === 'curse') {
      // the old sound with a second voice a tritone below: something is wrong
      const out = way(audioCtx, 'curse'),
        k = bend(0.3);
      tone(620 * k, 310 * k, 0.16, 'square', 0.08, 0, out);
      tone(466 * k, 233 * k, 0.2, 'triangle', 0.16, 0.07, out);
      tone(330 * k, 165 * k, 0.24, 'triangle', 0.12, 0.07, out);
    } else if (kind === 'kick') {
      // the old sound with a short, bright thump: a paw meets the ball
      const out = way(audioCtx, 'kick'),
        k = bend(0.3);
      tone(260 * k, 150 * k, 0.06, 'triangle', 0.22, 0, out);
      tone(640 * k, 420 * k, 0.05, 'square', 0.07, 0.015, out);
      fall(audioCtx, out, t, 'sine', 380 * k, 120 * k, 0.012, 0.16 * level, 0.025);
    } else if (kind === 'nudge') {
      // the old sound with a dull, low push: the dog's nose
      const out = way(audioCtx, 'nudge'),
        k = bend(0.3);
      tone(210 * k, 120 * k, 0.07, 'triangle', 0.2, 0, out);
      tone(420 * k, 300 * k, 0.05, 'square', 0.05, 0.02, out);
      fall(audioCtx, out, t, 'sine', 180 * k, 60 * k, 0.02, 0.18 * level, 0.04);
    } else if (kind === 'bark') {
      woof(audioCtx, way(audioCtx, 'bark'), t, bend(0.5), level);
    } else if (kind === 'growl') {
      growl(audioCtx, way(audioCtx, 'growl'), t, bend(0.5), level);
    } else if (kind === 'win') {
      tone(480, 720, 0.16, 'triangle', 0.19);
      tone(840, 1020, 0.2, 'square', 0.1, 0.12);
    } else {
      tone(500, 820, 0.09, 'square', 0.12);
    }
  } catch (e) {}
}
