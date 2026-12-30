'use strict';

// =============================================================================
// Lektionen festhalten (Seite mappe.html)
// =============================================================================
// Teil "unterricht" der Übemappe (Format: MAPPE.md in den Übe-Tools):
//   { version: 1, lektionen: [ {
//       id, geaendert,                 // Nummer und Zeitpunkt der letzten Änderung
//       datum: "2027-01-11", ausgefallen: false,
//       geuebt: "" | "ja" | "etwas" | "nein" | "unbekannt",   // seit der letzten Lektion
//       ziele: [ kennung ],            // heute gemacht (Lernziele aus lernziele.js)
//       neuDran: [ kennung ],          // davon: erst diese Lektion hat sie auf «dran» gesetzt
//       stuecke: [ "…" ],
//       blaetter: [ kennung ],         // Arbeitsblätter dieser Lektion (die Blätter selbst: blaetter.js)
//       material: [ kennung ],         // Einträge aus der Bibliothek (die Einträge selbst: material.js)
//       auftrag: [ { thema, ziel?, material?, minuten, erledigt?: "ja" | "teils" | "nein" } ],
//       notiz: "…" } ] }
// «erledigt» steht beim Auftrag selbst: Es wird in der nächsten Lektion angetippt.
// Der Auftrag der neusten Lektion ist zugleich der Übeplan (Teil "uebetimer").
// Der Lernstand (dran, sitzt) steht nur einmal, im Teil "lernziele".

