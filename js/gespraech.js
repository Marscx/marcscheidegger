'use strict';

// =============================================================================
// Schülergespräch und Jahres-Dashboard in der Übemappe (Seite mappe.html)
// =============================================================================
// Teil "gespraech" der Übemappe (Format: MAPPE.md in den Übe-Tools):
//   { version: 1, gespraeche: [ { datum, schuljahr, spieljahr, band, konzerte,
//       bewertung: { kriteriumId: { sus, wichtig, lp } },   // je 0–5 Sterne (0 = leer)
//       notizen: { themaId: "…" }, ueben: { ist, ziel }, handlungen: [ { ziel, massnahme, bis } ],
//       allgemein: "…", kennzahlen: { … } } ] }
// Seit Dezember 2026 haben neue Gespräche «art: 'lernziele'» und arbeiten mit der Lernlandkarte:
//   { art: 'lernziele', datum … konzerte wie oben,
//     bereiche: { 1–9: { sus, wichtig, lp } },          // Sterne je Bereich der Landkarte
//     notizen: { 1–9: "…" }, ueben: { ist, ziel, motivation },
//     interessen: [ kennung ],                          // «Das interessiert mich»
//     handlungen: [ { ziel, kennung?, neuDran?, massnahme, bis } ], allgemein, kennzahlen }
// Der Lernstand selbst (dran, sitzt) steht nur einmal, im Teil "lernziele" (siehe lernziele.js).
// Gespräche ohne «art» sind ältere: Sie behalten ihre Ansicht mit den Kriterien aus KATALOG.
//
// sus = «So gut kann ich es» (Schüler/in), wichtig = «So wichtig ist es mir» (Schüler/in),
// lp = Einschätzung der Lehrperson. Keine Noten: Die Sterne zeigen Stand und Schwerpunkte,
// die Lücke zwischen «wichtig» und «kann ich» zeigt mögliche Ziele.
//
// Die Kriterien stammen aus Marcs Vorlage «Schülergespräch». Neue Kriterien unten in
// KATALOG ergänzen – bestehende IDs nie umbenennen, sonst passen alte Mappen nicht mehr.

