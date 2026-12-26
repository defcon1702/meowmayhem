# Spezifikation: Siegerkarte zum Teilen

Status: Stufe 1 umgesetzt in v0.7.0 (`src/share.js`) · Stand 26.12.2026 · Auftraggeber: Sebastian · Grafiken und Texte: Sol · Code: Claude

Arbeitsregeln stehen in [`AGENTS.md`](../AGENTS.md). Diese Spezifikation beschreibt, was gebaut ist und woran es gemessen wird. Abweichungen vom ersten Entwurf stehen in Abschnitt 11.

## 1. Ziel

Nach einer besonderen Runde bekommt die Spielerin oder der Spieler ein fertiges Bild der Siegerkatze angeboten und kann es mit einem Klick speichern oder teilen. Das Bild trägt die Adresse des Spiels und soll neue Leute hinbringen.

Das Angebot darf nie zwischen Runde und Revanche stehen. Wer weiterspielen will, merkt davon nichts.

## 2. Nicht-Ziele

- Kein Popup und kein Dialog, der weggeklickt werden muss.
- Keine Bilderzeugung auf einem Server und keine KI-Generierung zur Laufzeit. Das Bild entsteht im Browser auf einem Canvas.
- Keine SDKs, Skripte, Zählpixel oder eingebetteten Buttons von Instagram, Facebook, TikTok oder LinkedIn. Keine Anfrage an fremde Server, bevor jemand bewusst auf einen Teilen-Link klickt.
- Keine Namen, Konten oder Statistiken auf einem Server. Alles bleibt im Browser.
- Kein direktes Posten bei Instagram oder TikTok aus dem Browser. Beide bieten dafür keinen Weg; siehe Abschnitt 6.

## 3. Wo es erscheint

Im Ergebnisbildschirm, sowohl offline (`renderResult` in `src/game.js`) als auch online (`result` in `src/online.js`).

- **Immer:** ein kleiner Button „Teilen“ neben „Rangliste“ und „Zum Menü“, aber nur, wenn ein Mensch an diesem Gerät gewonnen hat (Abschnitt 4.1). Ein Klick öffnet die Siegerkarte.
- **Hervorgehoben:** Trifft ein Anlass aus Abschnitt 4.2 zu und lässt der Deckel aus Abschnitt 4.3 es zu, steht statt des kleinen Buttons eine goldene Zeile unter „Revanche“: „★ Makellos! Siegerkarte ansehen“.

In beiden Fällen öffnet ein Klick die Siegerkarte als eigene Ansicht im selben Feld, mit „← Zurück“ zum Ergebnis. So bleibt der Ergebnisbildschirm so kurz wie vorher.

„Revanche“ bleibt in beiden Fällen der erste und größte Button und behält den Fokus. Controller: A startet weiterhin die Revanche, Y öffnet die Karte, X die Rangliste; in der Karte schließen A, B oder Start. Tastatur: Escape schließt.

## 4. Ablauf und Regeln

### 4.1 Wer als Gewinner zählt

| Modus | Gewinner an diesem Gerät |
|---|---|
| Solo | P1 gewinnt |
| Koop | Team Rosa (die beiden Menschen) gewinnt |
| Versus lokal | P1 oder P2 gewinnt; die Karte zeigt die Siegerkatze |
| Online | Die eigene Katze (`meowOnline.slot`) gewinnt |

Gewinnt eine CPU oder endet die Runde unentschieden, gibt es weder Button noch Karte.

### 4.2 Anlässe für die hervorgehobene Karte

Jeder Anlass hat eine Kennung und eine Zeile Text für das Bild. Treffen mehrere zu, gewinnt der oberste.

| Kennung | Text im Bild | Bedingung |
|---|---|---|
| `first-win` | Erster Sieg! | Im Speicher (4.4) ist noch kein Sieg vermerkt |
| `streak` | Siegesserie! | Der Siegzähler in Folge erreicht 3, 5 oder 10 |
| `flawless` | Makellos! | Alle eigenen Siegerkatzen beenden die Runde mit 3 Herzen |
| `last-heart` | Auf der letzten Pfote! | Die beste eigene Siegerkatze hat noch 1 Herz |
| `wild` | Wild gewonnen! | Schwierigkeit `hard` und mindestens eine CPU in der Runde |
| `full-house` | Volle Bude! | Online, vier Menschen im Raum |
| `new-arena` | Arena erobert! | Die Arena steht noch nicht in der Liste der gewonnenen Arenen |

Ohne Anlass ist der Text der Runde die Überschrift („Cleo gewinnt!“).

Die Bedingungen müssen sich offline und online aus dem ableiten lassen, was der Browser am Rundenende ohnehin kennt (Spielerliste mit Herzen, Modus, Schwierigkeit, Arena, Raum). `src/rules.js` und das Snapshot-Format werden dafür nicht geändert.

