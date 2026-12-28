# Feldlinien zeichnen

Web-App für den Physikunterricht: zeichnet elektrische Felder, Gravitationsfelder und Magnetfelder mit Feldlinien und auf Wunsch Äquipotentiallinien.

Alles steckt in einer Datei, `feldlinien.html`. Sie läuft im Browser, auch ohne Internet. Zeichnungen lassen sich speichern und wieder öffnen (`.json`), Bilder als SVG oder PNG übernehmen.

- **Magnetfeldlinien** sind geschlossen und laufen im Magneten weiter.
- **Elektrische Feldlinien** treffen senkrecht auf Metall.
- **Pfeile** sitzen auf den Linien, nicht an ihrem Ende.
- **Zoomen** mit Mausrad oder zwei Fingern, verschieben mit der rechten Maustaste oder zwei Fingern. Exportiert wird der sichtbare Ausschnitt.

Tests des Rechenkerns: `node --test tests/*.mjs`

Im Browser: <https://maphinf.de/feldlinien-zeichnen/> (`index.html` leitet nur auf `feldlinien.html` weiter)

## Lizenz

© 2026 Patrick Hetzel. Freie Software unter der GNU General Public License, Version 3 oder neuer (siehe `LICENSE`). Jeder darf das Programm nutzen, weitergeben und verändern. Wer es weitergibt, auch verändert, muss den Quellcode unter derselben Lizenz mitgeben und den Urheber nennen.
