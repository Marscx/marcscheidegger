"""Erzeugt alle HTML-Seiten von marcscheidegger.ch.

SO FUNKTIONIERT DIE WEBSITE
---------------------------
Die Website besteht aus fertigen HTML-Dateien (index.html, projekte.html …), die der
Webserver einfach ausliefert – ohne Datenbank, ohne WordPress. Damit Kopf- und
Fusszeile auf allen Seiten gleich sind und Inhalte nur an einer Stelle stehen,
werden die HTML-Dateien von diesem Skript erzeugt.

    build.py  ──erzeugt──▶  index.html, projekte.html, chronologie.html, lernen.html,
                            kontakt.html, impressum.html, datenschutz.html, 404.html

Die HTML-Dateien deshalb NIE direkt bearbeiten – Änderungen gehen beim nächsten
Durchlauf verloren. Immer hier ändern und dann im Terminal ausführen:

    python3 build.py

Weitere Dateien:
    css/site.css   Aussehen – wird aus src/site.tailwind.css erzeugt, nie direkt ändern
    js/site.js     Kleine Funktionen im Browser (Handy-Menü, Konzerte, Videos, Hörproben)
    .htaccess      Regeln für den Webserver (Weiterleitungen, HTTPS, Sperren)
    img/           Bilder

AUFBAU DIESER DATEI
-------------------
1. Grundeinstellungen und Bausteine (Navigation, Icons, Seitenrahmen)
2. Inhalte als Listen: Projekte, Clips, Hörproben, Konzerte
3. Funktionen, die aus den Listen HTML machen
4. Die einzelnen Seiten (Projekte, Chronologie, Home, Lernen, Kontakt, Rechtliches, 404)

Was du am häufigsten änderst:
    neue Konzerte          → python3 konzerte.py (liest die Band-Websites), Ausnahmen in KONZERTE_VON_HAND
    neue Station / Band    → Liste P (Projekte)
    neues Video            → Liste CLIPS
    neue Hörprobe          → Liste TRACKS
    Texte einer Seite      → Abschnitt der jeweiligen Seite weiter unten
"""
# Lesehilfe: def = eine Funktion (ein Rezept) festlegen · f"…{x}…" setzt den Wert von x in den
# Text ein · """…""" = Text über mehrere Zeilen · [… for … in …] = aus einer Liste eine neue bauen.
# Die vier Bibliotheken kommen mit Python mit, installieren muss man nichts.
import html, os, re, subprocess

# =============================================================================
# 1. GRUNDEINSTELLUNGEN UND BAUSTEINE
# =============================================================================

# Ordner, in den die HTML-Dateien geschrieben werden (= Ordner dieser Datei)
OUT = os.path.dirname(os.path.abspath(__file__))

# Cache-Version: Browser merken sich CSS/JS lange. Wird diese Zahl erhöht, hängt an
# den Links ein neues "?v=…" und alle Besucher laden die geänderte Datei neu.
# → Nach jeder Änderung an site.css oder site.js um 1 erhöhen.
V = 47

# Hauptnavigation oben: (Datei, Beschriftung) – Reihenfolge = Reihenfolge im Menü
NAV = [("index.html", "Home"), ("projekte.html", "Projekte"), ("chronologie.html", "Chronologie"),
       ("lernen.html", "Lernen"), ("kontakt.html", "Kontakt")]

# E() macht Text HTML-sicher: aus "&" wird "&amp;", aus "<" wird "&lt;" usw.
E = html.escape
# Markiert im Menü die Seite, auf der man gerade ist (wird per CSS hervorgehoben)
CUR = ' aria-current="page"'

# --- Icons -------------------------------------------------------------------
# Alle Icons sind kleine SVG-Grafiken direkt im Code (keine externen Icon-Dienste,
# damit beim Seitenaufruf keine Daten an Dritte gehen). "currentColor" bedeutet:
# das Icon nimmt die Textfarbe an, die im CSS festgelegt ist.
MAIL_ICON = ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
             'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
             '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>')

def icon(inner):
    """Verpackt die Zeichnung eines Icons in einen einheitlichen SVG-Rahmen (24×24, Strichstärke 1.8)."""
    return ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{inner}</svg>')

ICONS = {
    "instagram": icon('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/>'
                      '<circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>'),
    "youtube": icon('<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z" fill="currentColor"/>'),
    "linkedin": icon('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 11v6M8 7.5v.01M12 17v-6M12 13.5a2.5 2.5 0 0 1 5 0V17"/>'),
    "x": icon('<path d="M4 4h4.5L20 20h-4.5z"/><path d="M19.5 4l-6.6 7.5M11.1 12.5 4.5 20"/>'),
    "mail": MAIL_ICON,
}

# --- Social Media ------------------------------------------------------------
# (Icon-Name, Beschriftung, Link). Erscheint als Icon-Reihe in der Fusszeile jeder
# Seite und als Liste auf der Kontaktseite (dort ohne E-Mail, die hat eine eigene Karte).
# Neuen Kanal hinzufügen: Zeile ergänzen und oben in ICONS ein passendes Icon anlegen.
SOCIAL = [
    ("instagram", "Instagram", "https://www.instagram.com/marscx/"),
    ("youtube", "YouTube", "https://www.youtube.com/watch?v=AC6F9rHJwL4"),
    ("linkedin", "LinkedIn", "https://www.linkedin.com/in/marc-scheidegger-470537ab/"),
    ("x", "X", "https://twitter.com/marscx"),
    ("mail", "E-Mail", "mailto:marcscheidegger@mac.com"),
]

def social_icons(indent):
    """Runde Icons ohne Text für die Fusszeile (Beschriftung nur als Tooltip / für Screenreader)."""
    return "\n".join(f'{indent}<li><a href="{u}" aria-label="{t}" title="{t}">{ICONS[k]}</a></li>' for k, t, u in SOCIAL)

def social_links(indent):
    """Liste mit Icon + Name für die Kontaktseite (E-Mail ausgelassen)."""
    return "\n".join(f'{indent}<li><a href="{u}"><span class="ico">{ICONS[k]}</span>{t}</a></li>' for k, t, u in SOCIAL if k != "mail")

# --- Seitenrahmen ------------------------------------------------------------
def page(fname, title, desc, body, current=None, skripte=()):
    """Schreibt eine komplette HTML-Seite: gemeinsamer Rahmen + der Inhalt "body".

    fname    Dateiname, z. B. "projekte.html"
    title    Seitentitel im Browser-Tab ("Projekte – Marc Scheidegger")
    desc     Kurzbeschreibung für Google und für Vorschauen beim Teilen (WhatsApp usw.)
    body     der eigentliche Seiteninhalt (HTML-Abschnitte, siehe weiter unten)
    current  welcher Menüpunkt hervorgehoben wird; "-" = keiner (Impressum usw.)
    skripte  zusätzliche Skripte nur für diese Seite, z. B. ("js/mappe.js",)
    """
    # Nur auf der Startseite: Klick auf den Plattenspieler im Logo öffnet die Jukebox
    # (alle Hörproben nach Künstler, siehe jukebox() und site.js). Ohne JavaScript
    # bleibt das Logo ein normaler Link.
    logo_platte = jukebox_box = ""
    if fname == "index.html":
        logo_platte = ' data-jukebox aria-controls="jukebox" title="Plattenspieler: Jukebox öffnen"'
        jukebox_box = jukebox()
    # Menüpunkte als HTML-Liste; der aktuelle bekommt die Markierung CUR.
    navlis = "\n".join(
        f'                <li><a href="{h}"{CUR if h == (current or fname) else ""}>{t}</a></li>'
        for h, t in NAV)
    full_title = "Marc Scheidegger – Gitarre & Gesang" if fname == "index.html" else f"{title} – Marc Scheidegger"
    doc = f"""<!doctype html>
<!-- Diese Datei wird von build.py erzeugt – Änderungen bitte dort machen. -->
<html lang="de-CH">
<head>
    <!-- Unsichtbarer Kopf: Zeichensatz, Handy-Darstellung, Titel, Beschreibung
         für Google (description) und für Link-Vorschauen (og:…), Icon, CSS und JS -->
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{E(full_title)}</title>
    <meta name="description" content="{E(desc)}">
    <meta property="og:title" content="{E(full_title)}">
    <meta property="og:description" content="{E(desc)}">
    <meta property="og:image" content="https://marcscheidegger.ch/img/hero-jvf-earlclub.jpg">
    <meta property="og:type" content="website">
    <meta name="theme-color" content="#0b1220">
    <link rel="icon" href="favicon.svg" type="image/svg+xml">
    <link rel="stylesheet" href="css/site.css?v={V}">
    <script src="js/site.js?v={V}"></script>
{"".join(f'    <script src="{x}?v={V}" defer></script>{chr(10)}' for x in skripte)}</head>
<body>
    <!-- Unsichtbarer Sprunglink für Tastatur- und Screenreader-Nutzer -->
    <a class="skip" href="#inhalt">Zum Inhalt</a>

    <!-- ===== KOPFZEILE: Name links, Navigation rechts (bleibt beim Scrollen oben).
         Auf dem Handy wird die Navigation hinter dem Knopf "Menü" versteckt. ===== -->
    <!-- Kopfleiste bündig oben über die ganze Breite, deckendes Nachtblau: Tailwind-Klassen direkt hier (Aussehen der Menüpunkte: .nav in src/site.tailwind.css) -->
    <header class="site-header fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-night-950/95 backdrop-blur-xl">
        <div class="relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2.5">
            <a class="logo" href="index.html" aria-label="Marc Scheidegger – Startseite"{logo_platte}><b class="logo-zeichen" aria-hidden="true"></b><span class="logo-wort">Marc</span> <span class="logo-wort">Scheidegger</span></a>
            <button class="nav-toggle" aria-expanded="false" aria-controls="nav" aria-label="Menü"><span aria-hidden="true"></span></button>
            <nav class="nav" id="nav" aria-label="Hauptnavigation">
                <ul>
{navlis}
                </ul>
            </nav>
        </div>
    </header>
{jukebox_box}
    <!-- ===== HAUPTINHALT der Seite ===== -->
    <main id="inhalt">
{body.rstrip()}
    </main>

    <!-- ===== FUSSZEILE: Copyright, Social-Media-Icons, Impressum/Datenschutz.
         Die Jahreszahl wird von site.js automatisch aktualisiert. ===== -->
    <footer class="site-footer border-t border-white/10 py-12 text-[.95rem] text-night-300">
        <div class="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
            <p class="m-0"><span class="logo"><b class="logo-zeichen" aria-hidden="true"></b><span class="logo-wort">Marc</span> <span class="logo-wort">Scheidegger</span></span> · © <span data-year>2026</span></p>
            <ul class="social m-0 flex list-none flex-wrap gap-2.5 p-0" aria-label="Social Media">
{social_icons("                ")}
            </ul>
            <ul class="m-0 flex list-none flex-wrap gap-x-5 p-0">
                <li><a class="text-night-300 no-underline hover:text-white" href="impressum.html">Impressum</a></li>
                <li><a class="text-night-300 no-underline hover:text-white" href="datenschutz.html">Datenschutz</a></li>
            </ul>
        </div>
    </footer>
</body>
</html>
"""
    # Fertige Seite speichern (eine bestehende Datei wird überschrieben).
    with open(os.path.join(OUT, fname), "w") as f:
        f.write(doc)

# =============================================================================
# 2. INHALTE
# =============================================================================