### 4.3 Deckel

Die hervorgehobene Zeile erscheint nur, wenn alle Punkte gelten:

1. Sie wurde in dieser Sitzung (seit dem Laden der Seite) noch nicht gezeigt.
2. „Nicht mehr anbieten“ wurde nie gewählt.
3. Seit der letzten hervorgehobenen Zeile sind mindestens 24 Stunden vergangen. Ausnahme: `first-win`.

Der kleine Button „Teilen“ ist von dem Deckel nicht betroffen. „Nicht mehr anbieten“ steht als unauffälliger Link in der Karte, wenn sie hervorgehoben angeboten wurde, und schaltet nur das Hervorheben ab.

### 4.4 Speicher

Ein Eintrag im `localStorage`, Schlüssel `meow-mayhem.share.v1`, als JSON:

```json
{ "wins": 0, "streak": 0, "arenas": [], "lastShown": 0, "optOut": false }
```

- Gelesen und geschrieben nach dem Muster der Rangliste in `src/game.js` (`normalizeRanking`): fremde oder kaputte Werte werden verworfen, ein gesperrter Speicher führt nicht zu Fehlern. Ohne Speicher gilt der Deckel nur für die Sitzung.
- `streak` zählt Siege an diesem Gerät in Folge und fällt bei Niederlage oder Remis auf 0. Abgebrochene Runden zählen nicht.
- Der Speicher wird genau einmal je beendeter Runde fortgeschrieben, an derselben Stelle, an der die Rangliste zählt.

## 5. Das Bild

### 5.1 Formate

| Name | Größe | Gedacht für |
|---|---|---|
| Hochformat | 1080 × 1350 | Instagram-Feed, Facebook, allgemein |
| Story | 1080 × 1920 | Instagram-Story, TikTok |
| Quer | 1200 × 630 | LinkedIn, Facebook-Linkvorschau |

Die Karte zeigt eine Vorschau im Hochformat. Darunter wählt man das Format; Standard ist Hochformat.

### 5.2 Inhalt

- Hintergrund: die Arena genau so, wie die Runde sie hinterlassen hat (der gezeichnete Spielfeldhintergrund), abgedunkelt.
- Rahmen der Arena aus `assets/share/frames/`, als Neun-Felder-Rahmen gekachelt, nie gestreckt.
- Siegerkatze groß, aus den vorhandenen Sprites. Im Koop beide Katzen des Teams.
- Schriftzug aus `assets/share/logo-meow-mayhem.png`, die Textzeile des Anlasses und darunter der Text der Runde.
- Eine Zeile Fakten: Arena, Modus, verbleibende Herzen.
- Fußzeile `#MeowMayhem · meow.mycatisfat.de`. Keine weitere Adresse.

Nicht ins Bild: Raumcode, Sitzungsdaten, Uhrzeit, Namen von Menschen.

### 5.3 Darstellung

- Pixelgrafik bleibt Pixelgrafik: nur ganzzahlige Vergrößerung, `imageSmoothingEnabled=false`, Schrift aus der eingebetteten Meow-Pixel-Schrift.
- Gezeichnet wird auf ein eigenes, nicht sichtbares Canvas in Zielgröße, erst wenn die Karte geöffnet wird. Der Spiel-Canvas und die Bildrate des Spiels bleiben unberührt.
- Ausgabe als PNG über `canvas.toBlob`. Dateiname `meow-mayhem-<arena>-<katze>.png`.

### 5.4 Grafiken

Rahmen je Arena (96 × 96, Segmente zu 32) und Schriftzug (176 × 72) von Sol liegen in `assets/share/`, zusammen 8,4 kB. Sie bleiben PNG, weil sie winzig und verlustfrei sind, und werden vom Build eingebettet. Die Katzen kommen aus dem vorhandenen Charakterbogen, für die Karte in 96 statt 26 Pixeln Höhe ausgeschnitten.

## 6. Wege zum Teilen

In dieser Reihenfolge in der Karte:

1. **Teilen** (nur wenn verfügbar): Web Share API mit Datei. Vorher mit `navigator.canShare({files:[…]})` prüfen; fehlt die Unterstützung, wird der Button nicht gezeigt. Auf Mobilgeräten öffnet das den Teilen-Dialog des Systems und erreicht damit auch Instagram und TikTok.
2. **Bild speichern:** Download des PNG. Das ist der Hauptweg am Desktop.
3. **Link kopieren:** kopiert `https://meow.mycatisfat.de` in die Zwischenablage, mit sichtbarer Bestätigung und Ausweichtext, falls die Zwischenablage gesperrt ist (Muster: „Code kopieren“ in `src/online.js`).
Buttons für Facebook und LinkedIn gibt es nicht; siehe Abschnitt 9.

