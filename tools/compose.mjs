// The Meow Mayhem soundtrack: five original loops, one per arena, composed as note lists and synthesised offline (FM).
// Run: npm run compose [id …]   (needs FFmpeg for loudness and MP3). Importing the file only gives the notes.
//
// All pieces share one motif (fifth, third, fifth, a syncopated upper neighbour, back down to the root) and the same
// bass and drum sounds. They differ in mode, tempo, groove and the instrument that carries the melody.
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
const livingHead = '0 D5 .5,.5 B4 .5,1 D5 .5',
  livingMotif = livingHead + ',1.5 E5 1,2.5 D5 .5,3 B4 .5,3.5 G4 .5';
const gardenHead = '0 A5 .5,.5 F5 .5,1 A5 .5',
  gardenMotif = gardenHead + ',1.5 B5 1,2.5 A5 .5,3 F5 .5,3.5 D5 .5';
const vetHead = '0 E5 .5,.5 C5 .5,1 E5 .5',
  vetMotif = vetHead + ',1.5 F5 1,2.5 E5 .5,3 C5 .5,3.5 A4 .5';
const matsuriHead = '0 B5 .5,.5 G5 .5,1 B5 .5',
  matsuriMotif = matsuriHead + ',1.5 D6 1,2.5 B5 .5,3 G5 .5,3.5 E5 .5';
const mochiHead = '0 G5 .5,.5 E5 .5,1 G5 .5',
  mochiMotif = mochiHead + ',1.5 A5 1,2.5 G5 .5,3 E5 .5,3.5 C5 .5';

