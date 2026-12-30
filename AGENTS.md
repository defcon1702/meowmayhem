# Arbeitsregeln für Agenten

Gilt für jeden Agenten, der an Meow Mayhem arbeitet.

## Ablauf
- Das Repository ist die einzige Quelle. Keine ZIP-Pakete, keine Arbeit auf Kopien.
- Jede Änderung auf einem eigenen Branch von `main`, dann Pull Request. `main` wird nur über Pull Requests geändert.
- Vor dem Pull Request: `npm ci` und `npm run test:all` müssen grün sein. Die CI prüft zusätzlich `npm audit`, den Docker-Build und das fertige Image mit Grype; hohe und kritische Lücken, für die es eine Korrektur gibt, lassen sie scheitern.
- Neue Funktion heißt neuer Test in `tests/`.

## Regeln im Code
- Die Version steht nur in `package.json`. Im Quelltext steht `__VERSION__`, der Build setzt sie ein.
- `shared/` (Regeln in `shared/rules.ts`, Arenen in `shared/worlds.ts`) läuft im Browser und im Server: Der Server importiert es, der Build bündelt es mit esbuild in die Seite. Dort gibt es kein DOM und nichts, was nur Darstellung ist (Klang, Partikel, Meldungen); das stellen Browser (`hooks` in `src/round.ts`, gefüllt von `src/game.ts`) und Server (`server/engine.ts`) als `Host` getrennt bereit.
- Die Seitenskripte in `src/` sind ES-Module mit Einstieg `src/main.ts`; `build.mjs` bündelt sie mit esbuild zu dem einen Inline-Skript. Keine Globalen: Was ein anderes Modul braucht, wird exportiert und importiert. Ein importierter Wert lässt sich nicht zuweisen; das Modul, dem er gehört, bietet dafür eine Funktion an, die sagt, was geschieht (`stopShake()`, `cancelCapture()`, `leaveMatchMenu()`). Reine Setter gibt es nur für den Bildschirm und den Sieger (`setState()`, `setWinner()`); neue kommen nicht dazu. Der Zustand einer Runde liegt in `game` (`src/round.ts`, aus `createGame()`), also `game.players`, `game.bombs`.
- Module sprechen einander nur über Importe an, auch Online (`meowOnline` aus `src/online.ts`), Siegerkarte (`meowShare`) und Musik (`meowMusic`). Am Fenster hängen `meowDebug`, `meowOnline`, `meowShare` und `meowMusic` nur noch für Tests und die Konsole; Code in `src/` liest sie dort nicht. Tests, die in Module hineinsehen müssen, bündeln sie mit `tests/bundle.cjs` und werten dort mit `__ev()` aus; Abhängigkeiten ersetzt man über `external` und ein eigenes `require`.
- Die Seite bleibt eine einzelne HTML-Datei ohne externe Anfragen. Die Content-Security-Policy in `server/server.ts` wird nicht gelockert, ohne es im Pull Request zu begründen.
- Laufzeitgrafiken als WebP nach `assets/game/`, Originale nach `assets/concepts/`. Ausnahme: die winzigen Pixelgrafiken der Siegerkarte bleiben PNG in `assets/share/`.
- Die CSP erlaubt nur die Skripte, die beim Start in der Seite stehen (Hashes). Kein Skript nachträglich einfügen, keine Inline-Handler wie `onclick="…"` im HTML.
- Der Server ist TypeScript (`server/*.ts`). Node führt die Dateien direkt aus und entfernt dabei nur die Typen; deshalb keine `enum`, keine `namespace`, keine Parameter-Eigenschaften, und Importe mit Endung `.ts`. `npm run typecheck` (Teil von `npm test`) muss ohne Meldung durchlaufen; `any` und `@ts-ignore` nur mit Begründung im Kommentar.
- Die Seitenskripte in `src/` sind TypeScript wie der Server und werden mit `strict` geprüft (`tsconfig.page.json`, mit DOM). esbuild entfernt beim Bündeln nur die Typen; es gelten dieselben Grenzen wie im Server (keine `enum`, keine `namespace`, Importe mit Endung `.ts`, reine Typen mit `import type`). Typen der Regeln kommen aus `shared/`, die der Nachrichten aus `server/protocol.ts` (nur `import type`, nie ein Wert aus `server/`). Was die Seite von außen bekommt (`ASSETS`, die `meow…`-Handles am Fenster), steht in `src/globals.d.ts`. Elemente der Seite holt man über `src/dom.ts`: `$()` für ein beliebiges Element, `$input()`, `$select()`, `$button()`, `$canvas()`, `$image()`, wenn es auf die Art ankommt, `$all()` und `$one()` statt `querySelectorAll` und `querySelector`. `any` und `@ts-ignore` nur mit Begründung im Kommentar.
- Build und Tests bündeln mit denselben Optionen (`bundle-options.json`), darunter der Strict-Modus des Bündels.
- Code in `src/`, `shared/`, `server/`, `tests/`, `build.mjs` und `tools/compose.mjs` wird von Prettier formatiert (`.prettierrc.json`). Vor dem Commit `npm run format`; `npm test` bricht ab, wenn etwas unformatiert ist. Nicht von Hand gegen den Formatierer arbeiten.
- Abhängigkeiten nur mit exakter Version und nur, wenn es ohne nicht geht. Sicherheitsrelevante Stände (`ws`, Header, Limits) nicht zurückdrehen.
- Ändert sich das Format zwischen Browser und Server, die Protokollnummer in `server/protocol.ts` und `src/online.ts` erhöhen und die Typen in `server/protocol.ts` nachziehen.
- Musik und Effekte laufen über einen gemeinsamen Web-Audio-Kontext (`audioContext()` in `src/audio.ts`). `src/music.ts` entscheidet allein aus Bildschirm, Arena, Rundenuhr und Einstellungen, was klingt; andere Module stoßen dort nichts an.
- Eingaben kommen aus drei Quellen: Tastatur und Gamepads (`src/input.ts`) und Touch (`src/touch.ts`, steuert die erste lokale Katze). Die Regeln sehen davon nur eine Richtung je Katze und die Aktionen in `actions`. Gamepads liest das Spiel nur in der Standardbelegung der Gamepad-API; meldet der Browser ein Gerät anders, lernt der Spieler es in den Einstellungen an, und `src/padmap.ts` gibt es danach als Standard-Gamepad aus. Kein Code liest `axes` oder `buttons` eines solchen Geräts an `padmap.ts` vorbei.
- Kein sichtbarer Text fest im Code. Texte stehen deutsch und englisch in `src/i18n.ts` und werden mit `t('schlüssel')` geholt. `shared/` und der Server schicken nie Sätze, nur Meldungen wie `{k:'win.cat',name:'Cleo'}` oder Fehlercodes. `tests/i18n.cjs` prüft, dass beide Sprachen vollständig sind.
- Titel, Beschreibung und Vorschauangaben je Sprache stehen in `PAGES` in `build.mjs`; der Build erzeugt `dist/index.html` und `dist/en/index.html`.

