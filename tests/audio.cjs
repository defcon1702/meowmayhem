// The blast: its own way out, the small and the big one, chain reactions climbing by semitones, the gap between
// two of a kind. Placing (small and big) and being hit: the old sound with a thump, each through its own way out.
// Stunned and cursed: told apart by a tremble and by a second voice a tritone lower. Volume and the switch.
const vm = require('node:vm'),
  assert = require('node:assert/strict');
// A stand-in for Web Audio that remembers every node and where it leads.
const made = [];
const param = (value = 0) => ({
  value,
  set: [],
  setValueAtTime(v, t) {
    this.set.push([v, t]);
  },
  linearRampToValueAtTime(v) {
    this.ramp = v;
  },
  exponentialRampToValueAtTime() {},
  setTargetAtTime(v, t, tau) {
    this.target = [v, t, tau];
  },
});
const node = (kind, more = {}) => {
  const n = {
    kind,
    to: [],
    connect(x) {
      n.to.push(x);
    },
    start(t) {
      n.started = t;
    },
    stop(t) {
      n.stopped = t;
    },
    ...more,
  };
  made.push(n);
  return n;
};
const audio = {
  currentTime: 0,
  sampleRate: 48000,
  state: 'running',
  destination: { kind: 'destination' },
  resume() {},
  createGain: () => node('gain', { gain: param(1) }),
  createOscillator: () => node('osc', { frequency: param(), type: 'sine' }),
  createBiquadFilter: () => node('filter', { frequency: param(), Q: param() }),
  createWaveShaper: () => node('shaper'),
  createDynamicsCompressor: () => node('limiter', { threshold: param(), ratio: param() }),
  createBufferSource: () => node('source'),
  createBuffer: (channels, length) => ({ length, getChannelData: () => new Float32Array(length) }),
};
const ctx = vm.createContext({
  window: {
    AudioContext: function () {
      return audio;
    },
  },
  localStorage: { getItem: () => null, setItem() {} },
  navigator: { language: 'de' },
  document: { documentElement: {} },
});
vm.runInContext(require('./bundle.cjs').bundle('src/audio.ts'), ctx);
const ev = (code) => vm.runInContext(`__ev(${JSON.stringify(code)})`, ctx);
const play = (kind, at) => {
  audio.currentTime = at;
  const before = made.length;
  ev(`sound('${kind}')`);
  return made.slice(before);
};
const oscillators = (nodes) => nodes.filter((n) => n.kind === 'osc');
const length = (nodes) => Math.max(...nodes.filter((n) => n.stopped).map((n) => n.stopped - n.started));

// The small effects leave through the limiter.
const blip = play('pick', 0);
const limiter = made.find((n) => n.kind === 'limiter'),
  master = made.find((n) => n.to.includes(limiter));
assert.ok(blip.some((n) => n.to.includes(master)));
// The small blast: three tones and a rush of noise through the soft clipper, not through the limiter.
const small = play('burst', 1);
assert.equal(oscillators(small).length, 3);
assert.equal(small.filter((n) => n.kind === 'source').length, 1);
const shaper = made.find((n) => n.kind === 'shaper'),
  out = shaper.to[0];
assert.equal(shaper.curve.length, 8193);
assert.ok(Math.abs(shaper.curve[8192] - 1) < 1e-6 && Math.abs(shaper.curve[0] + 1) < 1e-6);
assert.equal(out.to[0], audio.destination);
assert.ok(Math.abs(out.gain.value - 0.316) < 1e-9);
for (const n of small) assert.ok(!n.to.includes(limiter) && !n.to.includes(master));
// Every tone falls.
for (const o of oscillators(small)) assert.ok(o.frequency.target[0] < o.frequency.set[0][0]);

// The big one has a second, slower rush and rings on longer.
const big = play('megaburst', 3);
assert.equal(big.filter((n) => n.kind === 'source').length, 2);
assert.ok(length(big) > length(small) * 1.3);
assert.equal(made.filter((n) => n.kind === 'shaper').length, 1);

