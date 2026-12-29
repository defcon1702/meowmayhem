# Musik in Meow Mayhem: Theorie, Funktionsweise, Erfahrungen

Stand: 2026-12-29. Dieses Dokument erklärt, wie der Soundtrack entsteht, welche Musiktheorie dahintersteckt und was beim Bau schiefging. Die Betriebsangaben zu den Dateien stehen in `assets/audio/README.md`.

## Ausgangsbefund

Der erste Soundtrack hatte kein wiederkehrendes Thema. Die Auswertung der Noten aller fünf Stücke ergab:

| Messung | Ergebnis | Folge |
|---|---|---|
| Takte, die ein Motiv wiederholen (auch versetzt) | 0 | nichts bleibt im Ohr |
| Anteil Akkordtöne an der Melodiedauer | 86 bis 94 % | die Melodie buchstabiert die Harmonie |
| Takte mit Melodieeinsatz auf der Eins | fast alle (22 von 24, 14 bis 16 von 16) | jeder Takt ist eine eigene kleine Phrase |
| Akkordwechsel | genau einer pro Takt | kein harmonischer Puls |
| Schlagzeug und Bass | 24 Takte dasselbe Muster | keine Gliederung |
| Schleifenlänge | 41 bis 47 Sekunden | eine Runde hört sie viermal |
| Energie über 1 kHz | 0,7 bis 3,2 % | dumpf, Hi-Hat unhörbar |
| Lautheitsumfang | 1,0 bis 1,5 LU | keine Dynamik |

Gemessen wurde mit Skripten, die die Notenlisten auswerten, und mit FFmpeg (`ebur128`) an den MP3-Dateien. Der Assistent, der die Musik schreibt, kann nicht hören. Jedes Urteil über den Klang kommt deshalb von Sebastian.

## Theorie in fünf Schichten

### 1. Thema und Motiv

Ein Motiv ist die kleinste wiedererkennbare Einheit, meist ein bis zwei Takte. Einprägsam wird es durch Wiederholung und Abwandlung. Die gängigen Abwandlungen sind:

- **Sequenz:** dieselbe Figur auf einer anderen Tonstufe.
- **Fragment:** nur der Kopf des Motivs, der Rest bleibt offen.
- **Antwort:** eine zweite Stimme füllt die Lücke, die das Motiv lässt.

Jun Chikuma (Bomberman) baut nach der Analyse von Cook aus Bausteinen von 2 bis 8 Takten Formen wie AAB. Koji Kondo komponiert nach eigener Aussage vom Bewegungsrhythmus des Spiels aus; das Mario-Thema lebt von Synkopen, also Betonungen neben dem Schlag.

Für die Führung einer Melodie gilt als Faustregel: überwiegend Schritte, wenige Sprünge, und nach einem Sprung kehrt die Linie um. Huron zeigt, dass Hörer genau das erwarten.

### 2. Tonart und Modus

Ein Modus ist eine Tonleiter mit eigener Färbung. Entscheidend ist jeweils ein einziger Ton, der von Dur oder Moll abweicht.

| Modus | Kennton | Wirkung | Verwendung im Spiel |
|---|---|---|---|
| Mixolydisch | kleine Septime in Dur (in G: F statt Fis) | verspielt, bluesig | Wohnzimmer |
| Dorisch | große Sexte in Moll (in d: H statt B) | treibend, hell für Moll | Koi & Sakura |
| Lydisch | übermäßige Quarte in Dur (in C: Fis statt F) | schwebend, süß | Mochi Workshop |
| Harmonisch Moll | großer Leitton in Moll (in a: Gis) | gespannt, dramatisch | Tierarzt |
| Moll-Pentatonik | fünf Töne ohne Halbtonschritt | volksliedhaft, fernöstlich | Midnight Matsuri |

Bomberman-Stücke stehen laut den Transkriptionen bei Hooktheory oft mixolydisch.

### 3. Harmonik

Die Akkorde eines Stücks kommen zunächst aus seiner Tonleiter. Spannung entsteht durch Akkorde, die dort nicht hingehören:

- **Entlehnte Akkorde:** ♭VI und ♭VII aus der gleichnamigen Molltonart. Die Folge ♭VI–♭VII–I ist die Sieg-Formel der Spielmusik („Mario-Kadenz“). Die Fanfare des Spiels benutzt sie: As-Dur, B-Dur, C-Dur.
- **Dominante:** der Dur-Akkord auf der fünften Stufe zieht zum Grundton zurück. Am Ende des Zwischenspiels führt er ins Thema.
- **Neapolitaner:** der Dur-Akkord einen Halbton über dem Grundton (in a-Moll: B-Dur). Er klingt nach Schreck und steht im Tierarzt-Stück vor der Dominante.
- **Rückung:** das ganze Stück springt höher. Sie steigert, braucht in einer Schleife aber einen auskomponierten Rückweg, sonst fällt der Schleifenpunkt als Absturz auf.