## Grafik und Klang aus Code
- Grafik, Schrift und Klang entstehen immer zuerst aus den Generatoren im Repository, nicht aus einzeln gezeichneten oder extern erzeugten Dateien. Vor der Arbeit an einem Asset prüfen, ob es dafür schon einen Generator gibt, und ihn verwenden.
- Vorhanden: `src/world-art.ts` (Böden, Hindernisse und Einrichtung der Arenen), `tools/compose.mjs` (Musik: Noten, Vortrag und FM-Klang aller Stücke und Jingles; schreibt auch die Schleifenpunkte nach `assets/audio/tracks.json`, die der Build einbettet), `sound()` in `src/audio.ts` (Effekte), `tools/make_font.py` (Pixelschrift), `tools/cats_sprites.py` (Katzen samt Zwinkern, Wedeln, Ohren), `tools/dog_sprites.py` (Hund) und `tools/item_sprites.py` (Symbole der neueren Sammelstücke). Geplant: ein Charaktergenerator für die Katzen und der Ausbau der Synth-Skripte.
- Fehlt einem Generator etwas, wird er erweitert. Ihn ersetzen oder mit fertigen Bildern umgehen nur nach ausdrücklicher Freigabe durch Sebastian; der Pull Request begründet es.
- Gemalte Vorlagen in `assets/concepts/` bleiben in Gebrauch, bis ein Generator sie ablöst.

## Dokumentation
- Nutzerseitige Änderungen in `CHANGELOG.md`, neueste Version oben.
- Spezifikationen und Betriebsdoku liegen in `docs/`.
