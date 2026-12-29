// The blast: its own way out, the small and the big one, chain reactions climbing by semitones, the gap between
// two of a kind, volume and the switch.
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
  linearRampToValueAtTime() {},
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
const plop = play('place', 0);
const limiter = made.find((n) => n.kind === 'limiter'),
  master = made.find((n) => n.to.includes(limiter));
assert.ok(plop.some((n) => n.to.includes(master)));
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

// The volume setting reaches the blast, the switch silences everything.
ev("setLevel('sound', 10)");
ev('soundVolumeChanged()');
assert.ok(Math.abs(out.gain.value - 0.316 * (10 / 7) ** 2) < 1e-9);
ev('settings.sound.on = false');
assert.equal(play('burst', 10).length, 0);
console.log('PASS audio: blast small and big, own way out, chain reaction by semitones, gap, volume, switch.');