Die Folge i–♭VI–♭VII (in d-Moll: d, B, C) liegt jetzt unter dem Thema von Koi & Sakura.

### 4. Form und Schleife

Laut „Rethinking the Audio Loop in Games“ sind zwei Durchläufe einer Schleife unkritisch, drei bis fünf fallen auf. Eine Runde dauert 150 Sekunden. Die Stücke laufen deshalb 60 bis 73 Sekunden und haben drei Teile:

- **Thema (A):** kehrt dreimal wieder, jedes Mal voller besetzt.
- **Mittelteil (B):** andere Akkorde, längere oder anders rhythmisierte Linie.
- **Zwischenspiel (C):** ausgedünnt, baut über zwei Takte Schlagzeug ins Thema zurück.

Ein Vorspann liegt vor der Schleife und erklingt nur einmal.

### 5. Vortrag

Eine Notenliste ohne Vortrag klingt mechanisch. Das Regelsystem der KTH Stockholm beschreibt, was Musiker unbewusst tun. Drei Regeln daraus stecken im Generator:

- **Phrasenbogen:** über vier Takte steigt die Lautstärke an und fällt wieder.
- **Hohe Töne lauter:** etwa 3 dB je Oktave.
- **Artikulation:** kurze Töne werden abgesetzt, lange gehalten, betonte Synkopen bekommen einen Akzent.

Zufälliges Verwackeln von Zeit und Lautstärke („Humanize“) bemerken Hörer laut der Studie „Timing Forget the Timing“ kaum. Strukturierte Abweichung wirkt.

## Klang: FM-Synthese

Alle Instrumente entstehen aus Frequenzmodulation mit zwei Sinusschwingungen. Der Träger gibt die Tonhöhe, der Modulator verbiegt dessen Phase. Zwei Stellgrößen bestimmen die Klangfarbe:

- **Verhältnis** von Modulator- zu Trägerfrequenz. 1 klingt blechbläserartig, 2 hohl wie ein Rohrblatt, 3,5 oder 4 glockig, 14 ergibt das metallische Klicken eines E-Pianos.
- **Index**, also die Stärke der Modulation. Ein Index, der nach dem Anschlag schnell fällt, klingt gezupft oder geschlagen. Ein Index, der langsam steigt, klingt gestrichen.

Schlagzeug besteht aus Sinus mit fallender Tonhöhe (Bassdrum, Toms) und gefiltertem Rauschen (Snare, Hi-Hat, Becken). Ein Stereo-Echo mit Rückkopplung gibt Leitstimme und Akkorden Raum.

Bass und Schlagzeug klingen in allen Stücken gleich. Das hält den Soundtrack zusammen; Kondo unterscheidet Welten nach eigener Aussage ebenfalls über die Instrumentierung.

## Funktionsweise im Repository

### Generator (`tools/compose.mjs`)

Ein Stück ist eine Datenstruktur aus Abschnitten. Jeder Takt hat zwei Akkorde, eine Melodie und eine Antwortstimme:

```js
{ ch: 'Dm Dm', l: '0 D5 1.5,1.5 F5 .5,2 A5 2', c: '0 A4 2,2 F4 2' }
```

Jede Note steht als „Position im Takt, Tonname, Länge“, alles in Schlägen. Der Ablauf:

1. `arrange()` legt zu jedem Takt Bass, Akkorde, Arpeggio, Fläche und Schlagzeug aus benannten Mustern an und wendet die Vortragsregeln auf die Melodie an.
2. `synth()` rechnet jede Note als FM-Klang in einen Stereopuffer. In der Schleife laufen Ausklang und Echo über das Ende hinaus in den Anfang.
3. `renderPiece()` hängt Vorspann, Schleife und die ersten 0,2 Sekunden der Schleife aneinander.
4. FFmpeg misst die Lautheit, bringt jedes Stück auf −16 LUFS und schreibt MP3.
5. Die Schleifenpunkte landen in `assets/audio/tracks.json`.

`tests/compose.mjs` prüft die Noten: Form, Schleifenlänge, Stimmführung (die Antwortstimme liegt unter der Melodie und reibt sich nicht lange mit ihr), Dynamik und die Übereinstimmung mit `tracks.json`.

### Abspielen (`src/music.ts`)

Die Seite spielt über Web Audio. Ein `AudioBufferSourceNode` läuft mit `loopStart` und `loopEnd` aus `tracks.json`; alles davor ist der Vorspann. Das Modul entscheidet in jedem Bild aus vier Angaben, was klingt:

