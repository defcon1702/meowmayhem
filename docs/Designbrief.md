# Meow Mayhem · Designbrief v0.2

Originales, familienfreundliches 16-Bit-inspiriertes Arcade-Arenaspiel für den Browser. Keine übernommenen Spielfiguren, Karten, Musik oder Grafiken.

## Spielmodi
- Solo: Mensch gegen bis zu drei CPU-Katzen.
- Lokaler Koop: zwei Menschen als Team gegen CPU-Katzen; gemeinsame Kamera.
- Lokaler Versus: Mensch gegen Mensch, optional CPU-Plätze.
- Tastatur: zwei getrennte Belegungen. Gamepad: ein Controller pro Spieler, Steuerkreuz oder Stick und Aktionstaste. Gemischte Eingabe möglich.

## Art Direction
- Orthografische Draufsicht mit erhöhtem Blick auf Objektfronten, kein isometrisches Raster.
- 13 × 9 Felder als erster Test; einheitliche native Pixelgröße, scharfe Nearest-Neighbor-Skalierung.
- Katzen mit großen Köpfen und kleinen Körpern; Fußpunkt am Zellenmittelpunkt, Sprite darf leicht nach oben überstehen.
- Miso (Neva Masquerade), Mochi (orange getigert), Nori (schwarz), Yuzu (tricolor).
- Animationen: vier Blickrichtungen, Laufen, Idle, Treffer, Sieg. Charakterwerte zunächst gleich.
- Referenzen: assets/concepts/koi-sakura.png, midnight-matsuri.png, mochi-workshop.png, cat-direction-sheet.png, garden-atlas-concept.png. Das sind Entwürfe, keine pixelgenau geschnittenen Runtime-Sprites.

## Kernmechanik
- Aufladbare Wollknäuel ersetzen die typischen Bomben. Nach kurzer Zeit entsteht eine Wollwelle in vier Richtungen. Feste Hindernisse blockieren sie, zerstörbare Hindernisse werden entfernt.
- Mehr Knäuel, längere Wollwelle und Flinkheit sind klassische Power-ups. Fischsnack als modusspezifische Heilung bei mehreren Herzen.
- Laserpointer als aktivierbares Ablenkungs-Item: sichtbarer roter Punkt lockt gegnerische CPU-Katzen kurz an, sofern keine akute Gefahr vorliegt. Menschen behalten die Kontrolle; kein Zwang zur Bewegung.
- Hund als neutrale, vorangekündigte Arenagefahr: patrouilliert, bellt und schubst Katzen. Kein Tier erleidet ernsthafte Verletzungen.
- In Koop keine direkten Treffer gegen Partner durch eigene Wollwellen als anfängerfreundliche Voreinstellung; Friendly Fire später optional.
- CPU: sichtbare Gefahren vorhersagen, Ausweichpfade wählen, strategisch Knäuel platzieren; drei geplante Schwierigkeitsgrade.

## Welten
1. Koi & Sakura: Garten mit Pflanzkübeln, Steinlaternen, Koi und Katzenminze; erste Arena.
2. Wohnzimmer: Sofa, Kratzbaum, Kartons, Kissen, herunterfallende Spielzeuge.
3. Tierarzt: Transportboxen, Untersuchungstisch, Halskrause als kurzer Bewegungseffekt, Hund im Wartezimmer.
4. Midnight Matsuri: Laternenfest, Geschenkpakete.
5. Mochi Workshop: Süßigkeitenwerkstatt, Körbe und glasierte Fliesen.

Arenen teilen dieselben Grundregeln, aber besitzen später eigene Umgebungseffekte. Welten als getrennte Tile- und Regelkonfigurationen behandeln.

## Vertical Slice
Erst eine Arena; Bewegung, Kollision, Wollknäuel, Zerstörung, Power-ups, Rundenende, CPU, Koop, Versus und Gamepad. Danach Animationen, Spezialitems und Weltgefahren. Die Musik wird eigenständig komponiert.