# ---------------------------------------------------------------- Projekte
# Alle Bands und Projekte. Daraus entstehen die Seite "Projekte" UND die
# "Chronologie" (die Jahreszahlen der Fakten werden dort automatisch sortiert).
#
# Jeder Eintrag hat 8 Felder in dieser Reihenfolge:
#   1 slug       kurzer Kennname ohne Leerzeichen/Umlaute; wird zur Sprungmarke
#                projekte.html#slug und verbindet CLIPS, TRACKS und KONZERTE
#   2 name       Name der Band, wie er auf der Seite steht
#   3 bild       Dateiname in img/ – oder None für "kein Bild"
#   4 zeitraum   Text oben in Gelb, z. B. "seit 2014" oder "2002 – 2011"
#   5 besetzung  Musiker mit Instrumenten, durch " · " getrennt
#   6 fakten     Liste von ("Jahr", "Text"). Jahr darf ein Zeitraum sein
#                ("2010 – 2014"); in der Chronologie erscheint der Eintrag beim Startjahr.
#   7 links      Buttons zu externen Seiten: [("https://…", "Beschriftung")] oder []
#   8 gruppe     "aktuell" = grosse Darstellung oben, "frueher" = Frühere Bands,
#                "begleit" = Begleitmusiker & Studio
#
# Beispiel für eine neue Station bei einer bestehenden Band: in deren Fakten-Liste
#   ("2027", "Auftritt am Festival XY"),
# ergänzen. Band wechselt zu "früher": Feld 8 von "aktuell" auf "frueher" ändern.
P = [
    ("julian-von-fluee", "Julian von Flüe Trio", "julian-von-fluee-trio-treppe.jpg", "seit 2014",
     "Julian von Flüe – Akkordeon · Marc Scheidegger – Gitarre · Matthias Abächerli – Bass (seit 2021)",
     [("2014 – heute", "zahlreiche Konzerte"),
      ("2018", "CD-Produktion «Drive»"),
      ("2019", "CD-Taufe"),
      ("2019", "TV Oberwallis"),
      ("2021", "Matthias Abächerli kommt am Bass dazu – das Trio in der heutigen Besetzung"),
      ("2022", "CD-Produktion «Dur D’Altstadt» abgeschlossen"),
      ("2022", "Auftritt in der SRF-Sendung Potzmusig"),
      ("2023", "CD-Taufe am 11. März, Chollerhalle Zug"),
      ("2023", "Zwei Auftritte auf der Hauptbühne des Premio Internazionale della Fisarmonica, Castelfidardo (Italien)"),
      ("2024", "CD «Alpine Folk» mit 13 neuen Kompositionen, Plattentaufe am 23. November in der Galvanik Zug"),
      ("2025", "Tournee «Alpine Folk», u. a. Stanser Musiktage und Pregny Alp Festival; Interview bei SRF Musikwelle"),
      ("2025", "SRF «Typisch Volksmusik Sessions»"),
      ("2025", "Empfang von Bundesrat Martin Pfister in Baar (20. März)"),
      ("2025", "Konzert auf der Kleinen Bühne Zofingen (3. Mai), Bericht im Zofinger Tagblatt"),
      ("2025", "Zuger Abend am Jubiläum 150 Jahre Arth-Rigi-Bahn in Goldau (6. Juni)"),
      ("2026", "Auftritt in der SRF-Sendung Potzmusig (21. Februar)"),
      ("2026", "Landäbärg Unplugged in Sarnen und Küstenklänge auf der MS Switzerland"),
      ("2026", "Offene Dorfbühne Sachseln (13. August) und «Alpine Folk» im Roten Doppelpfeil «Churchill» (5. Dezember)")],
     [("https://julianvonfluee.ch/", "Band-Website"), ("https://julianvonfluee.ch/live/", "Alle Konzerte")], "aktuell"),
    ("mala-oreen", "Mala Oreen", "mala-oreen.jpg", "seit 2019",
     "Mala Oreen – Gesang, Fiddle, Gitarre · Rafael Woll – Schlagzeug, Gesang · Simon Itten – Kontrabass, Gesang · Marc Scheidegger – Gitarre, Mandoline, Gesang",
     [("2019 – heute", "zahlreiche Konzerte"),
      ("2021", "Album «AWAKE» (5. November), Plattentaufe im Chäslager Stans und Konzert in der Jazzkantine")],
     [("https://www.malaoreen.com/", "Website"), ("https://malaoreen.bandcamp.com/", "Album auf Bandcamp")], "aktuell"),

    ("boogiefox", "Boogiefox", "boogiefox.jpg", "2013 – 2024",
     "Anet Zemp – Gesang, Gitarre · Ralph Sonderegger – Kontrabass, Gesang · Marc Scheidegger – Gitarre, Gesang",
     [("2013 – 2024", "zahlreiche Konzerte")],
     [], "frueher"),
    ("mat-and-yvonne", "Mat and Yvonne with Friends", "mat-and-yvonne.jpg", "2021 – 2022",
     "Yvonne Moore – Gesang · Mat Callahan – Gesang, Gitarre, Produktion · Arno Troxler – Schlagzeug · Andre Poussaz – Kontrabass · Julian von Flüe – Akkordeon · Sibylle Fässler, Nadja Stoller, Konrad – Gesang · Marc Scheidegger – Gitarre",
     [("2021", "Konzert im Café Mokka Thun"), ("2022", "Videodreh")], [], "frueher"),
    ("moe", "Moë", "moe.jpg", "2002 – 2011",
     "Anet Zemp – Gesang · Ephrem Lüchinger – Keyboards · Manuel Rindlisbacher – Bass · Dominik Burkhalter – Schlagzeug · Marc Scheidegger – Gitarre",
     [("2002", "Luzerner Werkbeiträge"), ("2002", "Popkredit Zürich"), ("2003", "Album «Reflections» und Clubtour"),
      ("2008", "CD-Produktion und Clubtour"), ("2011", "CD-Produktion und Clubtour")], [], "frueher"),
    ("kubus", "Kubus", "kubus.jpg", "1999 – 2006",
     "Rafael Woll – Schlagzeug · Marcel Stalder – Bass · Adrian Pflugshaupt – Saxofon · Peter Estermann – Piano · Fabian Stübi – Elektronik · Marc Scheidegger – Gitarre, Elektronik",
     [("1999", "Luzerner Werkbeiträge"), ("2001", "Jazzfestival Kaunas, Litauen"), ("2002", "Album «Kubus» (SeeHear Recordings)"),
      ("2003", "Jazzfestival Willisau, Hauptbühne"), ("2006", "Anerkennungspreis der Stadt Luzern")], [], "frueher"),
    ("stimmreise", "stimmreise.ch", None, "2010 – 2014",
     "Nadja Räss – Gesang · Dani Häusler – Klarinette, Gesang · Richard Hugener – Bass, Gesang · Marc Scheidegger – Gitarre, Gesang",
     [("2010", "CD-Produktion «Stimmreise 2»"), ("2010 – 2014", "zahlreiche Konzerte in der Schweiz und in Österreich"),
      ("2014", "SRF Potzmusig")], [], "frueher"),
    ("open-mic-band", "Open Mic Band Kaufleuten", None, "2004 – 2006",
     "Michel Gsell – Bass · Arno Troxler – Schlagzeug · Ephrem Lüchinger – Keyboards · Kungfu Horns · Marc Scheidegger – musikalische Leitung, Gitarre",
     [("2004 – 2006", "einmal im Monat im Kaufleuten Zürich")], [], "frueher"),

    ("patrick-jonsson", "Patrick Jonsson", "patrick-jonsson.jpg", "2009 – 2013",
     "Patrick Jonsson – Gesang",
     [("2009", "CD-Produktion «This Is the Sky»"), ("2009 – 2010", "Konzerttour"),
      ("2011", "CD-Produktion «People Are Strange»"), ("2013", "Videoproduktion «Better Morning»")], [], "begleit"),
    ("andrew-bond", "Andrew Bond", None, "2016 – 2018",
     "Andrew Bond – Gesang, Songs · Lukas Landis – Schlagzeug · Stef Veyr – Kontrabass · Andi Pupato – Perkussion · Marc Scheidegger – Gitarre",
     [("2016", "Kinderkonzerte und Studioaufnahmen"), ("2016", "Kids on Ice, Hallenstadion Zürich"),
      ("2018", "Kids on Ice, Hallenstadion Zürich")], [], "begleit"),
    ("emel", "Emel", None, "1999 – 2017",
     "Emel – Gesang",
     [("1999", "Konzerttour"), ("2007", "Konzerte, Support für Rihanna in der St. Jakobshalle Basel"),
      ("2017", "Singleproduktion «Dragon» mit Rhani Krija, Perkussion"),
      ("2017", "Konzert an der Badenfahrt mit Rhani Krija")], [], "begleit"),
    ("yvonne-moore", "Yvonne Moore", None, "1999 · 2015 – 2018",
     "Yvonne Moore – Gesang · Arno Troxler – Schlagzeug · Andre Poussaz – Kontrabass · Mat Callahan – Gesang, Gitarre, Produktion",
     [("1999", "CD-Produktion «Nomad», zahlreiche Konzerte"),
      ("2015 – 2018", "Konzerte mit dem Programm «Bob Mose Songs»")], [], "begleit"),
    ("martina-linn", "Martina Linn", None, "2012 – 2015",
     "Martina Linn – Gesang, Gitarre · Marc Scheidegger – Gitarre, Gesang",
     [("2012", "Gastmusiker, Soundfarm Studios Obernau (Marco Jencarelli)"),
      ("2014", "Konzert im Stadtkeller Luzern"),
      ("2015", "Gastmusiker, Soundfarm Studios Obernau (Marco Jencarelli)"),
      ("2015", "CD-Taufe im Treibhaus Luzern")], [], "begleit"),
    ("guy-vincent", "Guy Vincent", None, "2010",
     "Michel Gsell – Gesang, Gitarre · Arno Troxler – Schlagzeug · Peter Estermann – Keyboards · Simon Kaufmann – Bass, Gesang · Marc Scheidegger – Gitarre",
     [("2010", "CD-Produktion «33 Minutes»")], [], "begleit"),
    ("cyrill-camenzind", "Cyrill Camenzind", None, "2013",
     "Cyrill Camenzind – Produzent",
     [("2013", "Studioaufnahmen für die Vorentscheidung des Eurovision Song Contest")], [], "begleit"),
]

# Optionaler Einleitungstext unter dem Bandnamen (nur für die grossen "aktuell"-Einträge)
INTRO = {
    "julian-von-fluee": "Alpine Folk: Julian von Flües eigene Kompositionen, verwurzelt in der Musik des Alpenraums und inspiriert von amerikanischer Country- und Folkmusik. Aktuelles Album: «Alpine Folk» (2024).",
    "mala-oreen": "«Songs for and from the heart» – Americana und Folk mit mehrstimmigem Gesang. Das Album «AWAKE» nannte Americana Highways «one of the year’s best».",
}

# ---------------------------------------------------------------- Clips (Videos)
# Videos pro Band, geordnet nach slug (siehe Projekte). Ein Eintrag:
#   (quelle, id, titel, jahr)
#   quelle  "yt" = YouTube, "srf" = SRF Play
#   id      YouTube: die 11 Zeichen nach "watch?v=" in der Adresse
#           SRF:     die lange ID aus der SRF-Play-Adresse (urn:srf:video:…)
# Nur Clips, in denen Marc nachweislich mitspielt.
#
# Das Vorschaubild muss lokal in img/clips/ liegen: "yt-<id>.jpg" bzw.
# "srf-<erste 8 Zeichen der id>.jpg". Das Video selbst lädt erst nach einem Klick –
# vorher gehen keine Daten an YouTube/SRF (Datenschutz).
CLIPS = {
    "julian-von-fluee": [
        ("srf", "017d68a1-7ecb-4124-a484-b73eafa8a137", "SRF Typisch Volksmusik Sessions", "2025"),
        ("yt", "jCNFVanFAxY", "Neue CD «Alpine Folk»", "2024"),
        ("yt", "AC6F9rHJwL4", "On the way to Castelfidardo", "2023"),
        ("srf", "c9a96bc2-3897-4d29-911a-1cc2ea4119a6", "SRF Potzmusig aus Kaiserstuhl", "2022"),
        ("yt", "HnTExtVyzM0", "Tango Nuevo", "2022"),
        ("yt", "No2nQ4fnL_8", "Caviano", "2021"),
    ],
    "mala-oreen": [
        ("yt", "jhvhz8U2mec", "Live in der Liebhaberei Rain", "2020"),
    ],
    "boogiefox": [
        ("yt", "Pf2XysrZIS4", "Über d’Liebi", "2016"),
    ],
    "moe": [
        ("yt", "NPvAOLSUiUI", "Sehnsucht (Album «inners»)", "2012"),
    ],
    "patrick-jonsson": [
        ("yt", "4kAg4MDMOpU", "A Better Morning (Videoclip)", "2013"),
    ],
}

