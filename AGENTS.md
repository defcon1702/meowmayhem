# Arbeitsregeln für Agenten

Gilt für jeden Agenten, der an Meow Mayhem arbeitet.

## Ablauf
- Das Repository ist die einzige Quelle. Keine ZIP-Pakete, keine Arbeit auf Kopien.
- Jede Änderung auf einem eigenen Branch von `main`, dann Pull Request. `main` wird nur über Pull Requests geändert.
- Vor dem Pull Request: `npm ci` und `npm run test:all` müssen grün sein. Die CI prüft zusätzlich `npm audit` und den Docker-Build.
- Neue Funktion heißt neuer Test in `tests/`.

## Regeln im Code
- Die Version steht nur in `package.json`. Im Quelltext steht `__VERSION__`, der Build setzt sie ein.
- `src/rules.js` läuft im Browser und im Server. Was nur Darstellung ist (Klang, Partikel, Meldungen), gehört nicht hinein, sondern in Funktionen, die Browser und `server/engine.template.mjs` getrennt bereitstellen.
- Die Seite bleibt eine einzelne HTML-Datei ohne externe Anfragen. Die Content-Security-Policy in `server/server.mjs` wird nicht gelockert, ohne es im Pull Request zu begründen.
- Laufzeitgrafiken als WebP nach `assets/game/`, Originale nach `assets/concepts/`. Ausnahme: die winzigen Pixelgrafiken der Siegerkarte bleiben PNG in `assets/share/`.
- Die CSP erlaubt nur die Skripte, die beim Start in der Seite stehen (Hashes). Kein Skript nachträglich einfügen, keine Inline-Handler wie `onclick="…"` im HTML.
- Abhängigkeiten nur mit exakter Version und nur, wenn es ohne nicht geht. Sicherheitsrelevante Stände (`ws`, Header, Limits) nicht zurückdrehen.
- Ändert sich das Format zwischen Browser und Server, die Protokollnummer in `server/rooms.mjs`, `server/server.mjs` und `src/online.js` erhöhen.
- Kein sichtbarer Text fest im Code. Texte stehen deutsch und englisch in `src/i18n.js` und werden mit `t('schlüssel')` geholt. `src/rules.js` und der Server schicken nie Sätze, nur Meldungen wie `{k:'win.cat',name:'Cleo'}` oder Fehlercodes. `tests/i18n.cjs` prüft, dass beide Sprachen vollständig sind.
- Titel, Beschreibung und Vorschauangaben je Sprache stehen in `PAGES` in `build.mjs`; der Build erzeugt `dist/index.html` und `dist/en/index.html`.

## Dokumentation
- Nutzerseitige Änderungen in `CHANGELOG.md`, neueste Version oben.
- Spezifikationen und Betriebsdoku liegen in `docs/`.
