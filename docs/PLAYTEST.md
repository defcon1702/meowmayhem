# Meow Mayhem 0.6.0 – MVP-Playtest

## Vor Freigabe auf der Zielumgebung
- [ ] `npm ci`, `npm test`, `npm run test:transport` erfolgreich.
- [ ] Docker/Coolify-Healthcheck liefert 200; HTTPS und WebSocket funktionieren.
- [ ] Alle fünf Arenen aus dem Hauptmenü wählen, starten, Revanche, Zufall.
- [ ] Einstellungen aus Menü und Pause: Lautstärke Musik/Effekte, Tasten neu belegen, Gamepad fest zuordnen, ausschalten und mitten in der Runde trennen. Auf dem iPhone: Schalter statt Regler bei der Musik.
- [ ] Alle Menüs nur mit dem Gamepad bedienen, auch aus der Pause und während einer Online-Partie.
- [ ] Weltmusik passt zur Arena und wechselt im Menü mit der Auswahl.
- [ ] Solo (1–3 CPUs), lokaler Koop und lokaler Versus mit Tastatur/Controllern.
- [ ] Zwei Browser in einem privaten Raum: Host wählt Arena, beide sehen dieselbe Welt.
- [ ] Netzverbindung eines Clients unterbrechen / Tab neu laden: innerhalb 30 Sekunden dieselbe Katze, nach Ablauf Aufgabe; Host kann erneut starten.
- [ ] Bewegung bei realer Online-Latenz: Blick auf Richtungswechsel, Wandkontakt, Bomben und seltene Positionskorrekturen.
- [ ] UI auf 1280×720 und 1920×1080, mobile Ansicht (nicht Touch-Steuerung).
- [ ] Kurzer CPU-Balance-Test in easy/normal/hard.

## Fragen für Spielende
1. Hat sich die Steuerung unmittelbar angefühlt? In welchem Modus?
2. Welche Arena ist dein Favorit und warum?
3. Waren Wollwellen, Hindernisse und Power-ups gut erkennbar?
4. Wie passend sind Musik, Effekte und Screen Shake? Zu laut oder zu schwach?
5. Ist der Online-Raum leicht verständlich? Gab es Lags oder Verbindungsabbrüche?
6. Was macht am meisten Spaß? Was würde dich davon abhalten, nochmals zu spielen?

## Umfang
Fünf Arenen, bis zu vier Katzen, Offline-Spiel, lokale Rangliste und Online-Versus.
Die Arenen unterscheiden sich visuell und musikalisch, nicht durch neue exklusive Gameplay-Regeln.
Online-Räume und Reconnect-Sitzungen sind flüchtig (Serverneustart beendet sie).
Globale Rangliste, Accounts, öffentlicher Matchmaker und weitere Weltgefahren fehlen absichtlich.