# ---------------------------------------------------------------- Hörproben
# Hörproben von Apple Music pro Band (slug). Ein Eintrag:
#   (album-id?i=track-id, titel, album, jahr)
# Die IDs findest du in der Adresse eines Songs bei music.apple.com, z. B.
#   https://music.apple.com/ch/album/alpine-folk/1779697391?i=1779698068
#                                                └ album-id ┘   └ track-id ┘
# Beim Klick öffnet sich der Apple-Player unten rechts (ohne Abo: 30 Sekunden).
# Nur Aufnahmen, auf denen Marc spielt (eigene Liste der CD-Produktionen bzw. Credits).
TRACKS = {
    "julian-von-fluee": [
        ("1779697391?i=1779698068", "Wie Zyt verstricht", "Alpine Folk", "2024"),
        ("1779697391?i=1779698061", "Linas chlini Wunderwält", "Alpine Folk", "2024"),
        ("1690417968?i=1690418999", "Übers Kopfsteipflaschter", "Dur d’Altstadt", "2023"),
        ("1690417968?i=1690418722", "Caviano", "Dur d’Altstadt", "2023"),
        ("1690417968?i=1690418158", "Lichtblick", "Dur d’Altstadt", "2023"),
        ("1690406111?i=1690406329", "De Päuli isch lind", "Drive", "2019"),
    ],
    "kubus": [
        ("1435500427?i=1435500429", "Hürfel", "Kubus", "2002"),
        ("1435500427?i=1435500703", "Pilzkultur", "Kubus", "2002"),
    ],
    "moe": [
        ("487607869?i=487608450", "The Same Old Story", "Reflections", "2003"),
    ],
    "stimmreise": [
        ("1635556489?i=1635557122", "Oldbox", "stimmreise.ch, Vol. 2", "2010"),
        ("1635556489?i=1635556510", "Riiwäiwel", "stimmreise.ch, Vol. 2", "2010"),
    ],
    "patrick-jonsson": [
        ("1292581091?i=1292581102", "Granville Road (feat. Anna Kaenzig)", "People Are Strange", "2013"),
        ("375345689?i=375345739", "Sunrise", "This Is the Sky", "2009"),
    ],
    "emel": [
        ("1305231429?i=1305231649", "Dragon", "Single", "2017"),
    ],
    "yvonne-moore": [
        ("163232224?i=163232718", "Closer to You", "Nomad", "2002"),
        ("163232224?i=163232902", "Come On Yvonne", "Nomad", "2002"),
    ],
    "guy-vincent": [
        ("693996856?i=693996860", "Expectations", "Expectations", "2013"),
        ("693996856?i=693996891", "We Live", "Expectations", "2013"),
    ],
}

# =============================================================================
# 3. FUNKTIONEN: aus den Listen oben wird HTML
# =============================================================================
# Diese Funktionen musst du normalerweise nicht ändern. Sie bauen die immer
# gleichen Bausteine (Hörprobe, Video, Fakten-Liste, Band-Karte) zusammen.

def track(tid, t, alb, y):
    """Eine Zeile in der Hörproben-Liste. Der Link führt zu Apple Music; site.js
    fängt den Klick ab und öffnet stattdessen den Mini-Player (data-embed)."""
    return (f"""                            <li><a class="track" href="https://music.apple.com/ch/album/{tid}" """
            f"""data-embed="https://embed.music.apple.com/ch/album/{tid}" data-title="{E(t)}">"""
            f"""<b>{E(t)}</b> <span>{E(alb)} · {y}</span></a></li>""")

def tracks(slug):
    """Block "Hörproben" einer Band – leer, wenn die Band keine Hörproben hat."""
    if slug not in TRACKS:
        return ""
    return f"""
                        <div class="tracks">
                            <p class="tracks-head">Hörproben <span>Apple Music</span></p>
                            <ul>
{chr(10).join(track(*t) for t in TRACKS[slug])}
                            </ul>
                        </div>"""

# Zusätzliche Songs nur für die Jukebox: Bands, mit denen Marc live spielt, auf deren
# Aufnahmen er aber nicht zu hören ist. Sie erscheinen NICHT auf der Projekte-Seite
# (dort nur Aufnahmen mit Marc) und tragen in der Jukebox einen Hinweis.
JUKEBOX_LIVE = {
    "mala-oreen": [
        ("1568707941?i=1568707942", "Ragged Queen", "Awake", "2021"),
        ("1568707941?i=1568707953", "Offspring", "Awake", "2021"),
        ("1568707941?i=1568707996", "Awake", "Awake", "2021"),
    ],
}
JUKEBOX_LIVE_HINWEIS = "Aufnahmen ohne mich – live spiele ich Gitarre, Mandoline und Gesang"

def jukebox():
    """Jukebox beim Plattenspieler (nur Startseite): alle Hörproben aus TRACKS,
    nach Künstler wie in der Künstler-Ansicht von Apple Music –
    Künstler in fester Reihenfolge (siehe reihenfolge), darunter die Songs nach Album (neustes zuerst).
    Die Zeilen sind normale Hörproben (.track), site.js spielt sie im Mini-Player."""
    namen = {p[0]: p[1] for p in P}
    # Reihenfolge der Künstler in der Jukebox. Bands ohne Hörproben (z. B. Mala Oreen)
    # erscheinen erst, wenn sie in TRACKS Songs haben; nicht genannte Bands kommen ans Ende.
    reihenfolge = ["julian-von-fluee", "mala-oreen", "kubus", "moe", "patrick-jonsson",
                   "yvonne-moore", "stimmreise"]
    alle = {**TRACKS, **JUKEBOX_LIVE}
    kuenstler = ([slug for slug in reihenfolge if slug in alle]
                 + [slug for slug in alle if slug not in reihenfolge])
    teile = []
    for slug in kuenstler:
        name = namen.get(slug, slug)
        # Songs sortieren: neustes Jahr zuerst (darum das Minus), innerhalb des Jahres nach Album.
        songs = sorted(alle[slug], key=lambda t: (-int(t[3]), t[2]))
        hinweis = (f"""\n                <p class="jb-hinweis">{E(JUKEBOX_LIVE_HINWEIS)}</p>"""
                   if slug in JUKEBOX_LIVE else "")
        zeilen = "\n".join(
            f"""                    <li><a class="track" href="https://music.apple.com/ch/album/{tid}" """
            f"""data-embed="https://embed.music.apple.com/ch/album/{tid}" data-title="{E(name)} – {E(t)}">"""
            f"""<b>{E(t)}</b> <span>{E(alb)} · {y}</span></a></li>"""
            for tid, t, alb, y in songs)
        teile.append(f"""            <section class="jb-kuenstler">
                <h3><a href="projekte.html#{slug}">{E(name)}</a> <span>{len(songs)} {"Song" if len(songs) == 1 else "Songs"}</span></h3>{hinweis}
                <ul>
{zeilen}
                </ul>
            </section>""")
    return f"""
    <!-- ===== JUKEBOX: öffnet sich beim Klick auf den Plattenspieler im Logo (site.js) ===== -->
    <div class="jukebox" id="jukebox" role="dialog" aria-label="Jukebox" hidden>
        <div class="jb-kopf"><p><span>Jukebox</span> Hörproben nach Künstler · Apple Music</p><button type="button" aria-label="Jukebox schliessen">×</button></div>
        <div class="jb-liste">
{chr(10).join(teile)}
        </div>
    </div>
"""

def clip(kind, cid, title, year):
    """Ein Video als Vorschaubild mit Abspielknopf. Erst der Klick ersetzt das Bild
    durch den echten Player (siehe site.js). Ohne JavaScript führt der Link zum Video."""
    if kind == "yt":
        embed = f"https://www.youtube-nocookie.com/embed/{cid}?autoplay=1&rel=0"
        url, thumb, src = f"https://www.youtube.com/watch?v={cid}", f"yt-{cid}.jpg", "YouTube"
    else:
        embed = f"https://www.srf.ch/play/embed?urn=urn:srf:video:{cid}&subdivisions=false"
        url, thumb, src = f"https://www.srf.ch/play/tv/redirect/detail/{cid}", f"srf-{cid[:8]}.jpg", "SRF"
    return f"""                            <figure class="clip">
                                <a class="clip-play" href="{url}" data-embed="{embed}" data-title="{E(title)}">
                                    <img src="img/clips/{thumb}" alt="" loading="lazy" width="960" height="540">
                                    <span class="clip-src">{src}</span>
                                    <span class="clip-icon" aria-hidden="true"></span>
                                    <span class="sr">Video abspielen: </span>
                                </a>
                                <figcaption>{E(title)} <span>{year}</span></figcaption>
                            </figure>"""

def clips(slug):
    """Alle Videos einer Band als Raster – leer, wenn die Band keine Videos hat."""
    if slug not in CLIPS:
        return ""
    return f"""
                        <div class="clips">
{chr(10).join(clip(*c) for c in CLIPS[slug])}
                        </div>
                        <p class="clip-note">Videos werden erst beim Abspielen von YouTube bzw. SRF geladen.</p>"""

def facts(fs):
    """Die Liste "Jahr – Text" einer Band."""
    return "\n".join(f"                            <li><b>{E(y)}</b><span>{E(t)}</span></li>" for y, t in fs)

def project_row(p):
    """Grosse Darstellung für aktuelle Bands: Bild links, Text rechts, Videos darunter."""
    # Die 8 Felder des Eintrags einzeln benennen; «_» = hier nicht gebraucht (die Gruppe).
    slug, name, img, years, lineup, fs, links, _ = p
    btn = ("\n                        <div class=\"btns\">" + "".join(
        f'<a class="btn ghost" href="{u}">{E(t)} ↗</a>' for u, t in links) + "</div>") if links else ""
    intro = f'\n                        <p>{E(INTRO[slug])}</p>' if slug in INTRO else ""
    return f"""                <article class="project" id="{slug}">
                    <img src="img/{img}" alt="{E(name)} live" loading="lazy" width="1200" height="900">
                    <div>
                        <p class="years">{E(years)}</p>
                        <h3>{E(name)}</h3>{intro}
                        <p class="lineup">{E(lineup)}</p>
                        <ul class="facts">
{facts(fs)}
                        </ul>{tracks(slug)}{btn}
                    </div>{clips(slug)}
                </article>"""

def compact_card(p):
    """Kompakte Karte für frühere Bands und Begleitmusiker (Bild oben, falls vorhanden)."""
    slug, name, img, years, lineup, fs, links, _ = p
    im = f'\n                    <img src="img/{img}" alt="{E(name)}" loading="lazy" width="1200" height="800">' if img else ""
    return f"""                <article class="card" id="{slug}">{im}
                    <div class="body">
                        <p class="years">{E(years)}</p>
                        <h3>{E(name)}</h3>
                        <p class="lineup">{E(lineup)}</p>
                        <ul class="facts">
{facts(fs)}
                        </ul>{tracks(slug)}{clips(slug)}
                    </div>
                </article>"""

# Alle Projekte einer Gruppe ("aktuell", "frueher" oder "begleit")
grp = lambda g: [p for p in P if p[7] == g]

