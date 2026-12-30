'use strict';

// =============================================================================
// Inhalte aus der Bibliothek in der Übemappe (Seite mappe.html)
// =============================================================================
// Die Bibliothek (bibliothek.marcscheidegger.ch) ist Marcs Sammlung von Inhalten. Ihr Knopf «In die Übemappe» schickt
// einen Eintrag oder eine Sammlung hierher. In der Mappe steht er im Teil "unterricht":
//   material:   [ { id, geaendert, titel, interpret?, links: [ { id?, titel, link } ], ganz? } ]
//   repertoire: [ { id, seit } ]   // Stücke und Inhalte ohne Lektion: aus Marcs altem Journal oder direkt aus der Bibliothek, id wie bei material
// id = die bleibende Kennung des Eintrags in der Bibliothek. Kommt derselbe Eintrag nochmals, ersetzt er den alten.
// Lektionen, Aufträge und das Repertoire merken sich nur die Kennung (l.material, a.material).
// Marcs SuS-Seite bringt Titel und Links beim Öffnen auf den Stand der Bibliothek (sus-inhalt.js dort). Dafür sind die
// Kennungen bei den Links da und «ganz»: alle Teile einer Sammlung, auch spätere.
// Die Übergabe läuft gleich wie bei den Arbeitsblättern: Blaetter.abholen in blaetter.js.