// Alles steckt in einer Funktion, die sofort ausgeführt wird. Von aussen sichtbar
// ist nur, was ganz unten bei «return» steht.
const Lektion = (() => {
    const GEUEBT = [['ja', 'ja'], ['etwas', 'etwas'], ['nein', 'nein'], ['unbekannt', 'weiss nicht']];
    const ERLEDIGT = [['ja', 'gemacht'], ['teils', 'teilweise'], ['nein', 'nicht']];
    const LANDKARTE = Zentrale.LANDKARTE;

    // ---------- Kleine Helfer ----------
    const el = (tag, cls, text) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    };
    // Ein Datum wie "2027-01-11" als Mittag dieses Tages lesen, damit es nie auf den Vortag rutscht
    const alsDatum = (d) => new Date(d + 'T12:00:00');
    const tag = (d) => alsDatum(d).toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    const isoTag = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const name = (liste, id) => (liste.find((x) => x[0] === id) || ['', ''])[1];
    const zieleVon = (l) => l.ziele.map((id) => LERNZIELE.ziel(id)).filter(Boolean);

    // ---------- Daten ----------
    // Alle Lektionen, älteste zuerst. Fehlende Felder werden ergänzt.
    function lektionen(mappe) {
        const t = mappe.tools.unterricht;
        if (!t || !Array.isArray(t.lektionen)) return [];
        t.lektionen = t.lektionen.filter((l) => l && l.datum);
        for (const l of t.lektionen) {
            for (const k of ['ziele', 'neuDran', 'stuecke', 'blaetter', 'material', 'auftrag']) if (!Array.isArray(l[k])) l[k] = [];
        }
        t.lektionen.sort((a, b) => a.datum.localeCompare(b.datum));
        return [...t.lektionen];   // eine Kopie der Liste, damit niemand aus Versehen Lektionen aus der Mappe nimmt
    }
    const neuste = (mappe) => lektionen(mappe).slice(-1)[0] || null;
    // Die letzte Lektion vor l, die stattgefunden hat
    function vorherige(mappe, l) {
        const alle = lektionen(mappe);
        return alle.slice(0, alle.indexOf(l)).reverse().find((x) => !x.ausgefallen) || null;
    }
    function neue(mappe) {
        const t = Mappe.teil(mappe, 'unterricht', () => ({ version: 1, lektionen: [] }));
        if (!Array.isArray(t.lektionen)) t.lektionen = [];
        const l = {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
            geaendert: new Date().toISOString(),
            datum: isoTag(new Date()), ausgefallen: false, geuebt: '',
            ziele: [], neuDran: [], stuecke: [], blaetter: [], material: [], auftrag: [], notiz: '',
        };
        t.lektionen.push(l);
        return l;
    }
    // Den Auftrag der neusten Lektion als Übeplan eintragen (der Übe-Timer rechnet in Sekunden)
    function planSchreiben(mappe) {
        const l = neuste(mappe);
        if (!l) return;
        const t = Mappe.teil(mappe, 'uebetimer', () => ({ version: 1, plan: [], journal: [] }));
        t.plan = l.auftrag.filter((a) => a.thema.trim()).map((a) => {
            const links = Material.links(mappe, a.material);   // damit SuS sie im Übe-Timer direkt öffnen können
            return { thema: a.thema.trim(), sekunden: a.minuten * 60, ...(links.length ? { links } : {}) };
        });
    }

    // ---------- Text für Eleno ----------
    // Eine Lektion als kurzer Text, ohne Namen. Leere Angaben fallen weg.
    function lektionText(mappe, l) {
        const z = [`Lektion vom ${tag(l.datum)}`];
        const zeile = (titel, text) => { if (text) z.push(`${titel}: ${text}`); };
        const auftrag = (liste, zusatz) => liste.filter((a) => a.thema.trim()).map((a) => a.thema.trim() + zusatz(a)).join(', ');
        if (l.ausgefallen) z.push('Ausgefallen');
        else {
            const v = vorherige(mappe, l), st = LERNZIELE.staende(mappe.tools.lernziele);
            // Neu sitzt, was zwischen dieser und der nächsten Lektion so markiert wurde (auch wenn erst später nachgetragen)
            const naechste = lektionen(mappe).find((x) => x.datum > l.datum);
            const neuHier = (x) => {
                const s = st[x.id], am = s && isoTag(new Date(s.seit));
                return !!s && s.stand === 'sitzt' && am >= l.datum && (!naechste || am < naechste.datum);
            };
            zeile('Geübt', name(GEUEBT, l.geuebt));
            if (v) zeile('Auftrag vom letzten Mal', auftrag(v.auftrag, (a) => (a.erledigt ? ` (${name(ERLEDIGT, a.erledigt)})` : '')));
            zeile('Gemacht', zieleVon(l).map((x) => x.name).join(', '));
            zeile('Stücke', l.stuecke.join(', '));
            zeile('Arbeitsblätter', l.blaetter.map((id) => Blaetter.finden(mappe, id)).filter(Boolean).map((b) => b.titel).join(', '));
            zeile('Aus der Bibliothek', l.material.map((id) => Material.finden(mappe, id)).filter(Boolean).map((m) => m.titel).join(', '));
            zeile('Sitzt neu', zieleVon(l).filter(neuHier).map((x) => x.name).join(', '));
            zeile('Auftrag', auftrag(l.auftrag, (a) => ` (${a.minuten} min)`));
        }
        zeile('Notiz', (l.notiz || '').trim());
        return z.join('\n');
    }
    // Alle Lektionen für «Als Text», neueste zuerst
    const text = (mappe) => lektionen(mappe).slice().reverse().map((l) => lektionText(mappe, l)).join('\n\n');

    // Text in die Zwischenablage. Klappt das nicht, wird er markiert, damit man ihn selber kopieren kann.
    function kopieren(vorschau, knopf) {
        const melden = (t) => {
            knopf.textContent = t;
            setTimeout(() => { knopf.textContent = 'Für Eleno kopieren'; }, 2500);
        };
        const vonHand = () => {
            const s = window.getSelection();
            s.selectAllChildren(vorschau);
            melden('Text ist markiert: jetzt kopieren');
        };
        if (!navigator.clipboard) { vonHand(); return; }
        navigator.clipboard.writeText(vorschau.textContent).then(() => melden('Kopiert ✓'), vonHand);
    }

    // ---------- Anzeige ----------
    // Welche Lektion offen ist; bei einer anderen Mappe wieder die neuste
    let gezeigteMappe = null, offen = null;

    // Zeichnet den Block. melden.ziele / plan / geaendert: rufen, wenn Lernstand / Übeplan / die Lektion geändert wurden.
    function zeigen(mappe, box, melden) {
        const alle = lektionen(mappe);
        if (gezeigteMappe !== mappe || !alle.includes(offen)) { gezeigteMappe = mappe; offen = alle[alle.length - 1] || null; }
        const nochmals = () => zeigen(mappe, box, melden);
        box.textContent = '';

        const kopf = el('div', 'lk-kopf');
        const plus = el('button', 'btn' + (alle.some((l) => l.datum === isoTag(new Date())) ? ' ghost' : ''), '＋ Neue Lektion');
        plus.type = 'button';
        plus.addEventListener('click', () => { offen = neue(mappe); nochmals(); });
        kopf.append(plus);
        box.append(kopf);
        if (!offen) {
            box.append(el('p', 'mappe-hinweis', 'Noch keine Lektion festgehalten. Tippe auf «＋ Neue Lektion».'));
            return;
        }
        const wahl = el('select', 'jahr-wahl');
        wahl.setAttribute('aria-label', 'Lektion wählen');
        wahl.addEventListener('change', () => { offen = alle.find((l) => l.id === wahl.value); nochmals(); });
        kopf.append(wahl);
        formular(mappe, offen, box, wahl, melden, nochmals);
    }

    // Das Formular einer Lektion. Eingabefelder werden einmal gebaut; alles(), was sich
    // durch Antippen ändert, zeichnet nur die Teile dazwischen neu.
    function formular(mappe, l, box, wahl, melden, nochmals) {
        const form = el('div', 'lk-form gespraech');
        const abschnitt = (titel, hinweis) => {
            const s = el('section', 'lk-abschnitt');
            s.append(el('h4', '', titel));
            if (hinweis) s.append(el('p', 'mappe-hinweis', hinweis));
            form.append(s);
            return s;
        };
        const beruehrt = (x) => { x.geaendert = new Date().toISOString(); };
        const istNeuste = () => neuste(mappe) === l;

        // Knopf zum Antippen. «k» ist sein fester Name, damit der Tastaturfokus nach dem Neuzeichnen bleibt.
        const chip = (k, beschriftung, an, klick) => {
            const b = el('button', 'lk-chip', beschriftung);
            b.type = 'button';
            b.dataset.k = k;
            if (an !== null) b.setAttribute('aria-pressed', String(an));
            b.addEventListener('click', klick);
            return b;
        };
        // Auswahl, bei der höchstens eine Antwort gilt; nochmals antippen löscht sie
        const einsVon = (k, titel, liste, wert, setzen) => {
            const d = el('div', 'lk-chips');
            d.setAttribute('role', 'group');
            d.setAttribute('aria-label', titel);
            liste.forEach(([id, t]) => d.append(chip(`${k}-${id}`, t, wert === id, () => { setzen(wert === id ? '' : id); alles(); })));
            return d;
        };

        // --- Datum und «ausgefallen» ---
        const oben = el('div', 'lk-oben');
        const datumFeld = el('label', 'feld', 'Datum');
        const datum = el('input');
        datum.type = 'date';
        datum.value = l.datum;
        datum.addEventListener('change', () => {
            if (datum.value < '2000') return;   // leer oder Jahr erst halb getippt
            l.datum = datum.value;
            beruehrt(l);
            alles();
        });
        datumFeld.append(datum);
        const ausfall = el('div', 'lk-chips');
        oben.append(datumFeld, ausfall);
        form.append(oben);

        // --- Seit dem letzten Mal ---
        const rueck = abschnitt('Seit dem letzten Mal');
        const rueckInhalt = el('div');
        rueck.append(rueckInhalt);
        const rueckZeigen = () => {
            rueckInhalt.textContent = '';
            const v = vorherige(mappe, l);
            if (v && v.auftrag.length) {
                rueckInhalt.append(el('p', 'mappe-hinweis', `Auftrag vom ${tag(v.datum)}`));
                const ol = el('ol', 'ziele');
                v.auftrag.forEach((a, i) => {
                    const li = el('li', 'gz-zeile'), links = el('div');
                    links.append(el('span', 'ziel-name', a.thema || 'Ohne Thema'), el('span', 'ziel-werte', `${a.minuten} min`));
                    li.append(links, einsVon(`erledigt-${i}`, a.thema || 'Auftrag', ERLEDIGT, a.erledigt, (w) => { a.erledigt = w; beruehrt(v); }));
                    ol.append(li);
                });
                rueckInhalt.append(ol);
            } else rueckInhalt.append(el('p', 'mappe-hinweis', v ? 'Beim letzten Mal gab es keinen Auftrag.' : Zentrale.wort('Das ist die erste Lektion in dieser Mappe.')));
            const zeile = el('div', 'lk-frage');
            zeile.append(el('span', '', 'Geübt?'), einsVon('geuebt', 'Geübt?', GEUEBT, l.geuebt, (w) => { l.geuebt = w; beruehrt(l); }));
            rueckInhalt.append(zeile);
            // Falls jemand den Übe-Timer benützt: Sessions seit der letzten Lektion
            const t = mappe.tools.uebetimer, journal = Array.isArray(t && t.journal) ? t.journal : [];
            const da = journal.filter((e) => e && e.start && isoTag(new Date(e.start)) <= l.datum && (!v || isoTag(new Date(e.start)) >= v.datum));
            if (da.length) {
                const sek = da.reduce((s, e) => s + (e.uebungen || []).reduce((x, u) => x + (u.geuebt || 0), 0), 0);
                rueckInhalt.append(el('p', 'mappe-hinweis lk-timer', `Übe-Timer: ${da.length}-mal geübt, zusammen ${Math.round(sek / 60)} min.`));
            }
        };

        // --- Heute gemacht: Lernziele ---
        const heute = abschnitt('Heute gemacht', 'Zur Auswahl steht, was «dran» ist. Anderes findest du mit der Suche; es wird dann «dran».');
        const zielChips = el('div', 'lk-chips'), treffer = el('div', 'lk-chips'), gewaehlt = el('ol', 'ziele lk-gewaehlt');
        const suche = el('input', 'lk-suche');
        suche.type = 'search';
        suche.placeholder = 'Lernziel suchen, z. B. Barré';
        suche.setAttribute('aria-label', 'Lernziel suchen');
        suche.addEventListener('input', () => sucheZeigen());
        heute.append(zielChips, suche, treffer, gewaehlt);
        const standSetzen = (id, stand) => {
            LERNZIELE.setzen(Mappe.teil(mappe, 'lernziele', LERNZIELE.leererTeil), id, stand);
            melden.ziele();
        };
        const standVon = (id) => { const s = LERNZIELE.staende(mappe.tools.lernziele)[id]; return s ? s.stand : 'neu'; };
        // Ziel an- oder abwählen. Nur die neuste Lektion ändert den Lernstand.
        const zielWaehlen = (z) => {
            beruehrt(l);
            if (l.ziele.includes(z.id)) {
                l.ziele = l.ziele.filter((x) => x !== z.id);
                if (l.neuDran.includes(z.id)) {
                    l.neuDran = l.neuDran.filter((x) => x !== z.id);
                    if (istNeuste() && standVon(z.id) === 'dran') standSetzen(z.id, 'neu');
                }
            } else {
                l.ziele.push(z.id);
                if (istNeuste() && standVon(z.id) === 'neu') { l.neuDran.push(z.id); standSetzen(z.id, 'dran'); }
            }
            alles();
        };
        const zielChip = (z) => chip('ziel-' + z.id, z.name, l.ziele.includes(z.id), () => zielWaehlen(z));
        const sucheZeigen = () => {
            treffer.textContent = '';
            const wort = suche.value.trim();
            if (wort.length < 2) return;
            const alle = LERNZIELE.finden({ suche: wort }), da = new Set([...zielChips.children].map((c) => c.dataset.k));
            const neu = alle.filter((z) => !da.has('ziel-' + z.id));
            neu.slice(0, 10).forEach((z) => treffer.append(chip('ziel-' + z.id, z.name, false, () => { suche.value = ''; zielWaehlen(z); })));
            if (!neu.length) treffer.append(el('p', 'mappe-hinweis', alle.length ? 'Die Treffer stehen schon oben zur Auswahl.' : 'Nichts gefunden.'));
            else if (neu.length > 10) treffer.append(el('p', 'mappe-hinweis', `und ${neu.length - 10} weitere: Suche genauer eingeben`));
        };
        const zieleZeigen = () => {
            const st = LERNZIELE.staende(mappe.tools.lernziele), v = vorherige(mappe, l);
            // Gewählte, «dran» und die vom letzten Mal, jedes nur einmal. Immer in der Reihenfolge
            // der Landkarte, damit beim Antippen nichts den Platz wechselt.
            const ids = new Set([...zieleVon(l).map((z) => z.id), ...LERNZIELE.mitStand(st, 'dran').map((z) => z.id), ...(v ? zieleVon(v).map((z) => z.id) : [])]);
            zielChips.textContent = '';
            LERNZIELE.LISTE.filter((z) => ids.has(z.id)).forEach((z) => zielChips.append(zielChip(z)));
            sucheZeigen();
            gewaehlt.textContent = '';
            for (const z of zieleVon(l)) {
                const li = el('li', 'gz-zeile'), links = el('div'), a = el('a', 'ziel-name', z.name);
                a.href = `${LANDKARTE}?ziel=${z.id}`;
                a.target = '_blank';
                a.rel = 'noopener';
                links.append(a, el('span', 'ziel-werte', `${LERNZIELE.BEREICHE[z.bereich - 1].name}, Stufe ${z.stufe}`));
                const rechts = el('div', 'gz-knoepfe'), blatt = Blaetter.zielKnopf(mappe, z);
                li.append(links, rechts);
                if (blatt) rechts.append(blatt);
                if (istNeuste()) {
                    const d = el('div', 'gz-wahl');
                    d.setAttribute('role', 'group');
                    d.setAttribute('aria-label', 'Stand: ' + z.name);
                    LERNZIELE.STAENDE.forEach(([id, t]) => {
                        const b = chip(`stand-${z.id}-${id}`, t, standVon(z.id) === id, () => { standSetzen(z.id, id); beruehrt(l); alles(); });
                        b.className = id;
                        d.append(b);
                    });
                    rechts.append(d);
                }
                gewaehlt.append(li);
            }
        };

        // --- Stücke: ein Textfeld, frühere Stücke zum Antippen ---
        const stuecke = abschnitt('Stücke');
        const stueckFeld = el('input'), stueckChips = el('div', 'lk-chips');
        stueckFeld.type = 'text';
        stueckFeld.placeholder = 'Titel, mehrere mit Komma trennen';
        stueckFeld.setAttribute('aria-label', 'Stücke');
        stueckFeld.value = l.stuecke.join(', ');
        stueckFeld.addEventListener('input', () => {
            l.stuecke = stueckFeld.value.split(',').map((x) => x.trim()).filter(Boolean);
            beruehrt(l);
            alles();
        });
        stuecke.append(stueckFeld, stueckChips);
        const stueckeZeigen = () => {
            const frueher = [...new Set(lektionen(mappe).filter((x) => x !== l).reverse().flatMap((x) => x.stuecke))].slice(0, 8);
            stueckChips.textContent = '';
            frueher.forEach((s) => stueckChips.append(chip('stueck-' + s, s, l.stuecke.includes(s), () => {
                l.stuecke = l.stuecke.includes(s) ? l.stuecke.filter((x) => x !== s) : [...l.stuecke, s];
                stueckFeld.value = l.stuecke.join(', ');
                beruehrt(l);
                alles();
            })));
        };

        // --- Arbeitsblätter aus dem Baukasten (Übergabe und Daten: blaetter.js) ---
        const blaetter = abschnitt('Arbeitsblätter', Zentrale.an ? 'Öffnen und neu beginnen kannst du Blätter auf der Seite der Person, unter «Lektionen».' : 'Der Baukasten öffnet sich in einem neuen Tab. Mit «In die Mappe» kommt das Blatt hierher zurück, samt Handschrift. Danach kannst du es unten in den Auftrag nehmen.');
        const blattListe = el('ol', 'ziele'), blattChips = el('div', 'lk-chips'), blattMeldung = el('p', 'mappe-meldung');
        const weitere = el('details', 'mappe-unter'), weitereTitel = el('summary'), weitereListe = el('ol', 'ziele');
        const blattDatei = el('input');
        blattDatei.type = 'file';
        blattDatei.accept = '.json,application/json';
        blattDatei.hidden = true;
        blattDatei.addEventListener('change', () => {
            const d = blattDatei.files[0];
            blattDatei.value = '';
            if (!d) return;
            Blaetter.ausDatei(mappe, d).then((id) => { l.blaetter.push(id); beruehrt(l); blattMeldung.textContent = ''; alles(); })
                .catch((e) => { blattMeldung.textContent = e.message; });
        });
        if (!Zentrale.an) blattChips.append(chip('blatt-neu', '＋ Leeres Blatt', null, () => Blaetter.neu(mappe)), chip('blatt-datei', '＋ Gesicherte Blattdatei', null, () => blattDatei.click()), blattDatei);
        blattMeldung.setAttribute('role', 'status');
        weitere.append(weitereTitel, weitereListe);
        blaetter.append(blattListe, blattChips, blattMeldung, weitere);
        const blattZeile = (b, ...knoepfe) => {
            const li = el('li', 'gz-zeile'), links = el('div'), rechts = el('div', 'gz-knoepfe');
            links.append(el('span', 'ziel-name', b.titel), el('span', 'ziel-werte', `Stand ${tag(isoTag(new Date(b.geaendert)))}${b.zentral ? '' : ` · ${Blaetter.groesse(b.inhalt.length)}`}`));
            const auf = chip('blatt-auf-' + b.id, 'Öffnen', null, () => Blaetter.oeffnen(mappe, b));
            auf.setAttribute('aria-label', 'Öffnen: ' + b.titel);
            rechts.append(...(b.zentral || Zentrale.an ? [] : [auf]), ...knoepfe);
            li.append(links, rechts);
            return li;
        };
        const blaetterZeigen = () => {
            const hier = l.blaetter.map((id) => Blaetter.finden(mappe, id)).filter(Boolean);
            const rest = Blaetter.liste(mappe).filter((b) => !hier.includes(b)).reverse();
            blattListe.textContent = '';
            hier.forEach((b) => {
                const weg = chip('blatt-weg-' + b.id, '✕', null, () => { l.blaetter = l.blaetter.filter((x) => x !== b.id); beruehrt(l); alles(); });
                weg.title = Zentrale.wort('Aus dieser Lektion nehmen. Das Blatt bleibt in der Mappe.');
                weg.setAttribute('aria-label', `${b.titel} aus dieser Lektion nehmen`);
                blattListe.append(blattZeile(b, weg));
            });
            weitere.hidden = !rest.length;
            weitereTitel.textContent = Zentrale.wort`Weitere Blätter in dieser Mappe (${rest.length})`;
            weitereListe.textContent = '';
            rest.forEach((b) => weitereListe.append(blattZeile(b,
                chip('blatt-dazu-' + b.id, '＋ Zu dieser Lektion', null, () => { l.blaetter.push(b.id); beruehrt(l); alles(); }),
                chip('blatt-loeschen-' + b.id, 'Löschen', null, async () => {
                    if (!await rueckfrage(Zentrale.wort`«${b.titel}» ganz aus der Mappe löschen, samt Handschrift? Es verschwindet auch aus früheren Lektionen.`)) return;
                    Blaetter.loeschen(mappe, b.id);
                    alles();
                }))));
            const n = Blaetter.alle(mappe);
            if (n > Blaetter.GROSS) blattMeldung.textContent = Zentrale.wort`Die Blätter in dieser Mappe brauchen ${Blaetter.groesse(n)}. Übe-Timer, Würfel und Landkarte können so grosse Mappen vielleicht nicht mehr im Browser behalten. Lösche, was du nicht mehr brauchst; am meisten Platz brauchen Ausschnitte aus PDFs.`;
            else if (/^Die Blätter in dies/.test(blattMeldung.textContent)) blattMeldung.textContent = '';
        };

        // --- Einträge aus der Bibliothek (Daten und Links: material.js). Ohne solche bleibt der Abschnitt weg. ---
        const material = abschnitt('Aus der Bibliothek');
        const matListe = el('ol', 'ziele'), matChips = el('div', 'lk-chips'), matSuche = el('input', 'lk-suche'), matTreffer = el('div', 'lk-chips');
        matSuche.type = 'search';
        matSuche.placeholder = Zentrale.wort('In dieser Mappe suchen, z. B. ein Stück');
        matSuche.setAttribute('aria-label', Zentrale.wort('Stücke und Inhalte in dieser Mappe suchen'));
        matSuche.addEventListener('input', () => matSucheZeigen());
        material.append(matListe, matChips, matSuche, matTreffer);
        const matDazu = (m) => chip('mat-dazu-' + m.id, '＋ ' + m.titel, null, () => { l.material.push(m.id); matSuche.value = ''; beruehrt(l); alles(); });
        const matSucheZeigen = () => {
            matTreffer.textContent = '';
            const wort = matSuche.value.trim();
            if (wort.length < 2) return;
            const treffer = Material.liste(mappe).filter((m) => !l.material.includes(m.id) && Material.passt(m, wort));
            treffer.slice(0, 10).forEach((m) => matTreffer.append(matDazu(m)));
            if (!treffer.length) matTreffer.append(el('p', 'mappe-hinweis', 'Nichts gefunden.'));
            else if (treffer.length > 10) matTreffer.append(el('p', 'mappe-hinweis', `und ${treffer.length - 10} weitere: Suche genauer eingeben`));
        };
        const vorZweiWochen = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
        const materialZeigen = () => {
            const hier = l.material.map((id) => Material.finden(mappe, id)).filter(Boolean);
            // Zum Antippen nur, was in den letzten zwei Wochen dazukam oder in Lektionen war, das Neuste zuerst. Alles andere findet die Suche.
            const andere = Material.liste(mappe).filter((m) => !hier.includes(m));
            const frisch = Material.repertoire(mappe).filter((r) => typeof r.seit === 'string' && r.seit > vorZweiWochen).map((r) => r.id).reverse();
            const zuletzt = [...new Set([...frisch, ...lektionen(mappe).reverse().flatMap((x) => [...x.material, ...x.auftrag.map((a) => a.material)])])];
            const rest = zuletzt.map((id) => andere.find((m) => m.id === id)).filter(Boolean).slice(0, 8);
            material.hidden = !!l.ausgefallen || !(hier.length + andere.length);
            matSuche.hidden = andere.length <= rest.length;
            matSucheZeigen();
            matListe.textContent = '';
            hier.forEach((m) => {
                const li = el('li', 'gz-zeile'), links = el('div'), weg = chip('mat-weg-' + m.id, '✕', null, () => {
                    l.material = l.material.filter((x) => x !== m.id);
                    beruehrt(l);
                    Material.aufraeumen(mappe);
                    alles();
                });
                weg.title = 'Aus dieser Lektion nehmen';
                weg.setAttribute('aria-label', `${m.titel} aus dieser Lektion nehmen`);
                links.append(el('span', 'ziel-name', m.titel + (m.interpret ? ` (${m.interpret})` : '')), Material.linkListe(Material.links(mappe, m.id)));
                li.append(links, weg);
                matListe.append(li);
            });
            matChips.textContent = '';
            rest.forEach((m) => matChips.append(matDazu(m)));
        };

        // --- Auftrag = Übeplan ---
        const auftrag = abschnitt('Auftrag bis zum nächsten Mal', Zentrale.wort('Zwei bis vier Punkte genügen. Der Auftrag kommt auch als Übeplan in die Mappe.'));
        auftrag.classList.add('auftrag');
        const zeilen = el('ol', 'plan-zeilen'), vorschlaege = el('div', 'lk-chips');
        auftrag.append(zeilen, vorschlaege);
        const auftragGeaendert = () => {
            beruehrt(l);
            if (istNeuste()) { planSchreiben(mappe); melden.plan(); }
            textZeigen();
        };
        const zeilenZeigen = () => {
            zeilen.textContent = '';
            l.auftrag.forEach((a, i) => {
                const li = el('li', 'plan-zeile'), t = el('input', 'thema'), m = el('input', 'minuten'), weg = el('button', 'plan-weg', '✕');
                t.type = 'text';
                t.maxLength = 80;
                t.value = a.thema;
                t.placeholder = 'Was üben?';
                t.setAttribute('aria-label', 'Auftrag ' + (i + 1));
                t.addEventListener('input', () => { a.thema = t.value; auftragGeaendert(); vorschlaegeZeigen(); });
                m.type = 'number';
                m.min = 1;
                m.max = 600;
                m.inputMode = 'numeric';
                m.value = a.minuten;
                m.setAttribute('aria-label', 'Minuten');
                m.addEventListener('input', () => { a.minuten = Math.min(600, Math.max(1, Math.round(Number(m.value) || 5))); auftragGeaendert(); });
                weg.type = 'button';
                weg.title = 'Punkt entfernen';
                weg.setAttribute('aria-label', `Auftrag ${i + 1} entfernen`);
                weg.addEventListener('click', () => { l.auftrag.splice(i, 1); Material.aufraeumen(mappe); auftragGeaendert(); alles(); });
                li.append(t, m, el('span', 'einheit', 'min'), weg);
                if (a.material && Material.finden(mappe, a.material)) li.append(el('span', 'plan-links', 'Aus der Bibliothek, ' + Material.anzahl(Material.links(mappe, a.material).length)));
                zeilen.append(li);
            });
        };
        const auftragDazu = (a) => { l.auftrag.push(a); auftragGeaendert(); alles(); };
        // Vorschläge: die Blätter dieser Lektion, was heute dran war und was vom letzten Auftrag noch offen ist
        const vorschlaegeZeigen = () => {
            const v = vorherige(mappe, l), da = new Set(l.auftrag.map((a) => a.thema.trim()));
            const liste = [
                ...l.blaetter.map((id) => Blaetter.finden(mappe, id)).filter(Boolean)
                    .map((b) => ({ thema: `Arbeitsblatt: ${b.titel}`.slice(0, 80).trim(), ...(b.ziel ? { ziel: b.ziel } : {}), minuten: 5 })),
                ...l.material.map((id) => Material.finden(mappe, id)).filter((m) => m && !l.auftrag.some((a) => a.material === m.id))
                    .map((m) => ({ thema: m.titel.slice(0, 80).trim(), material: m.id, minuten: 5 })),
                ...zieleVon(l).map((z) => ({ thema: z.name, ziel: z.id, minuten: 5 })),
                ...l.stuecke.map((s) => ({ thema: s, minuten: 5 })),
                ...(v ? v.auftrag.filter((a) => a.thema.trim() && a.erledigt !== 'ja').map((a) => ({ thema: a.thema, ...(a.ziel ? { ziel: a.ziel } : {}), ...(a.material ? { material: a.material } : {}), minuten: a.minuten })) : []),
            ].filter((a) => !da.has(a.thema.trim()) && da.add(a.thema.trim()));
            vorschlaege.textContent = '';
            liste.forEach((a) => vorschlaege.append(chip('auftrag-' + a.thema, '＋ ' + a.thema, null, () => auftragDazu(a))));
            vorschlaege.append(chip('auftrag-eigen', '＋ Eigener Punkt', null, () => {
                auftragDazu({ thema: '', minuten: 5 });
                zeilen.lastElementChild.querySelector('.thema').focus();
            }));
        };

        // --- Notiz ---
        const notizen = abschnitt('Notiz', Zentrale.wort('Die Mappe kann weitergegeben werden: keine internen Bemerkungen.'));
        const notiz = el('textarea');
        notiz.rows = 2;
        notiz.setAttribute('aria-label', 'Notiz zur Lektion');
        notiz.value = l.notiz || '';
        notiz.addEventListener('input', () => { l.notiz = notiz.value; beruehrt(l); textZeigen(); });
        notizen.append(notiz);

        // --- Fertig: Text für Eleno, speichern ---
        const schluss = el('section', 'lk-abschnitt lk-schluss'), textBox = el('details', 'mappe-unter');
        const vorschau = el('pre', 'lk-text'), knoepfe = el('div', 'btns');
        const eleno = el('button', 'btn', 'Für Eleno kopieren');
        eleno.type = 'button';
        eleno.addEventListener('click', () => { if (!navigator.clipboard) textBox.open = true; kopieren(vorschau, eleno); });
        const speichern = el('button', 'btn');   // Beschriftung und Klick: weitergebenKnopf() in mappe-seite.js
        speichern.type = 'button';
        melden.weitergeben(speichern);
        const loeschen = el('button', 'btn ghost loeschen', 'Diese Lektion löschen');
        loeschen.type = 'button';
        loeschen.addEventListener('click', async () => {
            if (!await rueckfrage(`Lektion vom ${tag(l.datum)} löschen?`)) return;
            const warNeuste = istNeuste(), t = mappe.tools.unterricht;
            t.lektionen = t.lektionen.filter((x) => x !== l);
            Material.aufraeumen(mappe);
            const letzte = neuste(mappe);
            // Der Übeplan stammt aus der gelöschten Lektion: wieder den Auftrag der vorherigen nehmen
            if (warNeuste && l.auftrag.length && letzte) { planSchreiben(mappe); melden.plan(); }
            nochmals();
        });
        knoepfe.append(eleno, speichern);
        textBox.append(el('summary', '', 'Text für Eleno ansehen'), vorschau);
        schluss.append(el('h4', '', 'Fertig?'), knoepfe, textBox, loeschen);
        // Nach jeder Änderung: Text für Eleno nachführen und der Seite Bescheid geben (roter Faden)
        const textZeigen = () => { vorschau.textContent = lektionText(mappe, l); melden.geaendert(); };

        function alles() {
            const k = document.activeElement && document.activeElement.dataset.k;
            wahl.textContent = '';
            lektionen(mappe).slice().reverse().forEach((x) => {
                const o = el('option', '', tag(x.datum) + (x.ausgefallen ? ' (ausgefallen)' : ''));
                o.value = x.id;
                o.selected = x === l;
                wahl.append(o);
            });
            ausfall.textContent = '';
            ausfall.append(chip('ausgefallen', 'Ausgefallen', !!l.ausgefallen, () => { l.ausgefallen = !l.ausgefallen; beruehrt(l); alles(); }));
            [rueck, heute, stuecke, blaetter, auftrag].forEach((s) => { s.hidden = !!l.ausgefallen; });
            rueckZeigen();
            zieleZeigen();
            stueckeZeigen();
            blaetterZeigen();
            materialZeigen();
            zeilenZeigen();
            vorschlaegeZeigen();
            textZeigen();
            if (k) {
                const b = [...box.querySelectorAll('[data-k]')].find((x) => x.dataset.k === k);
                if (b) b.focus({ preventScroll: true });
            }
        }
        box.append(form, schluss);
        alles();
    }

    // Eine bestimmte Lektion im Formular öffnen (danach zeigen() aufrufen)
    const waehlen = (mappe, l) => { gezeigteMappe = mappe; offen = l; };

    // Die Lektion von heute ins Formular holen; gibt es noch keine, eine beginnen
    function heute(mappe) {
        waehlen(mappe, lektionen(mappe).find((l) => l.datum === isoTag(new Date())) || neue(mappe));
    }

    // Die Lektion, die im Formular offen ist, sonst die neuste; null = es gibt noch keine
    const offene = (mappe) => (gezeigteMappe === mappe && lektionen(mappe).includes(offen) && offen) || neuste(mappe);

    // Ein Blatt kommt aus dem Baukasten zurück: zur offenen Lektion legen. Gibt es noch keine, eine für heute beginnen.
    function blattDazu(mappe, id) {
        const l = offene(mappe) || neue(mappe);
        waehlen(mappe, l);
        if (!Array.isArray(l.blaetter)) l.blaetter = [];
        if (!l.blaetter.includes(id)) l.blaetter.push(id);
        l.geaendert = new Date().toISOString();
        return l;
    }

    // Ein Eintrag aus der Bibliothek kommt an: zur offenen Lektion legen, auf Wunsch gleich als Auftrag
    function materialDazu(mappe, id, alsAuftrag) {
        const l = offene(mappe) || neue(mappe), m = Material.finden(mappe, id);
        waehlen(mappe, l);
        if (!l.material.includes(id)) l.material.push(id);
        if (alsAuftrag && !l.auftrag.some((a) => a.material === id)) l.auftrag.push({ thema: m.titel.slice(0, 80).trim(), material: id, minuten: 5 });
        l.geaendert = new Date().toISOString();
        // Auch ein schon erteilter Auftrag bekommt die neuen Links
        if (neuste(mappe).auftrag.some((a) => a.material === id)) planSchreiben(mappe);
        return l;
    }

    return { zeigen, text, tag, blattDazu, materialDazu, offene, waehlen, heute, liste: lektionen, vorherige, zieleVon, lektionText };
})();
