# Instagram-Feed auf der Startseite einrichten

Die Startseite zeigt die 6 neusten Beiträge von **@marscx**. `instagram.py` holt sie über die
offizielle Instagram-Schnittstelle, speichert die Bilder in `img/insta/` und schreibt
`instagram.json`. Die Bilder kommen so von marcscheidegger.ch selbst – kein Tracking,
Instagram sieht die Besucher erst, wenn jemand auf ein Bild klickt.

Solange keine `instagram.json` existiert, fehlt der Abschnitt auf der Startseite einfach.

## Einmal einrichten (ca. 15 Minuten)

Meta ändert die Menüs gelegentlich – die Begriffe unten können leicht anders heissen.

1. **Professionelles Konto** (kostenlos): In der Instagram-App → Profil → ☰ →
   «Kontotyp und Tools» → «Zu professionellem Konto wechseln» → **Creator** (Ersteller).
   Beiträge und Follower bleiben gleich.
2. **Meta-App anlegen**: auf [developers.facebook.com](https://developers.facebook.com/) mit
   deinem Facebook-/Meta-Konto anmelden → «Meine Apps» → «App erstellen».
   Als Anwendungsfall «Nachrichten und Inhalte auf Instagram verwalten» wählen
   (englisch: *Manage messaging & content on Instagram*). App-Name z. B. «marcscheidegger.ch».
3. In der App: **Instagram → «API-Einrichtung mit Instagram-Login»**
   (*API setup with Instagram login*) → bei «Zugriffsschlüssel generieren»
   (*Generate access tokens*) **dein Konto @marscx hinzufügen**, mit Instagram anmelden,
   Zugriff erlauben → **«Token generieren»** und den langen Schlüssel kopieren.
   Die App muss dafür nicht veröffentlicht werden – sie liest nur dein eigenes Konto.
4. **Schlüssel ablegen**: Im Ordner `marcscheidegger` eine Textdatei **`.instagram-token`**
   anlegen und nur den Schlüssel hineinkopieren (eine Zeile). Am einfachsten im Terminal:

   ```bash
   cd ~/Sites/Claude/marcscheidegger && pbpaste > .instagram-token && chmod 600 .instagram-token
   ```

   Die Datei ist von Git ausgeschlossen (`.git/info/exclude`) und kommt nie online.
   **Den Schlüssel nie in einen Chat, eine Mail oder ins Git kopieren** – er gibt Lesezugriff
   auf dein Instagram-Konto.
5. **Testen**: `python3 instagram.py && python3 build.py` – danach Startseite ansehen,
   committen und pushen.

## Danach

- `instagram.py` läuft wöchentlich zusammen mit `konzerte.py` und erneuert den Schlüssel
  selbst (er gilt jeweils 60 Tage). Läuft es länger als 60 Tage nicht, Schritt 3–4 wiederholen.
- Schlüssel ungültig machen: in der Meta-App den Zugriff entfernen oder in Instagram unter
  «Einstellungen → Website-Berechtigungen → Apps und Websites» die App entfernen.
- Weniger oder mehr Beiträge: `ANZAHL` oben in `instagram.py` ändern.
