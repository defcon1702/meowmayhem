// The Meow Mayhem soundtrack: a loop with a short intro for each arena, one for the menus, and two jingles (round won,
// time running out), composed as note lists and synthesised offline (FM).
// Run: npm run compose [id …]   (needs FFmpeg for loudness and MP3). Importing the file only gives the notes.
//
// Every piece has a theme and a rhythm of its own. One motif (fifth, third, fifth, a syncopated upper neighbour, back
// down to the root) passes through each of them once as a quote, and bass and drums sound the same everywhere.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const S = 32000,
  TAU = Math.PI * 2,
  LOUDNESS = -16;
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pitchClass = (letter, accidental) => STEP[letter] + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0);
export const midi = (s) => {
  const m = /^([A-G])([#b]?)(\d)$/.exec(s);
  if (!m) throw Error('Bad note: ' + s);
  return pitchClass(m[1], m[2]) + 12 * (+m[3] + 1);
};
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
// "0 D5 .5,.5 B4 .5": position in the bar, note, length, all in beats.
export const line = (s) =>
  s
    ? s.split(',').map((x) => {
        const [q, n, d] = x.trim().split(' ');
        return { q: +q, n: midi(n), d: +d };
      })
    : [];
// A chord name gives the bass note (C2 to B2) and the triad in close position around middle C.
export const chord = (name) => {
  const m = /^([A-G])([#b]?)(m?)$/.exec(name);
  if (!m) throw Error('Bad chord: ' + name);
  const pc = pitchClass(m[1], m[2]),
    third = m[3] ? 3 : 4;
  const tones = [0, third, 7].map((i) => 53 + ((pc + i - 53 + 120) % 12)).sort((a, b) => a - b);
  return { root: 36 + ((pc + 12) % 12), third, tones, pcs: [0, third, 7].map((i) => (pc + i) % 12) };
};

// Each bar: two chords (one per half bar), the melody `l` and the answering voice `c`.

export const pieces = [
  {
    // Living room: G Mixolydian. A funk riff with gaps, answered by the second voice; the flat seventh (F) and a
    // borrowed B flat chord keep it cheeky.
    id: 'living-room',
    file: 'worlds/living-room',
    title: 'Cushion Caper',
    mode: 'G Mixolydian',
    bpm: 144,
    lead: 'brass',
    intro: '0 D5 .5,.5 E5 .5,1 F5 .5,1.5 F#5 1',
    form: ['A', 'A+', 'B', 'C', 'A++'],
    sections: {
      A: {
        groove: { bass: 'funk', drums: 'drive', harm: 'skank' },
        bars: [
          { ch: 'G G', l: '0 G4 .5,.75 B4 .25,1 D5 .5,1.75 E5 .75,3 D5 .5,3.5 B4 .5', c: '2.5 B4 .5' },
          { ch: 'G G', l: '0 D5 1,1.5 F5 .5,2 E5 .5,2.5 D5 1', c: '3.5 G4 .5' },
          { ch: 'F F', l: '0 F4 .5,.75 A4 .25,1 C5 .5,1.75 D5 .75,3 C5 .5,3.5 A4 .5', c: '2.5 A4 .5' },
          { ch: 'C C', l: '0 C5 1,1.5 E5 .5,2 G5 1.5,3.5 E5 .5' },
          { ch: 'G G', l: '0 G5 .5,.75 D5 .25,1 B4 .5,1.75 D5 .75,3 G5 .5,3.5 A5 .5', c: '2.5 B4 .5' },
          { ch: 'Bb Bb', l: '0 Bb5 1,1.5 F5 .5,2 D5 .5,2.5 F5 1', c: '3.5 D5 .5' },
          { ch: 'C C', l: '0 E5 .5,.75 G5 .25,1 C6 .5,1.75 G5 .75,3 E5 .5,3.5 G5 .5', c: '2.5 C5 .5' },
          { ch: 'D D', l: '0 F#5 1,1 A5 .5,1.5 D6 1.5,3 A5 .5,3.5 F#5 .5' },
        ],
      },
      B: {
        groove: { bass: 'long', drums: 'four', harm: 'push' },
        bars: [
          { ch: 'Em Em', l: '0 B5 2,2 G5 1,3 E5 1', c: '0 E5 2,2 B4 2' },
          { ch: 'Em Em', l: '0 G5 1.5,1.5 A5 .5,2 B5 2', c: '0 B4 2,2 E5 2' },
          { ch: 'C C', l: '0 C6 2,2 G5 1,3 E5 1', c: '0 E5 2,2 C5 2' },
          { ch: 'C C', l: '0 G5 1.5,1.5 A5 .5,2 G5 1,3 E5 1', c: '0 C5 2,2 C5 2' },
          { ch: 'Am Am', l: '0 E5 .5,.5 C5 .5,1 E5 .5,1.5 G5 1,2.5 E5 .5,3 C5 .5,3.5 A4 .5' },
          { ch: 'Am Am', l: '0 C5 1,1 E5 1,2 A5 2', c: '0 A4 2,2 C5 2' },
          { ch: 'D D', l: '0 F#5 1.5,1.5 A5 .5,2 D6 2', c: '0 D5 2,2 F#5 2' },
          { ch: 'D D', l: '0 C6 1,1 A5 .5,1.5 F#5 .5,2 D5 1,3 F#5 .5,3.5 A5 .5', c: '0 A4 2,2 A4 2' },
        ],
      },
      C: {
        groove: { bass: 'break', drums: 'break', harm: 'none' },
        layers: { arp: 0 },
        bars: [
          { ch: 'G G', l: '0 G5 .5,.75 G5 .25,1 F5 .5,1.5 D5 .5', c: '2.5 B4 .5,3 D5 .5,3.5 G4 .5' },
          { ch: 'G G', l: '0 F5 .5,.75 D5 .25,1 B4 1', c: '2.5 D5 .5,3 F5 .5' },
          { ch: 'C C', l: '0 E5 .5,.75 E5 .25,1 G5 .5,1.5 E5 .5', c: '2.5 C5 .5,3 E5 .5,3.5 G4 .5' },
          { ch: 'C C', l: '0 G5 .5,.75 E5 .25,1 C5 1', c: '2.5 E5 .5,3 G5 .5' },
          { ch: 'G G', l: '0 G5 .5,.75 G5 .25,1 F5 .5,1.5 D5 .5', c: '2.5 B4 .5,3 D5 .5,3.5 G4 .5' },
          { ch: 'G G', l: '0 B5 1,1 G5 .5,1.5 D5 .5,2 G5 1.5,3.5 A5 .5' },
          { ch: 'F F', l: '0 A5 .5,.75 F5 .25,1 C5 .5,1.5 F5 .5,2 A5 .5,2.75 C6 .25,3 A5 .5,3.5 C6 .5' },
          { ch: 'D D', l: '0 D6 1.5,1.5 A5 .5,2 F#5 1,3 D5 1' },
        ],
      },
    },
  },
  {
    // Koi & Sakura garden: D minor with the Dorian sixth (B). A long bowed melody over running arpeggios and a
    // pumping bass; the middle part lifts into F major and quotes the shared motif once, then a plucked string takes
    // over for a quieter passage.
    id: 'koi-sakura',
    file: 'arena',
    title: 'Moonlit Paws',
    mode: 'D Dorian',
    bpm: 132,
    lead: 'bowed',
    intro: '0 D5 .5,.5 F5 .5,1 A5 .5,1.5 C#5 1',
    form: ['A', 'B', 'A+', 'C', 'A++'],
    sections: {
      A: {
        groove: { bass: 'pump', drums: 'drive', harm: 'push' },
        layers: { arp: 1 },
        bars: [
          { ch: 'Dm Dm', l: '0 D5 1.5,1.5 F5 .5,2 A5 2', c: '0 A4 2,2 F4 2' },
          { ch: 'Bb Bb', l: '0 G5 1,1 F5 .5,1.5 D5 .5,2 F5 1.5,3.5 G5 .5', c: '0 Bb4 2,2 D5 1.5' },
          { ch: 'C C', l: '0 E5 1.5,1.5 G5 .5,2 C6 2', c: '0 G4 2,2 E5 2' },
          { ch: 'Am Am', l: '0 B5 .5,.5 A5 .5,1 E5 1,2 A5 1,3 G5 .5,3.5 E5 .5', c: '0 E4 2,2 C5 2' },
          { ch: 'Dm Dm', l: '0 F5 1.5,1.5 A5 .5,2 D6 2', c: '0 A4 2,2 F5 2' },
          { ch: 'Bb Bb', l: '0 D6 1,1 Bb5 .5,1.5 F5 .5,2 Bb5 1.5,3.5 A5 .5', c: '0 D5 2,2 D5 2' },
          { ch: 'C C', l: '0 G5 1,1 E5 .5,1.5 G5 .5,2 C6 1,3 A5 .5,3.5 G5 .5', c: '0 C5 2,2 E5 2' },
          { ch: 'A A', l: '0 A5 1.5,1.5 E5 .5,2 C#5 1,3 A4 .5,3.5 C#5 .5', c: '0 E4 2,2 A4 1' },
        ],
      },
      B: {
        groove: { bass: 'long', drums: 'four', harm: 'skank' },
        bars: [
          { ch: 'F F', l: '.5 A5 .5,1 C6 .5,1.5 A5 .5,2 F5 1,3 A5 1', c: '2 C5 2' },
          { ch: 'C C', l: '.5 G5 .5,1 C6 .5,1.5 G5 .5,2 E5 1,3 G5 1', c: '2 C5 2' },
          { ch: 'Gm Gm', l: '.5 Bb5 .5,1 D6 .5,1.5 Bb5 .5,2 G5 1,3 Bb5 .5,3.5 A5 .5', c: '2 D5 2' },
          { ch: 'Dm Dm', l: '0 A5 2,2 F5 1,3 D5 .5,3.5 E5 .5', c: '0 D5 2,2 A4 2' },
          { ch: 'F F', l: '0 C6 .5,.5 A5 .5,1 C6 .5,1.5 D6 1,2.5 C6 .5,3 A5 .5,3.5 F5 .5', c: '0 C5 2,2 A4 2' },
          { ch: 'C C', l: '0 C6 .5,.5 G5 .5,1 E5 1,2 G5 1,3 C6 1', c: '0 C5 2,2 E5 2' },
          { ch: 'Bb Bb', l: '0 D6 1.5,1.5 Bb5 .5,2 F5 1,3 Bb5 1', c: '0 F5 2,2 D5 2' },
          { ch: 'A A', l: '0 A5 1,1 C#6 1.5,2.5 A5 .5,3 E5 .5,3.5 C#5 .5', c: '0 E5 2,2 C#5 1' },
        ],
      },
      C: {
        groove: { bass: 'pedal', drums: 'half', harm: 'none' },
        layers: { counter: 0, arp: 0, pad: 1 },
        lead: 'koto',
        bars: [
          { ch: 'Dm Dm', l: '0 D5 .5,.5 A5 .5,1 F5 .5,1.5 A5 .5,2 D6 .5,2.5 A5 .5,3 F5 .5,3.5 A5 .5' },
          { ch: 'Dm Dm', l: '0 E5 .5,.5 A5 .5,1 F5 .5,1.5 A5 .5,2 D6 1,3 C6 .5,3.5 A5 .5' },
          { ch: 'Bb Bb', l: '0 D5 .5,.5 Bb5 .5,1 F5 .5,1.5 Bb5 .5,2 D6 .5,2.5 Bb5 .5,3 F5 .5,3.5 Bb5 .5' },
          { ch: 'Bb Bb', l: '0 F5 .5,.5 Bb5 .5,1 D6 1,2 C6 .5,2.5 Bb5 .5,3 A5 .5,3.5 F5 .5' },
          { ch: 'Gm Gm', l: '0 D5 .5,.5 G5 .5,1 Bb5 .5,1.5 G5 .5,2 D6 .5,2.5 Bb5 .5,3 G5 .5,3.5 Bb5 .5' },
          { ch: 'Gm Gm', l: '0 G5 .5,.5 Bb5 .5,1 D6 1,2 C6 .5,2.5 Bb5 .5,3 A5 .5,3.5 G5 .5' },
          { ch: 'A A', l: '0 E5 .5,.5 A5 .5,1 C#6 .5,1.5 A5 .5,2 E5 .5,2.5 A5 .5,3 C#6 .5,3.5 E6 .5' },
          { ch: 'A A', l: '0 E6 1.5,1.5 C#6 .5,2 A5 1,3 A4 .5,3.5 C#5 .5' },
        ],
      },
    },
  },
  {
    // Vet clinic: A harmonic minor. A tiptoe theme in detached notes with a chromatic neighbour (D sharp), which then
    // loses its nerve; the Neapolitan chord (B flat) comes before the dominant.
    id: 'vet-clinic',
    file: 'worlds/vet-clinic',
    title: 'Waiting Room Rumble',
    mode: 'A harmonic minor',
    bpm: 152,
    lead: 'reed',
    intro: '0 E5 .5,.5 F5 .5,1 E5 .5,1.5 G#4 1',
    form: ['A', 'A+', 'B', 'C', 'A++'],
    sections: {
      A: {
        groove: { bass: 'walk', drums: 'sneak', harm: 'skank' },
        bars: [
          { ch: 'Am Am', l: '0 A4 .5,1 C5 .5,2 E5 .5,2.5 D#5 .5,3 E5 .5' },
          { ch: 'Am Am', l: '0 C5 .5,1 E5 .5,2 A5 .5,2.5 G#5 .5,3 A5 1' },
          { ch: 'E E', l: '0 B4 .5,1 D5 .5,2 F5 .5,2.5 E5 .5,3 F5 .5' },
          { ch: 'E E', l: '0 D5 .5,1 F5 .5,2 G#5 .5,2.5 F5 .5,3 E5 1' },
          { ch: 'Dm Dm', l: '0 A5 1.5,1.5 F5 .5,2 D5 1,3 F5 .5,3.5 A5 .5', c: '0 D5 2,2 A4 2' },
          { ch: 'Am Am', l: '0 C6 1.5,1.5 A5 .5,2 E5 1,3 A5 .5,3.5 C6 .5', c: '0 E5 2,2 C5 2' },
          { ch: 'Bb Bb', l: '0 D6 1,1 Bb5 .5,1.5 F5 .5,2 Bb5 1,3 D6 1', c: '0 D5 2,2 F5 2' },
          { ch: 'E E', l: '0 B5 1.5,1.5 G#5 .5,2 E5 1.5,3.5 G#4 .5', c: '0 E5 2,2 B4 1.5' },
        ],
      },
      B: {
        groove: { bass: 'pump', drums: 'four', harm: 'push' },
        layers: { arp: 1 },
        bars: [
          { ch: 'F F', l: '0 A5 2,2 C6 1,3 A5 1', c: '0 C5 2,2 F5 2' },
          { ch: 'G G', l: '0 B5 2,2 D6 1,3 B5 1', c: '0 D5 2,2 G5 2' },
          { ch: 'Am Am', l: '0 C6 1.5,1.5 B5 .5,2 A5 1,3 E5 1', c: '0 E5 2,2 C5 2' },
          { ch: 'Am Am', l: '0 E5 .5,.5 C5 .5,1 E5 .5,1.5 F5 1,2.5 E5 .5,3 C5 .5,3.5 A4 .5' },
          { ch: 'F F', l: '0 F5 1,1 A5 1,2 C6 2', c: '0 C5 2,2 A5 2' },
          { ch: 'G G', l: '0 G5 1,1 B5 1,2 D6 2', c: '0 D5 2,2 B5 2' },
          { ch: 'E E', l: '0 E6 1.5,1.5 D6 .5,2 B5 1,3 G#5 1', c: '0 G#5 2,2 E5 2' },
          { ch: 'E E', l: '0 B5 .5,.5 G#5 .5,1 E5 .5,1.5 G#5 .5,2 B5 .5,2.5 D6 .5,3 B5 .5,3.5 G#5 .5' },
        ],
      },
      C: {
        groove: { bass: 'break', drums: 'break', harm: 'none' },
        bars: [
          { ch: 'Am Am', l: '0 A4 .5,1 C5 .5,2 E5 .5,2.5 D#5 .5,3 E5 .5', c: '3.5 A5 .5' },
          { ch: 'Am Am', l: '0 A5 .5,1 E5 .5,2 C5 .5,2.5 B4 .5,3 A4 1' },
          { ch: 'Dm Dm', l: '0 D5 .5,1 F5 .5,2 A5 .5,2.5 G#5 .5,3 A5 .5', c: '3.5 D6 .5' },
          { ch: 'Dm Dm', l: '0 D6 .5,1 A5 .5,2 F5 .5,2.5 E5 .5,3 D5 1' },
          { ch: 'Am Am', l: '0 A4 .5,1 C5 .5,2 E5 .5,2.5 D#5 .5,3 E5 .5', c: '3.5 A5 .5' },
          { ch: 'Am Am', l: '0 C5 1,1 E5 1,2 A5 1.5,3.5 B5 .5' },
          { ch: 'Bb Bb', l: '0 Bb5 .5,.5 F5 .5,1 D5 .5,1.5 F5 .5,2 Bb5 .5,2.5 D6 .5,3 Bb5 .5,3.5 D6 .5' },
          { ch: 'E E', l: '0 E6 1.5,1.5 B5 .5,2 G#5 1,3 E5 .5,3.5 G#4 .5' },
        ],
      },
    },
  },
  {
    // Midnight Matsuri: E minor pentatonic. A festival dance in a dotted rhythm on a flute over taiko drums; the
    // quiet part is flute against drums alone, and one Neapolitan chord (F) stands before the turn.
    id: 'midnight-matsuri',
    file: 'worlds/midnight-matsuri',
    title: 'Lantern Dash',
    mode: 'E minor pentatonic',
    bpm: 150,
    lead: 'flute',
    intro: '0 B4 .5,.5 D5 .5,1 E5 .5,1.5 B4 1',
    form: ['A', 'A+', 'C', 'B', 'A++'],
    sections: {
      A: {
        groove: { bass: 'taiko', drums: 'taiko', harm: 'push' },
        bars: [
          { ch: 'Em Em', l: '0 E5 .75,.75 G5 .75,1.5 A5 .5,2 B5 1,3 A5 .5,3.5 G5 .5' },
          { ch: 'Em Em', l: '0 B5 .75,.75 D6 .75,1.5 B5 .5,2 G5 1,3 E5 1', c: '3 B4 .5,3.5 D5 .5' },
          { ch: 'G G', l: '0 G5 .75,.75 B5 .75,1.5 D6 .5,2 E6 1,3 D6 .5,3.5 B5 .5' },
          { ch: 'D D', l: '0 A5 .75,.75 D6 .75,1.5 A5 .5,2 F#5 1,3 A5 1', c: '3 D5 .5,3.5 F#5 .5' },
          { ch: 'Em Em', l: '0 E5 .75,.75 G5 .75,1.5 A5 .5,2 B5 1,3 D6 .5,3.5 E6 .5' },
          { ch: 'Em Em', l: '0 D6 .75,.75 B5 .75,1.5 A5 .5,2 G5 1,3 A5 .5,3.5 B5 .5' },
          { ch: 'C D', l: '0 G5 .75,.75 E5 .75,1.5 G5 .5,2 A5 .75,2.75 F#5 .75,3.5 A5 .5' },
          { ch: 'Em Em', l: '0 B5 1,1 G5 .5,1.5 E5 2.5', c: '2 G4 .5,2.5 B4 .5,3 G4 .5,3.5 B4 .5' },
        ],
      },
      B: {
        groove: { bass: 'long', drums: 'four', harm: 'push' },
        layers: { arp: 1 },
        bars: [
          { ch: 'C C', l: '0 G5 2,2 E5 1,3 G5 1', c: '0 E5 2,2 C5 2' },
          { ch: 'D D', l: '0 A5 2,2 F#5 1,3 A5 1', c: '0 F#5 2,2 D5 2' },
          { ch: 'Em Em', l: '0 B5 1.5,1.5 A5 .5,2 G5 1,3 E5 1', c: '0 G5 2,2 B4 2' },
          { ch: 'Em Em', l: '0 B5 .5,.5 G5 .5,1 B5 .5,1.5 D6 1,2.5 B5 .5,3 G5 .5,3.5 E5 .5' },
          { ch: 'C C', l: '0 C6 2,2 G5 1,3 C6 1', c: '0 E5 2,2 E5 2' },
          { ch: 'D D', l: '0 D6 2,2 A5 1,3 D6 1', c: '0 F#5 2,2 F#5 2' },
          { ch: 'F F', l: '0 C6 1,1 A5 1,2 F5 1,3 A5 1', c: '0 A4 2,2 C5 2' },
          { ch: 'B B', l: '0 B5 1.5,1.5 F#5 .5,2 D#5 1,3 F#5 1', c: '0 D#5 2,2 B4 1' },
        ],
      },
      C: {
        groove: { bass: 'taiko', drums: 'taiko', harm: 'none' },
        layers: { arp: 0 },
        bars: [
          { ch: 'Em Em', l: '0 E5 .75,.75 G5 .75,1.5 E5 .5', c: '2.5 B5 .5,3 A5 .5,3.5 G5 .5' },
          { ch: 'Em Em', l: '0 A5 .75,.75 B5 .75,1.5 A5 .5', c: '2.5 E6 .5,3 D6 .5,3.5 B5 .5' },
          { ch: 'Em Em', l: '0 B5 .75,.75 D6 .75,1.5 B5 .5', c: '2.5 E5 .5,3 G5 .5,3.5 A5 .5' },
          { ch: 'Em Em', l: '0 E6 2,2 D6 .5,2.5 B5 .5,3 A5 .5,3.5 G5 .5' },
          { ch: 'D D', l: '0 A5 .75,.75 F#5 .75,1.5 D5 .5,2 F#5 1,3 A5 1' },
          { ch: 'D D', l: '0 D6 1.5,1.5 A5 .5,2 F#5 1,3 A5 1' },
          { ch: 'C C', l: '0 G5 .75,.75 E5 .75,1.5 G5 .5,2 C6 1,3 G5 .5,3.5 C6 .5' },
          { ch: 'B B', l: '0 B5 1.5,1.5 F#5 .5,2 D#5 1,3 B4 1' },
        ],
      },
    },
  },
  {
    // Mochi workshop: C Lydian. Two quick notes and a hop, over and over, on a mallet; the raised fourth (F#) makes
    // it sweet and weightless. The quiet part is a music box.
    id: 'mochi-workshop',
    file: 'worlds/mochi-workshop',
    title: 'Sugar Sprint',
    mode: 'C Lydian',
    bpm: 160,
    lead: 'mallet',
    intro: '0 G5 .5,.5 A5 .5,1 B5 .5,1.5 D6 1',
    form: ['A', 'B', 'A+', 'C', 'A++'],
    sections: {
      A: {
        groove: { bass: 'bounce', drums: 'bounce', harm: 'skank' },
        bars: [
          { ch: 'C C', l: '0 E5 .5,.5 G5 .5,1 C6 1,2 B5 .5,2.5 G5 .5,3 E5 1', c: '3 C5 1' },
          { ch: 'D D', l: '0 F#5 .5,.5 A5 .5,1 D6 1,2 A5 .5,2.5 F#5 .5,3 D5 1' },
          { ch: 'C C', l: '0 E5 .5,.5 G5 .5,1 B5 1,2 C6 .5,2.5 B5 .5,3 G5 1' },
          { ch: 'D D', l: '0 A5 .5,.5 F#5 .5,1 A5 1,2 D6 2', c: '2 F#5 .5,2.5 A5 .5,3 F#5 .5' },
          { ch: 'Em Em', l: '0 G5 .5,.5 B5 .5,1 E6 1,2 D6 .5,2.5 B5 .5,3 G5 1' },
          { ch: 'D D', l: '0 F#5 .5,.5 A5 .5,1 D6 1,2 C6 .5,2.5 A5 .5,3 F#5 1' },
          { ch: 'C C', l: '0 E5 .5,.5 F#5 .5,1 G5 .5,1.5 B5 .5,2 C6 1,3 E6 1' },
          { ch: 'G G', l: '0 D6 1,1 B5 .5,1.5 G5 .5,2 D5 2', c: '2 G4 .5,2.5 B4 .5,3 G4 .5' },
        ],
      },
      B: {
        groove: { bass: 'long', drums: 'four', harm: 'push' },
        bars: [
          { ch: 'Am Am', l: '0 A5 1.5,1.5 C6 .5,2 E6 2', c: '0 E5 2,2 C5 2' },
          { ch: 'Em Em', l: '0 D6 1,1 B5 1,2 G5 2', c: '0 G5 2,2 B4 2' },
          { ch: 'F F', l: '0 F5 1.5,1.5 A5 .5,2 C6 2', c: '0 C5 2,2 F5 2' },
          { ch: 'G G', l: '0 D6 .5,.5 B5 .5,1 D6 .5,1.5 E6 1,2.5 D6 .5,3 B5 .5,3.5 G5 .5' },
          { ch: 'Am Am', l: '0 E5 1,1 A5 1,2 C6 1,3 E6 1', c: '0 C5 2,2 A5 2' },
          { ch: 'Em Em', l: '0 D6 1.5,1.5 B5 .5,2 G5 1,3 B5 1', c: '0 G5 2,2 E5 2' },
          { ch: 'Ab Ab', l: '0 C6 1,1 Ab5 1,2 Eb5 1,3 Ab5 1', c: '0 Eb5 2,2 C5 2' },
          { ch: 'Bb Bb', l: '0 D6 1,1 Bb5 1,2 F5 .5,2.5 Bb5 .5,3 D6 1', c: '0 F5 2,2 D5 2' },
        ],
      },
      C: {
        groove: { bass: 'pedal', drums: 'half', harm: 'none' },
        layers: { counter: 0, pad: 1 },
        bars: [
          { ch: 'C C', l: '0 C5 .5,.5 E5 .5,1 G5 .5,1.5 C6 .5,2 B5 1,3 G5 1' },
          { ch: 'C C', l: '0 E5 .5,.5 G5 .5,1 B5 .5,1.5 E6 .5,2 C6 2' },
          { ch: 'D D', l: '0 D5 .5,.5 F#5 .5,1 A5 .5,1.5 D6 .5,2 C6 1,3 A5 1' },
          { ch: 'D D', l: '0 F#5 .5,.5 A5 .5,1 D6 .5,1.5 A5 .5,2 F#5 2' },
          { ch: 'C C', l: '0 C5 .5,.5 E5 .5,1 G5 .5,1.5 C6 .5,2 B5 1,3 G5 1' },
          { ch: 'C C', l: '0 G5 .5,.5 B5 .5,1 C6 .5,1.5 E6 .5,2 G5 1,3 C6 1' },
          { ch: 'D D', l: '0 A5 .5,.5 F#5 .5,1 D5 .5,1.5 F#5 .5,2 A5 .5,2.5 C6 .5,3 D6 1' },
          { ch: 'G G', l: '0 D6 1.5,1.5 B5 .5,2 G5 1,3 D5 1' },
        ],
      },
    },
  },
  {
    // Menus: F major, swung, at walking pace. A tune of its own; the shared motif only passes by in the middle part.
    id: 'menu',
    file: 'menu',
    title: 'Nine Lives Strut',
    mode: 'F major',
    bpm: 112,
    swing: 0.64,
    lead: 'vibes',
    answer: 'meow',
    form: ['A+', 'A+', 'B', 'A++'],
    sections: {
      A: {
        groove: { bass: 'walk', drums: 'swing', harm: 'comp' },
        bars: [
          { ch: 'F F', l: '1 C5 .5,1.5 D5 .5,2 F5 1,3 A5 1', c: '0 A4 .5,.5 C5 .5' },
          { ch: 'D D', l: '0 F#5 1.5,1.5 A5 .5,2 F#5 .5,2.5 D5 1.5' },
          { ch: 'Gm Gm', l: '1 D5 .5,1.5 E5 .5,2 G5 1,3 Bb5 1', c: '0 Bb4 .5,.5 D5 .5' },
          { ch: 'C C', l: '0 G5 1.5,1.5 E5 .5,2 C5 2', c: '2.5 E4 .5,3 G4 .5,3.5 Bb4 .5' },
          { ch: 'Am Am', l: '1 E5 .5,1.5 G5 .5,2 A5 1,3 C6 1', c: '0 C5 .5,.5 E5 .5' },
          { ch: 'D D', l: '0 A5 1,1 F#5 .5,1.5 D5 .5,2 F#5 .5,2.5 A5 1.5' },
          { ch: 'Gm C', l: '0 Bb5 .5,.5 A5 .5,1 G5 1,2 E5 .5,2.5 G5 .5,3 Bb5 1' },
          { ch: 'F F', l: '0 A5 1.5,1.5 F5 2', c: '2 A4 .5,2.5 C5 .5,3 F4 1' },
        ],
      },
      B: {
        groove: { bass: 'long', drums: 'drive', harm: 'push' },
        bars: [
          { ch: 'Bb Bb', l: '0 F5 .5,.5 D5 .5,1 F5 .5,1.5 G5 1,2.5 F5 .5,3 D5 .5,3.5 Bb4 .5' },
          { ch: 'Bb Bb', l: '0 D5 1,1 F5 1,2 Bb5 2', c: '0 Bb4 2,2 D5 2' },
          { ch: 'F F', l: '0 C5 .5,.5 A4 .5,1 C5 .5,1.5 D5 1,2.5 C5 .5,3 A4 .5,3.5 F4 .5' },
          { ch: 'F F', l: '0 A4 1,1 C5 1,2 F5 2', c: '0 F4 2,2 A4 2' },
          { ch: 'G G', l: '0 D5 .5,.5 B4 .5,1 D5 .5,1.5 E5 1,2.5 D5 .5,3 B4 .5,3.5 G4 .5' },
          { ch: 'G G', l: '0 B4 1,1 D5 1,2 G5 1.5,3.5 A5 .5', c: '0 G4 2,2 B4 2' },
          { ch: 'C C', l: '0 Bb5 1.5,1.5 G5 .5,2 E5 1,3 G5 1' },
          { ch: 'C C', l: '0 C6 2,2 Bb5 .5,2.5 G5 .5,3 E5 .5,3.5 C5 .5', c: '0 E5 2,2 G4 2' },
        ],
      },
    },
  },
];

// One-shots, played once over silence.
export const jingles = [
  {
    // Round over: the flat sixth and flat seventh lift into the tonic, with the head of the motif on top.
    id: 'fanfare',
    file: 'fanfare',
    title: 'Top Cat',
    bpm: 150,
    lead: 'brass',
    tail: 1.6,
    plain: true,
    form: ['J'],
    sections: {
      J: {
        groove: { bass: 'long', drums: 'roll', harm: 'hold' },
        bars: [
          { ch: 'Ab Bb', l: '0 Eb5 .5,.5 Ab5 .5,1 C6 1,2 F5 .5,2.5 Bb5 .5,3 D6 1' },
          { ch: 'C C', l: '0 G5 .5,.5 E5 .5,1 G5 .5,1.5 C6 2.5' },
        ],
      },
    },
  },
  {
    // Time is running out: major chords climbing by semitones.
    id: 'hurry',
    file: 'hurry',
    title: 'Hurry, Kitty',
    bpm: 200,
    lead: 'brass',
    tail: 0.6,
    plain: true,
    form: ['J'],
    sections: {
      J: {
        groove: { bass: 'drive', drums: 'alarm', harm: 'skank' },
        bars: [
          { ch: 'E F', l: '0 E5 .5,.5 G#5 .5,1 E5 .5,1.5 G#5 .5,2 F5 .5,2.5 A5 .5,3 F5 .5,3.5 A5 .5' },
          { ch: 'F# G', l: '0 F#5 .5,.5 A#5 .5,1 F#5 .5,1.5 A#5 .5,2 G5 .5,2.5 B5 .5,3 D6 1' },
        ],
      },
    },
  },
];

// What plays besides melody, bass and drums. "A+" adds the answering voice, "A++" is the full band.
const LAYERS = {
  A: { harm: 1 },
  'A+': { harm: 1, counter: 1 },
  'A++': { harm: 1, counter: 1, pad: 1, arp: 1, double: 1 },
  B: { harm: 1, counter: 1, pad: 1 },
  C: { counter: 1, arp: 1 },
  J: { harm: 1, pad: 1, double: 1 },
};
// Bass figures per half bar: [position, semitones above the root, length]. `second` is the second half of a bar on the same chord.
const BASS = {
  // Sixteenths with the octave thrown in, the engine room of a shooter soundtrack.
  pump: () => [
    [0, 0, 0.22],
    [0.5, 0, 0.22],
    [0.75, 0, 0.22],
    [1, 12, 0.22],
    [1.5, 0, 0.22],
    [1.75, 7, 0.22],
  ],
  // Leaves the first half open and answers in the second, with the flat seventh on the way up.
  funk: (second, h) =>
    h === 0
      ? [
          [0, 0, 0.4],
          [0.75, 0, 0.2],
          [1.5, 12, 0.3],
        ]
      : [
          [0, 7, 0.3],
          [0.5, 10, 0.3],
          [1, 12, 0.3],
          [1.75, 0, 0.2],
        ],
  drive: (second) =>
    second
      ? [
          [0, 7, 0.45],
          [0.5, 0, 0.4],
          [1, 12, 0.4],
          [1.5, 7, 0.4],
        ]
      : [
          [0, 0, 0.45],
          [0.5, 0, 0.4],
          [1, 12, 0.4],
          [1.5, 0, 0.45],
        ],
  long: (second, h) =>
    h === 0
      ? [
          [0, 0, 1.35],
          [1.5, 0, 0.45],
        ]
      : [
          [0, 7, 0.9],
          [1, 12, 0.45],
          [1.5, 7, 0.45],
        ],
  break: (second, h) =>
    h === 0
      ? [
          [0, 0, 0.4],
          [0.75, 0, 0.4],
          [1.5, 12, 0.3],
        ]
      : [
          [0.5, 0, 0.4],
          [1.25, 7, 0.4],
        ],
  pedal: (second, h) =>
    h === 0
      ? [
          [0, 0, 1.35],
          [1.5, 7, 0.45],
        ]
      : [
          [0, 12, 0.9],
          [1, 7, 0.9],
        ],
  walk: (second, h, third) =>
    second
      ? [
          [0, 7, 0.8],
          [1, 12, 0.8],
        ]
      : [
          [0, 0, 0.8],
          [1, third, 0.8],
        ],
  taiko: (second, h) =>
    h === 0
      ? [
          [0, 0, 0.45],
          [0.75, 0, 0.2],
          [1, 0, 0.45],
          [1.5, 12, 0.4],
        ]
      : [
          [0, 0, 0.45],
          [0.5, 7, 0.4],
          [1, 12, 0.4],
          [1.5, 7, 0.4],
        ],
  bounce: () => [
    [0, 0, 0.3],
    [0.5, 12, 0.3],
    [1, 0, 0.3],
    [1.5, 12, 0.3],
  ],
};
// Chord stabs per half bar: [position, length].
const HARM = {
  skank: () => [
    [0.5, 0.3],
    [1.5, 0.3],
  ],
  push: (h) =>
    h === 0
      ? [
          [0, 0.9],
          [1.5, 0.9],
        ]
      : [[1, 0.9]],
  comp: (h) =>
    h === 0
      ? [
          [0, 0.4],
          [1.5, 0.5],
        ]
      : [[1.5, 0.4]],
  hold: () => [[0, 1.9]],
  none: () => [],
};
// Drum patterns for one bar; `until` cuts the pattern where a fill takes over.
const DRUMS = {
  drive: (D, bi, until) => {
    for (const q of [0, 1.5, 2.5]) if (q < until) D('kick', q, 1);
    for (const q of [1, 3]) if (q < until) D('snare', q, 1);
    for (let k = 0; k < 8; k++) if (k / 2 < until) D(k === 7 && bi % 2 === 1 ? 'ohat' : 'hat', k / 2, k % 2 ? 1 : 0.6);
  },
  four: (D, bi, until) => {
    for (const q of [0, 1, 2, 3]) if (q < until) D('kick', q, 1);
    if (bi % 2 === 1 && until > 4) D('kick', 3.5, 0.8);
    for (const q of [1, 3]) if (q < until) D('snare', q, 1);
    for (let k = 0; k < 16; k++) if (k / 4 < until) D('hat', k / 4, [0.9, 0.35, 0.65, 0.35][k % 4]);
  },
  half: (D, bi, until) => {
    for (const q of [0, 1.75, 2.5]) if (q < until) D('kick', q, q ? 0.85 : 1);
    if (3 < until) D('snare', 3, 1);
    for (let k = 0; k < 8; k++)
      if (k / 2 < until) D(k === 3 && bi % 2 === 1 ? 'ohat' : 'hat', k / 2, k % 2 ? 0.8 : 0.5);
  },
  sneak: (D, bi, until) => {
    for (const q of [0, 2.5]) if (q < until) D('kick', q, 1);
    for (const q of [1, 3]) if (q < until) D('snare', q, 0.9);
    if (2.75 < until) D('snare', 2.75, 0.4);
    for (let k = 0; k < 16; k++) if (k / 4 < until) D('hat', k / 4, [0.7, 0.25, 0.5, 0.3][k % 4]);
  },
  taiko: (D, bi, until) => {
    for (const q of [0, 2]) if (q < until) D('kick', q, 1);
    for (const q of [0.75, 1.5, 2.75]) if (q < until) D('tomlo', q, 0.8);
    if (3.5 < until) D('tom', 3.5, 0.85);
    for (const q of [1, 3]) if (q < until) D('snare', q, 0.75);
    for (const q of [0.5, 1.5, 2.5, 3.5]) if (q < until) D('hat', q, 0.9);
  },
  bounce: (D, bi, until) => {
    for (const q of [0, 2]) if (q < until) D('kick', q, 1);
    for (const q of [1, 3]) if (q < until) D('snare', q, 0.9);
    for (const q of [0.5, 1.5, 2.5, 3.5]) if (q < until) D(q === 3.5 && bi % 2 === 1 ? 'ohat' : 'hat', q, 1);
    for (const q of [0.25, 2.25]) if (q < until) D('hat', q, 0.35);
  },
  swing: (D, bi, until) => {
    for (const q of [0, 2]) if (q < until) D('kick', q, 0.9);
    for (const q of [1, 3]) if (q < until) D('snare', q, 0.65);
    for (const q of [0, 1, 1.5, 2, 3, 3.5]) if (q < until) D('hat', q, q % 1 ? 0.6 : 1);
  },
  // Snare roll into a final hit, for the fanfare.
  roll: (D, bi) => {
    if (bi === 0) {
      for (let k = 0; k < 16; k++) D('snare', k / 4, 0.45 + k * 0.035);
      for (const q of [0, 1, 2, 3]) D('kick', q, 1);
    } else {
      D('kick', 0, 1);
      D('crash', 0, 1);
    }
  },
  alarm: (D) => {
    for (let k = 0; k < 8; k++) D('snare', k / 2, k % 2 ? 0.6 : 0.9);
    for (const q of [0, 1, 2, 3]) D('kick', q, 1);
  },
  // The break thins out for six bars, then builds into the return of the theme.
  break: (D, bi) => {
    if (bi < 6) {
      D('kick', 0, 1);
      D('kick', 2.5, 0.85);
      for (let k = 0; k < 8; k++) D('hat', k / 2, k % 2 ? 0.7 : 0.4);
    } else if (bi === 6) {
      for (let k = 0; k < 4; k++) {
        D('kick', k, 1);
        D('snare', k, 0.5 + k * 0.08);
      }
    } else {
      for (let k = 0; k < 4; k++) D('snare', k / 2, 0.6 + k * 0.05);
      for (let k = 0; k < 8; k++) D('snare', 2 + k / 4, 0.7 + k * 0.045);
      for (const q of [0, 1, 2, 3]) D('kick', q, 1);
    }
  },
};

// Turns a piece into a flat list of notes: { role, t (beats from the start of the loop), d, n | notes, v }.
export function arrange(piece) {
  const ev = [];
  let bar0 = 0;
  for (const entry of piece.form) {
    const key = entry.replace(/\+/g, ''),
      section = piece.sections[key],
      opt = { ...LAYERS[entry], ...section.layers },
      { groove, bars } = section,
      lead = [];
    bars.forEach((bar, bi) => {
      const t = (bar0 + bi) * 4,
        names = bar.ch.split(' '),
        last = bi === bars.length - 1;
      for (const n of line(bar.l)) lead.push({ ...n, t: t + n.q, p: (bi % 4) / 4 + n.q / 16 });
      if (opt.counter) for (const n of line(bar.c)) ev.push({ role: 'counter', t: t + n.q, d: n.d, n: n.n, v: 0.85 });
      names.forEach((name, h) => {
        const { root, third, tones } = chord(name),
          th = t + h * 2,
          second = h === 1 && names[0] === name;
        for (const [q, up, d] of BASS[groove.bass](second, h, third))
          ev.push({ role: 'bass', t: th + q, d, n: root + up, v: q === 0 ? 1 : 0.85 });
        if (opt.harm)
          for (const [q, d] of HARM[groove.harm](h)) ev.push({ role: 'harm', t: th + q, d, notes: tones, v: 1 });
        if (opt.pad) for (const n of tones) ev.push({ role: 'pad', t: th, d: 2, n: n + 12, v: 1 });
        if (opt.arp && !(last && h === 1))
          for (let k = 0; k < 8; k++)
            ev.push({
              role: 'arp',
              t: th + k / 4,
              d: 0.2,
              n: tones[[0, 1, 2, 1][k % 4]] + 12,
              v: k % 4 === 0 ? 1 : 0.7,
            });
      });
      const D = (role, q, v) => ev.push({ role, t: t + q, v });
      const fill = last && groove.drums !== 'break' && !piece.plain;
      if (bi === 0) D('crash', 0, groove.drums === 'break' ? 0.5 : 1);
      DRUMS[groove.drums](D, bi, fill ? 2 : 9);
      if (fill) {
        // Every section ends in a fill: snare run, then toms.
        for (let k = 0; k < 4; k++) D('snare', 2 + k / 4, 0.55 + k * 0.1);
        D('tom', 3, 0.9);
        D('tom', 3.25, 0.8);
        D('tomlo', 3.5, 0.95);
        D('tomlo', 3.75, 1);
        D('kick', 2, 1);
        D('kick', 3, 1);
      } else if (bi % 4 === 3 && groove.drums !== 'break' && !piece.plain) {
        D('snare', 3.5, 0.55);
        D('snare', 3.75, 0.75);
      }
    });
    // How the melody is played: an arc over each four-bar phrase, accented syncopations, higher notes louder
    // (about 3 dB per octave), short notes detached.
    for (const n of lead) {
      const arc = 0.8 + 0.2 * Math.sin(Math.PI * Math.pow(n.p, 0.8)),
        metric = n.q % 1 === 0 ? 1 : n.d >= 1 ? 1.08 : 0.88,
        high = Math.pow(1.41, (n.n - 76) / 12),
        d = n.d <= 0.5 ? n.d * 0.82 : n.d - 0.08;
      ev.push({ role: 'lead', voice: section.lead, t: n.t, d, n: n.n, v: arc * metric * high });
      if (opt.double) ev.push({ role: 'counter', t: n.t, d, n: n.n + 12, v: 0.4 * arc });
    }
    bar0 += bars.length;
  }
  for (const e of ev) e.t = swung(e.t, piece.swing);
  return { events: ev, bars: bar0, seconds: (bar0 * 4 * 60) / piece.bpm };
}
// Swing: the off-beat eighth comes late. 0.5 is straight, 0.67 a full triplet feel.
const swung = (t, swing = 0.5) => {
  const beat = Math.floor(t),
    f = t - beat;
  return beat + (f < 0.5 ? f * 2 * swing : swing + (f - 0.5) * 2 * (1 - swing));
};
// Two bars before the loop: the rhythm section sets the tempo on the home chord, then a pickup and a snare roll.
export function arrangeIntro(piece) {
  if (!piece.intro) return { events: [], bars: 0 };
  const ev = [],
    { root } = chord(piece.sections.A.bars[0].ch.split(' ')[0]);
  for (let k = 0; k < 8; k++) {
    ev.push({ role: 'bass', t: k / 2, d: 0.4, n: root, v: k % 2 ? 0.8 : 1 });
    ev.push({ role: 'hat', t: k / 2, v: k % 2 ? 0.9 : 0.5 });
  }
  for (const q of [0, 2, 4, 5]) ev.push({ role: 'kick', t: q, v: 1 });
  for (const q of [4, 5]) ev.push({ role: 'bass', t: q, d: 0.45, n: root, v: 1 });
  for (let k = 0; k < 8; k++) ev.push({ role: 'snare', t: 6 + k / 4, v: 0.45 + k * 0.075 });
  for (const n of line(piece.intro)) ev.push({ role: 'lead', t: 4 + n.q, d: n.d * 0.85, n: n.n, v: 0.8 + n.q * 0.12 });
  for (const e of ev) e.t = swung(e.t, piece.swing);
  return { events: ev, bars: 2 };
}

// Plays a list of notes into a stereo buffer of `seconds`. With `wrap` the tails and echoes run around the end,
// so the buffer loops without a seam; without it they are cut off there.
function synth(piece, events, seconds, wrap) {
  const B = 60 / piece.bpm,
    N = Math.round(seconds * S),
    L = new Float32Array(N),
    R = new Float32Array(N),
    SB = new Float32Array(N);
  let seed = 90210;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
  // Adds one sound. `send` feeds the echo.
  const put = (t0, len, rel, gen, vol, pan = 0, send = 0) => {
    const start = Math.round(t0 * B * S),
      n = Math.round((len + rel) * S),
      gl = Math.sqrt((1 - pan) * 0.5),
      gr = Math.sqrt((1 + pan) * 0.5);
    for (let i = 0; i < n; i++) {
      if (!wrap && start + i >= N) break;
      const t = i / S,
        e = t < len ? 1 : Math.max(0, 1 - (t - len) / rel),
        v = gen(t) * e * vol,
        at = (start + i) % N;
      L[at] += v * gl;
      R[at] += v * gr;
      if (send) SB[at] += v * send;
    }
  };
  // Vibrato sets in after the note has settled.
  const vibrato = (t, depth) => (depth && t > 0.16 ? depth * Math.min(1, (t - 0.16) * 6) * Math.sin(TAU * 6 * t) : 0);
  // Two-operator FM: a sine whose phase is pushed by a second sine at `ratio` times its pitch.
  const fm = (f, ratio, idx, vib = 0, detune = 0) => {
    let pc = 0,
      pm = 0;
    return (t) => {
      const ff = f * (1 + detune) * (1 + vibrato(t, vib));
      pc += ff / S;
      pm += (ff * ratio) / S;
      return Math.sin(TAU * pc + idx(t) * Math.sin(TAU * pm));
    };
  };
  const noise = (hp) => {
    let low = 0;
    return () => {
      const v = rnd();
      low += hp * (v - low);
      return v - low;
    };
  };
  const sweep = (f0, f1, rate) => {
    let ph = 0;
    return (t) => {
      ph += (f1 + (f0 - f1) * Math.exp(-t * rate)) / S;
      return Math.sin(TAU * ph);
    };
  };
  const LEAD = {
    brass: (e) => {
      const f = hz(e.n),
        a = fm(f, 1, (t) => 1.5 + 1.8 * Math.exp(-t * 9), 0.006),
        b = fm(f, 1, (t) => 0.9 + 1.2 * Math.exp(-t * 9), 0.006, 0.0035);
      put(
        e.t,
        e.d * B,
        0.07,
        (t) => (0.6 * a(t) + 0.4 * b(t)) * Math.min(1, t / 0.012) * (0.8 + 0.2 * Math.exp(-t * 6)),
        0.17 * e.v,
        -0.1,
        0.3,
      );
    },
    // A bowed string: slow attack, the tone opens as the bow digs in, wide vibrato once the note stands.
    bowed: (e) => {
      const f = hz(e.n),
        a = fm(f, 1, (t) => 1.7 - 0.8 * Math.exp(-t * 5), 0.009),
        b = fm(f, 2, (t) => 0.5, 0.009, 0.003);
      put(e.t, e.d * B, 0.1, (t) => (0.75 * a(t) + 0.25 * b(t)) * Math.min(1, t / 0.045), 0.14 * e.v, -0.1, 0.4);
    },
    koto: (e) => {
      const f = hz(e.n),
        pluck = fm(f, 3, (t) => 3 * Math.exp(-t * 18)),
        body = fm(f, 1, () => 0.5, 0.004);
      put(
        e.t,
        e.d * B,
        0.18,
        (t) => pluck(t) * Math.exp(-t * 5) + 0.4 * body(t) * Math.exp(-t * 1.6),
        0.17 * e.v,
        -0.1,
        0.4,
      );
    },
    reed: (e) => {
      const o = fm(hz(e.n), 2, (t) => 1.4 + 0.7 * Math.exp(-t * 10), 0.004);
      put(e.t, e.d * B, 0.05, (t) => o(t) * Math.min(1, t / 0.01), 0.15 * e.v, -0.1, 0.25);
    },
    flute: (e) => {
      const o = fm(hz(e.n), 1, (t) => 0.4 + 0.6 * Math.exp(-t * 12), 0.009),
        breath = noise(0.5);
      put(
        e.t,
        e.d * B,
        0.08,
        (t) => o(t) * Math.min(1, t / 0.03) + 0.2 * breath() * Math.exp(-t * 22),
        0.19 * e.v,
        -0.1,
        0.4,
      );
    },
    mallet: (e) => {
      const f = hz(e.n),
        hit = fm(f, 4, (t) => 1.8 * Math.exp(-t * 20)),
        body = fm(f, 1, () => 0.2);
      put(
        e.t,
        e.d * B,
        0.15,
        (t) => hit(t) * Math.exp(-t * 6) + 0.35 * body(t) * Math.exp(-t * 2.5),
        0.2 * e.v,
        -0.1,
        0.3,
      );
    },
  };
  // A voice that slides up into a note while its tone closes from bright to round: mi-au. `slide` is in semitones,
  // `wah` how bright it opens.
  const meow = (e, slide, wah, vol, pan, send) => {
    const f = hz(e.n);
    let pc = 0,
      pm = 0;
    const o = (t) => {
      const ff = f * 2 ** ((-slide / 12) * Math.exp(-t * 26)) * (1 + vibrato(t, 0.008));
      pc += ff / S;
      pm += ff / S;
      return Math.sin(TAU * pc + (0.5 + wah * Math.exp(-t * 7)) * Math.sin(TAU * pm));
    };
    put(e.t, e.d * B, 0.09, (t) => o(t) * Math.min(1, t / 0.02), vol * e.v, pan, send);
  };
  // Vibraphone: a soft mallet, a long body with a slow tremolo.
  LEAD.vibes = (e) => {
    const f = hz(e.n),
      hit = fm(f, 4, (t) => 1.1 * Math.exp(-t * 24)),
      body = fm(f, 1, () => 0.25);
    put(
      e.t,
      e.d * B,
      0.3,
      (t) => (0.5 * hit(t) * Math.exp(-t * 9) + body(t) * Math.exp(-t * 1.3)) * (0.88 + 0.12 * Math.sin(TAU * 4.5 * t)),
      0.19 * e.v,
      -0.1,
      0.35,
    );
  };
  const play = {
    // A section may hand the melody to another instrument.
    lead: (e) => LEAD[e.voice || piece.lead](e),
    counter: (e) => {
      // A piece may let the cat answer instead of the usual second voice.
      if (piece.answer === 'meow') return meow(e, 2, 1.8, 0.1, 0.4, 0.3);
      const o = fm(hz(e.n), 2, (t) => 0.9 + 0.5 * Math.exp(-t * 6), 0.005);
      put(e.t, e.d * B, 0.08, (t) => o(t) * Math.min(1, t / 0.02), 0.085 * e.v, 0.4, 0.25);
    },
    // Electric piano: a soft body and a short metallic tine.
    harm: (e) => {
      e.notes.forEach((n, k) => {
        const o = fm(hz(n), 1, (t) => 1.3 * Math.exp(-t * 7)),
          tine = fm(hz(n), 14, (t) => 0.5 * Math.exp(-t * 30));
        put(
          e.t,
          e.d * B,
          0.12,
          (t) => (o(t) + 0.18 * tine(t) * Math.exp(-t * 25)) * Math.exp(-t * 3.2),
          0.075 * e.v,
          [-0.6, 0.1, 0.6][k],
          0.15,
        );
      });
    },
    // Bell arpeggio, alternating left and right.
    arp: (e) => {
      const o = fm(hz(e.n), 3.5, (t) => 2.2 * Math.exp(-t * 14));
      put(e.t, e.d * B, 0.12, (t) => o(t) * Math.exp(-t * 9), 0.055 * e.v, (e.t * 4) % 2 ? 0.55 : -0.55, 0.3);
    },
    pad: (e) => {
      const f = hz(e.n);
      [-0.004, 0, 0.004].forEach((detune, k) => {
        const o = fm(f, 1, () => 0.7, 0, detune);
        put(e.t, e.d * B, 0.25, (t) => o(t) * Math.min(1, t / 0.18), 0.02 * e.v, [-0.8, 0, 0.8][k], 0.1);
      });
    },
    bass: (e) => {
      const f = hz(e.n),
        o = fm(f, 1, (t) => 0.35 + 2.6 * Math.exp(-t * 16)),
        sub = fm(f, 1, () => 0);
      put(e.t, e.d * B, 0.04, (t) => (0.7 * o(t) + 0.45 * sub(t)) * (0.8 + 0.2 * Math.exp(-t * 8)), 0.16 * e.v);
    },
    kick: (e) => {
      const o = sweep(150, 48, 30),
        n = noise(0.5);
      put(e.t, 0.2, 0.03, (t) => o(t) * Math.exp(-t * 17) + 0.3 * n() * Math.exp(-t * 180), 0.27 * e.v);
    },
    snare: (e) => {
      const n = noise(0.35),
        o = sweep(240, 180, 30);
      put(
        e.t,
        0.17,
        0.03,
        (t) => 0.8 * n() * Math.exp(-t * 22) + 0.5 * o(t) * Math.exp(-t * 32),
        0.2 * e.v,
        -0.1,
        0.12,
      );
    },
    hat: (e) => {
      const n = noise(0.75);
      put(e.t, 0.045, 0.01, (t) => n() * Math.exp(-t * 70), 0.11 * e.v, 0.35);
    },
    ohat: (e) => {
      const n = noise(0.75);
      put(e.t, 0.2, 0.04, (t) => n() * Math.exp(-t * 13), 0.1 * e.v, 0.35);
    },
    crash: (e) => {
      const n = noise(0.6);
      put(e.t, 1.1, 0.2, (t) => n() * Math.exp(-t * 3.2), 0.1 * e.v, -0.3, 0.1);
    },
    tom: (e) => {
      const o = sweep(250, 140, 16);
      put(e.t, 0.18, 0.03, (t) => o(t) * Math.exp(-t * 13), 0.24 * e.v, -0.35, 0.1);
    },
    tomlo: (e) => {
      const o = sweep(170, 90, 16);
      put(e.t, 0.2, 0.03, (t) => o(t) * Math.exp(-t * 12), 0.26 * e.v, 0.35, 0.1);
    },
  };
  for (const e of events) play[e.role](e);
  // Stereo echo with feedback, darker on every repeat. In a loop a second pass lets the echoes of the last bar land in the first.
  const dl = Math.round(0.75 * B * S),
    dr = Math.round(0.5 * B * S),
    W = new Float32Array(N),
    tap = (i, d) => (wrap ? W[(i - d + N) % N] : i >= d ? W[i - d] : 0);
  let lp = 0;
  for (let pass = 0; pass < (wrap ? 2 : 1); pass++)
    for (let i = 0; i < N; i++) {
      lp += 0.4 * (tap(i, dl) - lp);
      W[i] = SB[i] + 0.34 * lp;
    }
  // What is cut off at the end of a buffer that does not wrap fades out, so the cut does not click.
  const fade = Math.round(0.008 * S);
  for (let i = 0; i < N; i++) {
    const g = wrap ? 1 : Math.min(1, (N - 1 - i) / fade);
    R[i] = (R[i] + tap(i, dl) * 0.7) * g;
    L[i] = (L[i] + tap(i, dr) * 0.5) * g;
  }
  return { L, R };
}
// The loop needs a little of its own beginning after its end: decoders may shift the audio by a few milliseconds, and
// with this margin both loop points still lie in music that repeats exactly.
const MARGIN = 0.1;
function wav(parts) {
  const N = parts.reduce((n, p) => n + p.L.length, 0),
    buf = Buffer.alloc(44 + N * 4);
  let peak = 0;
  for (const p of parts) for (let i = 0; i < p.L.length; i++) peak = Math.max(peak, Math.abs(p.L[i]), Math.abs(p.R[i]));
  const gain = 0.89 / peak;
  buf.write('RIFF', 0);
  buf.writeUInt32LE(buf.length - 8, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(S, 24);
  buf.writeUInt32LE(S * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(N * 4, 40);
  let at = 44;
  for (const p of parts)
    for (let i = 0; i < p.L.length; i++, at += 4) {
      buf.writeInt16LE(Math.round(p.L[i] * gain * 32767), at);
      buf.writeInt16LE(Math.round(p.R[i] * gain * 32767), at + 2);
    }
  return buf;
}
// A piece as it is stored: intro, loop, and the first moments of the loop once more. `start` and `end` are the loop points.
export function renderPiece(piece) {
  const beat = 60 / piece.bpm,
    intro = arrangeIntro(piece),
    loop = arrange(piece),
    head = synth(piece, intro.events, intro.bars * 4 * beat, false),
    body = synth(piece, loop.events, loop.seconds, true),
    margin = Math.round(MARGIN * S),
    again = { L: body.L.subarray(0, 2 * margin), R: body.R.subarray(0, 2 * margin) },
    // Counted in samples: a loop that is a few samples too long or short would click.
    start = (head.L.length + margin) / S;
  return { data: wav([head, body, again]), start, end: start + body.L.length / S };
}
function renderJingle(jingle) {
  const { events, seconds } = arrange(jingle);
  return { data: wav([synth(jingle, events, seconds + jingle.tail, false)]), seconds };
}

// Brings every piece to the same loudness and encodes it. The gain only ever goes down, so nothing clips.
function encode(piece, wavData, dir) {
  const wav = path.join(dir, piece.file + '.wav'),
    mp3 = path.join(dir, piece.file + '.mp3');
  fs.writeFileSync(wav, wavData);
  const ff = (args) => spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { encoding: 'utf8' });
  const measured = ff(['-i', wav, '-af', 'ebur128', '-f', 'null', '-']);
  if (measured.error) throw Error('FFmpeg is needed to measure loudness and write MP3.');
  const lufs = +measured.stderr
      .match(/I:\s+(-?[\d.]+) LUFS/g)
      .pop()
      .match(/-?[\d.]+/)[0],
    gain = Math.min(0, LOUDNESS - lufs);
  const done = ff([
    '-loglevel',
    'error',
    '-y',
    '-i',
    wav,
    '-af',
    `volume=${gain.toFixed(2)}dB`,
    '-c:a',
    'libmp3lame',
    '-q:a',
    '6',
    '-metadata',
    'title=' + piece.title,
    mp3,
  ]);
  if (done.status !== 0) throw Error(done.stderr);
  fs.unlinkSync(wav);
  return { mp3, lufs: lufs + gain, bytes: fs.statSync(mp3).size };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../assets/audio'),
    only = process.argv.slice(2),
    manifestFile = path.join(dir, 'tracks.json'),
    manifest = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : {};
  manifest.tracks ||= {};
  manifest.jingles ||= {};
  const round = (v) => Math.round(v * 1e6) / 1e6;
  for (const piece of pieces) {
    if (only.length && !only.includes(piece.id)) continue;
    const { data, start, end } = renderPiece(piece),
      out = encode(piece, data, dir);
    manifest.tracks[piece.id] = { file: piece.file + '.mp3', start: round(start), end: round(end) };
    console.log(
      `${piece.title} (${piece.mode}, ${piece.bpm} BPM): loop ${(end - start).toFixed(1)} s from ${start.toFixed(2)} s, ${out.lufs.toFixed(1)} LUFS, ${(out.bytes / 1024).toFixed(0)} kB`,
    );
  }
  for (const jingle of jingles) {
    if (only.length && !only.includes(jingle.id)) continue;
    const { data, seconds } = renderJingle(jingle),
      out = encode(jingle, data, dir);
    manifest.jingles[jingle.id] = { file: jingle.file + '.mp3', seconds: round(seconds) };
    console.log(
      `${jingle.title}: ${seconds.toFixed(1)} s, ${out.lufs.toFixed(1)} LUFS, ${(out.bytes / 1024).toFixed(0)} kB`,
    );
  }
  // The page needs the loop points; build.mjs reads them from here.
  fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n');
}
