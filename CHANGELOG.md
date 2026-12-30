# Änderungen

Neueste Version zuerst. Die aktuelle Versionsnummer steht in `package.json`.

## v0.30.0 (Effekte überarbeitet)
- Die Explosion ist satter und länger und bleibt der lauteste Klang im Spiel. Das Große Knäuel klingt tiefer und grollt nach. Kettenreaktionen steigen mit jedem Knäuel um einen Halbton.
- Ablegen, Treffer, Kick, Schubs, Betäubung und Fluch behalten ihren Klang und bekommen einen Schlag oder eine zweite Stimme dazu: Das Große Knäuel grollt schon beim Ablegen, die Betäubung zittert nach, der Fluch klingt schief.
- Der Hund bellt mit einem tiefen Wuff und knurrt kurz, wenn er einer Katze nahekommt.
- Scheidet eine Katze aus, folgen auf den Treffer drei fallende Töne.
- Laser, Katzenklappe und der Wurf des Geists sind lauter, damit sie neben den anderen Effekten nicht untergehen. Kein Effekt klingt zweimal genau gleich.

## v0.29.0 (Gamepads anlernen)
- Gamepads, die der Browser nicht in der Standardbelegung meldet (zum Beispiel viele Controller in Firefox), lassen sich unter Einstellungen, Steuerung anlernen: einmal Hoch, Runter, Links, Rechts, Knäuel, Laser, Zurück und Pause drücken. Danach funktionieren sie wie jedes andere Gamepad, im Menü und im Spiel. Die Belegung bleibt im Browser gespeichert.
- Die Hilfe weist unter Steuerung darauf hin.

## v0.28.3 (Sprache in den Einstellungen)
- Der Sprachschalter in den Einstellungen zeigt jetzt die eingestellte Sprache. Vorher stand dort die Sprache, zu der er wechselt.

## v0.28.2 (Gamepads in fremder Belegung)
- Meldet der Browser ein Gamepad nicht in der Standardbelegung (zum Beispiel Firefox auf dem Mac), wertet das Spiel es nicht mehr aus. Vorher lief die Katze von selbst los und die Richtungen im Menü waren vertauscht. Die Einstellungen unter Steuerung sagen, warum das Gamepad aus bleibt.

## v0.28.1 (Siegerkarte im Querformat)
- Die Vorschau der Siegerkarte im Querformat war auf großen Bildschirmen in der Breite gestaucht (Schrift und Katzen zu schmal). Sie behält jetzt ihr Seitenverhältnis. Das gespeicherte Bild war nicht betroffen.

## v0.28.0 (Eigene Themen je Arena)
- Jede Arena hat jetzt ein eigenes musikalisches Thema mit eigenem Rhythmus. Vorher begannen alle fünf Stücke mit demselben Motiv und klangen im Kern gleich.
- Koi & Sakura: lange gestrichene Melodie über laufenden Arpeggien und pumpendem Bass. Wohnzimmer: Funk-Riff mit Pausen. Tierarzt: Schleich-Thema in abgesetzten Tönen, das im Mittelteil dramatisch wird. Midnight Matsuri: Festtanz im punktierten Rhythmus, im ruhigen Teil nur Flöte gegen Trommeln. Mochi Workshop: zwei schnelle Töne und ein Hüpfer, im ruhigen Teil eine Spieluhr.
- Das gemeinsame Motiv kommt in jedem Stück nur noch einmal als Zitat vor.

## v0.27.0 (Musik folgt dem Spiel)
- Die Menüs haben ein eigenes Stück: ruhiger, mit Swing und Vibraphon; in den Lücken antwortet eine Katze.
- Jede Runde beginnt mit einem kurzen Vorspann, bevor das Stück der Arena einsetzt.
- 30 Sekunden vor Schluss ertönt ein Signal, danach läuft das Stück schneller und etwas höher weiter.
- Das Rundenende hat eine Fanfare; sie ersetzt den kurzen Sieg-Ton, solange die Musik an ist.
- Die Musik läuft jetzt über Web Audio. Die Schleifen schließen ohne Lücke, und die Lautstärke lässt sich auch auf iPhone und iPad stufenweise regeln (dort gab es bisher nur An und Aus).
- Die Seite wird dadurch rund 1,5 MB größer (11,7 statt 10,1 MB).

## v0.26.0 (Neuer Soundtrack)
- Alle fünf Arenen haben neu komponierte Musik. Jedes Stück hat ein wiedererkennbares Thema, einen Mittelteil und ein ruhigeres Zwischenspiel; die Schleifen dauern 60 bis 73 Sekunden statt bisher 41 bis 47.
- Die Stücke teilen sich ein Leitmotiv und unterscheiden sich in Tonart, Tempo und Leitinstrument: Koi & Sakura dorisch mit gezupfter Saite, Wohnzimmer mixolydisch mit Synth-Bläsern, Tierarzt in Moll mit Rohrblatt, Midnight Matsuri pentatonisch mit Flöte und Festtrommeln, Mochi Workshop lydisch mit Schlägel.
- Der Klang ist heller und breiter, mit Echo, Schlagzeug-Fills und Betonung in der Melodie. Alle Stücke sind gleich laut.
- Die Musik entsteht jetzt aus einem Generator (`tools/compose.mjs`) statt aus zwei Skripten. Die Seite wird dadurch rund 1,7 MB größer (10,1 statt 8,4 MB).

