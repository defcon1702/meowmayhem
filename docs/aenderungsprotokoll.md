# Meow Mayhem – Änderungsprotokoll und Übergabe

Stand: 26.12.2026 · Repository: https://github.com/defcon1702/meowmayhem (öffentlich). Abschnitte 1 bis 5 beschreiben den Stand v0.5.2 auf `main`; Abschnitt 6 die Integration von v0.6.0.

Ausgangspunkt war das Paket `Meow-Mayhem-v0.5.2-Coolify.zip`. Ziel: Repository auf GitHub, Bereitstellung unter `https://meow.mycatisfat.de` über Coolify, Footer mit Eigenwerbung und Rechtslinks.

## 1. Status in Kürze

| Punkt | Status |
|---|---|
| GitHub-Repository `defcon1702/meowmayhem` | erledigt, öffentlich |
| Footer (mycatisfat.de, orimora.com, Impressum, Datenschutz) | erledigt |
| Kritische Durchsicht mit Korrekturen | erledigt, siehe Abschnitt 2 und 3 |
| Deployment auf Coolify | **offen**, nicht begonnen |
| Docker-Build | **ungeprüft** (Docker lief lokal nicht) |

## 2. Änderungen gegenüber dem ZIP

### Struktur
- Projektinhalt aus dem Unterordner `Meow-Mayhem-v0.5.2-Coolify/` in den Projektstamm verschoben. Das ZIP liegt weiter lokal im Projektordner, ist aber über `.gitignore` (`*.zip`, `.DS_Store`) ausgeschlossen.
- Build-Ausgabe heißt jetzt `dist/index.html` statt `dist/Meow-Mayhem-v0.5.2.html` (`build.mjs`, `server/server.mjs`).

### Ladezeit
- Neu: `assets/game/` mit WebP-Fassungen der drei Laufzeitgrafiken, erzeugt mit `cwebp -q 92 -alpha_q 100 -m 6` aus den PNGs in `assets/concepts/`. Farbkanäle verlustbehaftet, Alphakanal verlustfrei (das Spiel schneidet Sprites über Alpha-Schwellwerte aus).
- `build.mjs` bettet die WebP-Dateien statt der PNGs ein. Build: 9949 KiB → 3812 KiB.
- `server/server.mjs`: Seite wird beim Start einmal mit Brotli und gzip komprimiert, mit ETag und `Cache-Control: no-cache` ausgeliefert (vorher `no-store`, unkomprimiert). Gemessen: 2,68 MB (Brotli), 2,80 MB (gzip), 304 bei Wiederaufruf.

### Sicherheit
- `ws` 8.20.0 → 8.23.4. Behebt GHSA-58qx-3vcg-4xpx, GHSA-96hv-2xvq-fx4p, GHSA-37g9-w4hg-h9qr. `npm audit --omit=dev`: 0 Funde.
- Content-Security-Policy auf der Seite: `default-src 'self' data: blob:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self' ws: wss:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`.
- Zusätzlich `X-Frame-Options: DENY`; `Referrer-Policy` von `same-origin` auf `strict-origin-when-cross-origin`.
- Limit von 12 gleichzeitigen WebSocket-Verbindungen pro IP (Antwort 429). Die IP stammt aus dem letzten Eintrag von `X-Forwarded-For`, sonst aus der Socket-Adresse.

### Footer
- `src/index.template.html`: `<footer class="credit">` unter der Legende mit „Vom Macher von mycatisfat.de & orimora.com · Impressum · Datenschutz“.
- Ziele: `https://mycatisfat.de`, `https://orimora.com`, `https://mycatisfat.de/impressum`, `https://mycatisfat.de/datenschutz`. Alle öffnen in neuem Tab mit `rel="noopener"`.

### Sonstiges
- `Dockerfile`: überflüssiges `COPY tools ./tools` entfernt, sonst unverändert.
- `package.json`: neues Script `test:all` (Build, Logik-, Musik-, Raum- und Transporttest).
- `README.md` und `COOLIFY.md` an den tatsächlichen Stand angepasst (Online-Modus, Abhängigkeit `ws`, neue Dateinamen, Prüfstatus).

## 3. Funde der Durchsicht

