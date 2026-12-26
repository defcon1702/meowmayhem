# Meow Mayhem – Änderungsprotokoll und Übergabe

Stand: 26.12.2026 · Repository: https://github.com/defcon1702/meowmayhem (öffentlich, Branch `main`, Commit `13c881f` plus dieses Dokument)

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
4. **Keine Lizenz im öffentlichen Repository.** Ohne `LICENSE` gilt „alle Rechte vorbehalten“. Entscheidung offen, auch mit Blick auf die generierten Grafiken in `assets/concepts/`.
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

## 6. Hinweise zum lokalen Git-Setup

- Der Remote `origin` zeigt auf `git@github.com:defcon1702/meowmayhem.git`. Push per SSH scheiterte mit `Permission denied (publickey)`; gepusht wurde einmalig per HTTPS mit dem `gh`-Login. `main` hat deshalb noch keinen Upstream: `git push -u origin main`, sobald der SSH-Schlüssel verfügbar ist.
- GitHub lehnte die private Commit-Adresse ab. Für dieses Repository ist lokal die GitHub-noreply-Adresse als `user.email` gesetzt.

## 7. Befehle

```sh
npm ci
npm run test:all   # Build + alle lauffähigen Tests
npm start          # http://localhost:3000
```
