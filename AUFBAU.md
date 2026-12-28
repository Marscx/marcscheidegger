# Den Code verstehen

Diese Seite erklärt, wie die Website gebaut ist. Wie man Inhalte ändert und veröffentlicht,
steht in der [README](README.md).

## Die Grundidee

Der Webserver liefert nur fertige Dateien aus, er rechnet nichts. Die fertigen Seiten entstehen
vorher auf dem Mac:

```
konzerte.py   → konzerte.json  ─┐
instagram.py  → instagram.json ─┼→  build.py  →  index.html, projekte.html, …
Listen in build.py ────────────┘            →  css/site.css (aus src/site.tailwind.css)
```

Darum gilt: **Erzeugte Dateien nie von Hand ändern.** Beim nächsten `python3 build.py` wären die
Änderungen weg.

## Die Dateien

| Datei | Aufgabe | selbst ändern? |
|---|---|---|
| `build.py` | Alle Inhalte und der Bauplan jeder Seite | ja |
| `src/site.tailwind.css` | **Wie** es aussieht | ja |
| `js/site.js` | Menü, Konzerte ausblenden, Videos, Hörproben, Jukebox | ja |
| `js/zentrale.js` | Übemappe eingebettet in Marcs SuS-Seite (Projekt Bibliothek), dazu die Rückfrage vor dem Löschen | ja |
| `js/mappe-seite.js` | Die Seite «Übemappe»: öffnen, anzeigen, Übeplan | ja |
| `js/lektion.js` | Lektion festhalten: Rückblick, Lernziele, Auftrag, Text für Eleno | ja |
| `js/material.js` | Einträge aus der Bibliothek (bibliothek.marcscheidegger.ch) in der Mappe, mit ihren Links, und die Liste «Stücke und Inhalte» im Reiter «Üben» | ja |
| `js/blaetter.js` | Arbeitsblätter in der Mappe, Übergabe an den Baukasten (Gegenseite: `blattdatei.js` im Projekt CAGEDSystem); hält ein Blatt bereit, bis die Mappe gewählt ist | ja |
| `js/faden.js` | Reiter «Auf einen Blick» und «Roter Faden»: was dran ist, letzte Lektionen, Vorschläge | ja |
| `js/uebersicht.js` | Übersicht über mehrere offene Mappen, eine Zeile pro Person | ja |
| `js/gespraech.js` | Schülergespräch und Schuljahr-Übersicht in der Übemappe | ja |
| `js/lernziele.js` | Alle Lernziele der Lernlandkarte | nein, Kopie aus dem Projekt CAGEDSystem |
| `js/mappe.js` | Lesen, Speichern und Teilen der Mappe | in allen Übe-Tools gleich |
| `konzerte.py`, `instagram.py` | Termine und Beiträge holen | selten |
| `.htaccess` | Regeln für den Webserver | selten |
| `*.html`, `css/site.css` | Ergebnis von `build.py` | nein |
| `konzerte.json`, `instagram.json` | Ergebnis der beiden Hol-Skripte | nein |

## Lesereihenfolge

1. `build.py`, der Text ganz oben und die Listen `NAV`, `P`, `CLIPS`, `TRACKS`: Das sind die Inhalte.
2. `build.py`, die Funktion `page`: der Rahmen, den jede Seite bekommt.
3. `build.py`, `project_row`: Wie wird aus einem Eintrag der Liste `P` eine Band-Darstellung?
4. `js/site.js`: kurz und gut zum Einstieg ins JavaScript.
5. `konzerte.py`: Termine aus einer fremden Seite herauslesen.
6. `js/mappe-seite.js`, `js/lektion.js`, `js/faden.js` und `js/gespraech.js`: der anspruchsvollste Teil.

## Wie die Übemappe funktioniert

Die Mappe ist eine Datei im Format JSON (Text mit Listen und Feldern). Die Seite `mappe.html`
liest sie **im Browser**, zeigt sie an und schreibt Änderungen in eine neue Datei. Nichts geht an
den Server.

```
Datei wählen  →  mappe.js prüft sie  →  mappe-seite.js zeigt die fünf Reiter, Journal und Übeplan
                                     →  faden.js zeigt die Übersicht über die Lektionen
                                     →  uebersicht.js zeigt eine Zeile pro Person, wenn mehrere offen sind
                                     →  lektion.js zeigt das Formular der Lektion
                                     →  gespraech.js zeigt Schuljahr und Schülergespräch
```

## Wörter, die oft vorkommen

| Im Code | Bedeutet |
|---|---|
| `def` / `function` | ein Rezept, das man aufrufen kann |
| `const`, `let` | ein Name für einen Wert (`let` darf sich ändern) |
| `(x) => …` | kurze Schreibweise für eine Funktion |
| `f"…{x}…"`, `` `…${x}…` `` | Text, in den der Wert von x eingesetzt wird |
| `[ … ]`, `{ … }` | Liste, Eintrag mit Feldern |
| `.map()`, `.filter()`, `.reduce()` | Liste umwandeln, aussortieren, zusammenzählen |
| `a ? b : c` | wenn a, dann b, sonst c |
| `addEventListener('click', …)` | «wenn geklickt wird, tu dies» |
| `try … except` / `catch` | versuchen; bei einem Fehler anders weitermachen |

## Zum Ausprobieren

```
python3 build.py
php -S localhost:8090
```

Danach http://localhost:8090 öffnen.

| Versuch | Wo |
|---|---|
| Ein Konzert von Hand eintragen | `KONZERTE_VON_HAND` in `build.py` |
| Andere Akzentfarbe | die vier Zeilen `--color-akzent-…` in `src/site.tailwind.css` |
| Startseite zeigt mehr Konzerte | `konzerte(limit=5)` in `build.py` |
| Lernziele im Schülergespräch | `lernziele.js` im Projekt CAGEDSystem, danach nach `js/` kopieren. `KATALOG` in `js/gespraech.js` ist nur noch für ältere Gespräche da (nicht ändern) |

Rückgängig machen geht mit `git checkout -- .`. Achtung: Das verwirft alle Änderungen im
Projekt, die noch nicht mit Git festgehalten (committet) sind.
