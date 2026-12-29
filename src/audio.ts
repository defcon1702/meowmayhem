// Sound effects, synthesised with Web Audio.
import { settings, volume } from './settings.ts';
let audioCtx: AudioContext | null = null,
  lastBurst = -Infinity;
export let masterGain: GainNode | null = null;
export const SOUND_GAIN = 0.24;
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
    if (kind === 'burst') {
      if (t - lastBurst < 0.045) return;
      lastBurst = t;
      // short low-frequency noise + pitched impact, not a sustained tone
      const len = Math.floor(audioCtx.sampleRate * 0.24),
        buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate),
        a = buf.getChannelData(0);
      let v = 0;
      for (let i = 0; i < len; i++) {
        if (i % 10 === 0) v = Math.random() * 2 - 1;
        a[i] = v * Math.pow(1 - i / len, 2.4);
      }
      const src = audioCtx.createBufferSource(),
        filter = audioCtx.createBiquadFilter(),
        g = audioCtx.createGain();
      src.buffer = buf;
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2100, t);
      filter.frequency.exponentialRampToValueAtTime(180, t + 0.24);
      g.gain.value = 0.38 * level;
      src.connect(filter);
      filter.connect(g);
      g.connect(masterGain);
      src.start(t);
      tone(155, 43, 0.23, 'triangle', 0.38);
      tone(95, 40, 0.12, 'square', 0.1);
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