## v0.25.17 (Geist: Fellknäuel-Anzeige)
- Die Anzeige, dass ein Geist wieder werfen kann, ist jetzt ein kleines Fellknäuel vor der Katze. Vorher war es ein farbiges Quadrat, das auf der Figur saß und wie ein Bildfehler aussah.

## v0.25.16 (Steuerung auf dem Handy)
- Auf Touch-Geräten lässt sich spielen: Links erscheint ein Steuerknüppel dort, wo der Daumen aufsetzt, und wandert mit. Rechts liegen durchscheinende Knöpfe für Knäuel und Laser; der Laser-Knopf zeigt sich nur, solange eine Ladung da ist.
- Die Bedienung erscheint erst nach der ersten Berührung und nur in der Runde. Sie steuert die erste Katze, auch online.

## v0.25.15 (Darstellung auf dem Handy)
- Handy quer: Das Spielfeld nutzt die volle Höhe und ist rund ein Fünftel größer. Uhr und Katzen stehen links und rechts daneben statt gestaucht darüber.
- Handy hochkant: Die Uhr passt in ihren Kasten, die Porträts sind nicht mehr verzerrt.

## v0.25.14 (Seite in TypeScript)
- Im Spiel ändert sich nichts.
- Die Skripte der Seite sind jetzt TypeScript und werden streng geprüft, wie Server und Regeln.
- Die ausgelieferte Seite läuft jetzt im Strict-Modus von JavaScript, so wie sie schon immer getestet wurde. Bisher fehlte er im Docker-Build.

## v0.25.12 (Aufräumen)
- Im Spiel ändert sich nichts.
- Eine nicht mehr benutzte Funktion der Rangliste ist entfernt; die Reiter der Rangliste haben dafür einen Test an der fertigen Seite.
- Build und Tests bündeln mit denselben Optionen aus einer Datei (`bundle-options.json`).

## v0.25.11 (Feinschliff: schärfere Typprüfung der Seite)
- Im Spiel ändert sich nichts.
- Die Typprüfung kennt jetzt die Art der Elemente auf der Seite (Eingabefeld, Auswahl, Knopf, Canvas) und meldet falsch geschriebene Eigenschaften. Bisher ließ sie an Elementen alles durch.
- Sechs weitere Prüfungen sind eingeschaltet.

## v0.25.10 (Feinschliff: benannte Funktionen statt Setter)
- Im Spiel ändert sich nichts.
- Acht von zehn Settern sind durch Funktionen ersetzt, die sagen, was geschieht (`stopShake()`, `cancelCapture()`, `leaveMatchMenu()`, …). Geblieben sind `setState()` und `setWinner()`.

## v0.25.9 (Feinschliff: Importe statt Fenster)
- Im Spiel ändert sich nichts.
- Die Module holen Online, Siegerkarte und Musik per Import statt über das Fenster. Die Typprüfung kennt damit deren Funktionen und meldet falsche Aufrufe.

## v0.25.8 (Formatierer)
- Im Spiel ändert sich nichts.
- Der Code ist einheitlich formatiert (Prettier); die Zeilen mit mehreren hundert Zeichen sind weg. `npm test` prüft das Format mit.

## v0.25.7 (Typprüfung der Seite)
- Im Spiel ändert sich nichts.
- `npm test` prüft jetzt auch die Skripte der Seite auf falsche Namen, Felder und Importe.

## v0.25.6 (game.js aufgeteilt)
- Im Spiel ändert sich nichts.
- `src/game.js` ist in Module nach Aufgabe geteilt: Zeichnen, Grafik, Leiste, Eingabe, Klang, Rangliste. Übrig bleibt der Ablauf einer Runde.

## v0.25.5 (Image-Prüfung)
- Im Spiel ändert sich nichts.
- CI: Das fertige Docker-Image wird mit Grype auf bekannte Lücken geprüft, bei jedem Pull Request und jeden Montag.
- Das Image enthält nur noch Node ohne npm und Yarn und holt beim Bauen die aktuellen Alpine-Korrekturen.

## v0.25.4 (Seitenskripte als Module)
- Im Spiel ändert sich nichts.
- Die Skripte der Seite sind ES-Module und werden vom Build zu einem Skript gebündelt. Sie teilen keine globalen Variablen mehr; die Übergangsbrücke aus 0.25.3 ist entfernt.
- Am Fenster hängen nur noch `meowDebug`, `meowOnline`, `meowShare` und `meowMusic`.

## v0.25.3 (Regeln als Modul)
- Im Spiel ändert sich nichts.
- Die Spielregeln sind ein TypeScript-Modul in `shared/`. Der Server importiert sie direkt; die erzeugte Datei `server/engine.generated.mjs` gibt es nicht mehr. Die Seite bekommt dieselben Regeln gebündelt.
- Jede Runde hat ihren eigenen Zustand statt globaler Variablen.