# ---------------------------------------------------------------- Konzerte
# Die Termine kommen aus konzerte.json. Diese Datei schreibt konzerte.py, das die
# Websites der Bands ausliest (Julian von Flüe Trio, Mala Oreen). Einmal pro Woche:
#
#     python3 konzerte.py && python3 build.py
#
# Ein Eintrag: datum (JJJJ-MM-TT), zeit ("20:15" oder ""), band (slug aus der
# Projektliste), ort, link (Ticket-/Info-Link oder "").
# Konzerte, die auf keiner Band-Website stehen, hier von Hand eintragen:
#   (datum, zeit, band-slug, ort, link)
# Steht am selben Tag für dieselbe Band schon ein Termin in konzerte.json, gilt der
# Eintrag von Hand (so lässt sich auch ein einzelner Termin korrigieren).
KONZERTE_VON_HAND = [
]
# Vergangene Konzerte musst du nicht löschen: site.js blendet sie im Browser
# automatisch aus. Die Startseite zeigt die nächsten 5, die Projekte-Seite alle.
# Führt konzerte.json und die Einträge von Hand zusammen. Pro (Datum, Band) gibt es nur einen
# Termin, der Eintrag von Hand überschreibt den automatischen. Sortiert nach Datum und Zeit.
def konzerte_laden():
    import json
    liste = {}
    pfad = os.path.join(OUT, "konzerte.json")
    if os.path.exists(pfad):
        with open(pfad) as f:
            for k in json.load(f):
                liste[(k["datum"], k["band"])] = (k["datum"], k["zeit"], k["band"], k["ort"], k["link"])
    for k in KONZERTE_VON_HAND:
        liste[(k[0], k[2])] = k
    return sorted(liste.values(), key=lambda k: (k[0], k[1]))
KONZERTE = konzerte_laden()
MONATE = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"]
BAND = {p[0]: p[1] for p in P}   # slug → Bandname, z. B. "mala-oreen" → "Mala Oreen"

def konzerte(limit=None):
    """Konzertliste. limit = wie viele höchstens sichtbar sind (Startseite: 5)."""
    items = []
    for d, t, b, ort, url in KONZERTE:
        y, m, day = d.split("-")
        link = f' <a href="{url}">Infos ↗</a>' if url else ""
        zeit = f" · {t} Uhr" if t else ""
        items.append(f"""                    <li data-date="{d}">
                        <time datetime="{d}"><b>{int(day)}.</b> {MONATE[int(m) - 1]} {y}</time>
                        <div><strong>{E(BAND[b])}</strong><span>{E(ort)}{zeit}</span>{link}</div>
                    </li>""")
    lim = f' data-limit="{limit}"' if limit else ""
    return f"""                <ul class="gigs"{lim}>
{chr(10).join(items)}
                </ul>
                <p class="gigs-empty" hidden>Zurzeit sind keine Konzerte eingetragen.</p>"""

# =============================================================================
# 4. DIE SEITEN
# =============================================================================
# Jede Seite ist ein Text mit HTML-Abschnitten (<section>). Die {…} in geschweiften
# Klammern werden beim Erzeugen durch die Bausteine von oben ersetzt.
# Häufige CSS-Klassen (Aussehen in src/site.tailwind.css):
#   hero          grosser Seitenkopf (mit Bild; "small" = niedriger, "plain" = ohne Bild)
#   section       normaler Abschnitt; "alt" = leicht anderer Hintergrund zur Abwechslung
#   wrap          begrenzt die Breite und zentriert den Inhalt
#   kicker        kleine Überschrift in Grossbuchstaben über dem Titel
#   btn / ghost   gelber Button / umrandeter Button
#   grid / two    Raster für Karten (automatisch so viele Spalten wie Platz hat / max. 2)

# ---------------------------------------------------------------- Seite: Projekte
projekte = f"""        <!-- ===== SEITENKOPF mit Bandfoto und Sprung-Buttons zu den Abschnitten ===== -->
        <section class="hero small">
            <img src="img/mat-and-yvonne.jpg" alt="" width="2000" height="1330">
            <div class="wrap">
                <span class="kicker">Bands &amp; Projekte</span>
                <h1>Auf der Bühne<br>und im Studio</h1>
                <p class="lead">Aktuelle Bands, frühere Projekte und Produktionen als Begleitmusiker – mit Besetzung und den wichtigsten Stationen.</p>
                <div class="btns">
                    <a class="btn" href="#aktuell">Aktuelle Bands</a>
                    <a class="btn ghost" href="#konzerte">Konzerte</a>
                    <a class="btn ghost" href="#frueher">Frühere Bands</a>
                    <a class="btn ghost" href="#begleit">Begleitmusiker &amp; Studio</a>
                </div>
            </div>
        </section>

        <!-- ===== AKTUELLE BANDS: grosse Darstellung (Liste P, gruppe "aktuell") ===== -->
        <section class="section" id="aktuell">
            <div class="wrap">
                <div class="section-head">
                    <span class="kicker">Heute</span>
                    <h2>Aktuelle Bands</h2>
                </div>
{chr(10).join(project_row(p) for p in grp("aktuell"))}
            </div>
        </section>

        <!-- ===== KONZERTE: alle kommenden Termine (Liste KONZERTE) ===== -->
        <section class="section alt" id="konzerte">
            <div class="wrap">
                <div class="section-head">
                    <span class="kicker">Live</span>
                    <h2>Nächste Konzerte</h2>
                </div>
{konzerte()}
            </div>
        </section>

        <!-- ===== FRÜHERE BANDS: kompakte Karten (gruppe "frueher") ===== -->
        <section class="section" id="frueher">
            <div class="wrap">
                <div class="section-head">
                    <span class="kicker">1999 – 2024</span>
                    <h2>Frühere Bands</h2>
                </div>
                <div class="compact">
{chr(10).join(compact_card(p) for p in grp("frueher"))}
                </div>
            </div>
        </section>

        <!-- ===== BEGLEITMUSIKER & STUDIO: kompakte Karten (gruppe "begleit") ===== -->
        <section class="section alt" id="begleit">
            <div class="wrap">
                <div class="section-head">
                    <span class="kicker">Gastmusiker</span>
                    <h2>Begleitmusiker &amp; Studio</h2>
                    <p>Konzerte, Tourneen und Studioaufnahmen mit Sängerinnen, Sängern und Produzenten.</p>
                </div>
                <div class="compact">
{chr(10).join(compact_card(p) for p in grp("begleit"))}
                </div>
                <div class="btns"><a class="btn ghost" href="chronologie.html">Alles nach Jahren: zur Chronologie</a></div>
            </div>
        </section>
"""
page("projekte.html", "Projekte", "Bands und Projekte von Marc Scheidegger: Julian von Flüe Trio, Mala Oreen, Boogiefox sowie frühere Bands und Produktionen als Begleitmusiker.", projekte)

# ---------------------------------------------------------------- Seite: Chronologie
# Die Chronologie wird automatisch aus den Fakten aller Projekte gebaut:
# jeder Fakt landet beim Startjahr; bei Zeiträumen wird "(bis …)" angehängt.
by_year = {}
for p in P:
    for y, t in p[5]:
        start = int(y[:4])
        # Steht nach einem Gedankenstrich ein Endjahr oder «heute»?
        # (re.search sucht ein Muster, \d{4} = vier Ziffern)
        m = re.search(r"–\s*(\d{4}|heute)", y)
        suffix = f" (bis {m.group(1)})" if m else ""
        by_year.setdefault(start, []).append((p[0], p[1], t + suffix))
years = sorted(by_year, reverse=True)

def year_block(y):
    """Ein Jahr auf der Zeitleiste mit allen Einträgen aus diesem Jahr."""
    items = "\n".join(
        f'                        <li><a href="projekte.html#{s}">{E(n)}</a> <span>– {E(t)}</span></li>'
        for s, n, t in by_year[y])
    return f"""                <li class="year" id="jahr-{y}">
                    <h2>{y}</h2>
                    <ul>
{items}
                    </ul>
                </li>"""

chrono = f"""        <!-- ===== SEITENKOPF ===== -->
        <section class="hero small plain">
            <div class="wrap">
                <span class="kicker">Chronologie</span>
                <h1>Seit 1999<br>unterwegs</h1>
                <p class="lead">Konzerte, CD-Produktionen, Festivals und Fernsehauftritte – Jahr für Jahr. Heute spiele ich im <a href="projekte.html#julian-von-fluee">Julian von Flüe Trio</a> und bei <a href="projekte.html#mala-oreen">Mala Oreen</a>.</p>
            </div>
        </section>

        <!-- ===== ZEITLEISTE: oben Sprungmarken zu den Jahren, darunter alle Jahre ===== -->
        <section class="section">
            <div class="wrap">
                <nav class="years-nav" aria-label="Jahre">
{chr(10).join(f'                    <a href="#jahr-{y}">{y}</a>' for y in years)}
                </nav>
                <ol class="timeline">
{chr(10).join(year_block(y) for y in years)}
                </ol>
            </div>
        </section>
"""
page("chronologie.html", "Chronologie", "Chronologie von Marc Scheidegger: Konzerte, CD-Produktionen, Festivals und TV-Auftritte seit 1999.", chrono)

# ---------------------------------------------------------------- Seite: Home (Startseite)
def band_card(slug, name, img, text):
    """Karte einer aktuellen Band auf der Startseite; führt zur Band auf der Projekte-Seite."""
    return f"""                    <a class="card" href="projekte.html#{slug}">
                        <img src="img/{img}" alt="{E(name)}" loading="lazy" width="1200" height="800">
                        <div class="body">
                            <h3>{E(name)}</h3>
                            <p>{E(text)}</p>
                            <span class="more">Mehr erfahren</span>
                        </div>
                    </a>"""

# Der Weg durch die Seite: Lehrplan → Arbeitsblatt → Üben. Drei Karten auf Home und Lernen.
# Die Übemappe steht bewusst nicht hier: Sie ist ein Angebot für andere Lehrpersonen, siehe unten auf Lernen und in der Anleitung.
# (Thema, Name, Text, [(Linktext, Link), …]); hat eine Karte nur einen Link, ist die ganze Karte anklickbar.
LEHRPLAN = "https://caged.marcscheidegger.ch/landkarte.html"
BAUKASTEN = "https://caged.marcscheidegger.ch/baukasten.html"
TIMER = "https://uebetimer.marcscheidegger.ch/"
WEG = [
    ("Lehrplan", "Lernlandkarte",
     "Was man auf der Gitarre lernen kann: 155 Lernziele in fünf Stufen und neun Bereichen. Such dir aus, was dich interessiert oder was dein Stück braucht.",
     [("Zum Lehrplan", LEHRPLAN)]),
    ("Arbeitsblatt", "Baukasten",
     "Griffbilder, Kadenzen, Skalen, Muster und Stücke zu einem eigenen Blatt zusammenstellen. Zum Drucken oder zum Draufschreiben am Tablet.",
     [("Blatt zusammenstellen", BAUKASTEN)]),
    ("Üben", "Übe-Timer",
     "Der Übe-Timer führt durch dein Übeprogramm und hält fest, was du geübt hast.",
     [("Übe-Timer öffnen", TIMER)]),
]

def karte(nr, thema, name, url, text, mehr, h="h3"):
    """Typografische Karte: Nummer und Thema in Schreibmaschine, grosser dünner Name,
    Strich in der Akzentfarbe links (Aussehen: .tool-karte). nr z. B. "01"."""
    return f"""                    <a class="card tool-karte" href="{url}">
                        <div class="tool-kopf">
                            <span class="tool-nr">{nr} / {E(thema)}</span>
                            <{h}>{E(name).replace("Instrumentengrafiken", "Instrumenten&shy;grafiken")}</{h}>
                        </div>
                        <div class="body">
                            <p>{E(text)}</p>
                            <span class="more">{E(mehr)}</span>
                        </div>
                    </a>"""