| Angabe | Wirkung |
|---|---|
| Bildschirm | Menüs spielen das Menüstück, die Runde das Stück der Arena, Pause und Ergebnis schweigen |
| Arena | bestimmt das Stück der Runde |
| Rundenuhr | bei 30 Sekunden: Signal, danach dasselbe Stück 12 % schneller und höher |
| Einstellungen | Lautstärke und Schalter |

Am Rundenende spielt die Fanfare. Eine Pause merkt sich die Stelle im Stück.

## Erfahrungen

1. **Das Thema entscheidet.** Die größte Schwäche des ersten Soundtracks ließ sich zählen: null wiederholte Motive.
2. **Ein Leitmotiv ist kein Thema.** Die zweite Fassung gab allen fünf Stücken dasselbe Motiv im selben Rhythmus auf Takt 1. Sebastians Urteil: deutlich besser, aber die Stücke klingen im Grundthema gleich. Ein gemeinsames Motiv taugt als Zitat, jedes Stück braucht ein eigenes Thema mit eigenem Rhythmus. Seit 0.28.0 hat jede Arena eines; das gemeinsame Motiv kommt je Stück nur noch einmal als Zitat vor. Ein Test prüft, dass keine zwei Themen im selben Rhythmus beginnen.
3. **Ein Effekt auf jedem Ton nervt.** Die Leitstimme des Menüstücks rutschte in jeden Ton hinein und klang wie Miauen. Nach kurzer Zeit störte es. Jetzt trägt ein Vibraphon die Melodie, und die Katze antwortet nur in den Lücken.
4. **Schleifenpunkte in Proben rechnen.** Auf Millisekunden gerundete Schleifenpunkte lagen bis zu 23 Proben daneben; die Naht hätte geknackt. Der Generator schreibt sie jetzt probengenau.
5. **Dekoder verschieben MP3 um Millisekunden.** Die Schleifenpunkte liegen deshalb 0,1 Sekunden innerhalb eines Nachlaufs, in dem sich die Musik exakt wiederholt.
6. **Messen ersetzt Hören nicht.** Spektrum, Lautheit und Stimmführung lassen sich prüfen. Ob ein Thema trägt, zeigt nur das Ohr. Sebastians Messlatte sind Tyrian und Chris Hülsbecks Turrican.

## Quellen

Die Bücher von Phillips, Collins und Sweet waren nur über Sekundärquellen greifbar.

- Koji Kondo, GDC-Vortrag: <https://www.gamedeveloper.com/game-platforms/gdc-koji-kondo-s-interactive-musical-landscapes>
- Cook, Analyse der Musik von Jun Chikuma (Faxanadu), Music Theory Online 29.3: <https://www.mtosmt.org/issues/mto.23.29.3/mto.23.29.3.cook.php>
- Hooktheory, Transkriptionen zu Jun Chikuma (nutzergepflegt): <https://www.hooktheory.com/theorytab/artist/jun-chikuma>
- Synkopen im Mario-Thema: <https://kotaku.com/syncopation-in-the-super-mario-bros-theme-5494630>
- Rezension zu Huron, melodische Erwartung, Music Theory Online 15.3: <https://mtosmt.org/issues/mto.09.15.3/mto.09.15.3.aversa.php>
- Mario-Kadenz: <https://gamemusictheory.blogspot.com/2011/04/mario-cadence.html>
- Modale Schemata, Open Music Theory: <https://viva.pressbooks.pub/openmusictheory/chapter/modal-schemas/>
- Rethinking the Audio Loop in Games: <https://gamedeveloper.com/audio/rethinking-the-audio-loop-in-games>
- Winifred Phillips über Variation und Fragmentierung von Themen: <https://gamedeveloper.com/audio/variation-and-fragmentation-in-game-music-game-composers-and-the-importance-of-themes-pt-3->
- Hurry Up in den Mario-Spielen: <https://www.mariowiki.com/Hurry_Up!>
- Adaptive Musik, Begriffe (Audiokinetic): <https://blog.audiokinetic.com/about-dynamic-music-design-part-1-design-classification/>
- Platz für Effekte in der Mischung (Audiokinetic, Baldur's Gate 3): <https://www.audiokinetic.com/baldurs-gate-3-rolling-for-audio-alchemy>
- KTH-Regeln für musikalischen Vortrag: <https://www.speech.kth.se/music/performance/performance_rules.html>
- Timing Forget the Timing: <https://www.academia.edu/49227033/Timing_Forget_the_Timing>
- Yuzo Koshiro im Interview (FM und Club-Grooves): <https://daily.redbullmusicacademy.com/2014/09/yuzo-koshiro-interview>