const Material = (() => {
    const HERKUNFT = location.hostname === 'localhost' ? 'http://localhost:8801' : 'https://bibliothek.marcscheidegger.ch';
    const istNetz = (a) => typeof a === 'string' && /^https?:\/\//i.test(a);

    function liste(mappe) {
        const t = mappe.tools.unterricht;
        return t && Array.isArray(t.material) ? t.material.filter((m) => m && m.id && m.titel) : [];
    }
    const repertoire = (mappe) => {
        const t = mappe.tools.unterricht;
        return t && Array.isArray(t.repertoire) ? t.repertoire.filter((r) => r && r.id) : [];
    };
    const finden = (mappe, id) => liste(mappe).find((m) => m.id === id) || null;
    // Die Links eines Eintrags. Nur Internetadressen: Die Mappe kann von irgendwoher kommen.
    const linksVon = (m) => (m && Array.isArray(m.links) ? m.links.filter((x) => x && istNetz(x.link)).map((x) => ({ titel: String(x.titel || x.link), link: x.link })) : []);
    const links = (mappe, id) => linksVon(finden(mappe, id));

    // Prüft, was aus der Bibliothek kommt; wirft einen Fehler mit verständlichem Text
    function lesen(d) {
        const kurz = (t) => (typeof t === 'string' ? t.trim().slice(0, 200) : '');
        if (!d || d.art !== 'bibliothek-material' || !/^[0-9a-f-]{36}$/i.test(d.id) || !kurz(d.titel) || !Array.isArray(d.links)) throw new Error('Das ist kein Eintrag aus der Bibliothek.');
        const m = { id: d.id, titel: kurz(d.titel), links: d.links.filter((x) => x && istNetz(x.link)).slice(0, 200).map((x) => ({ ...(/^[0-9a-f-]{36}$/i.test(x.id) ? { id: x.id } : {}), titel: kurz(x.titel) || x.link, link: x.link })) };
        if (d.ganz === true) m.ganz = true;
        if (kurz(d.interpret)) m.interpret = kurz(d.interpret);
        return m;
    }
    function ablegen(mappe, neu) {
        const t = Mappe.teil(mappe, 'unterricht', () => ({ version: 1, lektionen: [] }));
        const m = { ...neu, geaendert: new Date().toISOString() };
        t.material = [...liste(mappe).filter((x) => x.id !== neu.id), m];
    }
    // Ein Stück ohne Lektion in der Mappe behalten: Es steht unter «Stücke und Inhalte»
    function merken(mappe, id, seit) {
        mappe.tools.unterricht.repertoire = [...repertoire(mappe).filter((r) => r.id !== id), { id, seit }];
    }
    // Was keine Lektion, kein Auftrag und das Repertoire nicht mehr braucht, aus der Mappe nehmen
    function aufraeumen(mappe) {
        const t = mappe.tools.unterricht;
        if (!t || !Array.isArray(t.material)) return;
        const da = new Set([...repertoire(mappe).map((r) => r.id), ...(t.lektionen || []).flatMap((l) => [...(l.material || []), ...(l.auftrag || []).map((a) => a.material)])]);
        t.material = t.material.filter((m) => m && da.has(m.id));
    }

    // Links zum Antippen. Viele stehen zugeklappt, damit die Liste nicht alles verdrängt.
    function linkListe(l) {
        const ul = document.createElement('ul');
        ul.className = 'mat-links';
        l.forEach((x) => {
            const li = document.createElement('li'), a = document.createElement('a');
            a.textContent = x.titel;
            a.href = x.link;
            a.target = '_blank';
            a.rel = 'noopener';
            li.append(a);
            ul.append(li);
        });
        if (l.length <= 4) return ul;
        const d = document.createElement('details'), s = document.createElement('summary');
        d.className = 'mat-mehr';
        s.textContent = `${l.length} Links`;
        d.append(s, ul);
        return d;
    }
    const anzahl = (n) => (n === 1 ? '1 Link' : n ? `${n} Links` : 'ohne Link');

    // ---------- Alle Stücke und Inhalte einer Mappe (Reiter «Üben») ----------
    const einfach = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    // Passt der Eintrag zu den Suchwörtern? Gesucht wird in Titel und Interpret.
    const passt = (m, suche) => einfach(suche).split(/\s+/).every((w) => einfach(`${m.titel} ${m.interpret || ''}`).includes(w));
    // → [ { m, zuletzt } ], das Neuste zuerst. zuletzt = letzte Lektion damit, sonst das Datum aus dem Repertoire
    function alle(mappe) {
        const t = mappe.tools.unterricht || {}, am = new Map();
        const merken = (id, d) => { if (typeof d === 'string' && d > (am.get(id) || '')) am.set(id, d.slice(0, 10)); };
        repertoire(mappe).forEach((r) => merken(r.id, r.seit));
        (Array.isArray(t.lektionen) ? t.lektionen : []).forEach((l) => l && [...(l.material || []), ...(l.auftrag || []).map((a) => a.material)].forEach((id) => id && merken(id, l.datum)));
        return liste(mappe).map((m) => ({ m, zuletzt: am.get(m.id) || '' })).sort((a, b) => b.zuletzt.localeCompare(a.zuletzt) || a.m.titel.localeCompare(b.m.titel, 'de'));
    }
    // Zeichnet die Liste mit Suche. Ohne Einträge bleibt der Block weg.
    function zeigen(mappe, block) {
        const l = alle(mappe), inLektion = new Set(((mappe.tools.unterricht || {}).lektionen || []).flatMap((x) => [...(x.material || []), ...(x.auftrag || []).map((a) => a.material)])), titel = block.querySelector('h3'), box = block.querySelector('.mat-alle');
        block.hidden = !l.length;
        titel.textContent = `Stücke und Inhalte (${l.length})`;
        box.textContent = '';
        const suche = document.createElement('input'), ol = document.createElement('ol'), info = document.createElement('p');
        suche.type = 'search';
        suche.placeholder = 'Titel oder Interpret';
        suche.setAttribute('aria-label', 'Stücke und Inhalte suchen');
        ol.className = 'ziele';
        info.className = 'mappe-hinweis';
        info.setAttribute('role', 'status');
        const listen = () => {
            const treffer = l.filter((x) => passt(x.m, suche.value));
            ol.textContent = '';
            treffer.slice(0, 60).forEach(({ m, zuletzt }) => {
                const li = document.createElement('li'), links = document.createElement('div'), name = document.createElement('span'), wann = document.createElement('span');
                li.className = 'gz-zeile';
                name.className = 'ziel-name';
                name.textContent = m.titel + (m.interpret ? ` (${m.interpret})` : '');
                wann.className = 'ziel-werte';
                wann.textContent = zuletzt ? new Date(zuletzt + 'T12:00:00').toLocaleDateString('de-CH', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
                links.append(name, wann, linkListe(linksVon(m)));
                li.append(links);
                if (!inLektion.has(m.id)) {
                    const weg = document.createElement('button');
                    weg.type = 'button';
                    weg.className = 'lk-chip';
                    weg.textContent = '✕';
                    weg.setAttribute('aria-label', Zentrale.wort`${m.titel} aus der Mappe nehmen`);
                    weg.addEventListener('click', async () => {
                        if (!await rueckfrage(Zentrale.wort`«${m.titel}» aus dieser Mappe nehmen?`, 'Herausnehmen')) return;
                        mappe.tools.unterricht.repertoire = repertoire(mappe).filter((r) => r.id !== m.id);
                        aufraeumen(mappe);
                        zeigen(mappe, block);
                    });
                    li.append(weg);
                }
                ol.append(li);
            });
            info.textContent = !treffer.length ? 'Nichts gefunden.' : treffer.length > 60 ? `Die neusten 60 von ${treffer.length}. Mit der Suche findest du die anderen.` : '';
        };
        suche.addEventListener('input', listen);
        if (l.length > 8) box.append(suche);
        box.append(ol, info);
        listen();
    }

    return { HERKUNFT, zeigen, passt, liste, finden, links, lesen, ablegen, merken, repertoire, aufraeumen, linkListe, anzahl };
})();