## v0.25.2 (Server in TypeScript)
- Im Spiel ändert sich nichts.
- Der Server ist jetzt TypeScript; Node führt die Dateien direkt aus (ab Node 22.18). Nachrichten zwischen Browser und Server sind in `server/protocol.ts` beschrieben, dort steht auch die Protokollnummer nur noch einmal.
- `npm test` prüft zuerst die Typen.

## v0.25.1 (Sicherheit)
- **Raumcodes lassen sich nicht mehr durchprobieren:** Nach acht falschen Codes in einer Minute muss eine Adresse warten („Zu viele Versuche“).
- Die Seite darf nur noch mit dem eigenen Server sprechen (`connect-src` nennt den eigenen Host statt aller `ws:`- und `wss:`-Ziele).
- Die Besucheradresse aus `X-Forwarded-For` zählt nur noch, wenn die Anfrage von einem Proxy im privaten Netz kommt. Wer den Port direkt erreicht, kann sich keine Adresse mehr aussuchen.
- CI: GitHub-Actions sind auf feste Commits gelegt.

## v0.25.0 (Spielregeln)
- **Neuer Bildschirm „Spielregeln“:** In der Rundeneinrichtung lässt sich jedes Sammelstück einzeln ab- und anschalten, dazu Katzenklappen, Geister und Hund. Was aus ist, fällt nicht mehr aus Kisten. Der Knopf zeigt in einer Zeile, was gerade aus ist.
- **Bleibt gespeichert:** Die Auswahl gilt auch beim nächsten Besuch.
- **Online stellt der Gastgeber ein,** alle anderen lesen im Raum mit, was aus ist.
- Der Geisterschalter ist aus der Rundeneinrichtung und dem Raum in die Spielregeln gezogen.
- Das Große Knäuel heißt jetzt überall **Riesenknäuel**.
- Hilfe: mehr Luft zwischen Name und Beschreibung der Extras.
- Online braucht die neue Seite (Protokoll 12).

## v0.24.0 (Katzenklappen)
- **Katzenklappen im Wohnzimmer, beim Tierarzt und im Mochi Workshop:** Je Arena zwei Klappen im Boden. Wer auf eine tritt, kommt aus der anderen heraus und läuft dort weiter.
- **Rollende Wollknäuel gehen mit durch** und rollen drüben in derselben Richtung weiter. Wollwellen bleiben, wo sie sind.
- Liegt auf der anderen Klappe ein Wollknäuel, bleibt die Klappe zu. Auf den Klappen stehen nie Kisten.
- CPU-Katzen kennen die Klappen in ihrer Wegsuche und rechnen rollende Knäuel durch sie hindurch.
- Garten und Matsuri bleiben ohne Klappen.
- Online braucht die neue Seite (Protokoll 11).

## v0.23.0 (Großes Knäuel)
- **Neues Sammelstück Großes Knäuel:** Das nächste gelegte Wollknäuel reicht die ganze Reihe und Spalte entlang, bis zur ersten Kiste oder Wand. Es gilt einmal je Sammelstück, höchstens zwei lassen sich aufsparen; in der Kopfleiste steht dafür ein „G“ mit der Anzahl.
- Das große Knäuel ist sichtbar größer und sprüht Funken, damit alle rechtzeitig weglaufen können.
- CPU-Katzen rechnen ihren Fluchtweg mit der vollen Reichweite.
- Online braucht die neue Seite (Protokoll 10).

## v0.22.0 (Katzenminze)
- **Neues Sammelstück Katzenminze, ein Fluch:** Acht Sekunden lang ist die Katze entweder langsam oder legt von selbst Wollknäuel, sobald sie kann. Welche Wirkung es wird, zeigt sich erst nach dem Aufsammeln.
- **Springt über:** Stehen zwei Katzen auf demselben Feld, wandert der Fluch mit der Restzeit zur anderen, auch zum Koop-Partner, höchstens einmal je Sekunde.
- Eine grüne Spirale über dem Kopf und ein grünes Bild in der Kopfleiste zeigen, wer verflucht ist; in den letzten zwei Sekunden blinkt die Spirale.
- CPU-Katzen: „Leicht“ sammelt Katzenminze wie alles andere, „Normal“ sucht sie nicht, „Schwer“ läuft um sie herum.
- Online braucht die neue Seite (Protokoll 9).

## v0.21.0 (Wollkick)
- **Neues Sammelstück Wollkick:** Wer es trägt und gegen ein liegendes Wollknäuel läuft, stupst es an. Es rollt, bis eine Wand, ein Hindernis, ein anderes Knäuel, eine Katze, der Hund oder ein Sammelstück im Weg ist; die Zündschnur läuft weiter. Das eigene, gerade gelegte Knäuel rollt erst, wenn man es einmal verlassen hat. Gilt bis zum Rundenende, in der Kopfleiste steht dafür ein „T“.
- **Seltener als die Grundausstattung:** Kisten verteilen ihre Sammelstücke jetzt nach Gewichten statt gleich häufig.
- CPU-Katzen weichen rollenden Knäueln entlang der ganzen Bahn aus. Sie kicken selbst nicht gezielt.
- Das Symbol kommt aus dem neuen Generator `tools/item_sprites.py`.
- Online braucht die neue Seite (Protokoll 8).

