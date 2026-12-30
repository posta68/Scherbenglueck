# Scherbenglück

Ein kleines Browserspiel im Y2K-Stil: Die Waschbären Flip und Disco kleben eine zerbrochene Marmorvase mit den Klebern Sorgsam, Vertrauen und Kommunikation. Am Ende wird daraus eine neue Vase.

## Auf GitHub Pages veröffentlichen

1. Auf GitHub ein neues, öffentliches Repository anlegen.
2. „Add file“ → „Upload files“ wählen und den **Inhalt** dieses Ordners hineinziehen. `index.html` muss direkt auf der obersten Ebene liegen, zusammen mit den Ordnern `css`, `js` und `fonts`.
3. „Commit changes“ klicken.
4. „Settings“ → „Pages“ öffnen. Bei „Source“ „Deploy from a branch“ wählen, dann Branch `main` und Ordner `/ (root)`, und speichern.
5. Nach ein bis zwei Minuten läuft das Spiel unter `https://DEIN-NAME.github.io/DEIN-REPOSITORY/`.

Zum Ausprobieren ohne GitHub: `index.html` doppelklicken.

## Was steht wo?

| Datei | Inhalt |
| --- | --- |
| `index.html` | Seite, Knöpfe, Anleitung |
| `css/style.css` | Farben, Schriften, Bedienteil |
| `js/game.js` | Spielablauf und Texte der Waschbären, Malfarben (`POTS`) |
| `js/vase.js` | Vasenform, Bruchmuster, Marmor, die drei Kleber (`GLUES`) |
| `js/raccoon.js` | Zeichnung der Waschbären |
| `js/room.js` | Zeichnung des Raums |
| `js/sound.js` | Klänge |

Das Spiel lädt nichts von fremden Servern und speichert keine Daten. Die Schriften Gugi (um Umlaute ergänzt) und Chakra Petch stehen unter der SIL Open Font License, siehe `fonts/`.