def weg_karte(i, thema, name, text, links):
    """Karte aus der Liste WEG (i = Platz, ab 0)."""
    if len(links) == 1:
        return karte(f"{i + 1:02d}", thema, name, links[0][1], text, links[0][0])
    mehr = "\n".join(f'                            <a class="more" href="{u}">{E(x)}</a>' for x, u in links)
    return f"""                    <div class="card tool-karte">
                        <div class="tool-kopf">
                            <span class="tool-nr">{i + 1:02d} / {E(thema)}</span>
                            <h3>{E(name)}</h3>
                        </div>
                        <div class="body">
                            <p>{E(text)}</p>
{mehr}
                        </div>
                    </div>"""

WEG_KARTEN = "\n".join(weg_karte(i, *w) for i, w in enumerate(WEG))

# Weitere Werkzeuge auf der Lernen-Seite, als schlichte Liste in Gruppen.
# (Gruppe, [(Name, Link, Text), …])
WERKZEUGE = [
    ("Sehen und hören", [
        ("Instrumentengrafiken", "https://caged.marcscheidegger.ch/", "Töne auf Gitarre, Ukulele und Keyboard anklicken und als Bild speichern"),
        ("Hörkäfer", "https://hoerkaefer.marcscheidegger.ch/", "Ein Spiel fürs Gehör, am besten mit Kopfhörer"),
    ]),
    ("Kurse und Anleitungen", [
        ("Online-Kurse", "https://marcscheidegger.moodlecloud.com/", "Meine Kurse auf Moodle. Dafür meldest du dich dort an"),
        ("Digitale Werkzeuge", "https://digi.marcscheidegger.ch/", "Schritt für Schritt: Noteflight, Moises, DaVinci Resolve und mehr"),
        ("Noteflight", "https://marcscheidegger.sites.noteflight.com/home", "Noten schreiben im Browser"),
    ]),
]

# Tool-History: frühere Werkzeuge. Sie laufen unter ihren alten Links weiter, stehen aber nur noch hier,
# zugeklappt unten auf der Lernen-Seite.
TOOL_HISTORY = [
    ("Würfel (erste Fassung)", "https://zufall.marcscheidegger.ch/", "Töne, Chromatik, Akkorde und CAGED-Formen per Zufall. Heute: Lernwürfel"),
    ("Kadenz-Blatt", "https://caged.marcscheidegger.ch/kadenz.html", "Kadenzen in jeder Tonart, auch als MusicXML oder Playalong für iReal Pro"),
    ("Formen-Blatt", "https://caged.marcscheidegger.ch/formen.html", "CAGED-Formen, Powerchords, Barré-Akkorde und Fingersätze"),
    ("Lese-Blatt", "https://caged.marcscheidegger.ch/lesen.html", "Rhythmus-Kärtli, Übungszeilen und Noten-Wörter, jedes Mal neu"),
    ("Gitarre nach Stufen", "https://caged.marcscheidegger.ch/stufen.html", "Themen der Stufen 1 bis 3 als Griffbild, TAB und Noten"),
    ("Alle Arbeitsblätter", "https://caged.marcscheidegger.ch/blatt.html", "Liste der einzelnen fertigen Blätter"),
]

def werkzeug_gruppe(titel, eintraege):
    zeilen = "\n".join(f'                            <li><a href="{u}">{E(n)}</a><span>{E(x)}</span></li>' for n, u, x in eintraege)
    return f"""                    <div>
                        <h3>{E(titel)}</h3>
                        <ul class="werkzeuge">
{zeilen}
                        </ul>
                    </div>"""

# ---------------------------------------------------------------- Instagram
# Die neusten Beiträge von @marscx aus instagram.json (schreibt instagram.py, Anleitung
# in INSTAGRAM.md). Die Bilder liegen in img/insta/ auf dieser Website – beim Anschauen
# geht nichts an Instagram, erst ein Klick öffnet den Beitrag dort.
# Ohne instagram.json (noch kein Zugang eingerichtet) fehlt der Abschnitt einfach.
def instagram():
    import json
    pfad = os.path.join(OUT, "instagram.json")
    if not os.path.exists(pfad):
        return ""
    with open(pfad, encoding="utf-8") as f:
        beitraege = [b for b in json.load(f) if os.path.exists(os.path.join(OUT, b["bild"]))]
    if not beitraege:
        return ""
    kacheln = "\n".join(
        f"""                    <a class="insta-kachel" href="{E(b['link'])}" target="_blank" rel="noopener" title="{E(b['text'][:120] or 'Beitrag auf Instagram')}">"""
        f"""<img src="{E(b['bild'])}" alt="{E(b['text'][:120] or 'Instagram-Beitrag')}" loading="lazy" width="640" height="640">"""
        f"""{'<span class="insta-video" aria-label="Video">▶</span>' if b.get('typ') == 'VIDEO' else ''}</a>"""
        for b in beitraege)
    return f"""
        <!-- ===== INSTAGRAM: neuste Beiträge (instagram.py → instagram.json) ===== -->
        <section class="section">
            <div class="wrap">
                <div class="section-head">
                    <span class="kicker">Instagram</span>
                    <h2>Aus meinem Alltag</h2>
                    <p>Neues von Bühne, Studio und Unterricht – ein Klick öffnet den Beitrag auf Instagram.</p>
                </div>
                <div class="insta-raster">
{kacheln}
                </div>
                <div class="btns"><a class="btn ghost" href="https://www.instagram.com/marscx/" target="_blank" rel="noopener">@marscx auf Instagram ↗</a></div>
            </div>
        </section>
"""

home = f"""        <!-- ===== SEITENKOPF: grosses Bühnenfoto, Name, Kurzbeschreibung ===== -->
        <!-- Bühnenfoto bildschirmfüllend im Hintergrund, darüber dunkle Verläufe für die Lesbarkeit;
             Text unten links, Schild "Live mit" unten rechts (nur auf grossen Bildschirmen) -->
        <section class="relative isolate flex min-h-svh items-end overflow-hidden pt-32 pb-14 sm:pb-20">
            <img class="absolute inset-0 -z-20 size-full object-cover object-[60%_center]" src="img/hero-jvf-earlclub.jpg" alt="Marc Scheidegger mit dem Julian von Flüe Trio auf der Bühne" width="2000" height="1500" fetchpriority="high">
            <div class="absolute inset-0 -z-10 bg-gradient-to-r from-night-950/95 via-night-950/60 to-night-950/10" aria-hidden="true"></div>
            <div class="absolute inset-0 -z-10 bg-gradient-to-t from-night-950 via-night-950/20 to-night-950/40" aria-hidden="true"></div>
            <div class="wrap">
                <div class="max-w-2xl">
                    <span class="kicker">Gitarre · Gesang · Mandoline</span>
                    <h1>Marc <span class="text-akzent-500">Scheidegger</span></h1>
                    <p class="lead">Gitarrist und Sänger – live mit dem Julian von Flüe Trio und Mala Oreen, als Begleitmusiker im Studio und mit eigenen Übe-Tools für alle, die ein Instrument lernen.</p>
                    <div class="btns">
                        <a class="btn" href="projekte.html">Projekte entdecken</a>
                        <a class="btn ghost" href="kontakt.html">Kontakt &amp; Booking</a>
                    </div>
                </div>
                <div class="mt-14 flex flex-wrap items-end justify-between gap-6 border-t border-white/15 pt-6">
                    <dl class="m-0 grid grid-cols-3 gap-8 sm:gap-12">
                        <div><dt class="font-schreib text-xs tracking-widest text-night-300 uppercase">Seit</dt><dd class="m-0 text-2xl font-light text-white">1999</dd></div>
                        <div><dt class="font-schreib text-xs tracking-widest text-night-300 uppercase">Projekte</dt><dd class="m-0 text-2xl font-light text-white">{len(P)}</dd></div>
                        <div><dt class="font-schreib text-xs tracking-widest text-night-300 uppercase">Übe-Tools</dt><dd class="m-0 text-2xl font-light text-white">5</dd></div>
                    </dl>
                    <p class="m-0 hidden text-right sm:block"><span class="block font-schreib text-xs tracking-widest text-night-300 uppercase">Foto: live mit</span><span class="font-medium text-white">Julian von Flüe Trio</span></p>
                </div>
            </div>
        </section>

        <!-- ===== AKTUELLE BANDS: zwei Karten (Text hier direkt im band_card-Aufruf) ===== -->
        <section class="section">
            <div class="wrap">
                <div class="section-head">
                    <span class="kicker">Aktuelle Bands</span>
                    <h2>Live auf der Bühne</h2>
                </div>
                <div class="grid two">
{band_card("julian-von-fluee", "Julian von Flüe Trio", "julian-von-fluee-trio-treppe.jpg", "Alpine Folk mit Akkordeon, Gitarre und Bass. Aktuelles Album «Alpine Folk» (2024), Konzerte bis 2027 und Auftritte in der SRF-Sendung Potzmusig.")}
{band_card("mala-oreen", "Mala Oreen", "mala-oreen.jpg", "Americana und Folk mit Fiddle, Mandoline und mehrstimmigem Gesang. Album «AWAKE» (2021), seit 2019 zahlreiche Konzerte.")}
                </div>
            </div>
        </section>

        <!-- ===== NÄCHSTE KONZERTE: die nächsten 5 aus der Liste KONZERTE ===== -->
        <section class="section alt">
            <div class="wrap">
                <div class="section-head">
                    <span class="kicker">Live</span>
                    <h2>Nächste Konzerte</h2>
                </div>
{konzerte(limit=5)}
                <div class="btns"><a class="btn ghost" href="projekte.html#konzerte">Alle Konzerte</a></div>
            </div>
        </section>
{instagram()}
        <!-- ===== ÜBER MICH: Porträt links, Text rechts ("split" = zwei Spalten) ===== -->
        <section class="section">
            <div class="wrap split">
                <figure class="m-0"><img src="img/marc-scheidegger-portrait.jpg" alt="Porträt Marc Scheidegger mit Hut und Brille" loading="lazy" width="900" height="900"><figcaption class="mt-2 font-schreib text-[0.7rem] tracking-widest text-night-300 uppercase">Foto: Andrea Ebener</figcaption></figure>
                <div>
                    <span class="kicker">Seit 1999</span>
                    <h2>Bühne, Studio, Festival</h2>
                    <p>Vom Jazzfestival Willisau mit Kubus über Clubtouren mit Moë und die Open Mic Band im Kaufleuten Zürich bis zu Kids on Ice im Hallenstadion mit Andrew Bond: Seit über 25 Jahren spiele ich in Bands, begleite Sängerinnen und Sänger und arbeite im Studio.</p>
                    <div class="btns">
                        <a class="btn" href="chronologie.html">Zur Chronologie</a>
                        <a class="btn ghost" href="projekte.html#frueher">Frühere Projekte</a>
                    </div>
                </div>
            </div>
        </section>

        <!-- ===== LERNEN: vier Karten (Liste WEG) ===== -->
        <section class="section alt">
            <div class="wrap">
                <div class="section-head">
                    <span class="kicker">Lernen &amp; Üben</span>
                    <h2>Lehrplan und Übe-Tools</h2>
                    <p>Kostenlose Werkzeuge im Browser: Lernziel wählen, Arbeitsblatt zusammenstellen, üben und festhalten, was schon sitzt.</p>
                </div>
                <div class="grid">
{WEG_KARTEN}
                </div>
                <div class="btns"><a class="btn ghost" href="lernen.html">Alles zum Lernen</a> <a class="btn ghost" href="anleitung.html">So funktioniert es</a></div>
            </div>
        </section>

        <!-- ===== KONTAKT-AUFRUF mit E-Mail-Button ===== -->
        <section class="section">
            <div class="wrap section-head" style="margin-bottom:0">
                <span class="kicker">Kontakt</span>
                <h2>Konzert, Studio oder Anfrage?</h2>
                <p>Schreib mir – ich melde mich gerne.</p>
                <div class="btns"><a class="btn" href="mailto:marcscheidegger@mac.com">{MAIL_ICON} E-Mail schreiben</a></div>
            </div>
        </section>
"""
page("index.html", "Home", "Marc Scheidegger – Gitarrist und Sänger mit dem Julian von Flüe Trio, Mala Oreen und Boogiefox. Projekte, Chronologie und Übe-Tools.", home)

