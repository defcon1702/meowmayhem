# Meow Mayhem – Deployment mit Coolify

## Deploy
1. Repository: `github.com/defcon1702/meowmayhem` (öffentlich; in Coolify als Public Repository einbinden).
2. In Coolify ein Application-Projekt aus diesem Repository erstellen und **Dockerfile** als Build Pack wählen. Base Directory `/`, Dockerfile `Dockerfile`, Port **3000**. Der Container baut das HTML und den Server automatisch, die Originalmusik ist im Repository enthalten.
3. Die gewünschte Domain (z. B. `https://meow.mycatisfat.de`) zuweisen und TLS aktivieren. Die Adresse für Canonical-Link und Linkvorschau wird beim Build festgelegt (`SITE_URL`, Standard `https://meow.mycatisfat.de`). Wenn der Proxy den ursprünglichen Host nicht erhält, `PUBLIC_ORIGIN` exakt auf die öffentliche HTTPS-Origin setzen (ohne abschließenden Slash). WebSocket-Upgrades auf `/ws` müssen durch den Proxy weitergereicht werden. Keine zusätzliche öffentliche Portfreigabe neben dem Proxy.
4. Healthcheck: `GET /healthz` muss HTTP 200 liefern. `GET /api/info` liefert Version, Protokollstand und die Anzahl Räume. Auf `/` ist das Spiel erreichbar. Erstelle einen Online-Raum, teile den sechsstelligen Code und teste mit einem zweiten Browser/Gerät.
5. Aktuell ein Container/eine Instanz betreiben. Räume und laufende Matches liegen im RAM; Neustarts beenden sie. Kein Datenbankvolume erforderlich. Lokale Bestenlisten bleiben im jeweiligen Browser gespeichert.

## Aufrufzahlen (Umami)
Der Server meldet jeden Aufruf der Startseite an eine Umami-Instanz, wenn beide Umgebungsvariablen gesetzt sind:

- `UMAMI_URL`, z. B. `https://umami.mycatisfat.de`
- `UMAMI_WEBSITE_ID`, die Kennung der in Umami angelegten Website

Ohne die Variablen wird nichts gemeldet. Übertragen werden Hostname, Pfad (`/` oder `/en/`), Titel, erste Sprache aus `Accept-Language`, Referrer und der User-Agent; **keine IP-Adresse**. Folge: Die Zahl der Aufrufe stimmt, Besucher- und Länderzahlen in Umami sind nicht aussagekräftig. Die Seite selbst lädt kein Umami-Skript.

## Tests lokal
```sh
npm ci
npm run test:all
npm start
```
Öffne `http://localhost:3000` in zwei Browserfenstern. Der Server begrenzt WebSocket-Verbindungen auf 12 pro IP und liest die Client-IP aus dem letzten `X-Forwarded-For`-Eintrag des Proxys. Optional `npm run compose` rendert die Originalmusik aus dem Quellcode neu. Für Offline-Spiel muss kein Server laufen: `node build.mjs` und `dist/index.html` öffnen.

## Architektur und nächste Schritte
- Browser: Canvas 2D, Eingaben, Rendering, Musik. Offline-Spiel weiter ohne Netzwerk. Online serverautoritativ mit lokaler Prediction der eigenen Bewegung und Interpolation der übrigen Katzen; Browser sendet Richtung und Aktionswünsche.
- Server: Node.js und ws, geteilte Regeln, 60 Simulationsschritte/s, eine Eingabe je Schritt aus einer kurzen Warteschlange, 30 Snapshots/s, private Räume. Weder Client-Koordinaten noch Client-Sieger werden akzeptiert. Größen- und einfache Ratenlimits vorhanden; noch kein öffentlicher Last-/Sicherheitstest.
- Vorerst kein öffentliches Matchmaking, keine Konten, nur Online-Versus, Reconnect innerhalb 30 Sekunden. Kein globaler Score, da ein verlässlicher globaler Score persistente Identität, serverseitig gespeicherte Matchresultate und Schutz vor Missbrauch benötigt.
- Nächste Ausbaustufe: Latenzmessung, Gast-IDs bzw. Accounts, PostgreSQL, serverseitige Match-Ergebnisse, globales Leaderboard. Ggf. Raumverwaltung/Orchestrierung bei höherer Last.

Prüfstatus: Regel-, Musik-, Raum-, Reconnect-, DOM- und echter WebSocket-Transporttest lokal erfolgreich (`npm run test:all`); Online-Match mit zwei Headless-Browsern unter der CSP geprüft. Das Docker-Image baut lokal und der Container meldet `healthy`. Der Betrieb hinter dem Coolify-Proxy (TLS, WebSocket-Upgrade, `X-Forwarded-For`) muss auf dem Zielhost geprüft werden.

## Playtest-Checkliste
- Frontend und Server gemeinsam deployen (Protokoll 3). Kein weiterer Dienst oder DB für diesen MVP notwendig.
- Zwei unterschiedliche Browser/Tabs öffnen, privaten Raum erstellen/joinen. Host wählt Arena/Zufall. Beide sehen dieselbe Welt und hören den zugehörigen Loop.
- Zweiten Client während der Runde offline schalten oder neu laden; innerhalb 30 Sekunden derselbe Slot. Nach Ablauf wird der Platz aufgegeben. Der Hostplatz ist ebenfalls reserviert. Neustarts und Deployments beenden laufende Sitzungen.
- Eindruck von Online-Prediction bei verschiedenen Latenzen, reale Gamepads und visuelle Darstellung sind vor öffentlichen Playtests noch zu prüfen.
- Lokale Rangliste bleibt browsergebunden. Keine globalen Accounts/Rangliste im MVP.