// A chain reaction climbs a semitone per link, up to seven; after a pause it starts again.
const thump = (nodes) => oscillators(nodes)[0].frequency.set[0][0];
const semis = (f) => 12 * Math.log2(f / 330);
const links = [];
for (let i = 0; i < 10; i++) links.push(semis(thump(play('burst', 5 + i * 0.1))));
for (let i = 0; i < 10; i++) assert.ok(Math.abs(links[i] - Math.min(i, 7)) <= 0.4 + 1e-9, `link ${i}: ${links[i]}`);
assert.ok(Math.abs(semis(thump(play('burst', 8)))) <= 0.4 + 1e-9);

// Two of a kind at almost the same moment are one sound; a big and a small one both sound.
assert.equal(play('burst', 8.02).length, 0);
assert.ok(play('megaburst', 8.03).length > 0);
assert.equal(play('megaburst', 8.05).length, 0);

// Placing a ball: the two old tones and a thump, through a clipper of its own; a cat of the computer is quieter.
const amps = (nodes) => nodes.filter((n) => n.kind === 'gain' && n.gain.ramp).map((n) => n.gain.ramp);
const place = play('place', 9);
assert.equal(oscillators(place).length, 3);
assert.equal(place.filter((n) => n.kind === 'source').length, 0);
const placeOut = place.find((n) => n.kind === 'shaper').to[0];
assert.ok(placeOut !== out && Math.abs(placeOut.gain.value - 0.219) < 1e-9 && placeOut.to[0] === audio.destination);
audio.currentTime = 9.2;
const before = made.length;
ev("sound('place', 0.5)");
const quiet = amps(made.slice(before)),
  loud = amps(place);
assert.equal(quiet.length, 3);
quiet.forEach((a, i) => assert.ok(Math.abs(a - loud[i] / 2) < 1e-9));
// Being hit: the two old tones, a thump and a rush of noise, again through its own clipper.
const hit = play('hit', 9.5);
assert.equal(oscillators(hit).length, 3);
assert.equal(hit.filter((n) => n.kind === 'source').length, 1);
const hitOut = hit.find((n) => n.kind === 'shaper').to[0];
assert.ok(hitOut !== out && hitOut !== placeOut && Math.abs(hitOut.gain.value - 0.242) < 1e-9);
// Placing the big ball: the two old tones, a heavier thump and a low rumble.
const mega = play('mega', 9.8);
assert.equal(oscillators(mega).length, 3);
assert.equal(mega.filter((n) => n.kind === 'source').length, 1);
const megaOut = mega.find((n) => n.kind === 'shaper').to[0];
assert.ok(![out, placeOut, hitOut].includes(megaOut) && Math.abs(megaOut.gain.value - 0.258) < 1e-9);
// Stunned: the two old tones, an impact and a trembling tone (its pitch is moved by a slow oscillator).
const stun = play('stun', 10.2);
assert.equal(oscillators(stun).length, 5);
const lfo = oscillators(stun).find((o) => o.frequency.value === 16);
assert.equal(lfo.to[0].gain.value, 45);
assert.ok(oscillators(stun).some((o) => o.frequency === lfo.to[0].to[0]));
const stunOut = stun.find((n) => n.kind === 'shaper').to[0];
assert.ok(Math.abs(stunOut.gain.value - 0.446) < 1e-9);
// Cursed: the two old tones and a third voice a tritone below the second.
const curse = play('curse', 10.6);
const starts = oscillators(curse).map((o) => o.frequency.set[0][0]);
assert.equal(starts.length, 3);
assert.ok(Math.abs(12 * Math.log2(starts[1] / starts[2]) - 6) < 0.05);
const curseOut = curse.find((n) => n.kind === 'shaper').to[0];
assert.ok(Math.abs(curseOut.gain.value - 0.316) < 1e-9);
// Kicking a ball and the dog's nudge: the old tones with a thump each, the kick's brighter than the nudge's.
const kick = play('kick', 11),
  nudge = play('nudge', 11.3);
assert.equal(oscillators(kick).length, 3);
assert.equal(oscillators(nudge).length, 3);
const thumpOf = (nodes) => oscillators(nodes).find((o) => o.frequency.target).frequency.set[0][0];
assert.ok(thumpOf(kick) > thumpOf(nudge) * 1.5);
const kickOut = kick.find((n) => n.kind === 'shaper').to[0],
  nudgeOut = nudge.find((n) => n.kind === 'shaper').to[0];
