# Meow Mayhem v0.5.2 · Koi & Sakura

Kleines 16-Bit-Arcade-Arenaspiel für den Browser: bis zu vier Katzen, Wollknäuel statt Bomben. Solo, lokaler Koop/Versus und private Online-Räume.

**Spielen:** https://meow.mycatisfat.de

```sh
npm ci
npm run test:all   # Build + Logik-, Musik-, Raum- und WebSocket-Tests
npm start          # http://localhost:3000
```

`node build.mjs` erzeugt `dist/index.html`. Die Datei enthält alle Grafiken, Musik und die Pixel-Schrift und läuft offline auch ohne Server (dann ohne Online-Modus). Deployment: siehe [COOLIFY.md](COOLIFY.md).

## Bedienung
- P1: WASD, Leertaste für Wollknäuel, Q für Laserpointer.
- P2: Pfeiltasten, Enter für Wollknäuel, Shift für Laserpointer.
- Gamepad: Stick oder Steuerkreuz, A/B für Wollknäuel, X/Y für Laserpointer, Start für Pause. Controller in Verbindungsreihenfolge an P1/P2. Einmal eine Taste am Controller drücken, damit der Browser ihn erkennt.
- Escape/P: Pause.
- Solo mit 1–3 CPUs, lokales Koop (zwei Menschen gegen 1–2 CPUs) und Versus (zwei Menschen, 0–2 CPUs). Maximal vier Katzen gleichzeitig.
- Gegnerzahl und Schwierigkeitsgrad im Menü wählbar.
- Sound und Rumble/Screen Shake oben getrennt abschaltbar. Controller-Vibration setzt kompatible Browser und Hardware voraus.

Gegner mit Wollwellen ausknocken, Hindernisse zerstören, Power-ups einsammeln. Im Koop sind Wellen des Partners ungefährlich, die eigenen nicht. Nach 45 Sekunden kann ein Hund auftauchen und Katzen wegschubsen. Der Laserpointer lockt Gegner-CPU kurz zu einem sichtbaren Punkt. In jeder Runde wird das Spielfeld neu erzeugt.

## Änderungen nach v0.5.2 (Deployment-Vorbereitung)
- Laufzeitgrafiken als WebP: Build von rund 10 MiB auf 3,8 MiB; Auslieferung Brotli/gzip-komprimiert mit ETag statt `no-store`.
- `ws` auf 8.23.4 (behebt drei gemeldete Schwachstellen), Content-Security-Policy, Limit von 12 WebSocket-Verbindungen pro IP.
- Footer mit Links zu mycatisfat.de, orimora.com, Impressum und Datenschutz.
- Build-Ausgabe heißt versionsunabhängig `dist/index.html`.

## Änderungen in v0.5.2
- Optische Zentrierung aller Arcade-Button-Klassen über asymmetrisches Padding: Hauptaktionen 2 px höher, kleine Buttons und Moduswahl 1 px höher; mobil jeweils 1 px. Unveränderte Außenabmessungen.

## Änderungen in v0.5.1
- Weiterspielen-Beschriftung optisch um 2 px angehoben (mobil 1 px).

## Änderungen in v0.5 (Online-Alpha)
- Eigener, deterministisch komponierter 16-Bit-Chiptune-Loop "Koi & Sakura Rush" (148 BPM, 16 Takte, ca. 26 Sekunden), in den Build eingebettet. MUSIK AN/AUS unabhängig vom Effekt-Sound. Originalnoten und Synthese in tools/compose_arena.mjs.
- Symmetrische HUD-Karten mit flexiblen Statuswerten; Suris Karte verwendet dieselbe Struktur wie die anderen drei.
- Gemeinsame Spielregeln in src/rules.js: dieselbe Logik offline und im autoritativen Gameserver.
- Privater Online-Raum mit sechsstelligen Codes, 1–4 menschlichen Spielern, optional CPU-Auffüllung bis vier Katzen, Host startet/konfiguriert, Revanche. Erste Online-Variante nur Versus, ohne Matchmaking, Konten, Reconnect oder globale Rangliste. Die lokale Rangliste bleibt unabhängig.
- Node.js-WebSocket-Server mit 60-Hz-Simulation, 30-Hz-Snapshots, Eingabe- und Größenlimits, inaktiven Raum-Timeouts. Client-Prediction und Online-Latenzoptimierung noch nicht implementiert.
- Dockerfile für Coolify, Port 3000, Healthcheck /healthz; siehe COOLIFY.md. Offline-HTML bleibt eigenständig spielbar.