## v0.20.2 (Server stürzt bei kaputter Adresse nicht mehr ab)
- **Sicherheit:** Eine Anfrage mit einer ungültigen Adresse wie `//` hat den Server beendet und damit alle laufenden Online-Runden. Sie bekommt jetzt die Antwort 400, der Server läuft weiter.

## v0.20.1 (Menü aufgeräumt)
- **Sprache:** Der Sprachwechsel steht nur noch in den Einstellungen unter „Anzeige“, nicht mehr zusätzlich auf dem Startbild und im Hauptmenü.
- **Einstellungen:** Reihenfolge der Reiter ist Anzeige, Audio, Steuerung; geöffnet wird mit „Anzeige“. Die Gamepad-Vibration steht jetzt unter „Steuerung“. „P1“ und „P2“ haben Abstand zum Auswahlfeld darunter.
- **Fußleiste:** Macher, Impressum und Datenschutz stehen als abgesetzte Leiste über die ganze Breite fest am unteren Bildschirmrand. Auf dem Handy im Hochformat ist sie zweizeilig: oben die Macher, darunter Impressum und Datenschutz.

## v0.20.0 (Geistmodus)
- **Ausgeschieden und trotzdem dabei:** Wer keine Herzen mehr hat, läuft als Geist auf dem Rand um die Arena. Die Knäuel-Taste wirft einen Fellball in die Reihe oder Spalte davor; er fliegt über Hindernisse hinweg bis zu fünf Felder weit.
- **Betäubung:** Die erste lebende Katze in der Bahn sieht 0,7 Sekunden Sterne und kann sich weder bewegen noch Knäuel legen. Danach ist sie drei Sekunden vor weiteren Fellbällen sicher. Ein Geist wirft höchstens alle vier Sekunden; ein Punkt in seiner Farbe zeigt, wann es wieder geht.
- **Geister gewinnen nicht** und kehren nicht zurück. Im Koop treffen sie den eigenen Partner nicht. CPU-Geister greifen nur auf „Schwer“ ein.
- **Abschaltbar:** In der Rundeneinrichtung unter „Geister“, online stellt es der Gastgeber im Raum ein.
- Online braucht die neue Seite (Protokoll 7).

## v0.19.0 (Kettenreaktion)
- **Ketten zum Zusehen:** Erreicht eine Wollwelle ein anderes Knäuel, geht es nicht mehr im selben Augenblick hoch, sondern eine Zehntelsekunde später. Eine Kette läuft so sichtbar Knäuel für Knäuel durch die Arena. Gilt für eigene und fremde Knäuel, in allen Modi.
- Die CPU-Katzen rechnen den Versatz bei ihrer Flucht mit ein.

## v0.18.0 (Menü in Bewegung)
- **Das Menü taucht auf:** Nach dem Tastendruck auf dem Startbild ploppt das Menü in wenigen Pixelstufen auf, ebenso Pause und Rundenende.
- **Bildschirmwechsel:** Hilfe, Einstellungen, Rangliste, Rundeneinrichtung und Online-Menü gleiten kurz herein, der Weg zurück in Gegenrichtung. Reiterwechsel bleiben ohne Animation, Eingaben werden nie aufgehalten. Bei „Bewegung reduzieren“ ist alles aus.

## v0.17.0 (Lesbare Schrift)
- **Kleine Schrift doppelt so groß:** Auf großen Bildschirmen ist die kleinste Pixelschrift jetzt 14 statt 7 Pixel hoch, mit doppelter Strichstärke. Betrifft Hilfe, Einstellungen, Rundeneinrichtung, Rangliste, Online-Menü, Spielerkarten und Meldungen. Hilfe und Einstellungen sind dafür breiter.
- **Handy im Hochformat:** Kleinste Schrift rund 10 bis 12 Pixel in ganzen Gerätepixeln, Hauptknöpfe 14 Pixel. Die Spielerkarten stehen in zwei Zeilen neben der Uhr, damit Namen und Werte nicht mehr abgeschnitten sind.
- Handy im Querformat bleibt vorerst bei der bisherigen Größe, dort fehlt die Höhe.

## v0.16.0 (Hund)
- **Der Hund stupst Wollknäuel an:** Läuft er auf ein Knäuel zu, rollt es in seiner Laufrichtung los, bis eine Wand, ein Hindernis, ein anderes Knäuel, eine Katze oder ein Sammelstück im Weg ist. Die Zündschnur läuft dabei weiter; rollt es in eine Wollwelle, geht es sofort hoch.
- **Er läuft durch nichts mehr hindurch:** Kann ein Knäuel nicht rollen, dreht der Hund um. Es ist weiterhin immer nur ein Hund unterwegs.
- **Neu gezeichnet und animiert:** Der Hund hat vier Blickrichtungen und läuft mit Schritten, statt als Standbild zu gleiten.
- Online braucht die neue Seite (Protokoll 6); ältere geöffnete Seiten werden zum Neuladen aufgefordert.

