'use strict';

// =============================================================================
// Übersicht über alle offenen Mappen (Seite mappe.html)
// =============================================================================
// Eine Zeile pro Person: letzte Lektion, Auftrag, was dran ist, Übe-OK und was liegen geblieben ist.
// Gerechnet wird in faden.js (Faden.kurz). Hier wird nur angezeigt und nichts verändert.
// Welche Mappen offen sind, weiss mappe-seite.js. Alles bleibt im Arbeitsspeicher des Browsers.

const Uebersicht = (() => {
    const ZEICHEN = { ja: '✓', etwas: '~', nein: '✗', unbekannt: '?' };
    const WORTE = { ja: 'geübt', etwas: 'etwas geübt', nein: 'nicht geübt', unbekannt: 'nicht bekannt' };
    const NAMEN = 3;   // so viele Ziele stehen mit Namen da, der Rest als Zahl

    const el = (tag, cls, text) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    };
    const vorTagen = (n) => (n <= 0 ? 'heute' : n === 1 ? 'gestern' : `vor ${n} Tagen`);
    const kuerzen = (l) => l.slice(0, NAMEN).join(', ') + (l.length > NAMEN ? ` und ${l.length - NAMEN} weitere` : '');
    // Ohne Namen in der Mappe hilft der Dateiname
    const titel = (e) => e.mappe.name || (e.datei || '').replace(/\.json$/i, '') || 'Ohne Namen';

    // eintraege: [ { mappe, datei } ], geaendert(e): noch nicht gespeichert?, oeffnen(e): Mappe anzeigen
    function zeigen(eintraege, box, geaendert, oeffnen) {
        box.textContent = '';
        const t = el('table', 'ue-tabelle'), kopf = el('tr'), thead = el('thead'), tbody = el('tbody');
        ['Name', 'Auftrag', 'Dran', 'Geübt', 'Liegen geblieben'].forEach((x) => { const th = el('th', '', x); th.scope = 'col'; kopf.append(th); });
        thead.append(kopf);
        for (const e of [...eintraege].sort((a, b) => titel(a).localeCompare(titel(b), 'de', { numeric: true }))) {
            const k = Faden.kurz(e.mappe), tr = el('tr'), th = el('th'), b = el('button', '', titel(e));
            // Auf schmalen Bildschirmen stehen die Felder untereinander; data-titel ersetzt dort die Kopfzeile
            const feld = (name, inhalt) => { const td = el('td'); td.dataset.titel = name; td.append(inhalt || '–'); tr.append(td); };
            th.scope = 'row';
            b.type = 'button';
            b.addEventListener('click', () => oeffnen(e));
            th.append(b, el('span', 'ue-info', k.tage === null ? 'noch keine Lektion' : `Lektion ${vorTagen(k.tage)}`));
            if (geaendert(e)) th.append(el('span', 'ue-offen', 'nicht gespeichert'));
            tr.append(th);
            feld('Auftrag', k.auftrag);
            feld('Dran', kuerzen(k.dran));
            const g = el('span', 'ue-geuebt');
            k.geuebt.forEach((x) => { const s = el('span', '', ZEICHEN[x]); s.title = WORTE[x]; s.setAttribute('role', 'img'); s.setAttribute('aria-label', WORTE[x]); g.append(s); });
            feld('Geübt', k.geuebt.length ? g : '');
            feld('Liegen geblieben', kuerzen(k.liegt));
            tbody.append(tr);
        }
        t.append(thead, tbody);
        box.append(t);
    }

    return { zeigen, titel };
})();