# ---------------------------------------------------------------- Seite: Lernen
KONZEPT = """Mein Unterricht ist ein Buffet, keine fixe Schule. Die Lernlandkarte zeigt, was man auf der Gitarre alles lernen kann: 155 Lernziele in fünf Stufen und neun Bereichen. Daraus wählen wir, was zu dir und deinem Stück passt."""

lernen = f"""        <!-- ===== SEITENKOPF: Text links, Porträt rechts ===== -->
        <section class="hero small plain">
            <div class="wrap split">
                <div>
                    <span class="kicker">Lernen &amp; Üben</span>
                    <h1>Such dir aus, was dich weiterbringt</h1>
                    <p class="lead">{KONZEPT}</p>
                    <div class="btns">
                        <a class="btn" href="{LEHRPLAN}">Zum Lehrplan</a>
                        <a class="btn ghost" href="anleitung.html">So funktioniert es</a>
                    </div>
                </div>
                <figure class="m-0 w-full" style="max-width:420px;justify-self:center"><img src="img/marc-scheidegger-portrait.jpg" alt="Porträt Marc Scheidegger mit Hut und Brille" width="900" height="900"><figcaption class="mt-2 font-schreib text-[0.7rem] tracking-widest text-night-300 uppercase">Foto: Andrea Ebener</figcaption></figure>
            </div>
        </section>

        <!-- ===== DER WEG: dieselben drei Karten wie auf der Startseite (Liste WEG) ===== -->
        <section class="section" id="tools">
            <div class="wrap">
                <div class="section-head">
                    <h2>Vom Lernziel zum Üben</h2>
                    <p>Alles läuft im Browser, auf Computer, Tablet und Handy, ohne Anmeldung. Du kannst überall einsteigen.</p>
                </div>
                <div class="grid">
{WEG_KARTEN}
                </div>
            </div>
        </section>

        <!-- ===== WEITERE WERKZEUGE (Liste WERKZEUGE) ===== -->
        <section class="section alt">
            <div class="wrap">
                <div class="section-head">
                    <h2>Weitere Werkzeuge</h2>
                    <p>Für einzelne Themen und zum Vertiefen.</p>
                </div>
                <div class="grid">
{chr(10).join(werkzeug_gruppe(*w) for w in WERKZEUGE)}
                </div>
            </div>
        </section>

        <!-- ===== ÜBEMAPPE: Angebot für andere Lehrpersonen, zugeklappt ===== -->
        <section class="section" id="uebemappe">
            <div class="wrap">
                <details class="mappe-block">
                    <summary><h3>Übemappe für andere Lehrpersonen</h3></summary>
                    <p class="mappe-hinweis">Lektionen, Lernstand, Arbeitsblätter und Übeplan in einer einzigen Datei pro Person. Sie gehört dir, nichts liegt auf einem Server. Wie es geht, steht in der <a href="anleitung.html">Anleitung</a>.</p>
                    <p><a class="btn ghost klein" href="mappe.html">Übemappe öffnen</a></p>
                </details>
            </div>
        </section>

        <!-- ===== TOOL-HISTORY: frühere Werkzeuge (Liste TOOL_HISTORY), zugeklappt ===== -->
        <section class="section" id="tool-history">
            <div class="wrap">
                <details class="mappe-block">
                    <summary><h3>Tool-History</h3></summary>
                    <p class="mappe-hinweis">Frühere Werkzeuge. Ihre Links funktionieren weiter, das meiste davon findest du heute im Baukasten, auf der Lernlandkarte und im Lernwürfel.</p>
                    <ul class="werkzeuge">
{chr(10).join(f'                        <li><a href="{u}">{E(n)}</a><span>{E(x)}</span></li>' for n, u, x in TOOL_HISTORY)}
                    </ul>
                </details>
            </div>
        </section>
"""
page("lernen.html", "Lernen", "Gitarre lernen mit Marc Scheidegger: Lehrplan mit 155 Lernzielen, Arbeitsblatt-Baukasten und Übe-Timer – kostenlos im Browser.", lernen)

# ---------------------------------------------------------------- Seite: Anleitung («So funktioniert es»)
# Unterrichtskonzept, eine Lektion in fünf Schritten, Weg für Lernende, Umgang mit den Dateien.
# Die Bilder img/anleitung-*.jpg sind Bildschirmfotos mit erfundenen Daten. Ändert sich ein Knopf
# in den Tools, hier den Text nachführen und das Bild neu aufnehmen.
# (Titel, Text (HTML), Bild, Bildbeschreibung)
SCHRITTE = [
    ("Mappe öffnen und zurückschauen",
     """Öffne die Datei auf der Seite <a href="mappe.html">Übemappe</a>, beim ersten Mal mit «＋ Neue Mappe». «Auf einen Blick» zeigt Auftrag, laufende Ziele und was liegen geblieben ist. Unter «Roter Faden» siehst du den Verlauf und Vorschläge, wie es weitergehen könnte.""",
     "faden", "Übemappe, Reiter «Auf einen Blick»: Karten mit Auftrag, was dran ist und was liegen geblieben ist"),
    ("Lernziel wählen",
     f"""Tippe auf «＋ Lektion von heute beginnen» und wähle, woran ihr heute arbeitet. Alle Lernziele mit Beschreibung stehen auf der <a href="{LEHRPLAN}">Lernlandkarte</a>. Der Stand hat nur drei Stufen: neu, dran, sitzt.""",
     "lehrplan", "Lernlandkarte: Tabelle mit neun Bereichen und fünf Stufen, in jedem Feld die Anzahl Lernziele"),
    ("Arbeitsblatt dazunehmen",
     f"""Zu gut der Hälfte der Lernziele gibt es ein fertiges Blatt: «＋ Arbeitsblatt» öffnet es im <a href="{BAUKASTEN}">Baukasten</a> in einem neuen Tab. Dort passt du es an, etwa Tonart, Lage oder Grösse, oder nimmst weitere Module dazu: Griffbilder, Schlagmuster, Zupfmuster und TAB zeichnest du dort selber.""",
     "baukasten", "Arbeitsblatt-Baukasten: links die Module zum Zeichnen und Einstellen, rechts die Vorschau mit Griffbildern einer Kadenz"),
    ("Draufschreiben und in die Mappe legen",
     """Mit «Schreiben» notierst du von Hand auf das Blatt, mit Stift, Finger oder Maus. «In die Mappe» legt es samt Handschrift zur Lektion. Hast du das Blatt ohne Mappe begonnen, wählst du sie dann aus. Lass den Tab mit der Mappe offen, bis sie gespeichert ist. In der nächsten Stunde arbeitet ihr am gleichen Blatt weiter.""",
     "blatt", "Arbeitsblatt mit Griffbildern, ein Akkord ist von Hand rot eingekreist, unten die Leiste mit Stift und Farben"),
    ("Auftrag geben und speichern",
     """Zwei bis vier Punkte bis zum nächsten Mal genügen. Sie werden zum Übeplan. Mit «Mappe teilen» speicherst du die Datei oder schickst sie der Schülerin oder dem Schüler. Führst du das Journal auch in der Schulsoftware, kopiert «Für Eleno kopieren» die Lektion als fertigen Text.""",
     "lektion", "Formular einer Lektion: Auftrag mit zwei Punkten und Minuten, darunter Notiz und fertiger Text"),
]

def schritt(i, titel, text, bild, alt):
    return f"""                    <li class="schritt">
                        <div>
                            <span class="tool-nr">Schritt {i + 1}</span>
                            <h3>{E(titel)}</h3>
                            <p>{text}</p>
                        </div>
                        <img src="img/anleitung-{bild}.jpg?v={V}" alt="{E(alt)}" width="1600" height="1120" loading="lazy">
                    </li>"""

anleitung = f"""        <!-- ===== SEITENKOPF: das Konzept ===== -->
        <section class="hero small plain">
            <div class="wrap">
                <span class="kicker">Lernen &amp; Üben</span>
                <h1>So funktioniert es</h1>
                <p class="lead">{KONZEPT} Das Arbeitsblatt dazu entsteht direkt in der Lektion. Die Übemappe hält fest, was dran ist und was schon sitzt.</p>
                <nav class="btns" aria-label="Auf dieser Seite">
                    <a class="btn ghost" href="#lehrpersonen">Für Lehrpersonen</a>
                    <a class="btn ghost" href="#lernende">Für Lernende</a>
                    <a class="btn ghost" href="#dateien">Die Dateien</a>
                </nav>
            </div>
        </section>

        <!-- ===== FÜR LEHRPERSONEN: eine Lektion in fünf Schritten (Liste SCHRITTE) ===== -->
        <section class="section" id="lehrpersonen">
            <div class="wrap">
                <div class="section-head">
                    <h2>Für Lehrpersonen: eine Lektion in fünf Schritten</h2>
                    <p>So setze ich die Werkzeuge ein. Du kannst sie auch einzeln brauchen, zum Beispiel nur den Lehrplan oder nur den Baukasten.</p>
                </div>
                <ol class="schritte">
{chr(10).join(schritt(i, *s) for i, s in enumerate(SCHRITTE))}
                </ol>
                <h3 class="mt-14">Darf ich die Blätter verwenden?</h3>
                <p class="max-w-3xl text-night-300">Ja. Lehrpersonen dürfen die Blätter im eigenen Unterricht verwenden, auch im bezahlten. Sonst gilt die Lizenz <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de" rel="license">CC BY-NC-SA 4.0</a>: weitergeben und anpassen mit Namensnennung, unter der gleichen Lizenz und nicht kommerziell.</p>
            </div>
        </section>

        <!-- ===== FÜR LERNENDE ===== -->
        <section class="section alt" id="lernende">
            <div class="wrap">
                <div class="section-head">
                    <h2>Für Lernende</h2>
                    <p>Mit oder ohne Lehrperson, ohne Anmeldung.</p>
                </div>
                <ol class="kurz">
                    <li><b>Ziel wählen.</b> Auf der <a href="{LEHRPLAN}">Lernlandkarte</a> eine Stufe und einen Bereich antippen und aussuchen, was dich reizt.</li>
                    <li><b>Blatt öffnen.</b> Viele Lernziele haben ein Arbeitsblatt zum Drucken oder zum Üben am Bildschirm.</li>
                    <li><b>Üben.</b> Hast du eine Mappe von deiner Lehrperson, öffne sie im <a href="{TIMER}">Übe-Timer</a>: Dein Übeplan ist dann schon da. Für Abwechslung tippst du auf der Lernlandkarte auf «Damit würfeln».</li>
                    <li><b>Festhalten.</b> Setze auf der Lernlandkarte, was dran ist und was sitzt, und speichere deine Mappe.</li>
                </ol>
            </div>
        </section>

        <!-- ===== DIE DATEIEN ===== -->
        <section class="section" id="dateien">
            <div class="wrap">
                <div class="section-head">
                    <h2>Die Dateien</h2>
                    <p>Es gibt kein Konto und keinen Speicher im Internet. Was du behalten willst, speicherst du selber als Datei.</p>
                </div>
                <div class="grid">
                    <div class="card datei"><div class="body">
                        <h3>Übemappe</h3>
                        <p>Eine Datei pro Schülerin oder Schüler, mit Lektionen, Lernstand, Arbeitsblättern, Übeplan und Übe-Journal.</p>
                        <p><b>Name:</b> <span class="dateiname">Uebemappe-Name-Datum.json</span></p>
                        <p><b>Öffnen:</b> auf der Seite <a href="mappe.html">Übemappe</a>, auf der Lernlandkarte, im Übe-Timer und im Lernwürfel, immer mit «Mappe öffnen».</p>
                    </div></div>
                    <div class="card datei"><div class="body">
                        <h3>Blattdatei</h3>
                        <p>Ein einzelnes Arbeitsblatt, das sich weiterbearbeiten lässt, samt Handschrift und Ausschnitten. Du brauchst sie nur, wenn du ein Blatt ohne Mappe aufbewahren willst.</p>
                        <p><b>Sichern:</b> im Baukasten unter «Mein Blatt», «Datei und Vorlagen».</p>
                        <p><b>Öffnen:</b> am gleichen Ort oder in einer Lektion mit «＋ Gesicherte Blattdatei».</p>
                    </div></div>
                    <div class="card datei"><div class="body">
                        <h3>PDF</h3>
                        <p>Zum Ausdrucken und Verschicken. Ein PDF lässt sich im Baukasten nicht mehr verändern.</p>
                        <p><b>Sichern:</b> «Drucken / PDF» antippen und im Druckfenster als PDF speichern.</p>
                    </div></div>
                </div>
                <h3 class="mt-14">Gut zu wissen</h3>
                <ul class="kurz">
                    <li><b>Immer über die Seite öffnen.</b> Ein Doppelklick auf die Datei zeigt nur Text. Öffne zuerst die Webseite und wähle dort die Datei.</li>
                    <li><b>Vor dem Schliessen speichern.</b> Die Seite Übemappe merkt sich nichts. Nach Änderungen auf «Mappe teilen» tippen; auf dem iPad dann «In Dateien sichern».</li>
                    <li><b>Mehrere Mappen auf einmal.</b> Wähle auf der Seite Übemappe alle Mappen des Unterrichtstages aus. Eine Übersicht zeigt pro Person Auftrag und Stand, und du wechselst mit einem Tippen. Speichere jede Mappe nach der Lektion.</li>
                    <li><b>Mit der neusten Datei weiterarbeiten.</b> Das Datum steht im Namen. Zwei Fassungen der gleichen Mappe lassen sich nicht zusammenführen.</li>
                    <li><b>Ein fester Ort hilft.</b> Zum Beispiel ein Ordner pro Schülerin oder Schüler. Der Name in der Mappe ist freiwillig.</li>
                    <li><b>Deine Daten bleiben bei dir.</b> Die Seiten lesen die Datei nur im Browser, nichts wird hochgeladen.</li>
                </ul>
                <div class="btns">
                    <a class="btn" href="{LEHRPLAN}">Zum Lehrplan</a>
                    <a class="btn ghost" href="mappe.html">Übemappe öffnen</a>
                    <a class="btn ghost" href="kontakt.html">Frage stellen</a>
                </div>
            </div>
        </section>
"""
page("anleitung.html", "So funktioniert es", "Unterrichtskonzept und Anleitung: mit Lernlandkarte, Arbeitsblatt-Baukasten, Übe-Timer und Übemappe Gitarre lernen und unterrichten.", anleitung, current="lernen.html")