## v0.15.0 (Ohrenzucken)
- **Die Katzen zucken mit einem Ohr:** Ab und zu kippt ein Ohr zweimal kurz zur Seite, in allen vier Blickrichtungen. Gilt für die neuen Katzen in der Arena; bei „Bewegung reduzieren“ bleibt es aus.
- **Ruhiger Takt:** Zwinkern, Wedeln und Ohrenzucken laufen bei einer Katze nie gleichzeitig. Nach jeder Geste ruht sie etwa zwei bis vier Sekunden; die Hälfte der Gesten ist ein Zwinkern, der Rest verteilt sich auf Schwanz und Ohr.

## v0.14.0 (Schwanzwedeln)
- **Die Katzen wedeln mit dem Schwanz:** Jede Katze wedelt für sich alle paar Sekunden in zwei kurzen Schwüngen, in allen vier Blickrichtungen. Gilt für die neuen Katzen in der Arena; wer im System „Bewegung reduzieren“ eingestellt hat, sieht kein Wedeln.
- **Schlankere Kontur:** Bei Cleo und Kiana ist der Schwanz von hinten nur noch einfach umrandet.

## v0.13.0 (Zwinkern)
- **Die Katzen zwinkern:** Jede Katze blinzelt für sich alle paar Sekunden, manchmal doppelt. Gilt für die neuen Katzen in der Arena; wer im System „Bewegung reduzieren“ eingestellt hat, sieht kein Zwinkern.

## v0.12.0 (Spielernamen online)
- **Eigener Name:** Im Online-Menü lässt sich ein Name mit bis zu 12 Zeichen eintragen. Er steht im Warteraum, auf der Spielerkarte, in Meldungen und auf der Siegerkarte. Wer nichts einträgt, heißt wie seine Katze. Der Name bleibt im Browser gespeichert.
- **Eindeutig:** Wählen zwei denselben Namen, bekommt der spätere eine Zahl dahinter. Buchstaben, Ziffern und einfache Satzzeichen sind erlaubt, alles andere entfernt der Server.

## v0.11.0 (32er-Raster)
- **Neue Katzen:** Cleo, Leo, Suri und Kiana sind nach den Originalen sauber in 32 × 32 Pixel übertragen: geschlossene Kontur, wenige feste Farben, gerade Gesichter. Gilt für Arena, Spielerkarten und Siegerkarte.
- **Bisherige Katzen als Reserve:** Unter Einstellungen, Anzeige, „Katzen“ lässt sich jederzeit umschalten, auch mitten in der Runde. Die Wahl gilt nur auf dem eigenen Gerät.
- **Hindernisse nachgezeichnet:** Die Kissen im Wohnzimmer haben einen Knopf statt eines „Gesichts“, Kissen und Pfotenstein eine kleinere, klare Pfote.
- **Größeres Raster:** Ein Feld misst jetzt 32 statt 28 Pixel, die Arena 480 × 360 statt 428 × 330. Regeln, Tempo und Reichweiten sind unverändert.

## v0.10.1 (Kartenauswahl)
- **Arenen erkennbar:** Die Karten unter „Spielen“ sind deutlich größer und zeigen statt der ganzen Arena einen Ausschnitt mit dem Thema: Koi-Teich, Sofa, Empfang, Festbude, Mochi-Küche. „Zufall“ zeigt einen Streifen aus jeder Arena. Die Größe richtet sich nach dem Fenster.

## v0.10.0 (Menü)
- **Splash und Hauptmenü:** Das Spiel beginnt mit einem Startbild und einem richtigen Hauptmenü: Spielen, Online, Rangliste, Einstellungen, Hilfe. Modus, Arena und Gegner stehen unter „Spielen“.
- **Im Spiel nur das Nötigste:** Spielerkarten, Uhr, Arena und ein kleiner Pause-Knopf. Kopfleiste, Tastenhilfe und Legende sind weg, die Arena nutzt das ganze Fenster, und die Seite scrollt nicht mehr.
- **Hilfe:** Steuerung mit der eigenen Tastenbelegung, alle Extras und die Regeln, erreichbar aus Menü und Pause.
- **Gamepad und Pfeiltasten:** Alle Menüs lassen sich mit Steuerkreuz, Stick oder Pfeiltasten bedienen; B oder Escape führt zurück. Nur den Raumcode tippt man weiter auf der Tastatur.
- **Online-Menü:** Während einer Online-Partie öffnen Escape, Start oder der Pause-Knopf ein Menü mit Einstellungen und Hilfe. Die Runde läuft dabei weiter.
- **Musik** spielt auch im Menü und wechselt mit der gewählten Arena.
- **Rundenende:** Wer noch auf die Knöpfe hämmert, startet nicht mehr aus Versehen die nächste Runde.
- **Entfernt:** Das Laden einer eigenen Musikdatei. Es war nur ohne eingebaute Musik erreichbar.

