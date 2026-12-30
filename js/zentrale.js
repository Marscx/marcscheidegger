'use strict';

// =============================================================================
// Übemappe, eingebettet in Marcs SuS-Seite (bibliothek.marcscheidegger.ch)
// =============================================================================
// Marc bewahrt die Mappen seiner SuS verschlüsselt in seiner SuS-Seite auf. Öffnet er dort eine, bettet
// jene Seite mappe.html#zentrale ein und reicht die Mappe von Fenster zu Fenster herüber, nur im Browser.
// Nach jeder Änderung geht der neue Stand gleich zurück; verschlüsselt und gespeichert wird drüben.
// Für alle anderen ändert sich nichts: Ohne Einbettung bleibt die Mappe eine Datei.
// Nachrichten: siehe sus-mappe.js im Projekt Bibliothek.

const Zentrale = (() => {
    const ERLAUBT = location.hostname === 'localhost' ? /^http:\/\/localhost:\d+$/ : /^https:\/\/bibliothek\.marcscheidegger\.ch$/;
    const an = location.hash === '#zentrale' && window.parent !== window;
    if (an) document.documentElement.classList.add('in-zentrale');
    // Auf Marcs SuS-Seite führt nichts zu den öffentlichen Werkzeugen hinaus
    const LANDKARTE = an ? 'https://bibliothek.marcscheidegger.ch/baukasten/landkarte.html' : 'https://caged.marcscheidegger.ch/landkarte.html';

    // Auf Marcs SuS-Seite heisst die Mappe «Journal». Feste Texte der Seite gehen darum durch wort(). Als Vorlage geschrieben
    // (wort`… ${titel} …`) bleiben eingesetzte Titel und Namen, wie sie sind.
    const ERSATZ = [['Übemappe', 'Journal'], ['«In die Mappe»', '\u0001'], ['dieselbe Mappe', 'dasselbe Journal'], ['In die Mappe', 'Ins Journal'], ['in die Mappe', 'ins Journal'],
        ['In der Mappe', 'Im Journal'], ['in der Mappe', 'im Journal'], ['aus der Mappe', 'aus dem Journal'], ['der Mappe', 'des Journals'], ['dieser Mappe', 'diesem Journal'], ['Die Mappe', 'Das Journal'],
        ['die Mappe', 'das Journal'], ['grosse Mappen', 'grosse Journale'], ['Mappe', 'Journal'], ['\u0001', '«In die Mappe»']];   // der Knopf im Baukasten heisst wirklich so
    const um = (t) => (an ? ERSATZ.reduce((x, [von, zu]) => x.split(von).join(zu), t) : t);
    const wort = (t, ...werte) => (Array.isArray(t) ? t.reduce((aus, x, i) => aus + (i ? werte[i - 1] : '') + um(x), '') : um(t));
    if (an) {   // Texte, die schon im HTML stehen. Hier ist noch kein Journal geöffnet.
        const seite = document.querySelector('#mappeInhalt'), gang = document.createTreeWalker(seite, NodeFilter.SHOW_TEXT);
        while (gang.nextNode()) gang.currentNode.data = um(gang.currentNode.data);
        seite.querySelectorAll('[aria-label]').forEach((x) => x.setAttribute('aria-label', um(x.getAttribute('aria-label'))));
        seite.querySelectorAll('a[href$="/landkarte.html"]').forEach((a) => { a.href = LANDKARTE; });
        document.title = um(document.title);
    }

    // s = { dazu(material, wohin): Eintrag aus der Bibliothek ablegen → Text, oeffnen(mappe), inhalt(): Text zum Vergleichen oder null, mappe(), gesichert(inhalt), fertigmachen(): letzte Eingaben übernehmen }
    function start(s) {
        if (!an) return;
        let ziel = '';                 // Adresse der SuS-Seite, sobald sie sich gemeldet hat
        let nr = 0, gesendet = null, gesehen = null, seit = 0, aktiv = 0;
        const texte = new Map();       // Nummer der Sendung → Inhalt, bis er gespeichert ist
        const senden = (x) => window.parent.postMessage(x, ziel);
        const stand = (art) => {
            const t = s.inhalt();
            if (t === null || t === gesendet) return false;
            const m = s.mappe();
            m.geaendert = new Date().toISOString();
            gesendet = t;
            texte.set(++nr, t);
            senden({ art, nr, mappe: JSON.parse(JSON.stringify(m)) });
            return true;
        };
        window.addEventListener('message', (e) => {
            const x = e.data;
            if (e.source !== window.parent || !ERLAUBT.test(e.origin) || !x || typeof x !== 'object') return;
            if (x.art === 'zentrale-mappe' && !ziel) {
                ziel = e.origin;
                clearInterval(ruf);
                s.oeffnen(x.mappe);
                gesendet = gesehen = s.inhalt();
                // Gesendet wird, sobald sich eine Sekunde lang nichts mehr ändert
                setInterval(() => {
                    const t = s.inhalt();
                    if (t !== gesehen) { gesehen = t; seit = Date.now(); } else if (Date.now() - seit >= 900) stand('zentrale-stand');
                }, 500);
            }
            if (x.art === 'zentrale-gesichert' && texte.has(x.nr)) {
                s.gesichert(texte.get(x.nr));
                [...texte.keys()].filter((n) => n <= x.nr).forEach((n) => texte.delete(n));
            }
            if (x.art === 'zentrale-dazu' && ziel) {   // «Stück suchen» in der SuS-Seite
                const a = { art: 'zentrale-dazu-da', nr: x.nr };
                try { a.text = s.dazu(x.material, x.wohin); } catch (f) { a.fehler = f.message; }
                senden(a);
            }
            if (x.art === 'zentrale-abgeben' && ziel) {
                s.fertigmachen();
                setTimeout(() => { if (!stand('zentrale-abgegeben')) senden({ art: 'zentrale-abgegeben' }); });
            }
        });
        // Solange hier gearbeitet wird, schliesst die SuS-Seite nicht von selbst zu
        ['pointerdown', 'keydown'].forEach((a) => window.addEventListener(a, () => {
            if (!ziel || Date.now() - aktiv < 5000) return;
            aktiv = Date.now();
            senden({ art: 'zentrale-aktiv' });
        }, true));
        // Dieser Ruf enthält nichts Privates; er darf an jede Adresse gehen
        const rufen = () => window.parent.postMessage({ art: 'zentrale-bereit' }, '*');
        const ruf = setInterval(rufen, 400);
        rufen();
    }
    return { an, start, wort, LANDKARTE };
})();

// Rückfrage als eigenes Fenster → Promise (true = ja). confirm() ist in eingebetteten Seiten gesperrt.
function rueckfrage(text, ja = 'Löschen') {
    return new Promise((fertig) => {
        const d = document.createElement('dialog'), p = document.createElement('p'), k = document.createElement('div');
        let antwort = false;
        d.className = 'rueckfrage';
        p.textContent = text;
        k.className = 'btns';
        [['Abbrechen', 'btn ghost klein', false], [ja, 'btn klein', true]].forEach(([name, cls, wert]) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = cls;
            b.textContent = name;
            b.addEventListener('click', () => { antwort = wert; d.close(); });
            k.append(b);
        });
        d.append(p, k);
        d.addEventListener('close', () => { d.remove(); fertig(antwort); });
        document.body.append(d);
        d.showModal();
    });
}