### Behoben
1. 10 MB große HTML-Datei, bei jedem Aufruf vollständig und unkomprimiert übertragen.
2. Drei bekannte Schwachstellen in `ws` (Schweregrad hoch).
3. Ein einzelner Client konnte alle 256 Verbindungsplätze belegen.
4. Keine CSP, kein Schutz gegen Einbettung in fremde Seiten.
5. Versionsnummer im Dateinamen an zwei Stellen fest verdrahtet.
6. README widersprach dem Code („keine Online-Multiplayer-Funktion“, „keine Abhängigkeiten“); COOLIFY.md meldete einen fehlgeschlagenen Listener-Test, der lokal läuft.

### Geprüft und in Ordnung
- Server ist autoritativ: Clients senden nur Richtung und Aktionswünsche; Slot, Koordinaten und Sieger aus Client-Nachrichten werden ignoriert.
- Raumcodes: 6 Zeichen aus 32er-Alphabet über `randomBytes`, ohne Modulo-Verzerrung.
- Eingabelimits vorhanden: 2048 Byte je Nachricht, 75 Nachrichten/s je Client, Sequenzprüfung, Raum-Timeout nach 20 Minuten.
- Origin-Prüfung beim WebSocket-Upgrade; `PUBLIC_ORIGIN` als Ausweichlösung, falls der Proxy den Host nicht durchreicht.
- Keine externen Requests der Seite: Schrift, Grafiken und Musik sind eingebettet.
- Container läuft als Benutzer `node`, mit Healthcheck auf `/healthz`.

## 4. Prüfstand

| Prüfung | Ergebnis |
|---|---|
| `npm run test:all` (Node 26) | grün, einschließlich echtem WebSocket-Match mit zwei Clients |
| Kompression, ETag, 304 per `curl` | funktioniert |
| Darstellung in Headless-Chrome mit CSP | Grafiken, Menü und Footer korrekt; keine CSP-Meldungen in der Ausgabe |
| Online-Modus im Browser unter CSP | **nicht geprüft** |
| Bildvergleich WebP gegen PNG | nur per Augenschein an einem Screenshot |
| Verbindungslimit pro IP | **kein Test** |
| Docker-Build | **nicht ausgeführt** |
| `tests/online-ui.cjs`, `tests/pixel-ui.cjs` | **laufen nicht**: `Cannot find module 'jsdom'` |

## 5. Offene Probleme

### Vor dem Livegang
1. **Deployment fehlt.** Schritte in Coolify: Application aus Public Repository, Branch `main`, Build Pack Dockerfile, Port 3000, Domain `https://meow.mycatisfat.de`. Der Proxy muss WebSocket-Upgrades auf `/ws` durchreichen. Danach `/healthz` prüfen und einen Online-Raum mit zwei Geräten testen.
2. **Docker-Build ungeprüft.** Das Image verwendet `node:22-alpine`; lokal lief alles nur unter Node 26.
3. **DNS:** `meow.mycatisfat.de` löst auf 91.98.166.153 auf (wie `mycatisfat.de`). Ein HTTPS-Aufruf lieferte zum Prüfzeitpunkt keine Antwort, weil noch keine Anwendung zugewiesen ist.
4. **Lizenz:** erledigt, MIT (`LICENSE`, Copyright Sebastian Berger). Sie gilt für das gesamte Repository einschließlich der Grafiken, der Musik und der Schrift.
5. **Datenschutz:** Die Erklärung von mycatisfat.de sollte die Subdomain abdecken. Der Gameserver verarbeitet IP-Adressen (Verbindungslimit, nur im Arbeitsspeicher), die Rangliste liegt im `localStorage`.

