# Meow Mayhem – World Themes
Original, deterministic retro FM/MIDI-style soundtrack loops, stereo MP3.
Each is a standalone 24-bar composition, using original MIDI-note arrangements
and software-synthesized instruments. No external samples or melodies.

| World | File | Title | BPM | Duration |
| --- | --- | --- | ---: | ---: |
| Wohnzimmer | living-room.mp3 | Cushion Caper | 124 | 46.45 s |
| Tierarzt | vet-clinic.mp3 | Waiting Room Rumble | 140 | 41.14 s |
| Midnight Matsuri | midnight-matsuri.mp3 | Lantern Dash | 134 | 42.99 s |
| Mochi Workshop | mochi-workshop.mp3 | Sugar Sprint | 136 | 42.35 s |

Koi & Sakura: the existing v0.5.3 track remains at assets/audio/arena.mp3
("Moonlit Paws"). The four tracks are embedded by the v0.6.0 build and selected from the active arena. The existing music toggle remains independent of sound effects.

Regeneration: run `node tools/compose_worlds.mjs` from the repository.
The script uses Node.js alone to synthesize WAV files and optionally FFmpeg
with libmp3lame to encode MP3. Tracks wrap instrument tails at the loop
boundary before encoding. The source and rendered tracks are provided.