## v0.9.0 (Einstellungen)
- **Einstellungen:** Neuer Bildschirm mit Audio, Steuerung und Anzeige, erreichbar aus dem Menü und aus der Pause. „Zurück“ führt dorthin, wo man herkam. Alles bleibt im Browser gespeichert.
- **Lautstärke:** Musik und Effekte haben eigene Regler. Auf dem Einstellungsbildschirm spielt die Musik weiter, damit man sie hört. Auf Geräten, die die Lautstärke von Webseiten nicht regeln lassen, steht bei der Musik ein Schalter.
- **Tastaturbelegung:** Alle sechs Tasten je Spieler sind frei belegbar. Ist eine Taste schon vergeben, tauschen die beiden Aktionen. Escape bleibt immer Pause; Strg, Alt, Cmd, Tab und die F-Tasten gehören dem Browser.
- **Gamepads:** Lassen sich ausschalten oder je Spieler fest zuordnen. Trennt sich ein benutztes Gamepad, pausiert die lokale Runde.
- **Behoben:** Fiel das Gamepad von Spieler 1 aus, steuerte das zweite Gamepad plötzlich Spieler 1.
- **Vibration und Bildwackeln** haben getrennte Schalter.

## v0.8.0 (Deutsch und Englisch)
- **Zwei Sprachen:** Das Spiel gibt es auf Deutsch und Englisch. Die Sprache folgt dem Browser und lässt sich im Menü umschalten; die Wahl bleibt gespeichert. Übersetzt sind Menü, Kopfleiste, Meldungen, Online-Räume, Rangliste und Siegerkarte.
- **Englische Seite:** Unter `/en/` steht dieselbe Seite mit englischem Titel, englischer Beschreibung und eigenem Vorschaubild für geteilte Links. Beide Seiten verweisen per `hreflang` aufeinander.
- **Online:** Der Server schickt Meldungen und Fehler als Schlüssel statt als fertige deutsche Sätze, damit jeder Mitspieler seine Sprache sieht. Protokoll 4. Eine Seite, die noch von vor dem Update offen ist, bittet beim Online-Start ums Neuladen.
- **Aufrufzahlen:** Umami bekommt `/` und `/en/` getrennt gemeldet.

## v0.7.2 (Arena ohne aufgemalte Uhr)
- **Koi & Sakura:** Die im Arenabild aufgemalte Uhr „02:30“ über dem Tor ist weg. Dort ist jetzt das Dach durchgezogen; die echte Uhr steht in der Kopfleiste. Gilt auch für die Arenavorschau im Menü und die Siegerkarte.

## v0.7.1 (Spielerkarten)
- **Spielerkarten:** Das Katzenbild füllt die ganze Kartenhöhe. Daneben stehen Name, groß die Herzen und darunter die Power-ups als kleine Marken. Die Rolle (P1, CPU, DU) sitzt als Etikett auf dem Bild. Größen richten sich nach der Breite der Leiste; in der schmalsten Ansicht entfallen „RUNDE“, das CPU-Etikett und die Teamfarbe als Wort.

## v0.7.0 (Siegerkarte, Linkvorschau, Sicherheit)
- **Siegerkarte:** Nach einem eigenen Sieg lässt sich ein Bild mit Siegerkatze, Arena und Ergebnis speichern oder teilen, in Hochformat, Story und Querformat. Nach besonderen Runden (erster Sieg, Siegesserie, makellos, letzte Pfote, „Wild“, voller Online-Raum, neue Arena) wird sie hervorgehoben angeboten, höchstens einmal je Sitzung und alle 24 Stunden, abschaltbar. Alles entsteht im Browser; Rahmen und Schriftzug von Sol. Spezifikation: `docs/spec-teilen.md`.
- **Linkvorschau und Suche:** Beschreibung, Canonical, Open-Graph- und Twitter-Angaben, strukturierte Daten, Vorschaubild `/og.jpg`, `robots.txt`.
- **Symbol:** Favicon und Touch-Icon mit Cleo.
- **Aufrufzahlen:** Der Server meldet Seitenaufrufe an Umami, wenn `UMAMI_URL` und `UMAMI_WEBSITE_ID` gesetzt sind. Kein Skript in der Seite, keine IP-Adresse wird weitergegeben.
- **Sicherheit:** Die Content-Security-Policy erlaubt Skripte nur noch über ihre Hashes statt `'unsafe-inline'`. Neu: HSTS hinter dem TLS-Proxy, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `form-action 'none'`.
- **Barrierefreiheit:** Meldungen werden vorgelesen, das Spielfeld ist als Bild ausgezeichnet, Hinweis ohne JavaScript, Screen Shake und Rumble starten ausgeschaltet, wenn das System weniger Bewegung wünscht.

## v0.6.2 (Netcode)
- Der Server verarbeitet je Simulationsschritt genau eine Eingabe aus einer Warteschlange von höchstens drei. Vorher galt die zuletzt empfangene Richtung; trafen zwei Eingaben im selben Schritt ein, ging eine Bewegung verloren und die eigene Katze wurde sichtbar korrigiert. Gemessen mit bis zu 33 ms Jitter über 43 Sekunden: 2 statt 570 Korrekturen.
- Wartet keine Eingabe, läuft die Katze in der letzten Richtung weiter. Läuft die Warteschlange über, entfällt die älteste Bewegung, nie ein Wollknäuel oder Laser.
- Andere Katzen und der Hund werden 70 ms in der Vergangenheit zwischen zwei Snapshots dargestellt statt in 30 Sprüngen pro Sekunde. Der Takt kommt aus der Server-Simulationszeit, nicht aus der Ankunftszeit.
- Verbleibende Korrekturen der eigenen Katze klingen über rund 80 ms aus statt zu springen. Sprünge über mehr als ein Feld (Hund) bleiben Sprünge.
- Das Protokoll bleibt 3; die Bestätigung im Snapshot nennt jetzt die zuletzt verarbeitete statt der zuletzt empfangenen Eingabe.

