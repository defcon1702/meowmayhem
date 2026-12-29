# Soundtrack

One loop per arena with a two-bar intro, one for the menus, and two jingles. Notes, phrasing and FM synthesis all come from `tools/compose.mjs`; no external music or samples. `npm run compose` renders everything again (needs FFmpeg), `npm run compose -- vet-clinic` a single piece. It also writes `tracks.json` with the loop points, which the build embeds together with the MP3 files.

| Where | File | Title | Mode | BPM | Loop | Lead |
| --- | --- | --- | --- | ---: | ---: | --- |
| Menus | menu.mp3 | Nine Lives Strut | F major, swung | 112 | 68.6 s | vibraphone; a cat answers in the gaps |
| Koi & Sakura | arena.mp3 | Moonlit Paws | D Dorian | 132 | 72.7 s | plucked string |
| Wohnzimmer | worlds/living-room.mp3 | Cushion Caper | G Mixolydian | 144 | 66.7 s | synth brass |
| Tierarzt | worlds/vet-clinic.mp3 | Waiting Room Rumble | A harmonic minor | 152 | 63.2 s | reed |
| Midnight Matsuri | worlds/midnight-matsuri.mp3 | Lantern Dash | E minor pentatonic | 150 | 64.0 s | flute |
| Mochi Workshop | worlds/mochi-workshop.mp3 | Sugar Sprint | C Lydian | 160 | 60.0 s | mallet |

| Jingle | File | When |
| --- | --- | --- |
| Top Cat | fanfare.mp3 | a round ends |
| Hurry, Kitty | hurry.mp3 | 30 seconds left; the arena's piece then returns 12 % faster |

A file holds the intro, the loop and the first 0.2 seconds of the loop once more. The loop points lie 0.1 seconds inside that margin, so a decoder that shifts the audio by a few milliseconds still loops in music that repeats exactly. Everything is brought to −16 LUFS.