## Änderungen in v0.4
- Kontinuierliche Spielerkoordinaten, automatische Spurwahl und Eckengleiten nach der lokalen Referenz Pfotenknall v4. Bewegung normal 3,5 Felder/s wie in der Referenz; sofortiger Stopp beim Loslassen und direkte Umkehr. CPU-Wegfindung bleibt kachelbasiert.
- Feste 60-Hz-Simulation, unabhängig von der Darstellung; Eingaben vor Simulationsschritten abgefragt. Bombenpassage nur für Katzen, die beim Legen auf demselben Feld standen.
- Zufälliger ganzzahliger Screen Shake ±2 native Pixel für 250 ms, ohne Zoom; HUD bleibt ruhig, Controller-Vibration bleibt erhalten.
- Separater Musikschalter mit Endlosschleife während der Runde. Die Soundtrackdatei konnte nicht aus dem Sound-Generator übertragen werden; MUSIK LADEN erlaubt eine eigene Audiodatei. Beim Build wird ein `assets/audio/arena.mp3`/`.ogg`/`.wav` automatisch eingebettet. Alternativ `arena.mp3` neben `index.html` auf dem Webspace.
- Statisches Webhosting: HTML als index.html hochladen; keine Abhängigkeiten oder Serverprozesse. Lokale Rangliste bleibt browsergebunden.

## Änderungen in v0.3.2
- Einheitliche Bitmap-Pixeltypografie für Menüs, HUD, Namen, Herzen, Texte, Legende, Auswahlanzeige und Meldungen. Native Dropdown-Listen bleiben browserabhängig.
- Lokale Rangliste nach Modus: Solo und Versus nach Katzen, Koop nach Teams; Siege und Remis werden pro abgeschlossener Runde gespeichert. Im Menü und nach der Runde über Rangliste oder Controller X erreichbar. D-Pad wechselt Kategorie, B geht zurück. Keine Online-Synchronisierung. Wenn localStorage blockiert ist, bleiben Werte nur für die Sitzung erhalten. Bei lokalen HTML-Dateien kann der Speicher vom Dateipfad abhängen.

## Änderungen in v0.3.1
- Buttons und Rundenuhr verwenden native 5x7-Bitmap-Glyphen mit ganzzahliger Skalierung und zugänglichen Textlabels.

## Änderungen in v0.3
- Charaktere Cleo, Leo, Suri und Kiana in verstärktem Chibi-Pixelstil; vier Richtungen pro Figur.
- Schrittanimation anhand der tatsächlichen Bewegung; Kopf bleibt vertikal stabil.
- Unveränderte v0.2-Sprites in `assets/concepts/cat-arcade-sheet-v2.png`; vorheriger HTML-Build und Source-ZIP bleiben erhalten.
- Spielmechanik bewusst unverändert in diesem Grafikschritt.

## Änderungen in v0.2 gegenüber v0.1
- Neu gezeichnete, reduzierte Katzen-Sprites mit größeren Köpfen und kleineren Körpern; stabile Körperposition bei Laufbewegung, animierte Pfoten.
- Direktere Bewegung, kontinuierliche Frame-Zeit, sofortige Richtungsumkehr, zuletzt gedrückte Taste hat Priorität.
- Gecachtes Arena-Rendering und HUD-Update nur bei Änderungen.
- Neues warmes 16-Bit-HUD mit selbst erstellter Meow Pixel Bitmap-inspirierter TTF-Schrift.
- Kurzer Screen Shake und entfernungsabhängige Gamepad-Vibration bei Wollwellen.
- Vorhandene Synth-Soundeffekte überarbeitet: kurze Layer, Noise-Impact und konsistente Pegel. Kein echter Meow-Sample oder Musiktrack eingebettet: Sound-Effekt-Generierung meldete moderation_blocked ohne detaillierte Ursache, die erfolgreiche Musikgenerierung konnte nicht lokal übertragen werden.

## Entwicklung
Canvas 2D, Gamepad API, JavaScript ohne Framework. Einzige Laufzeitabhängigkeit ist `ws` für den Gameserver.

- `src/rules.js`: Spielregeln, geteilt zwischen Browser und Server (`server/engine.generated.mjs` wird daraus gebaut).
- `src/game.js`: Eingabe, Gegnerlogik, Rendering. `src/online.js`: Netzwerkadapter.
- `server/`: HTTP- und WebSocket-Server, Raumverwaltung.
- `assets/game/`: WebP-Fassungen der drei Laufzeitgrafiken (`cwebp -q 92 -alpha_q 100` aus `assets/concepts/`); nur diese landen im Build.
- `src/index.template.html`: Layout und eingebettete Asset-Platzhalter.
- `assets/concepts/`: ursprüngliche generierte Art-Direction- und Atlas-Grafiken (PNG-Originale) einschließlich v0.2-Katzen.
- `assets/fonts/`: eigene Pixel-Schrift.
- `tools/make_font.py`: erzeugt die eigene Schrift aus 5x7-Pixel-Glyphen.
- `node build.mjs`: erstellt die autarke HTML-Datei.
- `node tests/logic.cjs`: Logikregressionen in Node (ohne Browser).

## Status / Einschränkungen
Erste Arena, Online nur private Versus-Räume ohne Reconnect und Client-Prediction, CPU nicht abschließend balanciert. Browseransicht und echte Gamepad-Hardware wurden in dieser Umgebung nicht erneut praktisch verifiziert; die Logik und simulierte Controller-Eingaben samt Vibration wurden separat getestet.

## Lizenz
[MIT](LICENSE)
