# Spezifikation: Neue Extras (Katzenminze, Karton, Wollkick)

Status: Entwurf, nicht umgesetzt · Stand 26.12.2026 · Auftraggeber: Sebastian · Umsetzung und Grafiken: Sol · Review: Claude

Arbeitsregeln stehen in [`AGENTS.md`](../AGENTS.md): eigener Branch von `main`, Pull Request, `npm run test:all` grün, neuer Test je Funktion. Keine ZIP-Pakete.

## 1. Ziel

Drei neue Sammelstücke bringen mehr Wendungen in eine Runde, ohne dass jemand neue Tasten lernen muss. Vorbild ist das Genre, nicht ein bestimmtes Spiel: Namen, Symbole und Wirkung sind eigene Entwürfe im Katzen-Thema.

Bestand (bleibt unverändert): `range` (Reichweite), `cap` (Knäuel), `speed` (Zoomies), `fish` (Herz), `laser` (Laserpointer).

## 2. Nicht-Ziele

- Keine dritte Aktionstaste. Alle Extras wirken von selbst oder über Bewegung.
- Kein Durchgang durch Wände oder Knäuel, kein Fernzünder. Beides bricht Arenadesign und Wegsuche der CPU.
- Keine Änderung an Rundenlänge, Herzen oder Hund.
- Keine neuen Abhängigkeiten.

## 3. Die drei Extras

Reihenfolge ist zugleich die Lieferreihenfolge: je Extra ein eigener Pull Request.

### 3.1 Karton (`box`), Stufe 1

Die Katze sitzt in einem Karton, der den nächsten Treffer schluckt.

- Aufsammeln setzt `p.shield=1`. Mehr als einer geht nicht; ein zweiter Karton bleibt liegen, bis der erste verbraucht ist.
- Trifft eine Wollwelle (`hit(p)` in `src/rules.ts`) eine Katze mit `shield`, verliert sie kein Herz. `shield` fällt auf 0, `p.inv` wird auf 0,8 gesetzt, der Karton zerfällt sichtbar (Host-Funktion `puff`) und klingt eigen (`sound('shield')`).
- Der Hund schubst weiter wie bisher; der Karton schützt nur vor Wollwellen.
- Kein Zeitlimit.

### 3.2 Katzenminze (`catnip`), Stufe 2

Ein Fluch: Die Katze dreht für kurze Zeit durch.

- Aufsammeln setzt `p.curse` und `p.curseT=8` (Sekunden). Welche Wirkung, würfelt die Regel beim Aufsammeln:
  - `drop`: Die Katze legt von selbst ein Wollknäuel, sobald sie auf einem freien Feld steht und eines übrig hat.
  - `slow`: Tempo mal 0,6.
- Läuft `curseT` ab, ist alles wie vorher. Ein Treffer beendet den Fluch nicht.
- Berühren sich zwei lebende Katzen (gleiches Feld), springt der Fluch mit der Restzeit über, höchstens einmal je Sekunde. Im Koop springt er auch auf den Partner.
- Wer schon verflucht ist und Katzenminze aufsammelt, bekommt neue 8 Sekunden mit neu gewürfelter Wirkung.
- Das Sammelstück sieht für alle gleich aus; die Wirkung zeigt sich erst danach.

### 3.3 Wollkick (`kick`), Stufe 3

Die Katze stupst Wollknäuel an, statt an ihnen hängen zu bleiben.

- Aufsammeln setzt `p.kick=true` für den Rest der Runde.
- Läuft eine Katze mit `kick` gegen ein liegendes Knäuel, rollt es in Laufrichtung los, 6 Felder je Sekunde. Das eigene, gerade gelegte Knäuel rollt erst, wenn die Katze es einmal verlassen hat (bestehende `pass`-Regel).
- Es hält vor Wand, Hindernis, anderem Knäuel, Katze, Hund oder Sammelstück und rastet auf der Feldmitte ein. Die Zündschnur läuft während des Rollens weiter; explodiert wird auf dem Feld, in dem die Mitte des Knäuels liegt.
- Eine Wollwelle zündet ein rollendes Knäuel wie ein liegendes.
- Ein rollendes Knäuel kann nicht noch einmal angestupst werden.