Für Instagram und TikTok steht in der Karte ein Satz: „Für Instagram und TikTok: Bild speichern und in der App hochladen.“

## 7. Technische Grenzen

- Eine HTML-Datei, keine externen Anfragen beim Laden und beim Öffnen der Karte.
- Die Content-Security-Policy bleibt unverändert. `blob:` und `data:` sind bereits erlaubt; Links zu Netzwerken sind Navigation und brauchen keine Freigabe.
- Offline (Datei direkt geöffnet) funktionieren Speichern und Vorschau. Was dort nicht geht (Zwischenablage, Web Share), wird ausgeblendet statt mit Fehler zu enden.
- Online: Die Karte darf den Gastgeber nicht daran hindern, die Revanche zu starten, und muss verschwinden, sobald die nächste Runde beginnt (`start`-Nachricht). Bei „Verbindung unterbrochen“ wird sie geschlossen.
- Neuer Code in einer eigenen Datei `src/share.js`, eingebunden in `build.mjs`. `src/game.js` und `src/online.js` rufen nur eine Funktion auf (Vorschlag: `meowShare.offer(result)`), die Regeln und Darstellung liegen in `share.js`.
- Barrierefreiheit: alle Buttons mit Text, per Tastatur erreichbar, Vorschaubild mit `alt`-Text, der Anlass und Sieger nennt.
- Texte auf Deutsch, in der Tonlage der vorhandenen Oberfläche.

## 8. Abnahme

Die Umsetzung ist fertig, wenn:

1. `npm run test:all` grün ist und neue Tests Folgendes abdecken:
   - jeden Anlass aus 4.2 einzeln und die Rangfolge bei mehreren,
   - jeden Punkt des Deckels aus 4.3, auch über ein simuliertes Neuladen,
   - kaputten und gesperrten Speicher,
   - kein Button und keine Karte bei CPU-Sieg, Remis und abgebrochener Runde,
   - online: Karte nur beim eigenen Sieg, Verschwinden bei `start`.
2. Das Bild in allen drei Formaten erzeugt wird, mit der richtigen Arena und Katze (Test über die Zeichenaufrufe wie in `tests/world-ui.cjs`).
3. Revanche per Maus, Tastatur und Controller genauso schnell erreichbar ist wie vorher.
4. Der Build höchstens 300 kB wächst und die Seite beim Laden keine zusätzliche Anfrage stellt.
5. Die CSP-Zeile in `server/server.mjs` unverändert ist.
6. `CHANGELOG.md` und die Version in `package.json` fortgeschrieben sind.
7. Im Pull Request steht, was geprüft wurde und was nicht (insbesondere: Web Share auf einem echten Mobilgerät).

## 9. Ausbaustufen

1. **Stufe 1, umgesetzt:** Karte, Bild in drei Formaten, Speichern, Link kopieren, Web Share, Anlässe und Deckel.
2. **Stufe 2, offen:** Buttons für Facebook und LinkedIn. Die Voraussetzung auf unserer Seite ist seit v0.7.0 da (Open-Graph-Angaben und `/og.jpg`). Offen ist der Weg auf der Seite der Netzwerke: Facebooks dokumentierter Teilen-Dialog verlangt eine registrierte App-Kennung, der ältere Link ohne Kennung ist nicht mehr dokumentiert; für LinkedIns Teilen-Adresse ließ sich keine aktuelle offizielle Beschreibung finden (Recherche vom 26.12.2026). Bis das geklärt ist, deckt „Link kopieren“ beide ab.

## 10. Entschieden

- Textzeilen je Anlass wie in 4.2, Hashtag `#MeowMayhem`.
- Fußzeile nur `meow.mycatisfat.de`, kein Hinweis auf weitere Seiten.
- Abstand zwischen zwei hervorgehobenen Angeboten: 24 Stunden.

Offen bleibt, ob Stufe 2 gewünscht ist und ob dafür eine Facebook-App registriert werden soll.

## 11. Abweichungen vom ersten Entwurf

- Die Karte klappt nicht im Ergebnisbildschirm auf, sondern öffnet sich als eigene Ansicht. Das Feld über dem Spiel ist zu klein für Ergebnis und Vorschau zugleich.
- Die Regel „nicht nach der unmittelbar vorigen Runde“ ist entfallen, weil „einmal je Sitzung“ sie einschließt.
- Der Hintergrund ist das tatsächliche Spielfeld der Runde statt eines Weltbilds; so sehen alle fünf Arenen gleich behandelt aus, auch die zwei ohne Weltbild.
- Der Build ist durch Karte, Grafiken, Symbol und Seitenangaben zusammen um rund 33 kB gewachsen.