# ---------------------------------------------------------------- Seite: Übemappe
# Übersicht einer Übemappe (Datei der Schüler/innen aus Übe-Timer, Würfel und Lernlandkarte, Format: MAPPE.md
# in den Tools). Die Datei wird nur im Browser gelesen (js/mappe.js, js/mappe-seite.js) –
# nichts geht an den Server, und nach dem Schliessen der Seite ist nichts mehr gespeichert.
mappe_seite = """        <!-- ===== SEITENKOPF ===== -->
        <section class="hero small plain">
            <div class="wrap">
                <span class="kicker">Lernen &amp; Üben</span>
                <h1>Übemappe</h1>
                <p class="lead">Auf einen Blick, was dran ist. Dazu Lektionen, Übeplan, roter Faden und Schülergespräch.</p>
                <div class="btns">
                    <label class="btn" for="mappeDatei">📂 Mappe öffnen</label>
                    <input id="mappeDatei" type="file" accept=".json,application/json" multiple hidden>
                    <button type="button" class="btn ghost" id="mappeNeu">＋ Neue Mappe</button>
                    <a class="btn ghost" href="anleitung.html">So funktioniert es</a>
                </div>
                <p class="mappe-schutz">Du kannst mehrere Mappen auf einmal auswählen, zum Beispiel alle eines Unterrichtstages: am Mac mit gedrückter Cmd-Taste anklicken oder aus dem Finder auf diese Seite ziehen. Sie werden nur in deinem Browser angezeigt. Nichts wird hochgeladen oder gespeichert – nach dem Schliessen der Seite sind sie wieder weg.</p>
                <p class="mappe-meldung" id="mappeMeldung" role="status"></p>
            </div>
        </section>

        <!-- ===== EIN ARBEITSBLATT WARTET AUF SEINE MAPPE (js/mappe-seite.js, blattZeigen) ===== -->
        <div class="blatt-wartet" id="blattWartet" role="status" hidden>
            <p id="blattText"></p>
            <div class="btns" id="blattKnoepfe"></div>
        </div>

        <!-- ===== ÜBERSICHT ÜBER MEHRERE MAPPEN (js/uebersicht.js) ===== -->
        <section class="section mappe-seite" id="mappeUebersicht" hidden>
            <div class="wrap">
                <div class="mappe-kopf">
                    <h2>Alle Mappen</h2>
                    <div class="btns mappe-aktionen">
                        <label class="btn ghost" for="mappeDatei">＋ Weitere Mappen</label>
                        <button type="button" class="btn ghost" id="alleSchliessen">Alle schliessen</button>
                    </div>
                </div>
                <p class="mappe-meldung" id="uebersichtMeldung" role="status"></p>
                <div id="uebersichtInhalt"></div>
                <p class="mappe-hinweis fd-fuss">Auf einen Namen tippen öffnet die Mappe. Geübt: ✓ ja, ~ etwas, ✗ nein, ? weiss nicht, das Neuste rechts. Speichere jede Mappe nach der Lektion.</p>
            </div>
        </section>

        <!-- ===== INHALT DER MAPPE (wird von js/mappe-seite.js gefüllt) ===== -->
        <!-- Fünf Reiter, immer nur einer sichtbar (reiterZeigen in mappe-seite.js). Beim Drucken stehen alle untereinander. -->
        <section class="section mappe-seite" id="mappeInhalt" hidden>
            <div class="wrap">
                <div class="mappe-kopf">
                    <div>
                        <button type="button" class="mappe-zurueck mappe-aktionen" id="mappeAlle" hidden>← Alle Mappen</button>
                        <h2 id="mappeTitel">Übemappe</h2>
                        <p id="mappeInfo" class="mappe-info"></p>
                    </div>
                    <!-- Was man selten braucht -->
                    <details class="mappe-mehr mappe-aktionen" id="mappeMehr">
                        <summary>Name, Drucken, Schliessen</summary>
                        <div>
                            <label class="mappe-name">Name (freiwillig)
                                <input id="mappeName" type="text" maxlength="40" placeholder="z. B. Vorname" autocomplete="off">
                            </label>
                            <button type="button" class="btn ghost klein" id="mappeDrucken">Drucken / PDF</button>
                            <button type="button" class="btn ghost klein" id="mappeText">⬇ Als Text</button>
                            <button type="button" class="btn ghost klein" id="mappeSchliessen">Mappe schliessen</button>
                        </div>
                    </details>
                </div>

                <div class="mappe-leiste">
                    <div class="mappe-reiter" id="mappeReiter" role="tablist" aria-label="Bereiche der Mappe">
                        <button type="button" role="tab" id="reiter-blick" aria-controls="tafel-blick">Auf einen Blick</button>
                        <button type="button" role="tab" id="reiter-lektion" aria-controls="tafel-lektion">Lektion</button>
                        <button type="button" role="tab" id="reiter-ueben" aria-controls="tafel-ueben">Üben</button>
                        <button type="button" role="tab" id="reiter-faden" aria-controls="tafel-faden">Roter Faden</button>
                        <button type="button" role="tab" id="reiter-gespraech" aria-controls="tafel-gespraech">Gespräch</button>
                    </div>
                    <button type="button" class="btn klein" id="mappeWeitergeben">↗ Mappe teilen</button>
                </div>
                <p class="mappe-ungesichert" id="mappeUngesichert" role="status"></p>

                <!-- 1. Was ist dran? (Faden.blick in faden.js) -->
                <div class="mappe-tafel" id="tafel-blick" role="tabpanel" aria-labelledby="reiter-blick">
                    <h3 class="nur-druck">Auf einen Blick</h3>
                    <div id="blickInhalt"></div>
                </div>

                <!-- 2. Lektion festhalten (lektion.js) -->
                <div class="mappe-tafel" id="tafel-lektion" role="tabpanel" aria-labelledby="reiter-lektion">
                    <h3 class="nur-druck">Lektion</h3>
                    <div id="lektionInhalt"></div>
                </div>

                <!-- 3. Üben: Übeplan, Journal aus dem Übe-Timer, Antworten aus dem früheren Würfel -->
                <div class="mappe-tafel" id="tafel-ueben" role="tabpanel" aria-labelledby="reiter-ueben">
                    <section class="mappe-block mappe-plan" id="blockPlan">
                        <h3>Übeplan</h3>
                    <p class="mappe-hinweis">Der Plan entsteht aus dem Auftrag der neusten Lektion. Hier kannst du ihn anpassen. Öffnet die Schülerin oder der Schüler die Mappe im Übe-Timer, ist er dort als Übeprogramm bereit.</p>
                    <ol class="plan-zeilen" id="planZeilen"></ol>
                    <div class="btns">
                        <button type="button" class="btn ghost" id="planNeu">＋ Übung</button>
                        <button type="button" class="btn" id="planUebernehmen">In die Mappe übernehmen</button>
                    </div>
                    <p class="mappe-meldung" id="planMeldung" role="status"></p>
                    </section>
                    <details class="mappe-block" id="blockMaterial" hidden>
                        <summary><h3>Stücke und Inhalte</h3></summary>
                    <p class="mappe-hinweis">Alles aus der Bibliothek, was in dieser Mappe vorkommt, das Neuste zuerst.</p>
                    <div class="mat-alle gespraech"></div>
                    </details>
                    <section class="mappe-block" id="blockTimer" hidden>
                        <h3>Journal aus dem Übe-Timer</h3>
                    <div class="mappe-zahlen" id="timerZahlen"></div>
                    <div class="mappe-wochen" id="timerWochen" aria-label="Übezeit pro Woche"></div>
                    <details class="mappe-unter" id="timerSessionsBox">
                        <summary id="timerSessionsTitel">Alle Übesessions</summary>
                        <div id="timerSessions"></div>
                    </details>
                    </section>
                    <details class="mappe-block" id="blockWuerfel" hidden>
                        <summary><h3>Akkorde der 1. Lage (früherer Würfel)</h3></summary>
                    <div class="mappe-zahlen" id="wuerfelZahlen"></div>
                    <div class="mappe-akkorde" id="wuerfelAkkorde"></div>
                    <details class="mappe-unter">
                        <summary>Letzte Antworten</summary>
                        <ol class="mappe-verlauf" id="wuerfelVerlauf"></ol>
                    </details>
                    </details>
                </div>

                <!-- 4. Roter Faden und Lernstand -->
                <div class="mappe-tafel" id="tafel-faden" role="tabpanel" aria-labelledby="reiter-faden">
                    <h3 class="nur-druck">Roter Faden</h3>
                    <section class="mappe-block" id="fadenInhalt"></section>
                    <details class="mappe-block" id="blockZiele" hidden>
                        <summary><h3>Lernstand nach Bereich</h3></summary>
                    <div class="mappe-zahlen" id="zieleZahlen"></div>
                    <h4>Das ist dran</h4>
                    <ol class="mappe-verlauf" id="zieleDran"></ol>
                    <h4>Stand nach Bereich</h4>
                    <ol class="mappe-verlauf" id="zieleBereiche"></ol>
                    <details class="mappe-unter">
                        <summary>Was schon sitzt</summary>
                        <ol class="mappe-verlauf" id="zieleSitzt"></ol>
                    </details>
                    <p class="mappe-hinweis">Ändern kannst du den Stand in der Lektion, im Schülergespräch oder auf der <a href="https://caged.marcscheidegger.ch/landkarte.html">Lernlandkarte</a>: Dort dieselbe Mappe öffnen.</p>
                    </details>
                </div>

                <!-- 5. Schülergespräch und Schuljahr -->
                <div class="mappe-tafel" id="tafel-gespraech" role="tabpanel" aria-labelledby="reiter-gespraech">
                    <section class="mappe-block gespraech" id="blockGespraech">
                        <h3>Schülergespräch</h3>
                    <p class="mappe-hinweis">Zurückschauen, einschätzen, wünschen, abmachen. Grundlage sind die Lernziele der <a href="https://caged.marcscheidegger.ch/landkarte.html">Lernlandkarte</a>. Keine Noten.</p>
                    <div id="gespraechInhalt"></div>
                    </section>
                    <details class="mappe-block" id="blockJahr">
                        <summary><h3>Schuljahr im Überblick</h3></summary>
                        <div id="jahrInhalt"></div>
                    </details>
                </div>
            </div>
        </section>
"""
page("mappe.html", "Übemappe", "Übemappe ansehen: Übe-Journal und Lernstand aus den Übe-Tools von Marc Scheidegger – nur im Browser, ohne Upload.",
     mappe_seite, current="lernen.html", skripte=("js/mappe.js", "js/zentrale.js", "js/lernziele.js", "js/gespraech.js", "js/material.js", "js/blaetter.js", "js/lektion.js", "js/faden.js", "js/uebersicht.js", "js/mappe-seite.js"))

