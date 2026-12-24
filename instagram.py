#!/usr/bin/env python3
# =============================================================================
# Instagram-Feed für die Startseite – ohne Tracking
# =============================================================================
# Holt die neusten Beiträge von @marscx über die offizielle Instagram-Schnittstelle
# («Instagram API with Instagram Login», graph.instagram.com), speichert die Bilder
# verkleinert in img/insta/ und schreibt instagram.json. build.py zeigt daraus auf der
# Startseite ein Raster. Die Bilder kommen so von marcscheidegger.ch selbst: Beim
# Anschauen der Website gehen keine Daten an Instagram, erst ein Klick auf ein Bild
# öffnet den Beitrag auf Instagram.
#
# Zugangsschlüssel (Token): steht in der Datei .instagram-token (nur auf diesem Mac,
# nie im Git, nie online). Anleitung zum Erstellen: INSTAGRAM.md.
# Der Schlüssel gilt 60 Tage; das Skript erneuert ihn bei jedem Lauf nach 7 Tagen
# automatisch. Läuft es länger als 60 Tage nicht, muss ein neuer erstellt werden.
#
# Aufruf (wöchentlich zusammen mit konzerte.py):
#   python3 instagram.py        → instagram.json + img/insta/*.jpg, danach python3 build.py
# =============================================================================

import datetime
import json
import os
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request

OUT = os.path.dirname(os.path.abspath(__file__))
TOKEN_DATEI = os.path.join(OUT, ".instagram-token")
JSON_DATEI = os.path.join(OUT, "instagram.json")
BILDER = os.path.join(OUT, "img", "insta")
ANZAHL = 6                       # so viele Beiträge zeigt die Startseite
API = "https://graph.instagram.com"


def token_lesen():
    """Token aus .instagram-token: entweder nur der Schlüssel (so legst du die Datei an)
    oder JSON {"token": …, "erneuert": "JJJJ-MM-TT"} (so schreibt das Skript sie)."""
    if not os.path.exists(TOKEN_DATEI):
        sys.exit("Keine Datei .instagram-token – siehe INSTAGRAM.md. Startseite bleibt ohne Instagram.")
    text = open(TOKEN_DATEI, encoding="utf-8").read().strip()
    try:
        d = json.loads(text)
        return d["token"], d.get("erneuert")
    except (ValueError, KeyError, TypeError):
        return text, None


# Token samt heutigem Datum speichern (Token = Zugangsschlüssel).
def token_schreiben(token):
    with open(TOKEN_DATEI, "w", encoding="utf-8") as f:
        json.dump({"token": token, "erneuert": datetime.date.today().isoformat()}, f)
    os.chmod(TOKEN_DATEI, 0o600)            # nur für dich lesbar


# Eine Anfrage an die Instagram-Schnittstelle stellen (Adresse plus Parameter)
# und die Antwort als Python-Daten zurückgeben.
def abrufen(pfad, **param):
    url = f"{API}/{pfad}?{urllib.parse.urlencode(param)}"
    try:
        with urllib.request.urlopen(url, timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        # Fehlermeldung von Instagram zeigen, aber nie den Token
        try:
            meldung = json.load(e)["error"]["message"]
        except Exception:
            meldung = str(e)
        sys.exit(f"Instagram meldet einen Fehler ({e.code}): {meldung}")


def token_erneuern(token, erneuert):
    """Langlebigen Token verlängern (geht frühestens 24 h nach dem Erstellen)."""
    if erneuert and (datetime.date.today() - datetime.date.fromisoformat(erneuert)).days < 7:
        return token
    d = abrufen("refresh_access_token", grant_type="ig_refresh_token", access_token=token)
    neu = d.get("access_token")
    if neu:
        token_schreiben(neu)
        print("Token erneuert, gültig für weitere", round(d.get("expires_in", 0) / 86400), "Tage")
        return neu
    return token


# Ein Bild herunterladen und mit dem Mac-Programm «sips» auf höchstens 640 Pixel verkleinern.
def bild_laden(url, ziel):
    with urllib.request.urlopen(url, timeout=60) as r, open(ziel, "wb") as f:
        f.write(r.read())
    # verkleinern (macOS: sips), damit die Startseite schnell bleibt
    subprocess.run(["sips", "-Z", "640", "-s", "format", "jpeg", "-s", "formatOptions", "78", ziel, "--out", ziel],
                   check=True, capture_output=True)


# Ablauf: Token lesen und erneuern → neuste Beiträge holen → Bilder speichern → instagram.json
# schreiben. «ANZAHL * 2» holt Reserve, falls ein Beitrag kein Bild hat.
def main():
    token, erneuert = token_lesen()
    token = token_erneuern(token, erneuert)
    d = abrufen("me/media", fields="id,caption,media_type,media_url,thumbnail_url,permalink,timestamp",
                limit=ANZAHL * 2, access_token=token)
    os.makedirs(BILDER, exist_ok=True)
    beitraege = []
    for m in d.get("data", []):
        bild = m.get("thumbnail_url") if m.get("media_type") == "VIDEO" else m.get("media_url")
        if not bild:
            continue
        datei = f"{m['id']}.jpg"
        pfad = os.path.join(BILDER, datei)
        if not os.path.exists(pfad):
            bild_laden(bild, pfad)
        text = " ".join((m.get("caption") or "").split())
        beitraege.append({
            "id": m["id"],
            "link": m["permalink"],
            "datum": m["timestamp"][:10],
            "typ": m.get("media_type", "IMAGE"),
            "text": text[:200],
            "bild": f"img/insta/{datei}",
        })
        if len(beitraege) == ANZAHL:
            break
    # alte Bilder entfernen, die nicht mehr gezeigt werden
    behalten = {os.path.basename(b["bild"]) for b in beitraege}
    for f in os.listdir(BILDER):
        if f.endswith(".jpg") and f not in behalten:
            os.remove(os.path.join(BILDER, f))
    with open(JSON_DATEI, "w", encoding="utf-8") as f:
        json.dump(beitraege, f, ensure_ascii=False, indent=1)
    print(f"instagram: {len(beitraege)} Beiträge")


if __name__ == "__main__":
    main()