## 4. Verteilung

`drop(x,y)` in `src/rules.ts` wählt heute gleich verteilt aus fünf Typen. Neu mit Gewichten (Summe 100), die Fallrate von 55 % bleibt:

| Typ | Gewicht |
|---|---|
| `range` | 20 |
| `cap` | 20 |
| `speed` | 15 |
| `fish` | 12 |
| `laser` | 12 |
| `catnip` | 9 |
| `box` | 7 |
| `kick` | 5 |

Die Gewichte stehen als eine Konstante am Dateianfang. Je Pull Request kommt nur das fertige Extra in die Tabelle; die fehlenden Gewichte gehen bis dahin anteilig an die übrigen.

## 5. CPU

- Karton und Wollkick sammelt die CPU wie jedes Sammelstück (bestehende Suche in `src/rules.ts`).
- Katzenminze meidet die CPU auf „schwer“, auf „normal“ ist sie ihr egal, auf „leicht“ sammelt sie sie wie alles andere.
- Mit Fluch `drop` muss die CPU weiter fliehen können: Die Gefahrenkarte rechnet das selbst gelegte Knäuel wie bisher ein.
- Rollende Knäuel: Die Gefahrenkarte markiert die ganze freie Bahn in Rollrichtung plus die Reichweite am Bahnende als gefährlich.
- Die CPU kickt nicht gezielt. Es reicht, wenn sie durch eigenes Kicken nicht in ihre eigene Welle läuft.

## 6. Darstellung

Alles hier ist Darstellung und gehört nicht in `src/rules.ts`, sondern in `src/game.ts` und die Host-Funktionen (`sound`, `puff`, `toast`), die `server/engine.template.mjs` als Platzhalter bereitstellt.

- **Sammelstücke:** drei Symbole im Stil des bestehenden Atlas (Abschnitt 8).
- **Karton an der Katze:** Kartonrand unter der Katze, in allen vier Blickrichtungen erkennbar, ohne die Katze zu verdecken.
- **Fluch an der Katze:** kleine grüne Spirale über dem Kopf; in den letzten 2 Sekunden blinkt sie.
- **Kopfleiste:** Die Marken in `.pstats` (`renderHUD` in `src/game.ts`) bekommen `S` für Karton und `T` für Wollkick. Ein Fluch färbt den Rahmen des Katzenbilds grün. Die Marken dürfen in der schmalsten Ansicht nicht umbrechen; im Zweifel dort nur Symbole ohne Rahmen.
- **Meldungen:** kurze Zeile beim Aufsammeln wie bei den bestehenden Extras. Texte kommen über das Wörterbuch (Abschnitt 9), deutsch und englisch.
- **Klang:** `shield`, `curse`, `kick`. Synthetisch wie die bestehenden Klänge, keine neuen Audiodateien.
- **Bewegung reduzieren:** Blinken und Zerfall entfallen bei `prefers-reduced-motion`.

## 7. Netz und Protokoll

- Karton und Katzenminze erweitern nur die Spielerdaten im Snapshot (`shield`, `curse`, `curseT`). Alte Browser ignorieren unbekannte Felder, kennen aber die neuen Sammelstück-Typen nicht. Deshalb: Protokollnummer in `server/rooms.mjs` und `server/server.mjs` mit dem ersten Pull Request auf 4.
- Wollkick macht Knäuelpositionen zu Kommazahlen und fügt eine Rollrichtung hinzu. Das ist eine Formatänderung: Protokollnummer auf 5.
- Der Browser sagt weiter nur die eigene Katze voraus. Rollende Knäuel werden nicht vorhergesagt, sondern wie fremde Katzen interpoliert (`sample`/`view` in `src/online.ts`). Das eigene Anstupsen darf deshalb mit der Verzögerung des Servers sichtbar werden; die eigene Katze darf dabei nicht zurückspringen. Dafür muss die Vorhersage ein Knäuel, das die Katze mit `kick` anläuft, als nicht blockierend behandeln.
- Bandbreite vorher und nachher messen (Vergleichswert 0.6.2: rund 477 kbit/s je Client bei vier Spielern).

