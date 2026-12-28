<p align="center">
  <a href="https://meow.mycatisfat.de"><img src="assets/web/og.jpg" alt="Meow Mayhem: Wollknäuel-Chaos für bis zu vier Katzen" width="820"></a>
</p>

<h1 align="center">Meow Mayhem</h1>

<p align="center">
  Arcade-Arenaspiel im 16-Bit-Stil für den Browser. Bis zu vier Katzen, Wollknäuel statt Bomben.<br>
  <a href="https://meow.mycatisfat.de"><strong>Jetzt spielen: meow.mycatisfat.de</strong></a>
</p>

<p align="center">
  <a href="https://github.com/defcon1702/meowmayhem/actions/workflows/ci.yml"><img src="https://github.com/defcon1702/meowmayhem/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/Lizenz-MIT-f4c95d" alt="Lizenz: MIT"></a>
</p>

Vier Katzen, ein Spielfeld voller Kisten und ein Vorrat an Wollknäueln. Wer als Letzte auf den Pfoten steht, gewinnt. Das Spiel läuft ohne Installation und ohne Konto im Browser, mit Tastatur oder Controller.

- **Fünf Arenen** mit eigener Grafik und eigener Musik: Koi & Sakura, Wohnzimmer, Tierarzt, Midnight Matsuri, Mochi Workshop.
- **Solo, Koop und Versus** an einem Gerät, gegen ein bis drei CPU-Katzen in drei Schwierigkeitsgraden.
- **Online** in privaten Räumen mit Raumcode, bis zu vier Spieler. Der Server rechnet das Spiel, der Browser sagt die eigene Katze voraus.
- **Deutsch und Englisch:** Die Sprache folgt dem Browser und lässt sich im Hauptmenü und in den Einstellungen umschalten; die englische Seite liegt unter [`/en/`](https://meow.mycatisfat.de/en/).
- **Eine einzige HTML-Datei:** Grafik, Musik und Schrift sind eingebettet. Die Seite lädt nichts von fremden Servern und läuft auch offline.
- **Siegerkarte:** Nach besonderen Siegen zeichnet das Spiel ein Bild zum Teilen, im Hochformat, als Story oder im Querformat.

<p align="center">
  <img src="docs/media/arena-koi-sakura.png" alt="Spielszene in der Arena Koi & Sakura" width="49%">
  <img src="docs/media/arena-midnight-matsuri.png" alt="Spielszene in der Arena Midnight Matsuri" width="49%">
</p>
<p align="center">
  <img src="docs/media/siegerkarte.png" alt="Siegerkarte nach dem ersten Sieg" width="60%">
</p>

## Lokal starten

```sh
npm ci
npm run test:all   # Build + Logik-, Musik-, Raum-, UI- und WebSocket-Tests
npm start          # http://localhost:3000
```

`node build.mjs` erzeugt `dist/index.html`. Die Datei läuft auch ohne Server, dann ohne Online-Modus. Deployment: [docs/COOLIFY.md](docs/COOLIFY.md) · Änderungen: [CHANGELOG.md](CHANGELOG.md) · Playtest: [docs/PLAYTEST.md](docs/PLAYTEST.md) · Regeln für Mitarbeit: [AGENTS.md](AGENTS.md)

## Bedienung
- P1: WASD, Leertaste für Wollknäuel, Q für Laserpointer.
- P2: Pfeiltasten, Enter für Wollknäuel, Shift für Laserpointer.
- Gamepad: Stick oder Steuerkreuz, A/B für Wollknäuel, X/Y für Laserpointer, Start für Pause. Controller in Verbindungsreihenfolge an P1/P2, in den Einstellungen auch fest zuordnen oder ausschalten. Einmal eine Taste am Controller drücken, damit der Browser ihn erkennt.
- Escape/P: Pause.
- Solo mit 1–3 CPUs, lokales Koop (zwei Menschen gegen 1–2 CPUs) und Versus (zwei Menschen, 0–2 CPUs). Maximal vier Katzen gleichzeitig.
- Gegnerzahl und Schwierigkeitsgrad im Menü wählbar.
- Einstellungen (Menü oder Pause): Lautstärke für Musik und Effekte, freie Tastaturbelegung, Vibration und Bildwackeln, Sprache. Controller-Vibration setzt kompatible Browser und Hardware voraus.

Gegner mit Wollwellen ausknocken, Hindernisse zerstören, Power-ups einsammeln. Im Koop sind Wellen des Partners ungefährlich, die eigenen nicht. Nach 45 Sekunden kann ein Hund auftauchen und Katzen wegschubsen. Der Laserpointer lockt Gegner-CPU kurz zu einem sichtbaren Punkt. In jeder Runde wird das Spielfeld neu erzeugt.

## Entwicklung
Canvas 2D, Gamepad API, kein Framework, bewusst ohne Phaser. Server und gemeinsame Regeln sind TypeScript, die Seitenskripte JavaScript-Module (Einstieg `src/main.ts`, vom Build zu einem Skript gebündelt). Einzige Laufzeitabhängigkeit ist `ws` für den Gameserver; `typescript` (Typprüfung), `esbuild` (bündelt die Regeln in die Seite) und `jsdom` (DOM-Tests) werden nur zum Entwickeln und Bauen gebraucht.

- `shared/rules.ts`: gemeinsame Spiel-, Kollisions- und CPU-Regeln als Modul. Der Server importiert sie (`server/engine.ts`), der Build bündelt sie in die Seite.
- `src/round.ts`: die eine Runde der Seite (`game`), ihre Optionen und Eingaben, gespeicherte Spielregeln.
- `src/game.ts`: Ablauf einer Runde (Start, Pause, Ende, Bildschleife), Arenawahl und der Debug-Zugang.
- `src/draw.ts`, `src/sprites.ts`, `src/hud.ts`: Zeichnen der Arena, Katzen- und Hundegrafik samt Gesten, Leiste über der Arena.
- `src/input.ts`, `src/audio.ts`, `src/ranking.ts`, `src/dom.ts`: Tastatur und Gamepads, Klangeffekte, Rangliste, DOM-Helfer.
- `src/menu.ts`: Splash, Hauptmenü, Rundenwahl, Hilfe, Pause- und Online-Menü, Bedienung per Tastatur und Gamepad.
- `shared/worlds.ts` und `src/world-art.ts`: Arenadefinitionen und Pixelgrafik.
- `src/settings.ts`, `src/settings-panel.ts`: Einstellungen, Tastenbelegung, Gerätewahl und ihr Bildschirm.
- `src/i18n.ts`: Wörterbuch Deutsch/Englisch, Sprachwahl, `t()` und `say()`.
- `src/online.ts`: Netzwerkadapter, Reconnect, Prediction der eigenen Katze, Interpolation der übrigen.
- `src/share.ts`: Siegerkarte zum Teilen (Regeln, Speicher, Bild).
- `src/music.ts`: weltabhängige Musik.
- `server/`: HTTP- und WebSocket-Server, Raumverwaltung (TypeScript, läuft ohne Übersetzungsschritt direkt in Node). `server/protocol.ts` beschreibt die Nachrichten zwischen Browser und Server.
- `assets/game/`: WebP-Fassungen der Laufzeitgrafiken (`cwebp -q 92 -alpha_q 100` aus `assets/concepts/`); nur diese landen im Build. `splash.webp` ist das Startbild, derzeit ein Ausschnitt aus `key-art.png`.
- `assets/game/cat-cast-32.webp`: die Katzen im 32er-Raster, verlustfrei. Erzeugt mit `python3 tools/cats_sprites.py assets/concepts/cat-cast-32.png` (braucht Pillow und NumPy) und `cwebp -lossless -exact`. `cat-cast-directions-v4.webp` ist das bisherige Set, umschaltbar in den Einstellungen.
- `assets/share/`: Rahmen und Schriftzug der Siegerkarte. `assets/web/`: Favicon, Touch-Icon und Vorschaubild, die der Server neben der Seite ausliefert.
- `src/index.template.html`: Layout und eingebettete Asset-Platzhalter.
- `assets/concepts/`: ursprüngliche generierte Art-Direction- und Atlas-Grafiken (PNG-Originale) einschließlich v0.2-Katzen.
- `assets/fonts/`: eigene Pixel-Schrift.
- `tools/make_font.py`: erzeugt die eigene Schrift aus 5x7-Pixel-Glyphen.
- `node build.mjs`: erstellt die autarke HTML-Datei und trägt die Version aus `package.json` ein.
- `docs/`: Deployment, Playtest-Checkliste, Designbrief, Änderungsprotokoll.
- `node tests/logic.cjs`: Logikregressionen in Node (ohne Browser).

## Status / Einschränkungen
Fünf Arenen und private Online-Versus-Räume. CPU noch nicht abschließend balanciert, lokale Bestenliste, keine globalen Accounts/Rangliste. Online erscheinen andere Katzen 70 ms verzögert, dafür flüssig. Echte Gamepad-Hardware und das Verhalten bei realer Latenz wurden nicht praktisch verifiziert; Logik und simulierte Controller-Eingaben samt Vibration wurden separat getestet.

## Lizenz
[MIT](LICENSE)
