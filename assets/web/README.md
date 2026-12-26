# Dateien für Browser und Linkvorschau

Der Server liefert diese Dateien neben der Seite aus; sie sind nicht in die HTML-Datei eingebettet (Ausnahme: `favicon.png` zusätzlich als Data-URL, damit auch die Offline-Datei ein Symbol hat).

| Datei | Größe | Zweck | Quelle |
|---|---|---|---|
| `favicon.png` | 64 × 64 | Browser-Symbol, auch unter `/favicon.ico` | Spielsprite Cleo, 2-fach |
| `apple-touch-icon.png` | 180 × 180 | Symbol auf dem Home-Bildschirm | Spielsprite Cleo, 6-fach auf `#21162e` |
| `og.jpg` | 1200 × 630 | Vorschaubild beim Teilen des Links | `assets/concepts/key-art.png`, Schriftzug aus `assets/share/` |
| `og-en.jpg` | 1200 × 630 | dasselbe mit englischem Text für `/en/` | wie `og.jpg` |

Die Bilder wurden einmalig in einem Browser auf einem Canvas mit der Meow-Pixel-Schrift zusammengesetzt. Ändert sich Key-Art oder Schriftzug, müssen sie neu erzeugt werden.