## 8. Grafiken von Sol

| Datei | Inhalt | Maß |
|---|---|---|
| `assets/concepts/extras-atlas.png` | drei Sammelstücke (Karton, Katzenminze, Wollkick), Kartonrand in vier Richtungen, Fluchspirale in zwei Phasen | Raster mit Feldern von 224×224 Pixeln, transparenter Hintergrund |
| `assets/game/extras-atlas.webp` | Laufzeitfassung | `cwebp -q 92 -alpha_q 100` aus dem Original |

- Stil, Kontur und Palette wie `assets/concepts/garden-atlas-concept.png`. Die Symbole werden im Spiel auf 18×20 Pixel verkleinert und müssen dann noch unterscheidbar sein, auch untereinander und von den fünf bestehenden.
- Die Symbole müssen in allen fünf Arenen lesbar sein (heller Mochi-Boden, dunkler Matsuri-Boden).
- Kein Text in den Grafiken, keine aufgemalten Anzeigen.
- Der Build bettet die Datei ein (`build.mjs`); die Seite bleibt eine einzelne HTML-Datei ohne externe Anfragen.

## 9. Texte

Die Seite wird gerade zweisprachig. Neue Texte deshalb nicht fest in den Code schreiben, sondern als Schlüssel ins Wörterbuch, deutsch und englisch. Den Branch erst beginnen, wenn die Mehrsprachigkeit auf `main` ist.

| Schlüssel (Vorschlag) | Deutsch | Englisch |
|---|---|---|
| `pickup.box` | Karton! | Box! |
| `pickup.catnip` | Katzenminze! | Catnip! |
| `pickup.kick` | Wollkick! | Yarn kick! |
| `shield.broken` | Karton hinüber | Box gone |

Sol darf bessere Texte vorschlagen; höchstens 22 Zeichen, nur Zeichen aus der Pixelschrift (`src/pixel-ui.ts`).

## 10. Abnahme

Je Pull Request:

1. `npm ci` und `npm run test:all` grün, CI grün.
2. Neue Fälle in `tests/logic.cjs` (Regel) und `tests/server.mjs` (Snapshot, Protokoll):
   - Karton: Treffer mit Karton kostet kein Herz, der zweite kostet eines; zweiter Karton bleibt liegen.
   - Katzenminze: beide Wirkungen, Ablauf nach 8 Sekunden, Überspringen bei Berührung, höchstens einmal je Sekunde.
   - Wollkick: rollt bis vor jedes der sechs Hindernisse, explodiert im richtigen Feld, eigenes frisch gelegtes Knäuel rollt nicht sofort.
   - Verteilung: 10 000 Würfe treffen die Gewichte auf ±2 Prozentpunkte.
3. Tausend CPU-Runden je Schwierigkeitsgrad ohne Absturz und ohne Runde, die über die Zeit hinaus hängt.
4. Online-Partie in zwei Browserfenstern einschließlich Reconnect, ohne Konsolenfehler und ohne CSP-Verstoß.
5. Eintrag in `CHANGELOG.md`, Version in `package.json` erhöht.
6. Im Pull Request steht, was nicht geprüft wurde.

## 11. Offene Fragen an Sebastian

- Soll der Fluch überspringen (3.2)? Das ist der lustigste und zugleich der fehleranfälligste Teil. Vorschlag: ja.
- Wollkick im Koop: Darf man das Knäuel des Partners kicken? Vorschlag: ja.
- Gewichte in Abschnitt 4 sind ein erster Wurf und gehören nach dem Playtest nachgestellt.