## v0.6.1 (Integration von v0.6.0 ins Repository)
- Versionsnummer steht nur noch in `package.json`; der Build trägt sie in Seite und Server ein, `/healthz` meldet sie.
- v0.6.0 wurde parallel zur Deployment-Vorbereitung entwickelt und ist hier mit ihr zusammengeführt: `ws` 8.23.4, Content-Security-Policy, Verbindungslimit pro IP, komprimierte Auslieferung, Footer und `dist/index.html` bleiben erhalten.
- Alle Laufzeitgrafiken einschließlich der zwei neuen Weltbilder als WebP; Build 7,4 MiB mit allen fünf Musikstücken (das ursprüngliche v0.6.0-Paket: 17,9 MiB).
- Räume, in denen niemand mehr verbunden ist, halten nur eine Reconnect-Reservierung und werden verdrängt, sobald alle Raumplätze belegt sind. Vorher ließen sich alle Räume ohne offene Verbindung blockieren.
- Partikel sind reine Darstellung und werden im Browser aus `puff`-Ereignissen erzeugt statt in jedem Snapshot übertragen. Gemessen in einem Vier-Katzen-Match: 477 statt 1258 kbit/s je Client.
- `jsdom` als Entwicklungsabhängigkeit; die DOM-Tests laufen in `npm run test:all` mit.

## v0.6.0 (MVP für Playtests)
- Fünf spielbare Arenen: Koi & Sakura, Wohnzimmer, Tierarzt, Midnight Matsuri und Mochi Workshop. Jeweils eigener Pixel-Look, Hindernis-Sprites und eigenständiger Stereo-Soundtrack. Einheitliche Kollisions- und Power-up-Regeln für vergleichbare Spielbalance.
- Arena-Vorschau im Hauptmenü, Auswahl mit Maus/Tastatur oder Gamepad-D-Pad auf/ab; Zufall wechselt ohne unmittelbare Wiederholung. Online bestimmt der Host die Arena, der Server lost bei Zufall einmal pro Runde. Freie Räume im Spiel nutzen dieselbe Spielwelt.
- Online-Reconnect: 30 Sekunden Reservierung per zufälligem Sitzungstoken; automatische Wiederverbindung und Wiederaufnahme desselben Spielerplatzes, auch beim Neuladen im selben Tab. Die Runde läuft weiter, der Spieler bleibt angreifbar; nach Ablauf zählt der Platz als aufgegeben. Räume und Sitzungen sind im RAM und überleben keinen Serverneustart.
- Client-Prediction nur für die eigene Bewegung: feste 60-Hz-Eingaben, Server bestätigt Sequenzen in Snapshots, ausstehende Bewegung wird bei Korrekturen erneut berechnet. Bomben, Schaden, Drops und Rundenausgang bleiben serverautoritativ. Online-Remote-Katzen werden weiterhin per Snapshot angezeigt. Keine Garantie latenzfreier Darstellung bei schlechter Verbindung.
- Multiplayer-Protokoll 3: Frontend und Server zusammen deployen. Keine öffentliche globale Bestenliste, Konten, Matchmaking oder zusätzlichen weltabhängigen Gefahrenregeln im MVP.
- Prüfstatus: `npm run test:all` grün (Regeln, CPU, Musik, Räume, Reconnect, Prediction, DOM-Tests, echter WebSocket-Transport). Online-Match mit zwei Headless-Browsern unter der CSP geprüft. Vor öffentlichen Playtests auf dem Zielserver mit echten Controllern und realer Latenz testen.

## v0.5.3
- Neuer Originalsoundtrack "Moonlit Paws": 132 BPM, 24 Takte, ca. 44 Sekunden, Stereo. MIDI-/FM-artige Instrumente, E-Piano, warme Basslinie, weichere Drums und drei musikalische Abschnitte. Komprimierte MP3 eingebettet; deterministische Synthese mit WAV-Fallback.

## Nach v0.5.2 (Deployment-Vorbereitung)
- Laufzeitgrafiken als WebP: Build von rund 10 MiB auf 3,8 MiB; Auslieferung Brotli/gzip-komprimiert mit ETag statt `no-store`.
- `ws` auf 8.23.4 (behebt drei gemeldete Schwachstellen), Content-Security-Policy, Limit von 12 WebSocket-Verbindungen pro IP.
- Footer mit Links zu mycatisfat.de, orimora.com, Impressum und Datenschutz.
- Build-Ausgabe heißt versionsunabhängig `dist/index.html`.

## v0.5.2
- Optische Zentrierung aller Arcade-Button-Klassen über asymmetrisches Padding: Hauptaktionen 2 px höher, kleine Buttons und Moduswahl 1 px höher; mobil jeweils 1 px. Unveränderte Außenabmessungen.

## v0.5.1
- Weiterspielen-Beschriftung optisch um 2 px angehoben (mobil 1 px).