assert.ok(Math.abs(kickOut.gain.value - 0.431) < 1e-9 && Math.abs(nudgeOut.gain.value - 0.304) < 1e-9);
assert.equal(new Set([out, placeOut, hitOut, megaOut, stunOut, curseOut, kickOut, nudgeOut]).size, 8);
for (const n of [...place, ...hit, ...mega, ...stun, ...curse, ...kick, ...nudge])
  assert.ok(!n.to.includes(limiter) && !n.to.includes(master));
// The dog: a deep woof that jumps up and drops, and a growl that throbs; both through resonances and their own ways out.
const bark = play('bark', 11.6),
  growl = play('growl', 11.9);
const voice = oscillators(bark)[0];
assert.equal(oscillators(bark).length, 1);
assert.equal(voice.type, 'sawtooth');
assert.ok(voice.frequency.ramp > voice.frequency.set[0][0]);
assert.equal(bark.filter((n) => n.kind === 'filter' && n.type === 'bandpass').length, 3);
const throb = oscillators(growl).find((o) => o.type === 'triangle'),
  low = oscillators(growl).find((o) => o.type === 'sawtooth');
assert.ok(low.frequency.set[0][0] < 110);
assert.equal(throb.frequency.set[0][0], 24);
assert.equal(throb.frequency.ramp, 31);
const barkOut = bark.find((n) => n.kind === 'shaper').to[0],
  growlOut = growl.find((n) => n.kind === 'shaper').to[0];
assert.ok(Math.abs(barkOut.gain.value - 0.118) < 1e-9 && Math.abs(growlOut.gain.value - 0.116) < 1e-9);
assert.notEqual(barkOut, growlOut);
for (const n of [...bark, ...growl]) assert.ok(!n.to.includes(limiter) && !n.to.includes(master));
// Laser pointer, cat flap and the ghost's throw keep their old sound, only louder, and stay behind the limiter with the small effects.
const laser = play('laser', 12.2),
  flap = play('flap', 12.5);
assert.deepEqual(
  oscillators(laser).map((o) => o.frequency.set[0][0]),
  [1250, 560],
);
assert.deepEqual(
  oscillators(flap).map((o) => o.frequency.set[0][0]),
  [300, 520],
);
assert.ok(Math.abs(amps(laser)[0] - 0.09 * 2.6) < 1e-9 && Math.abs(amps(flap)[1] - 0.16 * 2.2) < 1e-9);
const fur = play('throw', 12.8);
assert.equal(oscillators(fur).length, 1);
assert.ok(Math.abs(amps(fur)[0] - 0.14 * 2.6) < 1e-9);
assert.ok(![...laser, ...flap, ...fur].some((n) => n.kind === 'shaper'));
assert.ok(laser.some((n) => n.to.includes(master)) && flap.some((n) => n.to.includes(master)));
// Out of the round: three falling notes through a way out of their own, starting after the hit.
const gone = play('out', 13.1);
const notes = oscillators(gone).filter((o) => o.type === 'triangle');
assert.equal(oscillators(gone).length, 6);
assert.ok(notes[0].frequency.set[0][0] > notes[1].frequency.set[0][0]);
assert.ok(notes[1].frequency.set[0][0] > notes[2].frequency.set[0][0]);
assert.ok(notes[0].started > 13.2 && notes[2].started > notes[0].started + 0.19);
const goneOut = gone.find((n) => n.kind === 'shaper').to[0];
assert.ok(Math.abs(goneOut.gain.value - 0.327) < 1e-9);
for (const n of gone) assert.ok(!n.to.includes(limiter) && !n.to.includes(master));

// The volume setting reaches every way out, the switch silences everything.
ev("setLevel('sound', 10)");
ev('soundVolumeChanged()');
assert.ok(Math.abs(out.gain.value - 0.316 * (10 / 7) ** 2) < 1e-9);
assert.ok(Math.abs(placeOut.gain.value - 0.219 * (10 / 7) ** 2) < 1e-9);
assert.ok(Math.abs(hitOut.gain.value - 0.242 * (10 / 7) ** 2) < 1e-9);
ev('settings.sound.on = false');
assert.equal(play('burst', 12).length, 0);
console.log(
  'PASS audio: blast small and big, own way out, chain reaction by semitones, gap, placing (small and big) and hit with a thump, stun trembling, curse with a tritone, kick and nudge, woof and growl, laser, flap and throw louder, out of the round, volume, switch.',
);