### Technische Schulden
6. **Verbindungslimit hängt am Proxy.** Ist der Container direkt erreichbar, lässt sich `X-Forwarded-For` fälschen und das Limit umgehen. Hängt der Proxy keine Client-IP an, teilen sich alle Nutzer ein Limit.
7. **CSP mit `'unsafe-inline'`**, weil Skript und Stil in der HTML-Datei eingebettet sind. Strenger ginge es nur mit Hashes oder ausgelagerten Dateien.
8. **Zwei Testdateien sind tot:** `tests/online-ui.cjs` und `tests/pixel-ui.cjs` brauchen `jsdom`, das nicht in `package.json` steht, und sind in kein Script eingebunden.
9. **Keine CI.** Tests laufen nur von Hand.
10. **Versionsnummer weiter an mehreren Stellen:** `package.json`, Seitentitelzeile in `src/index.template.html` („v0.5.2“), README.
11. **Healthcheck im Dockerfile** fragt fest Port 3000 ab; ein abweichendes `PORT` bricht ihn.
12. **Musik als WAV** (1,1 MB, eingebettet). MP3 würde sparen, erzeugt aber eine hörbare Lücke an der Schleifennaht; nicht umgestellt.
13. **Repository-Größe:** `assets/concepts/` enthält 15 MB PNG, davon werden sieben Dateien nirgends verwendet und drei nur noch als Quelle der WebP-Fassungen.
14. **Snapshots:** Der Server sendet 30-mal pro Sekunde den vollständigen Zustand samt Spielfeld als JSON an jeden Client. Bandbreite und Last sind nicht gemessen.
15. **Designbrief veraltet:** nennt die Katzen Miso, Mochi, Nori, Yuzu; im Spiel heißen sie Cleo, Leo, Suri, Kiana.

### Bekannte Grenzen des Spiels (unverändert)
16. Online nur private Versus-Räume; kein Reconnect, keine Client-Prediction, kein Matchmaking, keine Konten.
17. Räume liegen im Arbeitsspeicher: Jeder Neustart oder Deploy beendet laufende Matches. Nur eine Instanz betreibbar.
18. Feste Obergrenzen: 64 Räume, 256 Verbindungen.
19. Kein Last- oder Sicherheitstest unter realen Bedingungen.

## 6. Integration von v0.6.0 (26.12.2026)

v0.6.0 entstand parallel zu den Abschnitten 2 bis 5 aus demselben ZIP `Meow-Mayhem-v0.5.2-Coolify.zip` und enthielt deshalb keine der dort beschriebenen Korrekturen. Zusammengeführt auf dem Branch `integrate-0.6.0`.

### Zusammenführung
- Aus v0.6.0 übernommen: fünf Arenen (`src/worlds.js`, `src/world-art.js`), Musik je Arena, Reconnect mit 30 Sekunden Reservierung, Client-Prediction der eigenen Bewegung, `PLAYTEST.md`, `tools/compose_worlds.mjs`.
- Aus `main` behalten: `ws` 8.23.4 (v0.6.0 brachte wieder 8.20.0 mit), CSP und Sicherheits-Header, Verbindungslimit pro IP, Kompression mit ETag, Footer, `dist/index.html`, `Dockerfile` ohne `COPY tools`.
- `server/server.mjs`: Stand von `main`, dazu aus v0.6.0 der Heartbeat alle 10 statt 30 Sekunden.
- `build.mjs`: WebP-Einbettung von `main` plus Weltmusik und Weltbilder. Die zwei neuen Weltbilder liegen als WebP in `assets/game/`.
- `assets/audio/arena.wav` ist durch `arena.mp3` ("Moonlit Paws") ersetzt, wie in v0.6.0. Punkt 12 aus Abschnitt 5 ist damit anders entschieden; ob die Schleifennaht hörbar ist, gehört in den Playtest.
- Build: 7,4 MiB mit allen fünf Musikstücken (v0.6.0-Paket: 17,9 MiB). Übertragen 5,8 MB mit Brotli; die Musik ist bereits komprimiert und schrumpft kaum.