## v0.5 (Online-Alpha)
- Eigener, deterministisch komponierter 16-Bit-Chiptune-Loop "Koi & Sakura Rush" (148 BPM, 16 Takte, ca. 26 Sekunden), in den Build eingebettet. MUSIK AN/AUS unabhängig vom Effekt-Sound. Originalnoten und Synthese in tools/compose_arena.mjs.
- Symmetrische HUD-Karten mit flexiblen Statuswerten; Suris Karte verwendet dieselbe Struktur wie die anderen drei.
- Gemeinsame Spielregeln in src/rules.js: dieselbe Logik offline und im autoritativen Gameserver.
- Privater Online-Raum mit sechsstelligen Codes, 1–4 menschlichen Spielern, optional CPU-Auffüllung bis vier Katzen, Host startet/konfiguriert, Revanche. Erste Online-Variante nur Versus, ohne Matchmaking, Konten, Reconnect oder globale Rangliste. Die lokale Rangliste bleibt unabhängig.
- Node.js-WebSocket-Server mit 60-Hz-Simulation, 30-Hz-Snapshots, Eingabe- und Größenlimits, inaktiven Raum-Timeouts. Client-Prediction und Online-Latenzoptimierung noch nicht implementiert.
- Dockerfile für Coolify, Port 3000, Healthcheck /healthz; siehe docs/COOLIFY.md. Offline-HTML bleibt eigenständig spielbar.

## v0.4
- Kontinuierliche Spielerkoordinaten, automatische Spurwahl und Eckengleiten nach der lokalen Referenz Pfotenknall v4. Bewegung normal 3,5 Felder/s wie in der Referenz; sofortiger Stopp beim Loslassen und direkte Umkehr. CPU-Wegfindung bleibt kachelbasiert.
- Feste 60-Hz-Simulation, unabhängig von der Darstellung; Eingaben vor Simulationsschritten abgefragt. Bombenpassage nur für Katzen, die beim Legen auf demselben Feld standen.
- Zufälliger ganzzahliger Screen Shake ±2 native Pixel für 250 ms, ohne Zoom; HUD bleibt ruhig, Controller-Vibration bleibt erhalten.
- Separater Musikschalter mit Endlosschleife während der Runde. Die Soundtrackdatei konnte nicht aus dem Sound-Generator übertragen werden; MUSIK LADEN erlaubt eine eigene Audiodatei. Beim Build wird ein `assets/audio/arena.mp3`/`.ogg`/`.wav` automatisch eingebettet. Alternativ `arena.mp3` neben `index.html` auf dem Webspace.
- Statisches Webhosting: HTML als index.html hochladen; keine Abhängigkeiten oder Serverprozesse. Lokale Rangliste bleibt browsergebunden.

## v0.3.2
- Einheitliche Bitmap-Pixeltypografie für Menüs, HUD, Namen, Herzen, Texte, Legende, Auswahlanzeige und Meldungen. Native Dropdown-Listen bleiben browserabhängig.
- Lokale Rangliste nach Modus: Solo und Versus nach Katzen, Koop nach Teams; Siege und Remis werden pro abgeschlossener Runde gespeichert. Im Menü und nach der Runde über Rangliste oder Controller X erreichbar. D-Pad wechselt Kategorie, B geht zurück. Keine Online-Synchronisierung. Wenn localStorage blockiert ist, bleiben Werte nur für die Sitzung erhalten. Bei lokalen HTML-Dateien kann der Speicher vom Dateipfad abhängen.

## v0.3.1
- Buttons und Rundenuhr verwenden native 5x7-Bitmap-Glyphen mit ganzzahliger Skalierung und zugänglichen Textlabels.

## v0.3
- Charaktere Cleo, Leo, Suri und Kiana in verstärktem Chibi-Pixelstil; vier Richtungen pro Figur.
- Schrittanimation anhand der tatsächlichen Bewegung; Kopf bleibt vertikal stabil.
- Unveränderte v0.2-Sprites in `assets/concepts/cat-arcade-sheet-v2.png`; vorheriger HTML-Build und Source-ZIP bleiben erhalten.
- Spielmechanik bewusst unverändert in diesem Grafikschritt.

## v0.2 (gegenüber v0.1)
- Neu gezeichnete, reduzierte Katzen-Sprites mit größeren Köpfen und kleineren Körpern; stabile Körperposition bei Laufbewegung, animierte Pfoten.
- Direktere Bewegung, kontinuierliche Frame-Zeit, sofortige Richtungsumkehr, zuletzt gedrückte Taste hat Priorität.
- Gecachtes Arena-Rendering und HUD-Update nur bei Änderungen.
- Neues warmes 16-Bit-HUD mit selbst erstellter Meow Pixel Bitmap-inspirierter TTF-Schrift.
- Kurzer Screen Shake und entfernungsabhängige Gamepad-Vibration bei Wollwellen.
- Vorhandene Synth-Soundeffekte überarbeitet: kurze Layer, Noise-Impact und konsistente Pegel. Kein echter Meow-Sample oder Musiktrack eingebettet: Sound-Effekt-Generierung meldete moderation_blocked ohne detaillierte Ursache, die erfolgreiche Musikgenerierung konnte nicht lokal übertragen werden.