# ---------------------------------------------------------------- Seite: Kontakt
kontakt = f"""        <!-- ===== SEITENKOPF ===== -->
        <section class="hero small plain">
            <div class="wrap">
                <span class="kicker">Kontakt</span>
                <h1>Lass uns<br>Musik machen</h1>
                <p class="lead">Konzertanfragen, Studioaufnahmen, Online-Kurse oder einfach eine Frage – ich freue mich auf deine Nachricht.</p>
            </div>
        </section>

        <!-- ===== E-MAIL-KARTE (links) und SOCIAL MEDIA (rechts, Liste SOCIAL) ===== -->
        <section class="section">
            <div class="wrap grid two">
                <a class="card mail-card" href="mailto:marcscheidegger@mac.com">
                    <span class="mail-icon">{MAIL_ICON}</span>
                    <span class="kicker">E-Mail</span>
                    <strong>marcscheidegger@mac.com</strong>
                    <span class="more">Nachricht schreiben</span>
                </a>
                <div style="display:grid;gap:24px;align-content:start">
                    <div class="card"><div class="body">
                        <h2 style="font-size:1.4rem">Social Media</h2>
                        <ul class="links">
{social_links("                            ")}
                        </ul>
                    </div></div>
                </div>
            </div>
        </section>
"""
page("kontakt.html", "Kontakt", "Kontakt zu Marc Scheidegger für Konzertanfragen, Studioaufnahmen und Online-Kurse.", kontakt)

# ---------------------------------------------------------------- Seiten: Impressum und Datenschutz
# Reiner Text ("prose" = gut lesbare Textbreite). current="-" → kein Menüpunkt hervorgehoben.
impressum = """        <!-- ===== IMPRESSUM ===== -->
        <section class="section">
            <div class="wrap prose">
                <span class="kicker">Rechtliches</span>
                <h1>Impressum</h1>
                <h2>Verantwortlich für den Inhalt</h2>
                <p>Marc Scheidegger<br>
                Rüsseckstrasse 5<br>
                4800 Zofingen<br>
                Schweiz</p>
                <p>E-Mail: <a href="mailto:marcscheidegger@mac.com">marcscheidegger@mac.com</a></p>
                <h2>Haftung für Links</h2>
                <p>Diese Website enthält Links zu externen Websites. Für deren Inhalte sind ausschliesslich die jeweiligen Betreiber verantwortlich.</p>
                <h2>Urheberrechte</h2>
                <p>Texte, Fotos und Grafiken auf dieser Website sind urheberrechtlich geschützt. Die Fotos stammen von den jeweiligen Bands bzw. Fotografinnen und Fotografen (z.&nbsp;B. Mala Oreen: Andrea Ebener). Eine Verwendung ist nur mit Einwilligung erlaubt.</p>
            </div>
        </section>
"""
page("impressum.html", "Impressum", "Impressum von marcscheidegger.ch", impressum, current="-")

datenschutz = """        <!-- ===== DATENSCHUTZERKLÄRUNG ===== -->
        <section class="section">
            <div class="wrap prose">
                <span class="kicker">Rechtliches</span>
                <h1>Datenschutz</h1>
                <p>Diese Website verzichtet bewusst auf Cookies, Tracking und Werbung. Schriften und Skripte werden direkt von diesem Server geladen. Inhalte von Drittanbietern (Videos, Hörproben) werden erst nach einem Klick geladen, siehe unten.</p>
                <h2>Verantwortlich</h2>
                <p>Marc Scheidegger, <a href="mailto:marcscheidegger@mac.com">marcscheidegger@mac.com</a> (Adresse siehe <a href="impressum.html">Impressum</a>).</p>
                <h2>Server-Logdateien</h2>
                <p>Beim Aufruf der Website speichert der Webserver technisch notwendige Daten (IP-Adresse, Datum und Uhrzeit, aufgerufene Seite, Browser). Diese Daten dienen dem sicheren Betrieb und werden nach kurzer Zeit gelöscht. Die Website wird bei der Metanet AG in Zürich (Schweiz) gehostet; die Daten bleiben auf deren Servern in der Schweiz.</p>
                <h2>E-Mail</h2>
                <p>Wenn du mir per E-Mail schreibst, verwende ich deine Angaben nur, um deine Anfrage zu beantworten. Die Daten werden nicht weitergegeben.</p>
                <h2>Übe-Tools</h2>
                <p>Die Übe-Tools auf zufall.marcscheidegger.ch (früherer Würfel), uebetimer.marcscheidegger.ch (Übe-Timer) und caged.marcscheidegger.ch (Lernlandkarte, Baukasten, Lernwürfel, Instrumentengrafiken) laufen vollständig in deinem Browser. Der Übe-Timer speichert dein Übeprogramm und deine Einstellungen, der Lernwürfel seinen Inhalt, der frühere Würfel deinen Lernstand bei den Akkorden (gewusst / nicht gewusst) und deine Anzeige-Einstellungen bei den CAGED-Formen, die Lernlandkarte deine geöffnete Übemappe, bis du sie schliesst. Diese Daten liegen nur im Speicher deines Browsers auf deinem Gerät (localStorage) und werden weder an mich noch an Dritte übertragen. Es werden dafür keine Cookies verwendet.</p>
                <p>Ausnahme ist «Live teilen» im Baukasten: Nur wenn die Lehrperson es einschaltet, gehen das gezeigte Arbeitsblatt samt Handschrift, Zeiger und eingefügten Bildern über diesen Server an die Geräte, die den Code eingeben. Die Daten werden mit dem Beenden gelöscht, sonst sind sie drei Stunden nach der letzten Änderung nicht mehr abrufbar und werden beim nächsten Live-Teilen gelöscht. Die zuschauenden Geräte erhalten dafür eine zufällige Kennung, damit ihre Anzahl angezeigt werden kann.</p>
                <p>Arbeitsblätter, die ich per Link weitergebe, liegen auf dem Server dieser Website. Wer so einen Link öffnet, lädt das Blatt von bibliothek.marcscheidegger.ch. Was du selber darauf schreibst, bleibt in deinem Browser.</p>
                <p>Löschen kannst du diese Daten jederzeit in den Tools selbst (z.&nbsp;B. „Lernstand löschen“) oder in den Einstellungen deines Browsers (Websitedaten löschen). Griffbilder, PNG- und PDF-Dateien werden ebenfalls direkt in deinem Browser erstellt.</p>
                <h2>Videos</h2>
                <p>Videos und Hörproben von YouTube, SRF und Apple Music sind so eingebunden, dass beim Besuch der Seite keine Daten an diese Anbieter gehen. Erst wenn du auf ein Video oder eine Hörprobe klickst, wird der Player des Anbieters geladen (YouTube im erweiterten Datenschutzmodus, youtube-nocookie.com). Dabei erhält der Anbieter deine IP-Adresse und es gelten seine Datenschutzbestimmungen.</p>
                <h2>Externe Links</h2>
                <p>Die Instagram-Bilder auf der Startseite (sofern angezeigt) sind Kopien meiner eigenen Beiträge und werden von diesem Server ausgeliefert. Beim Anschauen werden keine Daten an Instagram übertragen; erst ein Klick auf ein Bild öffnet den Beitrag auf Instagram.</p>
                <p>Links zu anderen Websites (z.&nbsp;B. Instagram, YouTube, Moodle, Noteflight) führen zu Angeboten mit eigenen Datenschutzbestimmungen. Beim Anklicken verlässt du diese Website.</p>
                <h2>Deine Rechte</h2>
                <p>Du kannst jederzeit Auskunft über deine gespeicherten Daten verlangen sowie deren Berichtigung oder Löschung beantragen. Es gilt das Schweizer Datenschutzgesetz (DSG).</p>
            </div>
        </section>
"""
page("datenschutz.html", "Datenschutz", "Datenschutzerklärung von marcscheidegger.ch", datenschutz, current="-")

# ---------------------------------------------------------------- Seite: 404 (Fehlerseite)
# Erscheint bei jeder Adresse, die es nicht gibt (eingestellt in .htaccess).
page("404.html", "Seite nicht gefunden", "Diese Seite gibt es nicht.", """        <section class="hero small plain">
            <div class="wrap">
                <span class="kicker">Fehler 404</span>
                <h1>Falscher Ton.</h1>
                <p class="lead">Diese Seite gibt es nicht (mehr). Vielleicht findest du hier, was du suchst:</p>
                <div class="btns">
                    <a class="btn" href="/">Zur Startseite</a>
                    <a class="btn ghost" href="/projekte.html">Projekte</a>
                    <a class="btn ghost" href="/lernen.html">Lernen</a>
                </div>
            </div>
        </section>
""", current="-")

# Die 404-Seite kann unter jeder Adresse erscheinen (z. B. /alt/seite). Damit CSS und
# Bilder trotzdem gefunden werden, bekommen ihre Links ein "/" davor (= ab Hauptordner).
p404 = os.path.join(OUT, "404.html")
with open(p404) as f:
    t = re.sub(r'(href|src)="(css|js|favicon|index|img)', r'\1="/\2', f.read())
with open(p404, "w") as f:
    f.write(t)

# CSS mit Tailwind erzeugen: src/site.tailwind.css → css/site.css (nur verwendete Klassen, verkleinert).
# Das Programm liegt in tools/ (nicht in Git, nicht online). Fehlt es, bleibt css/site.css wie es ist.
TW = os.path.join(OUT, "tools", "tailwindcss-macos-arm64")
if os.path.exists(TW):
    subprocess.run([TW, "-i", os.path.join(OUT, "src", "site.tailwind.css"),
                    "-o", os.path.join(OUT, "css", "site.css"), "--minify"], check=True, capture_output=True)
else:
    print("Hinweis: tools/tailwindcss-macos-arm64 fehlt – css/site.css nicht neu erzeugt")

# Kurze Bestätigung im Terminal mit allen Jahren der Chronologie
print("ok", years)