### Korrekturen an neuem Code
1. **Raum-Erschöpfung über die Reconnect-Reservierung.** 64-mal „Raum erstellen, Verbindung trennen“ belegte alle Räume für 30 Sekunden, ohne dass eine Verbindung offen blieb; Verbindungs- und IP-Limit griffen nicht. Jetzt verdrängt ein neuer Raum den ältesten Raum ohne verbundenes Mitglied (`evictOrphan` in `server/rooms.mjs`). Reconnect bleibt im Normalbetrieb unverändert.
2. **Partikel in den Snapshots.** Der Server simulierte die rein kosmetischen Partikel und schickte sie 30-mal pro Sekunde mit; sie machten 64 % der Datenmenge aus. `puff` ist jetzt wie `sound`, `rumble` und `toast` eine Funktion der Umgebung: im Browser erzeugt sie Partikel, im Server ein Ereignis. Gemessen in einem 60-Sekunden-Match mit vier Katzen: Median 1,9 statt 3,4 kB, p95 2,6 statt 14,2 kB, im Mittel 477 statt 1258 kbit/s je Client.
3. **Protokoll 3**, weil sich das Snapshot-Format geändert hat. Frontend und Server gemeinsam deployen.
4. **Tote Tests.** `jsdom` 31.3.0 ist Entwicklungsabhängigkeit; `online-ui`, `pixel-ui` und `world-ui` laufen in `npm run test:all`. Punkt 8 aus Abschnitt 5 ist erledigt.
5. **CI.** `.github/workflows/ci.yml`: `npm audit`, `npm run test:all` und Docker-Build mit Healthcheck bei jedem Push auf `main` und jedem Pull Request. Punkte 2 und 9 aus Abschnitt 5 sind erledigt.

### Prüfstand nach der Integration
| Prüfung | Ergebnis |
|---|---|
| `npm run test:all` (Node 26) | grün, einschließlich DOM-Tests und echtem WebSocket-Match mit Reconnect |
| Neue Tests | Verdrängung verwaister Räume; Snapshots ohne Partikel, dafür `puff`-Ereignisse |
| Online-Match in zwei Headless-Browsern (Brave) unter der CSP | Raum, Arena-Synchronisation, Bewegung, Bombe, Partikel aus Ereignissen, Reconnect nach Neuladen: funktioniert; keine CSP-Meldungen. Einziger Konsolenfehler: 404 für `/favicon.ico` |
| `npm audit` | 0 Funde |
| Docker-Build (`node:22-alpine`) | Image baut, Container meldet `healthy`, `/healthz` und `/` antworten, Prozess läuft als `node`; zusätzlich in der CI |
| Musik hörbar, Schleifennaht, echte Controller, reale Latenz | **nicht geprüft** |

### Weiter offen
- Das Spielfeld geht in jedem Snapshot mit (rund 14 % der Datenmenge), und jeder Snapshot wird je Empfänger neu serialisiert.
- Ein Gast, der in der Lobby die Verbindung verliert, blockiert den Start bis zu 30 Sekunden. So in v0.6.0 gewollt; der Gastgeber kann niemanden entfernen.
- Ein Angreifer mit offenen Verbindungen kann weiterhin 12 Räume je IP halten.
- Künftige Arbeit beider Agenten direkt am Repository auf Branches, nicht mehr über ZIP-Pakete.

## 7. Versionsnummer und Ordnung (26.12.2026)

- Version 0.6.1. Sie steht nur noch in `package.json`; `build.mjs` ersetzt `__VERSION__` in der Seite und im generierten Server-Modul, `/healthz` meldet sie. Punkt 10 aus Abschnitt 5 ist erledigt. Der zusammengeführte Stand heißt bewusst nicht 0.6.0, weil er sich vom verteilten 0.6.0-Paket unterscheidet (Protokoll 3).
- Änderungshistorie aus dem README nach `CHANGELOG.md` verschoben, vollständig.
- `COOLIFY.md`, `PLAYTEST.md` und `Designbrief.md` liegen jetzt in `docs/`.
- `.dockerignore` schließt `docs`, `tests`, `.github` und den lokalen Paketordner aus.
- Unverändert: die fünf unbenutzten Konzeptgrafiken in `assets/concepts/` (Punkt 13) und der Inhalt des Designbriefs (Punkt 15).

## 8. Netcode (26.12.2026, v0.6.2)

