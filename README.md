# Meow Mayhem v0.6.0 · Koi & Sakura

Kleines 16-Bit-Arcade-Arenaspiel für den Browser: bis zu vier Katzen, Wollknäuel statt Bomben. Fünf Arenen, Solo, lokaler Koop/Versus und private Online-Räume.

**Spielen:** https://meow.mycatisfat.de

```sh
npm ci
npm run test:all   # Build + Logik-, Musik-, Raum-, UI- und WebSocket-Tests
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

## Integration von v0.6.0 ins Repository
- v0.6.0 wurde parallel zur Deployment-Vorbereitung entwickelt und ist hier mit ihr zusammengeführt: `ws` 8.23.4, Content-Security-Policy, Verbindungslimit pro IP, komprimierte Auslieferung, Footer und `dist/index.html` bleiben erhalten.
- Alle Laufzeitgrafiken einschließlich der zwei neuen Weltbilder als WebP; Build 7,4 MiB mit allen fünf Musikstücken (das ursprüngliche v0.6.0-Paket: 17,9 MiB).
- Räume, in denen niemand mehr verbunden ist, halten nur eine Reconnect-Reservierung und werden verdrängt, sobald alle Raumplätze belegt sind. Vorher ließen sich alle Räume ohne offene Verbindung blockieren.
- Partikel sind reine Darstellung und werden im Browser aus `puff`-Ereignissen erzeugt statt in jedem Snapshot übertragen. Gemessen in einem Vier-Katzen-Match: 477 statt 1258 kbit/s je Client.
- `jsdom` als Entwicklungsabhängigkeit; die DOM-Tests laufen in `npm run test:all` mit.

## Änderungen in v0.6.0 (MVP für Playtests)
- Fünf spielbare Arenen: Koi & Sakura, Wohnzimmer, Tierarzt, Midnight Matsuri und Mochi Workshop. Jeweils eigener Pixel-Look, Hindernis-Sprites und eigenständiger Stereo-Soundtrack. Einheitliche Kollisions- und Power-up-Regeln für vergleichbare Spielbalance.
- Arena-Vorschau im Hauptmenü, Auswahl mit Maus/Tastatur oder Gamepad-D-Pad auf/ab; Zufall wechselt ohne unmittelbare Wiederholung. Online bestimmt der Host die Arena, der Server lost bei Zufall einmal pro Runde. Freie Räume im Spiel nutzen dieselbe Spielwelt.
- Online-Reconnect: 30 Sekunden Reservierung per zufälligem Sitzungstoken; automatische Wiederverbindung und Wiederaufnahme desselben Spielerplatzes, auch beim Neuladen im selben Tab. Die Runde läuft weiter, der Spieler bleibt angreifbar; nach Ablauf zählt der Platz als aufgegeben. Räume und Sitzungen sind im RAM und überleben keinen Serverneustart.
- Client-Prediction nur für die eigene Bewegung: feste 60-Hz-Eingaben, Server bestätigt Sequenzen in Snapshots, ausstehende Bewegung wird bei Korrekturen erneut berechnet. Bomben, Schaden, Drops und Rundenausgang bleiben serverautoritativ. Online-Remote-Katzen werden weiterhin per Snapshot angezeigt. Keine Garantie latenzfreier Darstellung bei schlechter Verbindung.
- Multiplayer-Protokoll 3: Frontend und Server zusammen deployen. Keine öffentliche globale Bestenliste, Konten, Matchmaking oder zusätzlichen weltabhängigen Gefahrenregeln im MVP.
- Prüfstatus: `npm run test:all` grün (Regeln, CPU, Musik, Räume, Reconnect, Prediction, DOM-Tests, echter WebSocket-Transport). Online-Match mit zwei Headless-Browsern unter der CSP geprüft. Vor öffentlichen Playtests auf dem Zielserver mit echten Controllern und realer Latenz testen.

## Änderungen in v0.5.3
- Neuer Originalsoundtrack "Moonlit Paws": 132 BPM, 24 Takte, ca. 44 Sekunden, Stereo. MIDI-/FM-artige Instrumente, E-Piano, warme Basslinie, weichere Drums und drei musikalische Abschnitte. Komprimierte MP3 eingebettet; deterministische Synthese mit WAV-Fallback.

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
Canvas 2D, Gamepad API, JavaScript ohne Framework, bewusst ohne Phaser und TypeScript. Einzige Laufzeitabhängigkeit ist `ws` für den Gameserver; `jsdom` wird nur für die DOM-Tests gebraucht.

- `src/rules.js`: gemeinsame Spiel-, Kollisions- und CPU-Regeln, geteilt zwischen Browser und Server (`server/engine.generated.mjs` wird daraus gebaut).
- `src/game.js`: lokale Eingabe, Menü, HUD, Rendering.
- `src/worlds.js` und `src/world-art.js`: Arenadefinitionen und Pixelgrafik.
- `src/online.js`: Netzwerkadapter, Reconnect und Prediction.
- `src/music.js`: weltabhängige Musik.
- `server/`: HTTP- und WebSocket-Server, Raumverwaltung.
- `assets/game/`: WebP-Fassungen der fünf Laufzeitgrafiken (`cwebp -q 92 -alpha_q 100` aus `assets/concepts/`); nur diese landen im Build.
- `src/index.template.html`: Layout und eingebettete Asset-Platzhalter.
- `assets/concepts/`: ursprüngliche generierte Art-Direction- und Atlas-Grafiken (PNG-Originale) einschließlich v0.2-Katzen.
- `assets/fonts/`: eigene Pixel-Schrift.
- `tools/make_font.py`: erzeugt die eigene Schrift aus 5x7-Pixel-Glyphen.
- `node build.mjs`: erstellt die autarke HTML-Datei.
- `node tests/logic.cjs`: Logikregressionen in Node (ohne Browser).

## Status / Einschränkungen
Fünf Arenen und private Online-Versus-Räume. CPU noch nicht abschließend balanciert, lokale Bestenliste, keine globalen Accounts/Rangliste. Fremde Katzen werden online ohne Interpolation aus 30 Snapshots pro Sekunde dargestellt. Echte Gamepad-Hardware und das Verhalten bei realer Latenz wurden nicht praktisch verifiziert; Logik und simulierte Controller-Eingaben samt Vibration wurden separat getestet.

## Lizenz
[MIT](LICENSE)
