# Meow Mayhem – Siegerkarten-Grafiken

Die sechs PNG-Dateien sind eigenständige transparente Pixelart-Assets für die Canvas-Siegerkarte. Es ist kein neuer Laufzeitcode enthalten.

## Ablagevorschlag

```
assets/share/
  logo-meow-mayhem.png
  frames/
    frame-koi-sakura.png
    frame-living-room.png
    frame-vet-clinic.png
    frame-midnight-matsuri.png
    frame-mochi-workshop.png
```

Die konkrete Ablage an AGENTS.md der Orca-Pipeline anpassen. Die Dateien in dieser ZIP liegen bereits in der passenden relativen Verzeichnisstruktur.

## Frames
Alle Rahmen sind native 96 × 96 Pixel, RGBA. Das Zentrum ist vollständig transparent und bleibt ungemalt. 
- Koi & Sakura: Kirschblüten, rosa und goldene Zierleiste
- Wohnzimmer: Wollknäuel, warmes Rosé und Holzfarben
- Tierarzt: Transport-Medizintasche, Türkis und Creme
- Midnight Matsuri: Papierlaternen, Nachtblau und Gold
- Mochi Workshop: Mochi auf Holztablett, Mint und Rosa

Jeder Rahmen ist als **9-Slice-Tile** mit genau 32 × 32 Pixeln pro Segment konzipiert.
Die vier Ecken bleiben unverändert, die vier Kanten werden bei ganzzahligem Maßstab entlang der jeweiligen Seite gekachelt. Den letzten Teil eines Kanten-Tiles bei Bedarf beschneiden. Das mittlere Segment bleibt leer. Nicht den gesamten 96-Pixel-Rahmen auf unterschiedliche Seitenverhältnisse strecken!

Native Skalierungsbeispiele:
- Hochformat 1080 × 1350: 3× oder 4×
- Story 1080 × 1920: 3× oder 4×
- Querformat 1200 × 630: 2× oder 3×

`imageSmoothingEnabled=false` verwenden. Die Siegerkatze(n) und das Arena-Motiv bleiben die vorhandenen Assets der jeweiligen Runde.

## Schriftzug
`logo-meow-mayhem.png` ist ein transparenter Arcade-Schriftzug mit 176 × 72 nativen Pixeln. Zentriert platzieren; empfohlen 4× im Hochformat und 3× im Querformat, ganzzahlig skalieren. Dieser Schriftzug ist dekorativ. Alle variablen Texte mit der vorhandenen eingebetteten Meow-Pixel-Schrift separat auf das Canvas zeichnen.

## Abgestimmte Textoptionen
- Erster Sieg! · Siegesserie! · Makellos! · Auf der letzten Pfote! · Wild gewonnen! · Volle Bude! · Arena erobert!
- Hashtag: #MeowMayhem
- Footer: meow.mycatisfat.de (keine weitere Adresse)
- Deckel: 24 Stunden
- Umsetzung des Codes erfolgt separat in Orca.

Dateigrößen aller sechs PNGs zusammen: 8.367 Bytes (~8,4 kB). Bei Base64-Einbettung rund 11,2 kB plus wenige Bytes für MIME-Präfixe. Keine externen Abhängigkeiten. Die Social-Media-Cover gehören NICHT in den Laufzeit-Build.