// Alles steckt in einer Funktion, die sofort ausgeführt wird: (() => { … })(). Von aussen
// sichtbar ist nur, was ganz unten bei «return» steht. «const» = ein Name, dem nichts Neues
// zugewiesen wird; «(x) => …» = kurze Schreibweise für eine Funktion.
const Gespraech = (() => {
    // Der Fragebogen als Liste: Gruppe → Thema → Kriterien. Jedes Kriterium ist ein Paar
    // ['kennung', 'Text']; unter der Kennung werden die Sterne in der Mappe gespeichert.
    const KATALOG = [
        { gruppe: 'Linke Hand', themen: [
            { id: 'akkordspiel', name: 'Akkordspiel', kriterien: [['minis', 'Die Minis'], ['akkorde1', 'Die Akkorde der 1. Lage'], ['barre', 'Barré Akkorde'], ['daumengriff', 'Daumengriff'], ['akkordeFinden', 'Akkorde selber finden']] },
            { id: 'melodiespiel', name: 'Melodiespiel', kriterien: [['toene1', 'Die Töne der 1. Lage'], ['tab', 'Spielen nach TAB'], ['riffs', 'Rock Riffs'], ['percussive', 'Percussive Fingerstyle']] },
            { id: 'solospiel', name: 'Solospiel', kriterien: [['improvisieren', 'Improvisieren']] },
            { id: 'technik', name: 'Technik', kriterien: [['fingersatz', 'Fingersatz']] },
        ] },
        { gruppe: 'Rechte Hand', themen: [
            { id: 'anschlagMelodie', name: 'Anschlag Melodie', kriterien: [['daumenschlag', 'Daumenschlag'], ['pickMelodie', 'Pick'], ['tirando', 'Tirando'], ['chickenPick', 'Chicken Pick'], ['fingerstyle', 'Fingerstyle']] },
            { id: 'anschlagBegleitung', name: 'Anschlag Begleitung', kriterien: [['daumen', 'Daumen'], ['pickBegleitung', 'Pick'], ['spanisch', 'Spanische Schlagmuster']] },
            { id: 'ton', name: 'Ton', kriterien: [['schoenerTon', 'Schöner Ton'], ['verstaerker', 'Verstärker-Ton einstellen'], ['ausDenHaenden', 'Aus den Händen']] },
        ] },
        { gruppe: 'Musik', themen: [
            { id: 'gestaltung', name: 'Gestaltung', kriterien: [['gestaltung', 'Gestaltung']] },
            { id: 'improvisation', name: 'Improvisation', kriterien: [['improvisation', 'Improvisation']] },
            { id: 'zusammenspiel', name: 'Zusammenspiel', kriterien: [['band', 'Band']] },
            { id: 'vorspiel', name: 'Vorspiel', kriterien: [['vorspiel', 'Vorspiel']] },
            { id: 'motivation', name: 'Motivation', kriterien: [['motivation', 'Motivation']] },
        ] },
    ];
    // Zwei flache Listen aus dem Katalog: alle Themen und alle Kriterien
    // (flatMap = je Eintrag eine Liste bilden und alle aneinanderhängen).
    const THEMEN = KATALOG.flatMap((g) => g.themen);
    const KRITERIEN = THEMEN.flatMap((t) => t.kriterien.map(([id, name]) => ({ id, name, thema: t })));
    // Die drei Stern-Spalten: [Kennung, kurze Beschriftung, lange Beschriftung].
    const REIHEN = [
        ['sus', 'Kann ich', 'So gut kann ich es (Schüler/in)'],
        ['wichtig', 'Wichtig', 'So wichtig ist es mir (Schüler/in)'],
        ['lp', 'Lehrperson', 'Einschätzung der Lehrperson'],
    ];
    // Die 19 Akkorde der 1. Lage, in derselben Reihenfolge wie im Würfel.
    const AKKORDE = ['C', 'A', 'G', 'E', 'F', 'D', 'Am', 'Em', 'Dm', 'C7', 'A7', 'G7', 'E7', 'D7', 'B7', 'Am7', 'Em7', 'Dm7', 'Bm7'];

    // ---------- Hilfen ----------
    // el() baut ein HTML-Element: Art (z. B. 'div'), CSS-Klasse und Text. textContent setzt reinen
    // Text, darum kann aus einer Mappe-Datei kein fremder Code in die Seite gelangen.
    const el = (tag, cls, text) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    };
    // Datum lesbar machen (Schweizer Schreibweise).
    const tag = (d) => new Date(d).toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    // Zahl → Sterne als Text, z. B. 3 → ★★★☆☆ (0 = «–»).
    const sterne = (n) => (n ? '★'.repeat(n) + '☆'.repeat(5 - n) : '–');
    // Sekunden → «1 h 05 min» bzw. «12 min».
    function dauer(sec) {
        sec = Math.max(0, Math.round(sec || 0));
        const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
        return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`;
    }
    // Heutiges Datum als «JJJJ-MM-TT», nach der Uhr dieses Geräts.
    const heute = () => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };

    // ---------- Schuljahr: 1. August bis 31. Juli ----------
    // Zu welchem Schuljahr gehört ein Datum? Ab August beginnt das neue (August hat die Nummer 7,
    // weil ab 0 gezählt wird). Ergebnis z. B. «2026/27».
    function schuljahrVon(d) {
        const x = new Date(d), y = x.getMonth() >= 7 ? x.getFullYear() : x.getFullYear() - 1;
        return `${y}/${String(y + 1).slice(2)}`;
    }
    // Erster Tag des Schuljahres und erster Tag des nächsten (1. August bis 1. August).
    function schuljahrGrenzen(sj) {
        const y = parseInt(sj, 10);
        return { von: new Date(y, 7, 1), bis: new Date(y + 1, 7, 1) };
    }
    // Alle Schuljahre, für die es Einträge gibt (plus das laufende), das neuste zuerst.
    // Ein «Set» ist eine Liste ohne Doppelte.
    function schuljahre(mappe) {
        const s = new Set([schuljahrVon(new Date())]);
        const t = mappe.tools.uebetimer, w = mappe.tools.wuerfel, g = mappe.tools.gespraech;
        ((t && t.journal) || []).forEach((e) => e && e.start && s.add(schuljahrVon(e.start)));
        ((w && w.verlauf) || []).forEach((v) => v && v.zeit && s.add(schuljahrVon(v.zeit)));
        ((g && g.gespraeche) || []).forEach((x) => x && x.schuljahr && s.add(x.schuljahr));
        return [...s].sort().reverse();
    }

    // Kennzahlen eines Schuljahres aus Übe-Timer und Würfel
    function kennzahlen(mappe, sj) {
        const { von, bis } = schuljahrGrenzen(sj);
        const imJahr = (d) => { const x = new Date(d); return x >= von && x < bis; };
        const t = mappe.tools.uebetimer, w = mappe.tools.wuerfel;
        const journal = ((t && t.journal) || []).filter((e) => e && e.start && imJahr(e.start));
        // geuebt(e): geübte Sekunden einer Session. reduce = eine Liste zu einem Wert zusammenzählen.
        const geuebt = (e) => (e.uebungen || []).reduce((s, u) => s + (u.geuebt || 0), 0);
        const monate = new Array(12).fill(0);          // August … Juli
        const wochen = new Set(), themen = {};
        for (const e of journal) {
            const d = new Date(e.start);
            // Monatsnummer so verschieben, dass August an Stelle 0 steht (% = Rest einer Division).
            monate[(d.getMonth() + 5) % 12] += geuebt(e);
            // Den Montag dieser Woche suchen; so zählt jede Woche nur einmal («Wochen mit Üben»).
            const mo = new Date(d); mo.setHours(0, 0, 0, 0); mo.setDate(mo.getDate() - ((mo.getDay() + 6) % 7));
            wochen.add(mo.getTime());
            for (const u of e.uebungen || []) {
                const k = (u.thema || 'Ohne Thema').trim();
                themen[k] = (themen[k] || 0) + (u.geuebt || 0);
            }
        }
        const verlauf = ((w && w.verlauf) || []).filter((v) => v && v.zeit && imJahr(v.zeit));
        const lern = (w && w.lernstand) || {};
        // Akkorde, die im Schuljahr zum ersten Mal gewusst wurden
        const vorher = new Set(((w && w.verlauf) || []).filter((v) => v.gewusst && new Date(v.zeit) < von).map((v) => v.akkord));
        const neu = new Set(verlauf.filter((v) => v.gewusst && !vorher.has(v.akkord)).map((v) => v.akkord));
        return {
            schuljahr: sj,
            sessions: journal.length,
            uebezeit: journal.reduce((s, e) => s + geuebt(e), 0),
            wochenMitUeben: wochen.size,
            monate,
            themen: Object.entries(themen).sort((a, b) => b[1] - a[1]).slice(0, 6),
            antworten: verlauf.length,
            akkordeNeu: AKKORDE.filter((a) => neu.has(a)),
            akkordeGewusst: AKKORDE.filter((a) => lern[a] && lern[a].zuletzt === 'ja').length,
            hatWuerfel: !!w,
            hatTimer: !!t,
        };
    }

    // ---------- Jahres-Dashboard ----------
    // Welches Schuljahr gerade angezeigt wird (bleibt beim Neuzeichnen erhalten).
    let gewaehltesJahr = null;
    // Zeichnet «Schuljahr im Überblick» neu: Auswahl, Kacheln, Säulen pro Monat, häufigste Themen.
    function jahrZeigen(mappe, box) {
        box.textContent = '';
        const jahre = schuljahre(mappe);
        if (!gewaehltesJahr || !jahre.includes(gewaehltesJahr)) gewaehltesJahr = jahre[0];
        const kopf = el('div', 'jahr-kopf');
        const wahl = el('select', 'jahr-wahl');
        wahl.setAttribute('aria-label', 'Schuljahr');
        jahre.forEach((j) => { const o = el('option', '', 'Schuljahr ' + j); o.value = j; wahl.append(o); });
        wahl.value = gewaehltesJahr;
        wahl.addEventListener('change', () => { gewaehltesJahr = wahl.value; jahrZeigen(mappe, box); });
        kopf.append(wahl);
        box.append(kopf);

        const k = kennzahlen(mappe, gewaehltesJahr);
        const zahlen = el('div', 'mappe-zahlen');
        const kachel = (wert, text) => { const d = el('div', 'mappe-zahl'); d.append(el('b', '', String(wert)), el('span', '', text)); zahlen.append(d); };
        kachel(k.sessions, 'Übesessions');
        kachel(dauer(k.uebezeit), 'Übezeit');
        kachel(k.wochenMitUeben, 'Wochen mit Üben');
        kachel(k.wochenMitUeben ? dauer(k.uebezeit / k.wochenMitUeben) : '–', 'pro Übewoche');
        if (k.hatWuerfel) {
            kachel(`${k.akkordeGewusst} / ${AKKORDE.length}`, 'Akkorde gewusst (heute)');
            kachel(k.akkordeNeu.length, 'Akkorde neu gelernt');
        }
        box.append(zahlen);

        // Übezeit pro Monat
        const MONATE = ['Aug', 'Sep', 'Okt', 'Nov', 'Dez', 'Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul'];
        // Der stärkste Monat bekommt die volle Säulenhöhe (100 %), die anderen im Verhältnis dazu.
        const max = Math.max(1, ...k.monate);
        const saeulen = el('div', 'mappe-wochen jahr-monate');
        saeulen.setAttribute('aria-label', 'Übezeit pro Monat');
        k.monate.forEach((sec, i) => {
            const sp = el('div', 'mappe-woche');
            sp.title = `${MONATE[i]}: ${dauer(sec)}`;
            const s = el('div', 'saeule'), b = el('i');
            b.style.height = Math.round((sec / max) * 100) + '%';
            s.append(b);
            sp.append(el('span', 'wert', sec ? Math.round(sec / 3600 * 10) / 10 + ' h' : ''), s, el('span', 'datum', MONATE[i]));
            saeulen.append(sp);
        });
        box.append(saeulen);

        if (k.themen.length) {
            box.append(el('h4', '', 'Am meisten geübt'));
            const ol = el('ol', 'jahr-themen');
            k.themen.forEach(([name, sec]) => { const li = el('li'); li.append(el('span', '', name), el('b', '', dauer(sec))); ol.append(li); });
            box.append(ol);
        }
        if (k.akkordeNeu.length) box.append(el('p', 'mappe-hinweis', 'Neu gelernte Akkorde: ' + k.akkordeNeu.join(', ')));
        if (!k.sessions && !k.antworten) box.append(el('p', 'mappe-hinweis', 'In diesem Schuljahr gibt es noch keine Einträge aus Übe-Timer oder Würfel.'));
    }

    // ---------- Gespräch: Daten ----------
    // Holt den Gesprächs-Teil aus der Mappe und legt ihn an, falls er noch fehlt.
    function teil(mappe) {
        const t = Mappe.teil(mappe, 'gespraech', () => ({ version: 1, gespraeche: [] }));
        if (!Array.isArray(t.gespraeche)) t.gespraeche = [];
        return t;
    }
    // Hängt ein leeres Gespräch an. Spieljahr (+1) und Band-Jahre kommen aus dem letzten.
    function neuesGespraech(mappe) {
        const liste = teil(mappe).gespraeche;
        const vorher = liste[liste.length - 1];
        const g = {
            art: 'lernziele',
            datum: heute(),
            schuljahr: schuljahrVon(new Date()),
            spieljahr: vorher && vorher.spieljahr ? vorher.spieljahr + 1 : null,
            band: vorher ? vorher.band : null,
            konzerte: null,
            bereiche: {},
            notizen: {},
            ueben: { ist: 0, ziel: 0, motivation: 0 },
            interessen: [],
            handlungen: [],
            allgemein: '',
        };
        liste.push(g);
        return g;
    }
    // Die Sterne eines Kriteriums; beim ersten Zugriff werden sie mit 0 angelegt.
    function bewertung(g, id) {
        if (!g.bewertung[id]) g.bewertung[id] = { sus: 0, wichtig: 0, lp: 0 };
        return g.bewertung[id];
    }
    // Durchschnitt eines Themas für eine Reihe (nur bewertete Kriterien)
    function themaWert(g, thema, reihe) {
        const w = thema.kriterien.map(([id]) => (g.bewertung[id] || {})[reihe] || 0).filter((x) => x > 0);
        return w.length ? w.reduce((a, b) => a + b, 0) / w.length : 0;
    }
    // Mögliche Ziele: grosse Lücke zwischen «wichtig» und «kann ich» (bzw. Einschätzung Lehrperson)
    function moeglicheZiele(g) {
        // Für jedes Kriterium die Lücke rechnen, dann nur wichtige (ab 3 Sternen) mit Lücke behalten:
        // grösste Lücke zuerst, höchstens 6.
        return KRITERIEN.map((k) => {
            const b = g.bewertung[k.id] || {};
            const kann = b.sus || b.lp || 0;
            return { k, luecke: (b.wichtig || 0) - kann, b };
        }).filter((x) => x.b.wichtig >= 3 && x.luecke > 0)
            .sort((a, b) => b.luecke - a.luecke || b.b.wichtig - a.b.wichtig).slice(0, 6);
    }

    // ---------- Spinnennetz (SVG) ----------
    // SVG = eine Zeichnung, die als Text geschrieben wird. Jedes Thema bekommt eine Achse rund um
    // den Mittelpunkt; je mehr Sterne, desto weiter aussen liegt der Punkt.
    // achsen: [{ name, wert(gespräch, reihe) }], also Themen (alt) oder Bereiche der Landkarte (neu).
    const THEMEN_ACHSEN = THEMEN.map((th) => ({ name: th.name, wert: (g, reihe) => themaWert(g, th, reihe) }));
    function spinne(g, vorher, achsen) {
        const N = achsen.length, R = 120, cx = 240, cy = 160;
        // punkt(i, w): Lage (x, y) auf Achse Nr. i beim Wert w. cos und sin verteilen die Achsen
        // gleichmässig im Kreis; -π/2 sorgt dafür, dass die erste nach oben zeigt.
        const punkt = (i, w) => {
            const a = -Math.PI / 2 + (2 * Math.PI * i) / N;
            return [cx + Math.cos(a) * R * (w / 5), cy + Math.sin(a) * R * (w / 5)];
        };
        const t = [];
        for (let s = 1; s <= 5; s++) {
            t.push(`<polygon points="${achsen.map((_, i) => punkt(i, s).join(',')).join(' ')}" class="netz${s === 5 ? ' rand' : ''}"/>`);
        }
        achsen.forEach((th, i) => {
            const [x, y] = punkt(i, 5), [lx, ly] = punkt(i, 6.15);
            t.push(`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" class="achse"/>`);
            const anker = Math.abs(lx - cx) < 8 ? 'middle' : lx < cx ? 'end' : 'start';
            t.push(`<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="${anker}" class="beschriftung">${th.name}</text>`);
        });
        // linie(): verbindet die Themenwerte einer Reihe zu einer Fläche; cls bestimmt Farbe und Strich.
        const linie = (gg, reihe, cls) => {
            const werte = achsen.map((th) => th.wert(gg, reihe));
            if (!werte.some((x) => x > 0)) return;
            t.push(`<polygon points="${werte.map((w, i) => punkt(i, w).map((v) => v.toFixed(1)).join(',')).join(' ')}" class="${cls}"/>`);
        };
        if (vorher) linie(vorher, 'sus', 'vorher');
        linie(g, 'wichtig', 'wichtig');
        linie(g, 'lp', 'lp');
        linie(g, 'sus', 'sus');
        return `<svg viewBox="0 0 480 330" class="spinne" role="img" aria-label="Spinnennetz: Stand und Schwerpunkte ">${t.join('')}</svg>`;
    }

    // ---------- Bausteine für beide Arten von Gesprächen ----------
    // Sterne-Knöpfe: nochmals auf denselben Stern tippen = leer
    function sterneBauen(wert, setzen, label, cls, danach) {
        const d = el('div', 'sterne ' + cls);
        d.setAttribute('role', 'group');
        d.setAttribute('aria-label', label);
        // male(): färbt die Sterne passend zum aktuellen Wert.
        const male = () => [...d.children].forEach((b, i) => {
            const an = i < wert();
            b.classList.toggle('an', an);
            b.setAttribute('aria-pressed', String(i + 1 === wert()));
        });
        for (let n = 1; n <= 5; n++) {
            const b = el('button', 'stern', '★');
            b.type = 'button';
            b.setAttribute('aria-label', `${label}: ${n} von 5`);
            b.addEventListener('click', () => { setzen(wert() === n ? 0 : n); male(); danach(); });
            d.append(b);
        }
        male();
        return d;
    }
    // Bereich «Handlungen» bzw. «Abmachungen»: Liste und Knopf. Gibt die Funktion zurück, die neu zeichnet.
    // entfernt(h): wird nach dem Entfernen einer Zeile aufgerufen (freiwillig).
    function handlungenBauen(g, box, handlungenBox, leer, knopf, entfernt) {
        // Die Liste der vereinbarten Handlungen neu zeichnen.
        const handlungenZeigen = () => {
            handlungenBox.textContent = '';
            g.handlungen.forEach((h, i) => {
                const z = el('div', 'handlung');
                const f = (cls, ph, key, typ) => {
                    const inp = el(typ === 'area' ? 'textarea' : 'input', cls);
                    if (typ !== 'area') inp.type = 'text';
                    else inp.rows = 1;
                    inp.placeholder = ph;
                    inp.value = h[key] || '';
                    inp.addEventListener('input', () => { h[key] = inp.value; });
                    return inp;
                };
                const weg = el('button', 'plan-weg', '✕');
                weg.type = 'button';
                weg.title = 'Handlung entfernen';
                weg.addEventListener('click', () => { g.handlungen.splice(i, 1); handlungenZeigen(); if (entfernt) entfernt(h); });
                z.append(f('ziel', 'Ziel', 'ziel'), f('massnahme', 'Was wir tun', 'massnahme', 'area'), f('bis', 'Bis wann', 'bis'), weg);
                handlungenBox.append(z);
            });
            if (!g.handlungen.length) handlungenBox.append(el('p', 'mappe-hinweis', leer));
        };
        handlungenZeigen();
        const plus = el('button', 'btn ghost', knopf);
        plus.type = 'button';
        plus.addEventListener('click', () => { g.handlungen.push({ ziel: '', massnahme: '', bis: '' }); handlungenZeigen(); });
        box.append(handlungenBox, plus);
        return handlungenZeigen;
    }

    // ---------- Gespräch mit Lernzielen (neue Gespräche) ----------
    // Kurze Namen der neun Bereiche für das Spinnennetz (die ganzen stehen in LERNZIELE.BEREICHE).
    const KURZ = { 1: 'Akkorde', 2: 'Skalen und Lagen', 3: 'Improvisation', 4: 'Linke Hand', 5: 'Rechte Hand', 6: 'Rhythmus', 7: 'Gehör und Lesen', 8: 'Sound und Band', 9: 'Gestalten und Üben' };
    const bereichSterne = (g, nr) => (g.bereiche || {})[nr] || {};
    const BEREICH_ACHSEN = LERNZIELE.BEREICHE.map((b) => ({ name: KURZ[b.nr], wert: (g, reihe) => bereichSterne(g, b.nr)[reihe] || 0 }));
    const LANDKARTE = 'https://caged.marcscheidegger.ch/landkarte.html';

    // Der Lernstand gehört zum Tag des Gesprächs. Frisch ist das letzte Gespräch bis zwei Wochen nach
    // seinem Datum: Dann gilt der heutige Stand und man darf ihn ändern. Ältere zeigen den Stand von damals.
    const tagesende = (d) => new Date(d + 'T23:59:59');
    const istFrisch = (g, letztes) => letztes && Date.now() < tagesende(g.datum).getTime() + 14 * 864e5;
    // Stand an einem früheren Tag aus dem Verlauf nachrechnen; ohne «bis» der heutige Stand.
    function standAm(mappe, bis) {
        const t = mappe.tools.lernziele;
        if (!bis || !t) return LERNZIELE.staende(t);
        const ziele = {};
        (Array.isArray(t.verlauf) ? t.verlauf : []).filter((v) => v && new Date(v.zeit) <= bis)
            .sort((a, b) => new Date(a.zeit) - new Date(b.zeit))
            .forEach((v) => { if (v.stand === 'neu') delete ziele[v.ziel]; else ziele[v.ziel] = { stand: v.stand, seit: v.zeit }; });
        return LERNZIELE.staende({ ziele });
    }
    // Was seit dem letzten Gespräch neu sitzt (beim ersten Gespräch: alles, was sitzt)
    const neuSitzt = (st, vorher) => LERNZIELE.mitStand(st, 'sitzt').filter((z) => !vorher || new Date(st[z.id].seit) > tagesende(vorher.datum));
    // Bereiche, die wichtig sind (ab 3 Sternen), aber noch nicht so gut gehen; grösste Lücke zuerst
    function schwerpunkte(g) {
        return LERNZIELE.BEREICHE.map((b) => {
            const s = bereichSterne(g, b.nr), kann = s.sus || s.lp || 0;
            return { b, kann, wichtig: s.wichtig || 0, luecke: (s.wichtig || 0) - kann };
        }).filter((x) => x.wichtig >= 3 && x.luecke > 0).sort((a, b) => b.luecke - a.luecke || b.wichtig - a.wichtig).slice(0, 4);
    }

    function zieleGespraech(mappe, g, vorher, letztes, box, zieleGeaendert) {
        if (!g.bereiche) g.bereiche = {};
        if (!Array.isArray(g.interessen)) g.interessen = [];
        const frisch = istFrisch(g, letztes);
        let st = {};
        const lesen = () => { st = standAm(mappe, frisch ? null : tagesende(g.datum)); };
        const standVon = (z) => (st[z.id] ? st[z.id].stand : 'neu');
        const setzen = (z, stand) => {
            LERNZIELE.setzen(Mappe.teil(mappe, 'lernziele', LERNZIELE.leererTeil), z.id, stand);
            alles();
            zieleGeaendert();
        };
        const abgemacht = (z) => g.handlungen.some((h) => h.kennung === z.id);
        lesen();

        // Drei Knöpfe neu / dran / sitzt; in älteren Gesprächen nur der Stand von damals als Wort
        const standWahl = (z) => {
            if (!frisch) return el('span', 'gz-stand ' + standVon(z), standVon(z));
            const d = el('div', 'gz-wahl');
            d.setAttribute('role', 'group');
            d.setAttribute('aria-label', 'Stand: ' + z.name);
            LERNZIELE.STAENDE.forEach(([id, name]) => {
                const b = el('button', id, name);
                b.type = 'button';
                b.setAttribute('aria-pressed', String(standVon(z) === id));
                b.addEventListener('click', () => { if (standVon(z) !== id) { setzen(z, id); } });
                d.append(b);
            });
            return d;
        };
        // Eine Zeile für ein Lernziel: Name (Link auf die Landkarte), Text, rechts die Knöpfe
        const zeile = (z, text, ...knoepfe) => {
            const li = el('li', 'gz-zeile'), links = el('div'), a = el('a', 'ziel-name', z.name), rechts = el('div', 'gz-knoepfe');
            li.dataset.ziel = z.id;
            a.href = LANDKARTE + '?ziel=' + z.id;
            a.target = '_blank';
            a.rel = 'noopener';
            links.append(a, el('span', 'ziel-werte', text));
            rechts.append(standWahl(z), ...knoepfe);
            li.append(links, rechts);
            return li;
        };
        const knopf = (text, an, klick) => {
            const b = el('button', 'btn ghost klein' + (an ? ' aktiv' : ''), text);
            b.type = 'button';
            b.setAttribute('aria-pressed', String(an));
            b.addEventListener('click', klick);
            return b;
        };
        const abmachen = (z) => knopf(abgemacht(z) ? '✓ abgemacht' : '＋ Abmachen', abgemacht(z), () => {
            if (abgemacht(z)) { handlungenBox.scrollIntoView({ block: 'center' }); return; }
            const h = { ziel: z.name, kennung: z.id, massnahme: '', bis: '' };
            g.handlungen.push(h);
            handlungenZeigen();
            // Was abgemacht wird, ist ab jetzt dran. neuDran merkt sich, dass erst dieses Gespräch das gesetzt hat.
            if (frisch && standVon(z) === 'neu') { h.neuDran = true; setzen(z, 'dran'); } else alles();
        });
        const interesse = (z) => knopf(g.interessen.includes(z.id) ? '♥ interessiert mich' : '♡ interessiert mich', g.interessen.includes(z.id), () => {
            g.interessen = g.interessen.includes(z.id) ? g.interessen.filter((x) => x !== z.id) : [...g.interessen, z.id];
            alles();
        });
        const titel = (nr, text, hinweis) => {
            box.append(el('h4', 'kr-gruppe', `${nr}. ${text}`));
            if (hinweis) box.append(el('p', 'mappe-hinweis', hinweis));
        };
        const liste = (box2, ueberschrift, zeilen, leer) => {
            const ol = el('ol', 'ziele');
            zeilen.forEach((z) => ol.append(z));
            box2.append(el('h5', 'kr-thema', ueberschrift));
            box2.append(zeilen.length ? ol : el('p', 'mappe-hinweis', leer));
        };

        // 1. Rückblick
        titel(1, 'Rückblick', frisch ? 'Was ist gelungen? Den Stand könnt ihr gleich hier ändern.' : `Lernstand vom ${tag(g.datum)}.`);
        const rueckblick = el('div', 'gz-rueckblick');
        box.append(rueckblick);
        const rueckblickZeigen = () => {
            rueckblick.textContent = '';
            const gezeigt = new Set();
            if (vorher && (vorher.handlungen || []).length) {
                liste(rueckblick, `Abgemacht am ${tag(vorher.datum)}`, vorher.handlungen.map((h) => {
                    const z = h.kennung && LERNZIELE.ziel(h.kennung);
                    const text = [h.massnahme, h.bis && 'bis ' + h.bis].filter(Boolean).join(' · ');
                    if (z) { gezeigt.add(z.id); return zeile(z, text); }
                    const li = el('li', 'gz-zeile'), links = el('div');
                    links.append(el('span', 'ziel-name', h.ziel || 'Ziel'), el('span', 'ziel-werte', text));
                    li.append(links);
                    return li;
                }), '');
            }
            const seit = (z) => `Stufe ${z.stufe} · seit ${tag(st[z.id].seit)}`;
            const neu = neuSitzt(st, vorher).filter((z) => !gezeigt.has(z.id));
            liste(rueckblick, vorher ? 'Sitzt neu seit dem letzten Gespräch' : 'Das sitzt schon', neu.slice(0, 12).map((z) => zeile(z, seit(z))),
                gezeigt.size ? 'Sonst ist nichts Neues markiert.' : 'Noch nichts markiert. Unten auf der Karte könnt ihr ankreuzen, was schon sitzt.');
            if (neu.length > 12) rueckblick.append(el('p', 'mappe-hinweis', `und ${neu.length - 12} weitere, siehe «Lernlandkarte: Lernziele» weiter oben.`));
            liste(rueckblick, 'Das ist dran', LERNZIELE.mitStand(st, 'dran').filter((z) => !gezeigt.has(z.id)).map((z) => zeile(z, seit(z), ...(abgemacht(z) || frisch ? [abmachen(z)] : []))), 'Im Moment ist kein weiteres Ziel dran.');
        };

        // 2. Standort: Sterne je Bereich, Spinnennetz
        titel(2, 'Wo stehe ich?', 'Pro Bereich 1 bis 5 Sterne: wie gut es geht, wie wichtig es ist (Schüler/in) und die Einschätzung der Lehrperson. Keine Noten.');
        const tabelle = el('div', 'kriterien');
        const kopfzeile = el('div', 'kr-kopf');
        kopfzeile.append(el('span', '', ''), ...REIHEN.map(([r, kurz]) => el('span', 'leg-' + r, kurz)));
        tabelle.append(kopfzeile);
        const zaehler = {};
        const netz = el('div', 'spinne-box'), punkte = el('div', 'ziele-box');
        const netzZeigen = () => {
            const alt = vorher && vorher.art === 'lernziele' ? vorher : null;
            netz.innerHTML = spinne(g, alt, BEREICH_ACHSEN) + (alt ? '<p class="mappe-hinweis">Gestrichelt: «Kann ich» beim Gespräch vom ' + tag(alt.datum) + '</p>' : '');
            punkte.textContent = '';
            const l = schwerpunkte(g);
            liste(punkte, 'Hier lohnt es sich', l.map(({ b, kann, wichtig }) => {
                const li = el('li'), k = knopf('Ziele ansehen', false, () => { feldWaehlen(b.nr, stufeFuer(b.nr)); karte.scrollIntoView({ block: 'start' }); });
                li.append(el('span', 'ziel-name', b.name), el('span', 'ziel-werte', `kann ${kann} · wichtig ${wichtig}`), k);
                return li;
            }), 'Hier erscheinen Bereiche, die wichtig sind (ab 3 Sternen), aber noch nicht so gut gehen.');
        };
        for (const b of LERNZIELE.BEREICHE) {
            const z = el('div', 'kr-zeile'), n = el('div', 'kr-name', b.name);
            zaehler[b.nr] = el('small', '');
            n.append(zaehler[b.nr]);
            z.append(n);
            REIHEN.forEach(([r, kurz]) => {
                const zelle = el('div', 'kr-zelle');
                zelle.append(el('span', 'kr-label leg-' + r, kurz), sterneBauen(() => bereichSterne(g, b.nr)[r] || 0, (v) => {
                    if (!g.bereiche[b.nr]) g.bereiche[b.nr] = { sus: 0, wichtig: 0, lp: 0 };
                    g.bereiche[b.nr][r] = v;
                }, `${b.name} – ${kurz}`, r, netzZeigen));
                z.append(zelle);
            });
            const notiz = el('textarea', 'kr-notiz');
            notiz.rows = 1;
            notiz.placeholder = `Notiz zu ${KURZ[b.nr]}`;
            notiz.setAttribute('aria-label', `Notiz zu ${b.name}`);
            notiz.value = g.notizen[b.nr] || '';
            notiz.addEventListener('input', () => { g.notizen[b.nr] = notiz.value; });
            tabelle.append(z, notiz);
        }
        tabelle.append(el('h5', 'kr-thema', 'Üben und Motivation'));
        [['ist', 'Üben: Wie ist es', 'sus'], ['ziel', 'Üben: Was nehmen wir uns vor', 'wichtig'], ['motivation', 'Motivation', 'sus']].forEach(([r, name, cls]) => {
            const z = el('div', 'kr-zeile ueben');
            z.append(el('div', 'kr-name', name), sterneBauen(() => g.ueben[r] || 0, (v) => { g.ueben[r] = v; }, name, cls, () => {}));
            tabelle.append(z);
        });
        const auswertung = el('div', 'gespraech-auswertung');
        auswertung.append(netz, punkte);
        box.append(tabelle, auswertung);

        // 3. Interessen: kleine Karte (Bereiche × Stufen), darunter die Ziele des gewählten Feldes
        titel(3, 'Was interessiert mich?', 'Tippe auf ein Feld der Karte und wähle, was du lernen möchtest. Die Zahlen oben sind die Stufen.');
        const karte = el('div', 'gz-karte'), feldBox = el('div', 'gz-feld'), wunschBox = el('div');
        const felder = [];
        let feld = null;   // { bereich, stufe }
        // Erste Stufe eines Bereichs, in der noch nicht alles sitzt
        const stufeFuer = (nr) => (LERNZIELE.finden({ bereich: nr }).find((z) => standVon(z) !== 'sitzt') || { stufe: 1 }).stufe;
        const feldWaehlen = (bereich, stufe) => { feld = { bereich, stufe }; karteZeigen(); };
        karte.append(el('span', ''), ...LERNZIELE.STUFEN.map((s) => el('span', 'gz-stufe', String(s.nr))));
        for (const b of LERNZIELE.BEREICHE) {
            karte.append(el('span', 'gz-bereich', KURZ[b.nr]));
            for (const s of LERNZIELE.STUFEN) {
                const ziele = LERNZIELE.finden({ bereich: b.nr, stufe: s.nr });
                if (!ziele.length) { karte.append(el('span', 'gz-leer')); continue; }
                const k = el('button', 'gz-knopf');
                k.type = 'button';
                k.addEventListener('click', () => feldWaehlen(b.nr, s.nr));
                felder.push({ k, b, s, ziele });
                karte.append(k);
            }
        }
        const karteZeigen = () => {
            felder.forEach(({ k, b, s, ziele }) => {
                const n = LERNZIELE.zaehlen(st, ziele), herz = ziele.filter((z) => g.interessen.includes(z.id)).length;
                const an = !!feld && feld.bereich === b.nr && feld.stufe === s.nr;
                k.className = 'gz-knopf' + (n.sitzt === ziele.length ? ' fertig' : n.sitzt || n.dran ? ' begonnen' : '') + (an ? ' an' : '');
                k.textContent = `${n.sitzt}/${ziele.length}` + (herz ? ' ♥' : '');
                k.setAttribute('aria-pressed', String(an));
                k.setAttribute('aria-label', `${b.name}, Stufe ${s.nr}: ${n.sitzt} von ${ziele.length} sitzen` + (herz ? `, ${herz} gewünscht` : ''));
            });
            feldBox.textContent = '';
            if (feld) {
                const b = LERNZIELE.BEREICHE[feld.bereich - 1];
                liste(feldBox, `${b.name}, Stufe ${feld.stufe}`, LERNZIELE.finden(feld).map((z) => zeile(z, 'Ich kann ' + z.text + '.', interesse(z), abmachen(z))), '');
            }
            wunschBox.textContent = '';
            const wuensche = g.interessen.map((id) => LERNZIELE.ziel(id)).filter(Boolean);
            liste(wunschBox, 'Das interessiert mich', wuensche.map((z) => zeile(z, `${LERNZIELE.BEREICHE[z.bereich - 1].name}, Stufe ${z.stufe}`, interesse(z), abmachen(z))), 'Noch nichts ausgewählt.');
        };
        box.append(karte, feldBox, wunschBox);

        // 4. Abmachungen
        titel(4, 'Das machen wir ab', 'Zwei oder drei Ziele genügen. Was ihr abmacht, ist auf der Lernlandkarte «dran».');
        const handlungenBox = el('div', 'handlungen-box');
        const handlungenZeigen = handlungenBauen(g, box, handlungenBox, 'Noch nichts abgemacht. Tippt oben bei einem Ziel auf «＋ Abmachen».', '＋ Eigene Abmachung', (h) => {
            // Zurück auf «neu», wenn erst diese Abmachung das Ziel auf «dran» gesetzt hat
            const z = h.kennung && LERNZIELE.ziel(h.kennung);
            if (z && frisch && h.neuDran && standVon(z) === 'dran') setzen(z, 'neu'); else alles();
        });

        // Alles neu zeichnen, was vom Lernstand abhängt; Eingabefelder und Sterne bleiben unberührt.
        // Der angetippte Knopf behält den Tastaturfokus, obwohl seine Zeile neu gebaut wird.
        function alles() {
            const a = document.activeElement, li = a && a.closest && a.closest('.gz-zeile[data-ziel]');
            const ort = li && [rueckblick, feldBox, wunschBox].find((x) => x.contains(li));
            const nr = li ? [...li.querySelectorAll('button')].indexOf(a) : -1;
            lesen();
            rueckblickZeigen();
            LERNZIELE.BEREICHE.forEach((b) => {
                const l = LERNZIELE.finden({ bereich: b.nr }), n = LERNZIELE.zaehlen(st, l);
                zaehler[b.nr].textContent = `Landkarte: ${n.sitzt} von ${l.length} sitzen` + (n.dran ? `, ${n.dran} dran` : '');
            });
            karteZeigen();
            if (ort && nr >= 0) {
                const neu = ort.querySelector(`[data-ziel="${li.dataset.ziel}"]`), k = neu && neu.querySelectorAll('button')[nr];
                if (k) k.focus({ preventScroll: true });
            }
        }
        netzZeigen();
        alles();
    }

    // Dasselbe Gespräch als Text für den Download (hängt Zeilen an z an)
    function zieleText(mappe, g, vorher, letztes, z) {
        const st = standAm(mappe, istFrisch(g, letztes) ? null : tagesende(g.datum));
        const punkte = (titel, l) => { if (l.length) z.push('', titel, ...l.map((x) => '  - ' + x)); };
        if (vorher) punkte(`ABGEMACHT AM ${tag(vorher.datum)}`, (vorher.handlungen || []).map((h) => {
            const x = h.kennung && LERNZIELE.ziel(h.kennung);
            return (x ? x.name : h.ziel || 'Ziel') + (x ? `: ${st[x.id] ? st[x.id].stand : 'neu'}` : '');
        }));
        punkte(vorher ? 'SITZT NEU SEIT DEM LETZTEN GESPRÄCH' : 'DAS SITZT SCHON', neuSitzt(st, vorher).map((x) => x.name));
        punkte('DAS IST DRAN', LERNZIELE.mitStand(st, 'dran').map((x) => x.name));
        z.push('', 'WO STEHE ICH? Sterne: Kann ich | Wichtig | Lehrperson');
        for (const b of LERNZIELE.BEREICHE) {
            const s = bereichSterne(g, b.nr), n = (g.notizen || {})[b.nr];
            z.push(`  ${b.name.padEnd(32)} ${sterne(s.sus)} | ${sterne(s.wichtig)} | ${sterne(s.lp)}`);
            if (n && n.trim()) n.trim().split('\n').forEach((l) => z.push(`      > ${l}`));
        }
        const u = g.ueben || {};
        z.push(`  Üben, wie ist es:              ${sterne(u.ist)}`, `  Üben, was nehmen wir uns vor:  ${sterne(u.ziel)}`, `  Motivation:                    ${sterne(u.motivation)}`);
        punkte('DAS INTERESSIERT MICH', (g.interessen || []).map((id) => LERNZIELE.ziel(id)).filter(Boolean).map((x) => x.name));
        punkte('DAS MACHEN WIR AB', (g.handlungen || []).map((h) => `${h.ziel || 'Ziel'}${h.massnahme ? ': ' + h.massnahme : ''}${h.bis ? ' (bis ' + h.bis + ')' : ''}`));
        if (g.allgemein && g.allgemein.trim()) z.push('', 'NOTIZEN', ...g.allgemein.trim().split('\n').map((l) => '  ' + l));
        z.push('');
    }

    // ---------- Ältere Gespräche: Kriterien aus dem KATALOG ----------
    function altesGespraech(mappe, g, vorher, box) {
        box.append(el('p', 'mappe-hinweis', 'Dieses Gespräch ist mit dem früheren Bogen geführt. Neue Gespräche arbeiten mit der Lernlandkarte.'));
        // Legende
        const leg = el('div', 'stern-legende');
        REIHEN.forEach(([r, kurz, lang]) => { const s = el('span', 'leg-' + r); s.append(el('i'), document.createTextNode(lang)); leg.append(s); });
        box.append(leg);

        // Spinnennetz + mögliche Ziele (werden bei jeder Änderung neu gezeichnet)
        const auswertung = el('div', 'gespraech-auswertung');
        const netz = el('div', 'spinne-box');
        const ziele = el('div', 'ziele-box');
        auswertung.append(netz, ziele);

        const handlungenBox = el('div', 'handlungen-box');
        let handlungenZeigen = () => {};
        // Nur Netz und Zielvorschläge neu zeichnen, damit die Eingabefelder unberührt bleiben.
        const auffrischen = () => {
            const alt = vorher && !vorher.art ? vorher : null;
            netz.innerHTML = spinne(g, alt, THEMEN_ACHSEN) + (alt ? '<p class="mappe-hinweis">Gestrichelt: «Kann ich» beim Gespräch vom ' + tag(vorher.datum) + '</p>' : '');
            ziele.textContent = '';
            ziele.append(el('h4', '', 'Mögliche Ziele'));
            const z = moeglicheZiele(g);
            if (!z.length) ziele.append(el('p', 'mappe-hinweis', 'Hier erscheinen Kriterien, die wichtig sind (ab 3 Sternen), aber noch nicht so gut gehen.'));
            const ol = el('ol', 'ziele');
            z.forEach(({ k, b }) => {
                const li = el('li');
                li.append(el('span', 'ziel-name', `${k.thema.name === k.name ? k.name : k.thema.name + ': ' + k.name}`),
                    el('span', 'ziel-werte', `kann ${b.sus || b.lp || 0} · wichtig ${b.wichtig}`));
                const plus = el('button', 'btn ghost klein', '＋ Handlung');
                plus.type = 'button';
                plus.addEventListener('click', () => {
                    g.handlungen.push({ ziel: k.thema.name === k.name ? k.name : `${k.thema.name}: ${k.name}`, massnahme: '', bis: '' });
                    handlungenZeigen();
                    const felder = handlungenBox.querySelectorAll('.massnahme');
                    if (felder.length) felder[felder.length - 1].focus();
                });
                li.append(plus);
                ol.append(li);
            });
            ziele.append(ol);
        };

        const sternReihe = (wert, setzen, label, cls) => sterneBauen(wert, setzen, label, cls, auffrischen);

        const tabelle = el('div', 'kriterien');
        const kopfzeile = el('div', 'kr-kopf');
        kopfzeile.append(el('span', '', ''), ...REIHEN.map(([r, kurz]) => el('span', 'leg-' + r, kurz)));
        tabelle.append(kopfzeile);
        const w = mappe.tools.wuerfel;
        // Die Tabelle: pro Kriterium eine Zeile mit drei Stern-Reihen, unter jedem Thema ein Notizfeld.
        for (const gruppe of KATALOG) {
            tabelle.append(el('h4', 'kr-gruppe', gruppe.gruppe));
            for (const th of gruppe.themen) {
                // Heisst das einzige Kriterium wie das Thema, wird die Zwischen-Überschrift weggelassen.
                const einzeln = th.kriterien.length === 1 && th.kriterien[0][1] === th.name;
                if (!einzeln) tabelle.append(el('h5', 'kr-thema', th.name));
                for (const [id, name] of th.kriterien) {
                    const z = el('div', 'kr-zeile' + (einzeln ? ' einzeln' : ''));
                    const n = el('div', 'kr-name', name);
                    if (id === 'akkorde1' && w && w.lernstand) {
                        const gew = AKKORDE.filter((a) => w.lernstand[a] && w.lernstand[a].zuletzt === 'ja').length;
                        n.append(el('small', '', `Würfel: ${gew} von ${AKKORDE.length} gewusst`));
                    }
                    z.append(n);
                    const b = bewertung(g, id);
                    REIHEN.forEach(([r, kurz]) => {
                        const zelle = el('div', 'kr-zelle');
                        zelle.append(el('span', 'kr-label leg-' + r, kurz), sternReihe(() => b[r] || 0, (v) => { b[r] = v; }, `${name} – ${kurz}`, r));
                        z.append(zelle);
                    });
                    tabelle.append(z);
                }
                const notiz = el('textarea', 'kr-notiz');
                notiz.rows = 1;
                notiz.placeholder = `Notiz zu ${th.name} (z. B. Stücke, Fortschritte)`;
                notiz.value = g.notizen[th.id] || '';
                notiz.addEventListener('input', () => { g.notizen[th.id] = notiz.value; });
                tabelle.append(notiz);
            }
        }
        // Üben
        tabelle.append(el('h4', 'kr-gruppe', 'Üben'));
        [['ist', 'Wie ist es'], ['ziel', 'Was nehmen wir uns vor']].forEach(([r, name]) => {
            const z = el('div', 'kr-zeile einzeln ueben');
            z.append(el('div', 'kr-name', name), sternReihe(() => g.ueben[r] || 0, (v) => { g.ueben[r] = v; }, `Üben – ${name}`, r === 'ist' ? 'sus' : 'wichtig'));
            tabelle.append(z);
        });
        box.append(tabelle, auswertung);

        // Handlungen
        box.append(el('h4', 'kr-gruppe', 'Vereinbarte Handlungen'));
        handlungenZeigen = handlungenBauen(g, box, handlungenBox, 'Noch keine Handlungen – bei «Mögliche Ziele» auf «＋ Handlung» tippen oder unten selbst eine anlegen.', '＋ Handlung');
        auffrischen();
    }

    // ---------- Gespräch: Anzeige und Bearbeitung ----------
    let aktuell = 0;   // Index des angezeigten Gesprächs
    let gezeigteMappe = null;
    // Baut den ganzen Gesprächs-Bereich neu auf. Jede Eingabe steht sofort im Objekt g, also in der
    // Mappe im Arbeitsspeicher. Dauerhaft gesichert ist sie erst mit «Teilen» oder «Speichern».
    // zieleGeaendert(): sagt mappe-seite.js, dass sich der Lernstand geändert hat.
    function zeigen(mappe, box, zieleGeaendert) {
        box.textContent = '';
        const liste = teil(mappe).gespraeche;
        if (gezeigteMappe !== mappe) { gezeigteMappe = mappe; aktuell = liste.length - 1; }   // andere Mappe: mit dem neusten beginnen
        if (aktuell >= liste.length) aktuell = liste.length - 1;

        const kopf = el('div', 'gespraech-kopf');
        const reiter = el('div', 'gespraech-reiter');
        liste.forEach((g, i) => {
            const b = el('button', 'btn ghost' + (i === aktuell ? ' aktiv' : ''), tag(g.datum));
            b.type = 'button';
            b.setAttribute('aria-pressed', String(i === aktuell));
            b.addEventListener('click', () => { aktuell = i; zeigen(mappe, box, zieleGeaendert); });
            reiter.append(b);
        });
        const neu = el('button', 'btn', '＋ Neues Gespräch');
        neu.type = 'button';
        neu.addEventListener('click', () => { neuesGespraech(mappe); aktuell = teil(mappe).gespraeche.length - 1; zeigen(mappe, box, zieleGeaendert); });
        reiter.append(neu);
        kopf.append(reiter);
        box.append(kopf);

        if (!liste.length) {
            box.append(el('p', 'mappe-hinweis', Zentrale.wort('Noch kein Schülergespräch in dieser Mappe. Mit «Neues Gespräch» beginnst du eines. Füllt es am besten gemeinsam am iPad aus.')));
            return;
        }
        const g = liste[aktuell];
        const vorher = aktuell > 0 ? liste[aktuell - 1] : null;
        const mitZielen = g.art === 'lernziele';
        if (!mitZielen && !g.bewertung) g.bewertung = {};
        if (!g.notizen) g.notizen = {};
        if (!g.ueben) g.ueben = { ist: 0, ziel: 0 };
        if (!Array.isArray(g.handlungen)) g.handlungen = [];

        // Grunddaten
        const grund = el('div', 'gespraech-grund');
        // feld(): ein beschriftetes Eingabefeld. «setzen» ist die Funktion, die den neuen Wert ablegt.
        const feld = (label, typ, wert, setzen, extra) => {
            const l = el('label', 'feld');
            l.append(el('span', '', label));
            const i = el('input');
            i.type = typ;
            if (wert !== null && wert !== undefined) i.value = wert;
            Object.assign(i, extra || {});
            i.addEventListener('input', () => { setzen(i.value); if (typ === 'date') reiter.querySelector('.aktiv').textContent = tag(i.value || g.datum); });
            l.append(i);
            grund.append(l);
        };
        feld('Datum', 'date', g.datum, (v) => { g.datum = v || heute(); });
        feld('Schuljahr', 'text', g.schuljahr, (v) => { g.schuljahr = v.trim(); }, { placeholder: '2026/27', maxLength: 9 });
        feld('Spieljahr', 'number', g.spieljahr, (v) => { g.spieljahr = v ? Number(v) : null; }, { min: 1, max: 30, inputMode: 'numeric' });
        feld('Jahre in einer Band', 'number', g.band, (v) => { g.band = v === '' ? null : Number(v); }, { min: 0, max: 30, inputMode: 'numeric' });
        feld('Konzerte', 'number', g.konzerte, (v) => { g.konzerte = v === '' ? null : Number(v); }, { min: 0, max: 200, inputMode: 'numeric' });
        box.append(grund);

        if (mitZielen) zieleGespraech(mappe, g, vorher, aktuell === liste.length - 1, box, zieleGeaendert || (() => {}));
        else altesGespraech(mappe, g, vorher, box);

        // Allgemeine Notizen
        const allg = el('label', 'feld breit');
        allg.append(el('span', '', 'Allgemeine Notizen zum Gespräch'));
        const ta = el('textarea');
        ta.rows = 3;
        ta.value = g.allgemein || '';
        ta.addEventListener('input', () => { g.allgemein = ta.value; });
        allg.append(ta);
        box.append(allg);

        // Kennzahlen des Schuljahres mitspeichern (damit sie auch später im Gespräch stehen)
        g.kennzahlen = (({ sessions, uebezeit, wochenMitUeben, akkordeGewusst, akkordeNeu }) =>
            ({ sessions, uebezeit, wochenMitUeben, akkordeGewusst, akkordeNeu }))(kennzahlen(mappe, g.schuljahr || schuljahrVon(g.datum)));

        const loeschen = el('button', 'btn ghost loeschen', 'Dieses Gespräch löschen');
        loeschen.type = 'button';
        loeschen.addEventListener('click', async () => {
            if (!await rueckfrage(Zentrale.wort`Gespräch vom ${tag(g.datum)} aus der Mappe löschen?`)) return;
            liste.splice(aktuell, 1);
            aktuell = Math.max(0, aktuell - 1);
            zeigen(mappe, box, zieleGeaendert);
        });
        box.append(loeschen);
    }

    // ---------- Text für den Download ----------
    // Alle Gespräche als lesbarer Text, das neuste zuerst. z sammelt Zeile um Zeile,
    // am Ende werden sie mit Zeilenumbrüchen verbunden.
    function text(mappe) {
        const z = [];
        const g0 = mappe.tools.gespraech;
        const liste = (g0 && g0.gespraeche) || [];
        for (const g of liste.slice().reverse()) {
            const titel = `SCHÜLERGESPRÄCH ${tag(g.datum)}`;
            z.push(titel, '-'.repeat(titel.length));
            z.push(`Schuljahr: ${g.schuljahr || '–'} · Spieljahr: ${g.spieljahr || '–'} · Jahre in einer Band: ${g.band ?? '–'} · Konzerte: ${g.konzerte ?? '–'}`);
            if (g.kennzahlen) {
                const k = g.kennzahlen;
                z.push(`Im Schuljahr: ${k.sessions} Übesessions, ${dauer(k.uebezeit)} geübt in ${k.wochenMitUeben} Wochen · Akkorde gewusst: ${k.akkordeGewusst}/19` +
                    (k.akkordeNeu && k.akkordeNeu.length ? ` (neu: ${k.akkordeNeu.join(', ')})` : ''));
            }
            if (g.art === 'lernziele') { zieleText(mappe, g, liste[liste.indexOf(g) - 1] || null, liste.indexOf(g) === liste.length - 1, z); continue; }
            z.push('', 'Sterne: Kann ich | Wichtig | Lehrperson');
            for (const gruppe of KATALOG) {
                z.push('', gruppe.gruppe.toUpperCase());
                for (const th of gruppe.themen) {
                    const einzeln = th.kriterien.length === 1 && th.kriterien[0][1] === th.name;
                    if (!einzeln) z.push(`  ${th.name}`);
                    for (const [id, name] of th.kriterien) {
                        const b = (g.bewertung || {})[id] || {};
                        z.push(`  ${einzeln ? '' : '  '}${name.padEnd(einzeln ? 28 : 26)} ${sterne(b.sus)} | ${sterne(b.wichtig)} | ${sterne(b.lp)}`);
                    }
                    const n = (g.notizen || {})[th.id];
                    if (n && n.trim()) n.trim().split('\n').forEach((l) => z.push(`      > ${l}`));
                }
            }
            const u = g.ueben || {};
            z.push('', 'ÜBEN', `  Wie ist es:              ${sterne(u.ist)}`, `  Was nehmen wir uns vor:  ${sterne(u.ziel)}`);
            const ziele = moeglicheZiele({ bewertung: g.bewertung || {} });
            if (ziele.length) {
                z.push('', 'MÖGLICHE ZIELE (wichtig, aber noch nicht so weit)');
                ziele.forEach(({ k, b }) => z.push(`  - ${k.thema.name === k.name ? k.name : k.thema.name + ': ' + k.name} (kann ${b.sus || b.lp || 0}, wichtig ${b.wichtig})`));
            }
            if ((g.handlungen || []).length) {
                z.push('', 'VEREINBARTE HANDLUNGEN');
                g.handlungen.forEach((h, i) => z.push(`  ${i + 1}. ${h.ziel || 'Ziel'}: ${h.massnahme || '–'}${h.bis ? ' (bis ' + h.bis + ')' : ''}`));
            }
            if (g.allgemein && g.allgemein.trim()) z.push('', 'NOTIZEN', ...g.allgemein.trim().split('\n').map((l) => '  ' + l));
            z.push('');
        }
        return z.join('\n');
    }

    // Jahres-Dashboard als Text
    function jahrText(mappe, sj) {
        const k = kennzahlen(mappe, sj || gewaehltesJahr || schuljahrVon(new Date()));
        const MONATE = ['Aug', 'Sep', 'Okt', 'Nov', 'Dez', 'Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul'];
        const z = [`SCHULJAHR ${k.schuljahr} IM ÜBERBLICK`, '-'.repeat(`SCHULJAHR ${k.schuljahr} IM ÜBERBLICK`.length)];
        z.push(`${k.sessions} Übesessions, ${dauer(k.uebezeit)} geübt, in ${k.wochenMitUeben} Wochen` +
            (k.wochenMitUeben ? ` (Ø ${dauer(k.uebezeit / k.wochenMitUeben)} pro Übewoche)` : ''));
        z.push('Übezeit pro Monat: ' + k.monate.map((s, i) => `${MONATE[i]} ${Math.round(s / 60)}'`).join(' · '));
        if (k.themen.length) z.push('Am meisten geübt: ' + k.themen.map(([n, s]) => `${n} (${dauer(s)})`).join(', '));
        if (k.hatWuerfel) z.push(`Akkorde gewusst: ${k.akkordeGewusst}/19` + (k.akkordeNeu.length ? ` · neu gelernt: ${k.akkordeNeu.join(', ')}` : ''));
        z.push('');
        return z.join('\n');
    }

    // Nur diese Namen sind für andere Dateien (mappe-seite.js) sichtbar.
    return { jahrZeigen, zeigen, text, jahrText, schuljahrVon, schwerpunkte, KURZ, KATALOG };
})();