- **Eingabe-Warteschlange** in `server/rooms.mjs`: eine Eingabe je Simulationsschritt, höchstens drei wartend (`MAX_QUEUE`), bestätigt wird die zuletzt verarbeitete Eingabe. Damit rechnen Client und Server dieselben Schritte.
- **Interpolation** in `src/online.js`: andere Katzen und der Hund 70 ms verzögert zwischen zwei Snapshots, getaktet über die Simulationszeit des Servers.
- **Weiche Korrektur** der eigenen Katze über rund 80 ms.
- Messung (gleiche Eingabefolge, 43 Sekunden, Eingaben zufällig verzögert): bis 17 ms Jitter 1 statt 483 Korrekturen, bis 33 ms 2 statt 570, bis 67 ms 258 statt 639. Ab etwa 50 ms Jitter läuft die Warteschlange über; eine längere Warteschlange würde das glätten, kostet aber Eingabeverzögerung.
- Geprüft durch Tests (`tests/server.mjs`, `tests/online-ui.cjs`) und ein Match in zwei Headless-Browsern. **Nicht geprüft:** Spielgefühl mit echter Internetverbindung.
- Weiter offen: Bomben und Treffer werden nicht vorhergesagt; ein gelegtes Wollknäuel erscheint erst mit der Antwort des Servers.

## 9. Seite, Sicherheit und Siegerkarte (26.12.2026, v0.7.0)

### Durchsicht der HTML-Seite
| Bereich | Fund | Stand |
|---|---|---|
| Sicherheit | CSP mit `'unsafe-inline'` für Skripte (Punkt 7 aus Abschnitt 5) | behoben: Hashes der zwei Skripte, beim Serverstart berechnet |
| Sicherheit | Kein HSTS, keine `Permissions-Policy`, kein COOP, kein `form-action` | ergänzt; HSTS nur, wenn der Proxy `X-Forwarded-Proto: https` meldet |
| Sicherheit | `style-src 'unsafe-inline'` | bleibt: Stile stehen in der Seite und in `style`-Attributen |
| Sicherheit | `connect-src` erlaubt `ws:` und `wss:` zu jedem Host | bleibt; mit Skript-Hashes nachrangig |
| Sicherheit | HTTP leitet mit 302 statt 301 auf HTTPS um | offen, Einstellung in Coolify |
| Teilen | Keine Open-Graph-Angaben, kein Vorschaubild | ergänzt, `/og.jpg` 1200 × 630 |
| Suche | Keine Beschreibung, kein Canonical, keine strukturierten Daten, `robots.txt` fehlte | ergänzt |
| Suche | Die Seite ist eine einzige Datei von 7,4 MiB; Inhalt entsteht per JavaScript | bleibt, liegt am Konzept |
| Symbol | Kein Favicon (404 bei jedem Aufruf) | ergänzt |
| Barrierefreiheit | Meldungen nicht als Live-Region, Canvas ohne Rolle, kein Hinweis ohne JavaScript, Screen Shake ohne Rücksicht auf reduzierte Bewegung | behoben |
| Barrierefreiheit | Das Feld über dem Spiel ist kein Dialog mit Fokusführung; Überschriftenstruktur entsteht erst per JavaScript; das Spiel selbst ist ohne Sehen nicht spielbar | offen |
| Barrierefreiheit | Kontraste und Schriftgrößen (teils 10 Pixel) | **nicht gemessen** |

### Siegerkarte
Umgesetzt nach `docs/spec-teilen.md` in `src/share.js`. Geprüft durch `tests/share-ui.cjs`, den Test der gebauten Seite und einen Lauf im Headless-Browser, der eine Runde gewinnt und die Karte in drei Formaten erzeugt. Dabei fiel ein Fehler auf, der behoben ist: Unlesbarer Speicherinhalt wurde nicht als leer behandelt. **Nicht geprüft:** der System-Teilen-Dialog auf einem echten Mobilgerät und die Linkvorschau bei den Netzwerken selbst.

### Aufrufzahlen
Umami ist serverseitig angebunden (`countView` in `server/server.mjs`), nicht als Skript in der Seite: So bleiben die CSP und die Regel „keine externen Anfragen“ unberührt. Gezählt werden GET-Aufrufe der Startseite, auch wiederholte (304). Bots filtert Umami über den weitergereichten User-Agent. Die Datenschutzerklärung sollte die Zählung nennen.

## 10. Mehrsprachigkeit (26.12.2026, v0.8.0)

