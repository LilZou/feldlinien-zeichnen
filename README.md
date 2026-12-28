# Feldlinien zeichnen

Web-App für den Physikunterricht: zeichnet elektrische Felder, Gravitationsfelder und Magnetfelder mit Feldlinien und auf Wunsch Äquipotentiallinien.

Alles steckt in einer Datei, `feldlinien.html`. Sie läuft im Browser, auch ohne Internet. Zeichnungen lassen sich speichern und wieder öffnen (`.json`), Bilder als SVG oder PNG übernehmen.

- **Magnetfeldlinien** sind geschlossen und laufen im Magneten weiter.
- **Elektrische Feldlinien** treffen senkrecht auf Metall.
- **Pfeile** sitzen auf den Linien, nicht an ihrem Ende.

Tests des Rechenkerns: `node --test tests/*.mjs`