export const pieces = [
  {
    // Living room: G Mixolydian, the flat seventh (F) keeps it playful.
    id: 'living-room',
    file: 'worlds/living-room',
    title: 'Cushion Caper',
    mode: 'G Mixolydian',
    bpm: 144,
    lead: 'brass',
    form: ['A', 'A+', 'B', 'C', 'A++'],
    sections: {
      A: {
        groove: { bass: 'drive', drums: 'drive', harm: 'skank' },
        bars: [
          { ch: 'G G', l: livingMotif },
          { ch: 'G G', l: '0 A4 .5,.5 B4 .5,1 D5 1.5,3.5 D5 .5', c: '2.5 G4 .5,3 B4 .5' },
          { ch: 'F F', l: '0 C5 .5,.5 A4 .5,1 C5 .5,1.5 D5 1,2.5 C5 .5,3 A4 .5,3.5 F4 .5' },
          { ch: 'C C', l: '0 G4 .5,.5 A4 .5,1 C5 .5,1.5 E5 1.5,3 D5 .5,3.5 C5 .5', c: '2 C5 .5,2.5 G4 .5' },
          { ch: 'G G', l: livingMotif },
          { ch: 'G G', l: '0 A4 .5,.5 B4 .5,1 D5 .5,1.5 G5 1.5,3 F5 .5,3.5 E5 .5', c: '2 D5 .5,2.5 B4 .5' },
          { ch: 'F C', l: '0 C5 .5,.5 F5 .5,1 E5 .5,1.5 C5 .5,2 E5 .5,2.5 D5 .5,3 C5 .5,3.5 B4 .5' },
          { ch: 'F G', l: '0 A4 .5,.5 C5 .5,1 F5 .5,1.5 G5 2', c: '2 D5 .5,2.5 B4 .5,3 D5 .5' },
        ],
      },
      B: {
        groove: { bass: 'long', drums: 'four', harm: 'push' },
        bars: [
          { ch: 'C C', l: '0 E5 1.5,1.5 G5 1,2.5 E5 .5,3 C5 1', c: '0 G4 2,2 E4 2' },
          { ch: 'Dm Dm', l: '0 F5 1.5,1.5 A5 1,2.5 F5 .5,3 D5 1', c: '0 F4 2,2 D4 2' },
          { ch: 'Em Em', l: '0 G5 1.5,1.5 B5 1,2.5 G5 .5,3 E5 .5,3.5 G5 .5', c: '0 E4 2,2 B3 2' },
          { ch: 'F F', l: '0 A5 2,2 G5 .5,2.5 F5 .5,3 E5 .5,3.5 D5 .5', c: '0 C4 2,2 A3 1,3 C4 1' },
          { ch: 'C C', l: '0 G5 .5,.5 E5 .5,1 G5 .5,1.5 A5 1,2.5 G5 .5,3 E5 .5,3.5 C5 .5', c: '0 E4 2,2 G4 2' },
          { ch: 'Dm Dm', l: '0 A5 .5,.5 F5 .5,1 A5 .5,1.5 B5 1,2.5 A5 .5,3 F5 .5,3.5 D5 .5', c: '0 F4 2,2 D4 2' },
          { ch: 'Eb Eb', l: '0 G5 1,1 Bb5 1,2 G5 .5,2.5 Eb5 .5,3 G5 1', c: '0 Eb4 2,2 G4 2' },
          { ch: 'F F', l: '0 A5 1,1 C6 1.5,2.5 A5 .5,3 F5 .5,3.5 A5 .5', c: '0 F4 2,2 C5 2' },
        ],
      },
      C: {
        groove: { bass: 'break', drums: 'break', harm: 'none' },
        bars: [
          { ch: 'G G', l: livingHead, c: '2 E5 .5,2.5 D5 .5,3 B4 .75' },
          { ch: 'G G', l: '0 E5 1.5,2.5 D5 .5,3 B4 .5,3.5 G4 .5' },
          { ch: 'F F', l: '0 C5 .5,.5 A4 .5,1 C5 .5', c: '2 D5 .5,2.5 C5 .5,3 A4 .75' },
          { ch: 'F F', l: '0 D5 1.5,2.5 C5 .5,3 A4 .5,3.5 C5 .5' },
          { ch: 'G G', l: livingHead, c: '2 E5 .5,2.5 D5 .5,3 B4 .75' },
          { ch: 'G G', l: '0 E5 1,1 G5 1,2 B5 1.5,3.5 A5 .5' },
          { ch: 'F F', l: '0 A5 .5,.5 F5 .5,1 C5 .5,1.5 F5 .5,2 A5 .5,2.5 F5 .5,3 A5 .5,3.5 C6 .5' },
          { ch: 'D D', l: '0 D6 1.5,1.5 A5 .5,2 F#5 .5,2.5 A5 .5,3 D5 1' },
        ],
      },
    },
  },
  {
    // Koi & Sakura garden: D Dorian, the raised sixth (B) on a plucked string.
    id: 'garden',
    file: 'arena',
    title: 'Moonlit Paws',
    mode: 'D Dorian',
    bpm: 132,
    lead: 'koto',
    form: ['A', 'B', 'A+', 'C', 'A++'],
    sections: {
      A: {
        groove: { bass: 'pedal', drums: 'half', harm: 'push' },
        bars: [
          { ch: 'Dm Dm', l: gardenMotif },
          { ch: 'Dm Dm', l: '0 E5 .5,.5 F5 .5,1 A5 1.5,3.5 A5 .5', c: '2.5 D5 .5,3 F5 .5' },
          { ch: 'C C', l: '0 G5 .5,.5 E5 .5,1 G5 .5,1.5 A5 1,2.5 G5 .5,3 E5 .5,3.5 C5 .5' },
          { ch: 'G G', l: '0 D5 .5,.5 E5 .5,1 G5 .5,1.5 B5 1.5,3 A5 .5,3.5 G5 .5', c: '2 D5 .5,2.5 B4 .5' },
          { ch: 'Dm Dm', l: gardenMotif },
          { ch: 'Dm Dm', l: '0 E5 .5,.5 F5 .5,1 A5 .5,1.5 D6 1.5,3 C6 .5,3.5 A5 .5', c: '2 A4 .5,2.5 D5 .5' },
          { ch: 'F C', l: '0 A5 .5,.5 C6 .5,1 A5 .5,1.5 F5 .5,2 G5 .5,2.5 E5 .5,3 C5 .5,3.5 E5 .5' },
          { ch: 'G A', l: '0 D5 .5,.5 G5 .5,1 B5 .5,1.5 A5 2', c: '2 E5 .5,2.5 C#5 .5,3 E5 .5' },
        ],
      },
      B: {
        groove: { bass: 'long', drums: 'drive', harm: 'push' },
        bars: [
          { ch: 'F F', l: '0 C6 1.5,1.5 A5 1,2.5 F5 .5,3 A5 1', c: '0 A4 2,2 C5 2' },
          { ch: 'C C', l: '0 G5 1.5,1.5 E5 1,2.5 C5 .5,3 E5 1', c: '0 G4 2,2 E4 2' },
          { ch: 'Dm Dm', l: '0 F5 1.5,1.5 A5 1,2.5 D6 .5,3 C6 .5,3.5 A5 .5', c: '0 F4 2,2 D4 2' },
          { ch: 'Am Am', l: '0 E5 2,2 C5 .5,2.5 D5 .5,3 E5 .5,3.5 G5 .5', c: '0 C5 2,2 A4 1,3 C5 1' },
          { ch: 'Bb Bb', l: '0 F5 .5,.5 D5 .5,1 F5 .5,1.5 G5 1,2.5 F5 .5,3 D5 .5,3.5 Bb4 .5', c: '0 D4 2,2 Bb3 2' },
          { ch: 'C C', l: '0 G5 .5,.5 E5 .5,1 G5 .5,1.5 A5 1,2.5 G5 .5,3 E5 .5,3.5 C5 .5', c: '0 E4 2,2 C4 2' },
          { ch: 'Dm Dm', l: '0 A5 1,1 D6 1,2 A5 .5,2.5 F5 .5,3 A5 1', c: '0 F4 2,2 A4 2' },
          { ch: 'A A', l: '0 E5 1,1 A5 1.5,2.5 G5 .5,3 E5 .5,3.5 C#5 .5', c: '0 E4 2,2 C#4 2' },
        ],
      },
      C: {
        groove: { bass: 'break', drums: 'break', harm: 'none' },
        bars: [
          { ch: 'Dm Dm', l: gardenHead, c: '2 B5 .5,2.5 A5 .5,3 F5 .75' },
          { ch: 'Dm Dm', l: '0 B5 1.5,2.5 A5 .5,3 F5 .5,3.5 D5 .5' },
          { ch: 'G G', l: '0 G5 .5,.5 D5 .5,1 G5 .5', c: '2 A5 .5,2.5 G5 .5,3 D5 .75' },
          { ch: 'G G', l: '0 B5 1.5,2.5 A5 .5,3 G5 .5,3.5 A5 .5' },
          { ch: 'Dm Dm', l: gardenHead, c: '2 B5 .5,2.5 A5 .5,3 F5 .75' },
          { ch: 'Dm Dm', l: '0 D6 1,1 A5 1,2 F5 1.5,3.5 A5 .5' },
          { ch: 'Bb Bb', l: '0 Bb5 .5,.5 F5 .5,1 D5 .5,1.5 F5 .5,2 Bb5 .5,2.5 F5 .5,3 Bb5 .5,3.5 D6 .5' },
          { ch: 'A A', l: '0 C#6 1.5,1.5 A5 .5,2 E5 .5,2.5 A5 .5,3 C#5 1' },
        ],
      },
    },
  },
  {
    // Vet clinic: A minor with the flat sixth (F) and a Neapolitan chord (Bb) for nerves.
    id: 'vet-clinic',
    file: 'worlds/vet-clinic',
    title: 'Waiting Room Rumble',
    mode: 'A harmonic minor',
    bpm: 152,
    lead: 'reed',
    form: ['A', 'A+', 'B', 'C', 'A++'],
    sections: {
      A: {
        groove: { bass: 'walk', drums: 'sneak', harm: 'skank' },
        bars: [
          { ch: 'Am Am', l: vetMotif },
          { ch: 'Am Am', l: '0 B4 .5,.5 C5 .5,1 E5 1.5,3.5 E5 .5', c: '2.5 A4 .5,3 C5 .5' },
          { ch: 'Dm Dm', l: '0 A5 .5,.5 F5 .5,1 A5 .5,1.5 Bb5 1,2.5 A5 .5,3 F5 .5,3.5 D5 .5' },
          { ch: 'E E', l: '0 E5 .5,.5 G#5 .5,1 B5 .5,1.5 G#5 1.5,3 F5 .5,3.5 E5 .5', c: '2 E5 .5,2.5 D5 .5' },
          { ch: 'Am Am', l: vetMotif },
          { ch: 'Am Am', l: '0 B4 .5,.5 C5 .5,1 E5 .5,1.5 A5 1.5,3 G5 .5,3.5 F5 .5', c: '2 E5 .5,2.5 C5 .5' },
          { ch: 'F Dm', l: '0 A5 .5,.5 F5 .5,1 C5 .5,1.5 F5 .5,2 A5 .5,2.5 F5 .5,3 D5 .5,3.5 F5 .5' },
          { ch: 'Bb E', l: '0 D5 .5,.5 F5 .5,1 Bb5 .5,1.5 G#5 2', c: '2 E5 .5,2.5 D5 .5,3 B4 .5' },
        ],
      },
      B: {
        groove: { bass: 'long', drums: 'drive', harm: 'push' },
        bars: [
          { ch: 'C C', l: '0 G5 1.5,1.5 E5 1,2.5 C5 .5,3 E5 1', c: '0 E4 2,2 G4 2' },
          { ch: 'G G', l: '0 D5 1.5,1.5 G5 1,2.5 B5 .5,3 G5 1', c: '0 D4 2,2 B3 2' },
          { ch: 'Am Am', l: '0 C6 1.5,1.5 A5 1,2.5 E5 .5,3 A5 .5,3.5 C6 .5', c: '0 C4 2,2 E4 2' },
          { ch: 'Em Em', l: '0 B5 2,2 G5 .5,2.5 E5 .5,3 G5 .5,3.5 B5 .5', c: '0 B3 2,2 E4 1,3 G4 1' },
          { ch: 'F F', l: '0 C6 .5,.5 A5 .5,1 C6 .5,1.5 D6 1,2.5 C6 .5,3 A5 .5,3.5 F5 .5', c: '0 A4 2,2 F4 2' },
          { ch: 'C C', l: '0 G5 .5,.5 E5 .5,1 G5 .5,1.5 A5 1,2.5 G5 .5,3 E5 .5,3.5 C5 .5', c: '0 E4 2,2 G4 2' },
          { ch: 'Dm Dm', l: '0 F5 1,1 A5 1,2 D6 .5,2.5 A5 .5,3 F5 1', c: '0 D4 2,2 F4 2' },
          { ch: 'E E', l: '0 E5 1,1 G#5 1.5,2.5 B5 .5,3 G#5 .5,3.5 E5 .5', c: '0 E4 2,2 G#4 2' },
        ],
      },
      C: {
        groove: { bass: 'break', drums: 'break', harm: 'none' },
        bars: [
          { ch: 'Am Am', l: vetHead, c: '2 F5 .5,2.5 E5 .5,3 C5 .75' },
          { ch: 'Am Am', l: '0 F5 1.5,2.5 E5 .5,3 C5 .5,3.5 A4 .5' },
          { ch: 'Dm Dm', l: '0 A5 .5,.5 F5 .5,1 A5 .5', c: '2 Bb5 .5,2.5 A5 .5,3 F5 .75' },
          { ch: 'Dm Dm', l: '0 Bb5 1.5,2.5 A5 .5,3 F5 .5,3.5 D5 .5' },
          { ch: 'Am Am', l: vetHead, c: '2 F5 .5,2.5 E5 .5,3 C5 .75' },
          { ch: 'Am Am', l: '0 E5 1,1 A5 1,2 C6 1.5,3.5 B5 .5' },
          { ch: 'Bb Bb', l: '0 Bb5 .5,.5 F5 .5,1 D5 .5,1.5 F5 .5,2 Bb5 .5,2.5 F5 .5,3 Bb5 .5,3.5 D6 .5' },
          { ch: 'E E', l: '0 B5 1.5,1.5 G#5 .5,2 E5 .5,2.5 G#5 .5,3 B5 1' },
        ],
      },
    },
  },
  {
    // Midnight Matsuri: E minor pentatonic on a flute over festival drums; one Neapolitan chord (F) before the turn.
    id: 'midnight-matsuri',
    file: 'worlds/midnight-matsuri',
    title: 'Lantern Dash',
    mode: 'E minor pentatonic',
    bpm: 150,
    lead: 'flute',
    form: ['A', 'A+', 'B', 'C', 'A++'],
    sections: {
      A: {
        groove: { bass: 'taiko', drums: 'taiko', harm: 'push' },
        bars: [
          { ch: 'Em Em', l: matsuriMotif },
          { ch: 'Em Em', l: '0 G5 .5,.5 A5 .5,1 B5 1.5,3.5 B5 .5', c: '2.5 E5 .5,3 G5 .5' },
          { ch: 'D D', l: '0 A5 .5,.5 F#5 .5,1 A5 .5,1.5 B5 1,2.5 A5 .5,3 F#5 .5,3.5 D5 .5' },
          { ch: 'G G', l: '0 E5 .5,.5 G5 .5,1 A5 .5,1.5 B5 1.5,3 A5 .5,3.5 G5 .5', c: '2 G5 .5,2.5 D5 .5' },
          { ch: 'Em Em', l: matsuriMotif },
          { ch: 'Em Em', l: '0 G5 .5,.5 A5 .5,1 B5 .5,1.5 E6 1.5,3 D6 .5,3.5 B5 .5', c: '2 B5 .5,2.5 G5 .5' },
          { ch: 'C D', l: '0 G5 .5,.5 C6 .5,1 B5 .5,1.5 G5 .5,2 A5 .5,2.5 F#5 .5,3 D5 .5,3.5 F#5 .5' },
          { ch: 'Em Em', l: '0 G5 .5,.5 A5 .5,1 B5 .5,1.5 E5 2', c: '2 B4 .5,2.5 G4 .5,3 B4 .5' },
        ],
      },
      B: {
        groove: { bass: 'long', drums: 'four', harm: 'push' },
        bars: [
          { ch: 'G G', l: '0 D6 1.5,1.5 B5 1,2.5 G5 .5,3 B5 1', c: '0 B4 2,2 D5 2' },
          { ch: 'D D', l: '0 A5 1.5,1.5 F#5 1,2.5 D5 .5,3 F#5 1', c: '0 A4 2,2 F#4 2' },
          { ch: 'Em Em', l: '0 G5 1.5,1.5 B5 1,2.5 E6 .5,3 D6 .5,3.5 B5 .5', c: '0 G4 2,2 E4 2' },
          { ch: 'Bm Bm', l: '0 F#5 2,2 D5 .5,2.5 E5 .5,3 F#5 .5,3.5 A5 .5', c: '0 D5 2,2 B4 1,3 D5 1' },
          { ch: 'C C', l: '0 G5 .5,.5 E5 .5,1 G5 .5,1.5 A5 1,2.5 G5 .5,3 E5 .5,3.5 C5 .5', c: '0 E4 2,2 C4 2' },
          { ch: 'D D', l: '0 A5 .5,.5 F#5 .5,1 A5 .5,1.5 B5 1,2.5 A5 .5,3 F#5 .5,3.5 D5 .5', c: '0 F#4 2,2 D4 2' },
          { ch: 'F F', l: '0 A5 1,1 C6 1,2 A5 .5,2.5 F5 .5,3 A5 1', c: '0 F4 2,2 C5 2' },
          { ch: 'B B', l: '0 F#5 1,1 B5 1.5,2.5 A5 .5,3 F#5 .5,3.5 D#5 .5', c: '0 F#4 2,2 D#4 2' },
        ],
      },
      C: {
        groove: { bass: 'break', drums: 'break', harm: 'none' },
        bars: [
          { ch: 'Em Em', l: matsuriHead, c: '2 D6 .5,2.5 B5 .5,3 G5 .75' },
          { ch: 'Em Em', l: '0 D6 1.5,2.5 B5 .5,3 G5 .5,3.5 E5 .5' },
          { ch: 'D D', l: '0 A5 .5,.5 F#5 .5,1 A5 .5', c: '2 B5 .5,2.5 A5 .5,3 F#5 .75' },
          { ch: 'D D', l: '0 B5 1.5,2.5 A5 .5,3 F#5 .5,3.5 A5 .5' },
          { ch: 'Em Em', l: matsuriHead, c: '2 D6 .5,2.5 B5 .5,3 G5 .75' },
          { ch: 'Em Em', l: '0 E5 1,1 G5 1,2 B5 1.5,3.5 A5 .5' },
          { ch: 'C C', l: '0 G5 .5,.5 E5 .5,1 C5 .5,1.5 E5 .5,2 G5 .5,2.5 E5 .5,3 G5 .5,3.5 C6 .5' },
          { ch: 'B B', l: '0 B5 1.5,1.5 F#5 .5,2 D#5 .5,2.5 F#5 .5,3 B5 1' },
        ],
      },
    },
  },
  {
    // Mochi workshop: C Lydian, the raised fourth (F#) on a mallet makes it sweet and weightless.
    id: 'mochi-workshop',
    file: 'worlds/mochi-workshop',
    title: 'Sugar Sprint',
    mode: 'C Lydian',
    bpm: 160,
    lead: 'mallet',
    form: ['A', 'B', 'A+', 'C', 'A++'],
    sections: {
      A: {
        groove: { bass: 'bounce', drums: 'bounce', harm: 'skank' },
        bars: [
          { ch: 'C C', l: mochiMotif },
          { ch: 'C C', l: '0 D5 .5,.5 E5 .5,1 F#5 1.5,3.5 G5 .5', c: '2.5 C5 .5,3 E5 .5' },
          { ch: 'D D', l: '0 A5 .5,.5 F#5 .5,1 A5 .5,1.5 B5 1,2.5 A5 .5,3 F#5 .5,3.5 D5 .5' },
          { ch: 'G G', l: '0 B4 .5,.5 D5 .5,1 G5 .5,1.5 B5 1.5,3 A5 .5,3.5 G5 .5', c: '2 G5 .5,2.5 D5 .5' },
          { ch: 'C C', l: mochiMotif },
          { ch: 'C C', l: '0 D5 .5,.5 E5 .5,1 G5 .5,1.5 C6 1.5,3 B5 .5,3.5 A5 .5', c: '2 G5 .5,2.5 E5 .5' },
          { ch: 'Am D', l: '0 C6 .5,.5 A5 .5,1 E5 .5,1.5 A5 .5,2 F#5 .5,2.5 A5 .5,3 D6 .5,3.5 A5 .5' },
          { ch: 'G G', l: '0 B5 .5,.5 G5 .5,1 D5 .5,1.5 G5 2', c: '2 B4 .5,2.5 D5 .5,3 B4 .5' },
        ],
      },
      B: {
        groove: { bass: 'long', drums: 'four', harm: 'push' },
        bars: [
          { ch: 'F F', l: '0 A5 1.5,1.5 C6 1,2.5 A5 .5,3 F5 1', c: '0 C5 2,2 A4 2' },
          { ch: 'G G', l: '0 B5 1.5,1.5 D6 1,2.5 B5 .5,3 G5 1', c: '0 B4 2,2 G4 2' },
          { ch: 'Em Em', l: '0 G5 1.5,1.5 B5 1,2.5 G5 .5,3 E5 .5,3.5 G5 .5', c: '0 G4 2,2 E4 2' },
          { ch: 'Am Am', l: '0 A5 2,2 G5 .5,2.5 E5 .5,3 C5 .5,3.5 E5 .5', c: '0 E4 2,2 C5 1,3 A4 1' },
          { ch: 'F F', l: '0 C6 .5,.5 A5 .5,1 C6 .5,1.5 D6 1,2.5 C6 .5,3 A5 .5,3.5 F5 .5', c: '0 A4 2,2 F4 2' },
          { ch: 'G G', l: '0 D6 .5,.5 B5 .5,1 D6 .5,1.5 E6 1,2.5 D6 .5,3 B5 .5,3.5 G5 .5', c: '0 G4 2,2 B4 2' },
          { ch: 'Ab Ab', l: '0 Eb5 1,1 Ab5 1,2 C6 .5,2.5 Ab5 .5,3 Eb5 1', c: '0 Ab4 2,2 C5 2' },
          { ch: 'Bb Bb', l: '0 F5 1,1 Bb5 1.5,2.5 D6 .5,3 Bb5 .5,3.5 D6 .5', c: '0 Bb4 2,2 F5 2' },
        ],
      },
      C: {
        groove: { bass: 'break', drums: 'break', harm: 'none' },
        bars: [
          { ch: 'C C', l: mochiHead, c: '2 A5 .5,2.5 G5 .5,3 E5 .75' },
          { ch: 'C C', l: '0 A5 1.5,2.5 G5 .5,3 E5 .5,3.5 C5 .5' },
          { ch: 'D D', l: '0 A5 .5,.5 F#5 .5,1 A5 .5', c: '2 B5 .5,2.5 A5 .5,3 F#5 .75' },
          { ch: 'D D', l: '0 B5 1.5,2.5 A5 .5,3 F#5 .5,3.5 A5 .5' },
          { ch: 'C C', l: mochiHead, c: '2 A5 .5,2.5 G5 .5,3 E5 .75' },
          { ch: 'C C', l: '0 E5 1,1 G5 1,2 C6 1.5,3.5 B5 .5' },
          { ch: 'D D', l: '0 A5 .5,.5 F#5 .5,1 D5 .5,1.5 F#5 .5,2 A5 .5,2.5 F#5 .5,3 A5 .5,3.5 D6 .5' },
          { ch: 'G G', l: '0 D6 1.5,1.5 B5 .5,2 G5 .5,2.5 B5 .5,3 D5 1' },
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
};
// Bass figures per half bar: [position, semitones above the root, length]. `second` is the second half of a bar on the same chord.
const BASS = {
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
      opt = LAYERS[entry],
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
      const fill = last && groove.drums !== 'break';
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
      } else if (bi % 4 === 3 && groove.drums !== 'break') {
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
      ev.push({ role: 'lead', t: n.t, d, n: n.n, v: arc * metric * high });
      if (opt.double) ev.push({ role: 'counter', t: n.t, d, n: n.n + 12, v: 0.4 * arc });
    }
    bar0 += bars.length;
  }
  return { events: ev, bars: bar0, seconds: (bar0 * 4 * 60) / piece.bpm };
}

function render(piece) {
  const B = 60 / piece.bpm,
    { events, bars } = arrange(piece),
    N = Math.round(bars * 4 * B * S),
    L = new Float32Array(N),
    R = new Float32Array(N),
    SB = new Float32Array(N);
  let seed = 90210;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
  // Adds one sound; tails wrap around the end so the loop closes without a seam. `send` feeds the echo.
  const put = (t0, len, rel, gen, vol, pan = 0, send = 0) => {
    const start = Math.round(t0 * B * S),
      n = Math.round((len + rel) * S),
      gl = Math.sqrt((1 - pan) * 0.5),
      gr = Math.sqrt((1 + pan) * 0.5);
    for (let i = 0; i < n; i++) {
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
  const play = {
    lead: LEAD[piece.lead],
    counter: (e) => {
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
  // Stereo echo with feedback, darker on every repeat. Two passes, so the echoes of the last bar land in the first.
  const dl = Math.round(0.75 * B * S),
    dr = Math.round(0.5 * B * S),
    W = new Float32Array(N);
  let lp = 0;
  for (let pass = 0; pass < 2; pass++)
    for (let i = 0; i < N; i++) {
      lp += 0.4 * (W[(i - dl + N) % N] - lp);
      W[i] = SB[i] + 0.34 * lp;
    }
  let peak = 0;
  for (let i = 0; i < N; i++) {
    R[i] += W[(i - dl + N) % N] * 0.7;
    L[i] += W[(i - dr + N) % N] * 0.5;
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  }
  const buf = Buffer.alloc(44 + N * 4),
    gain = 0.89 / peak;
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
  for (let i = 0; i < N; i++) {
    buf.writeInt16LE(Math.round(L[i] * gain * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(R[i] * gain * 32767), 46 + i * 4);
  }
  return buf;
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
    only = process.argv.slice(2);
  for (const piece of pieces) {
    if (only.length && !only.includes(piece.id)) continue;
    const { seconds, bars } = arrange(piece),
      out = encode(piece, render(piece), dir);
    console.log(
      `${piece.title} (${piece.mode}, ${piece.bpm} BPM): ${bars} bars, ${seconds.toFixed(1)} s, ${out.lufs.toFixed(1)} LUFS, ${(out.bytes / 1024).toFixed(0)} kB`,
    );
  }
}