- **Ein Wörterbuch:** `src/i18n.js` hält alle sichtbaren Texte auf Deutsch und Englisch. `t(schlüssel, werte)` holt einen Text, `say(meldung)` übersetzt eine Meldung aus Regelwerk oder Server.
- **Regeln und Server ohne Sätze:** `src/rules.js` ruft `toast` und `finish` mit Meldungen wie `{k:'win.cat',name:'Cleo'}` auf. Der Server reicht sie unverändert durch; Fehler der Raumverwaltung sind Codes (`room_full`). So sieht in einem Raum jeder seine Sprache. Das ändert das Format, deshalb Protokoll 4. Der Browser vergleicht die Nummer im `hello` und bittet bei Abweichung ums Neuladen; vorher wurde sie nicht geprüft.
- **Sprachwahl:** `?lang=`, dann die gespeicherte Wahl, dann die Seite (`/en/`), dann die Browsersprache. Alles außer Deutsch bekommt Englisch. Umschalten nur im Hauptmenü, weil dort alles neu gezeichnet werden kann; mitten in einer Runde oder im Online-Raum gibt es den Knopf nicht.
- **Zwei Seiten statt einer:** Suchmaschinen und Linkvorschauen lesen kein JavaScript. Der Build erzeugt deshalb `dist/index.html` und `dist/en/index.html` mit eigenem Titel, eigener Beschreibung, eigenem Vorschaubild und `hreflang`. Der Spielcode ist in beiden gleich; der Server hält je Seite eigene Kompression, ETag und Skript-Hashes.
- **Bewusst nicht übersetzt:** Katzennamen, „Ready, set, meow!“, Impressum und Datenschutz (die Links führen auf deutsche Seiten), die Dokumentation im Repository.
- **Nicht geprüft:** Die englischen Texte hat kein Muttersprachler gelesen.

## 11. Einstellungen (0.9.0)

- **Aufbau:** `src/settings.js` hält Daten, Speicherung (`meow-mayhem.settings.v1`) und Tastenlogik ohne Darstellung, `src/settings-panel.js` den Bildschirm. Wer auf Änderungen reagieren muss (Musik, Effekte, Kopfleiste), meldet sich mit `onSettings()` an.
- **Lautstärke:** Stufe 7 von 10 entspricht der bisherigen Mischung, die Kurve ist quadratisch.
- **Gamepads:** Jeder Spieler behält seinen Platz, bis das Menü geöffnet wird. Ein getrenntes Gamepad gibt seinen Platz nur an ein bisher freies weiter. Fehlt ein fest gewähltes Gamepad, gilt solange die Tastatur.
- **Nicht geprüft:** echte Gamepads, iPhone (Lautstärke), Firefox und Safari.

## 12. Menü (0.10.0)

- **Aufbau:** `src/menu.js` enthält alle Bildschirme außer Einstellungen, Rangliste, Online-Räumen und Siegerkarte und bedient auch diese per Tastatur und Gamepad. `currentScreen()` nennt den sichtbaren Bildschirm. `matchMenu` ist getrennt von `state`, weil eine laufende Online-Partie `state` mit jedem Schnappschuss neu setzt.
- **Fokus:** `syncScreen()` läuft einmal je Bild, merkt sich den Fokus je Bildschirm und sperrt den Hintergrund (`inert`). Neue Bildschirme brauchen dafür nichts zu tun, außer ihren Hauptknopf mit `.play` auszuzeichnen.
- **Startbild tauschen:** `assets/game/splash.webp` ersetzen, Querformat, mindestens 1920 × 1080, ohne Schriftzug.
- **Nicht geprüft:** echte Gamepads, Firefox, Safari, Screenreader.

## 13. Hinweise zum lokalen Git-Setup

- Der Remote `origin` zeigt auf `git@github.com:defcon1702/meowmayhem.git`. Push per SSH scheiterte mit `Permission denied (publickey)`; gepusht wurde einmalig per HTTPS mit dem `gh`-Login. `main` hat deshalb noch keinen Upstream: `git push -u origin main`, sobald der SSH-Schlüssel verfügbar ist.
- GitHub lehnte die private Commit-Adresse ab. Für dieses Repository ist lokal die GitHub-noreply-Adresse als `user.email` gesetzt.

## 14. Befehle

```sh
npm ci
npm run test:all   # Build + alle lauffähigen Tests
npm start          # http://localhost:3000
```
