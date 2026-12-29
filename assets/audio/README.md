# Soundtrack

Five original loops, one per arena. Notes, phrasing and FM synthesis all come from `tools/compose.mjs`; no external music or samples. `npm run compose` renders every piece again (needs FFmpeg), `npm run compose -- vet-clinic` a single one. The build embeds the MP3 files.

| Arena | File | Title | Mode | BPM | Loop | Lead |
| --- | --- | --- | --- | ---: | ---: | --- |
| Koi & Sakura | arena.mp3 | Moonlit Paws | D Dorian | 132 | 72.7 s | plucked string |
| Wohnzimmer | worlds/living-room.mp3 | Cushion Caper | G Mixolydian | 144 | 66.7 s | synth brass |
| Tierarzt | worlds/vet-clinic.mp3 | Waiting Room Rumble | A harmonic minor | 152 | 63.2 s | reed |
| Midnight Matsuri | worlds/midnight-matsuri.mp3 | Lantern Dash | E minor pentatonic | 150 | 64.0 s | flute |
| Mochi Workshop | worlds/mochi-workshop.mp3 | Sugar Sprint | C Lydian | 160 | 60.0 s | mallet |

Every piece has 40 bars in three sections (theme, middle part, break) and shares one motif with the others. All are brought to −16 LUFS. Tails and echoes wrap around the end of the loop.
