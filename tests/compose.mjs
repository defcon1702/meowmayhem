// The soundtrack generator: checks the written notes, not the sound.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pieces, arrange, line, chord } from '../tools/compose.mjs';

// The shared motif by its rhythm and shape: three eighths down and up, a long syncopated note above, back down.
const isMotif = (notes) =>
  notes.length >= 4 &&
  notes[0].q === 0 &&
  notes[1].q === 0.5 &&
  notes[2].q === 1 &&
  notes[3].q === 1.5 &&
  notes[3].d >= 1 &&
  notes[1].n < notes[0].n &&
  notes[2].n === notes[0].n &&
  notes[3].n > notes[2].n;

assert.equal(pieces.length, 5);
for (const piece of pieces) {
  const { events, bars, seconds } = arrange(piece);
  assert.ok(seconds >= 60, piece.id + ': the loop lasts at least a minute');
  assert.equal(bars, 40, piece.id);
  assert.ok(new Set(piece.form.map((f) => f.replace(/\+/g, ''))).size >= 3, piece.id + ': three different sections');
  assert.ok(
    fs.existsSync(new URL('../assets/audio/' + piece.file + '.mp3', import.meta.url)),
    piece.id + ': rendered file',
  );
  let motifs = 0,
    longOnChord = 0,
    long = 0,
    low = 127,
    high = 0;
  for (const [key, section] of Object.entries(piece.sections)) {
    assert.equal(section.bars.length, 8, piece.id + ' ' + key);
    section.bars.forEach((bar, bi) => {
      const where = `${piece.id} ${key}${bi + 1}`,
        chords = bar.ch.split(' ').map(chord),
        melody = line(bar.l),
        answer = line(bar.c);
      assert.equal(chords.length, 2, where);
      if (isMotif(melody)) motifs++;
      for (const voice of [melody, answer])
        voice.forEach((n, i) => {
          assert.ok(n.q + n.d <= 4, where + ': note stays inside the bar');
          if (i) assert.ok(voice[i - 1].q + voice[i - 1].d <= n.q, where + ': one note at a time');
        });
      for (const n of melody) {
        low = Math.min(low, n.n);
        high = Math.max(high, n.n);
        if (n.d < 1) continue;
        // A long note belongs to the chord sounding under most of it; the motif's syncopated neighbour is the exception.
        long += n.d;
        if (chords[n.q >= 1.5 ? 1 : 0].pcs.includes(n.n % 12) || chords[0].pcs.includes(n.n % 12)) longOnChord += n.d;
      }
      // The answering voice never sits above the melody it sounds with, and never a second or tritone away for long.
      for (const a of answer)
        for (const m of melody) {
          const together = Math.min(a.q + a.d, m.q + m.d) - Math.max(a.q, m.q);
          if (together > 0.26) assert.ok(a.n < m.n, where + ': answer below the melody');
          if (together >= 1)
            assert.ok(![1, 2, 6, 10, 11].includes(Math.abs(a.n - m.n) % 12), where + ': no long clash');
        }
    });
  }
  assert.ok(motifs >= 4, piece.id + ': the motif returns (' + motifs + ')');
  assert.ok(longOnChord / long >= 0.6, piece.id + ': long notes mostly rest on the chord');
  assert.ok(high - low <= 24, piece.id + ': melody within two octaves');
  // Dynamics exist: the melody is not played at one level.
  const levels = events.filter((e) => e.role === 'lead').map((e) => e.v);
  assert.ok(Math.max(...levels) / Math.min(...levels) > 1.5, piece.id + ': phrasing');
  for (const e of events) assert.ok(e.t >= 0 && e.t < bars * 4 && e.v > 0, piece.id + ': event inside the loop');
}
// The pieces are told apart by mode, tempo and lead instrument.
for (const key of ['mode', 'bpm', 'lead', 'file']) assert.equal(new Set(pieces.map((p) => p[key])).size, 5, key);
console.log('PASS compose: five pieces, loop length, form, shared motif, voices, phrasing, rendered files.');
