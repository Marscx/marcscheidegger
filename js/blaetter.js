'use strict';

// =============================================================================
// Arbeitsblätter in der Übemappe (Seite mappe.html)
// =============================================================================
// Blätter aus dem Arbeitsblatt-Baukasten (caged.marcscheidegger.ch) liegen im Teil "unterricht":
//   blaetter: [ { id, geaendert, titel, ziel?, inhalt, zentral? } ]
// zentral: Das Blatt liegt auf Marcs SuS-Seite, hier steht nur der Titel.
// inhalt = die Blattdatei des Baukastens als Text (JSON), mit Handschrift und Ausschnitten.
// Als Text, weil die vielen Zahlen der Handschrift die Mappe sonst unnötig aufblähen.
// Eine Lektion merkt sich nur die Kennungen ihrer Blätter. So gibt es jedes Blatt nur einmal,
// auch wenn man über mehrere Lektionen daran weiterarbeitet.
//
// Übergabe: Das Blatt geht in einen neuen Tab und kommt mit «In die Mappe» zurück. Beide Tabs
// schicken sich Nachrichten direkt im Browser, nichts geht über einen Server.
// Entstand das Blatt ohne Mappe, wartet es hier, bis man die Mappe wählt (abholen).
// Einträge aus der Bibliothek (material.js) kommen auf demselben Weg.
// Die Gegenseite und die Liste der Nachrichten stehen in blattdatei.js im Projekt CAGEDSystem.

const Blaetter = (() => {
    const CAGED = location.hostname === 'localhost' ? 'http://localhost:8792' : 'https://caged.marcscheidegger.ch';
    const GROSS = 1500000;   // ab hier warnen (Zeichen, rund 1.5 MB)

    const neueKennung = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

    // ---------- Daten ----------
    function liste(mappe) {
        const t = mappe.tools.unterricht;
        return t && Array.isArray(t.blaetter) ? t.blaetter.filter((b) => b && b.id && typeof b.inhalt === 'string') : [];
    }
    const finden = (mappe, id) => liste(mappe).find((b) => b.id === id) || null;
    const zumZiel = (mappe, zielId) => liste(mappe).filter((b) => b.ziel === zielId).pop() || null;
    // Neues Blatt ablegen oder ein vorhandenes ersetzen
    function ablegen(mappe, neu) {
        const t = Mappe.teil(mappe, 'unterricht', () => ({ version: 1, lektionen: [] }));
        if (!Array.isArray(t.blaetter)) t.blaetter = [];
        const da = t.blaetter.find((b) => b && b.id === neu.id), jetzt = new Date().toISOString();
        if (da) Object.assign(da, neu, { geaendert: jetzt }); else t.blaetter.push({ ...neu, geaendert: jetzt });
    }
    function loeschen(mappe, id) {
        const t = mappe.tools.unterricht;
        t.blaetter = t.blaetter.filter((b) => !b || b.id !== id);
        (t.lektionen || []).forEach((l) => { if (l && Array.isArray(l.blaetter)) l.blaetter = l.blaetter.filter((x) => x !== id); });
    }
    // Prüft eine Blattdatei; gibt { titel, inhalt } oder wirft einen Fehler mit verständlichem Text
    function lesen(datei) {
        if (!datei || datei.art !== 'baukasten-blatt' || typeof datei.blatt !== 'string') throw new Error('Das ist keine Blattdatei aus dem Baukasten.');
        const titel = (new URLSearchParams(datei.blatt).get('titel') || '').trim().slice(0, 120) || 'Arbeitsblatt';
        return { titel, inhalt: JSON.stringify(datei) };
    }
    const groesse = (n) => (n < 1000000 ? `${Math.max(1, Math.round(n / 1000))} KB` : `${(n / 1000000).toFixed(1)} MB`);
    const alle = (mappe) => liste(mappe).reduce((s, b) => s + b.inhalt.length, 0);

    // ---------- Vorlage zu einem Lernziel ----------
    // Die Adresse des passenden Baukasten-Blatts, '' = es gibt keines
    function vorlage(z) {
        const a = LERNZIELE.link(z), m = /^blatt\.html#(bau=1.*)$/.exec(a || '');
        return m ? m[1] : '';
    }

    // ---------- Übergabe ----------
    // Offene Tabs: Kennung des Blatts → { fenster, mappe, ziel, nachricht }
    const offen = new Map();
    let seite = null;   // { mappe(): angezeigte Mappe, bereit(m): in der Übersicht noch offen?, angenommen(id): Text für die Rückmeldung }

    function tab(mappe, id, ziel, art, datei) {
        const fenster = window.open(CAGED + '/uebergabe.html', '_blank');
        if (!fenster) { alert('Der Browser hat den neuen Tab blockiert. Erlaube Pop-ups für diese Seite und versuche es noch einmal.'); return; }
        offen.set(id, { fenster, mappe, ziel, nachricht: { art: 'mappe-blatt', kennung: id, seite: art, datei } });
    }
    // Ein Blatt aus der Mappe öffnen, um weiterzuschreiben oder es zu ändern
    const oeffnen = (mappe, b) => tab(mappe, b.id, b.ziel, 'blatt', JSON.parse(b.inhalt));
    // Ein neues Blatt beginnen: leer oder mit der Vorlage zu einem Lernziel
    const neu = (mappe, z) => tab(mappe, neueKennung(), z ? z.id : '', 'baukasten',
        { art: 'baukasten-blatt', fassung: 1, blatt: z ? vorlage(z) : 'bau=1', bilder: [] });

    function start(s) {
        seite = s;
        window.addEventListener('message', (e) => {
            const x = e.data;
            if (e.origin !== CAGED || !x || typeof x !== 'object') return;
            if (x.art === 'mappe-bereit') {
                const o = [...offen.values()].reverse().find((y) => y.fenster === e.source);
                if (o) e.source.postMessage(o.nachricht, CAGED);
                return;
            }
            if (x.art !== 'mappe-zurueck') return;
            const antwort = (ok, text) => e.source.postMessage({ art: 'mappe-antwort', kennung: x.kennung, ok, text }, CAGED);
            const o = offen.get(x.kennung);
            // Nur annehmen, wenn genau die Mappe noch offen ist, aus der das Blatt kam
            if (o && seite.mappe() !== o.mappe && seite.bereit(o.mappe)) { antwort(false, 'Auf der Seite Übemappe ist gerade eine andere Mappe zu sehen. Öffne dort in der Übersicht die Mappe, zu der dieses Blatt gehört, und tippe hier noch einmal.'); return; }
            if (!o || seite.mappe() !== o.mappe) { antwort(false, 'Diese Mappe ist nicht mehr offen. Sichere das Blatt im Baukasten als Datei, öffne die Mappe und wähle die Datei bei der Lektion.'); return; }
            try {
                ablegen(o.mappe, { id: x.kennung, ...(o.ziel ? { ziel: o.ziel } : {}), ...lesen(x.datei) });
                antwort(true, seite.angenommen(x.kennung));
            } catch (f) { console.error(f); antwort(false, 'Das hat nicht geklappt. Sichere das Blatt im Baukasten als Datei.'); }
        });
    }

    // ---------- Ein Blatt, das ohne Mappe entstanden ist ----------
    // «In die Mappe» im Baukasten öffnet dann mappe.html#blatt. Diese Seite holt das Blatt beim Baukasten ab
    // und hält es bereit, bis jemand die Mappe wählt. Sind in einem anderen Tab schon Mappen offen, geht es
    // dorthin. Sonst öffnete man dieselbe Mappe zweimal, und eine der beiden Fassungen ginge verloren.
    let wartend = null;   // { titel, inhalt } (Blatt), { titel, material } (Eintrag aus der Bibliothek) oder null
    const auspacken = (d) => { if (!d || d.art !== 'bibliothek-material') return lesen(d); const m = Material.lesen(d); return { titel: m.titel, material: m }; };
    // s = { offen(): sind hier Mappen offen?, da(): ein Blatt wartet, woanders(): es liegt im anderen Tab }
    function abholen(s) {
        const ICH = neueKennung(), kanal = 'BroadcastChannel' in window ? new BroadcastChannel('uebemappe-blatt') : null;
        let frage = null;   // { nr, datei }, solange unklar ist, ob ein anderer Tab das Blatt nimmt
        const annehmen = (datei) => { wartend = auspacken(datei); s.da(); };
        if (kanal) kanal.onmessage = (e) => {
            const x = e.data || {};
            if (x.art === 'frage' && s.offen()) kanal.postMessage({ art: 'hier', nr: x.nr, tab: ICH });
            if (x.art === 'hier' && frage && x.nr === frage.nr) {
                kanal.postMessage({ art: 'blatt', tab: x.tab, datei: frage.datei });
                frage = null;
                s.woanders();
            }
            if (x.art === 'blatt' && x.tab === ICH) try { annehmen(x.datei); } catch (f) { console.error(f); }
        };
        const VON = { '#blatt': CAGED, '#material': Material.HERKUNFT }[location.hash];
        if (!VON || !window.opener) return;
        history.replaceState(null, '', location.pathname);
        const absender = window.opener;
        let n = 0;
        const rufen = () => { if (n++ > 25) clearInterval(uhr); else absender.postMessage({ art: 'blatt-bereit' }, VON); };
        const uhr = setInterval(rufen, 400);
        let fertig = false;
        window.addEventListener('message', (e) => {
            const x = e.data;
            if (fertig || e.origin !== VON || e.source !== absender || !x || x.art !== 'blatt-neu') return;
            fertig = true;
            clearInterval(uhr);
            try { auspacken(x.datei); } catch (f) { console.error(f); return; }
            absender.postMessage({ art: 'blatt-da' }, VON);
            if (!kanal) { annehmen(x.datei); return; }
            frage = { nr: neueKennung(), datei: x.datei };
            kanal.postMessage({ art: 'frage', nr: frage.nr });
            setTimeout(() => { if (frage) { const d = frage.datei; frage = null; annehmen(d); } }, 700);
        });
        rufen();
    }
    // Das wartende Blatt ablegen → Kennung. id = dieses vorhandene Blatt ersetzen, sonst kommt es neu dazu.
    function wartendesAblegen(mappe, id) {
        const kennung = id || neueKennung(), z = LERNZIELE.LISTE.find((x) => x.name === wartend.titel && vorlage(x));
        // Heisst das Blatt wie ein Lernziel, gehört es dazu: Dann öffnet der rote Faden später dieses Blatt
        ablegen(mappe, { id: kennung, ...(z ? { ziel: z.id } : {}), ...wartend });
        wartend = null;
        return kennung;
    }
    // Einen wartenden Eintrag aus der Bibliothek ablegen → Kennung
    function materialAblegen(mappe) {
        const m = wartend.material;
        Material.ablegen(mappe, m);
        wartend = null;
        return m.id;
    }
    const gleichnamig = (mappe) => liste(mappe).filter((b) => b.titel === wartend.titel).pop() || null;

    // Eine Blattdatei vom Gerät ablegen → Promise mit der Kennung
    const ausDatei = (mappe, datei) => datei.text().then((t) => {
        let x;
        try { x = JSON.parse(t); } catch (e) { x = null; }
        const id = neueKennung();
        ablegen(mappe, { id, ...lesen(x) });
        return id;
    });

    // Knopf zu einem Lernziel: das vorhandene Blatt öffnen oder ein neues aus der Vorlage; null = kein Blatt
    function zielKnopf(mappe, z) {
        if (Zentrale.an) return null;   // auf Marcs SuS-Seite: «Blatt dazu» beim Lernziel
        const da = zumZiel(mappe, z.id);
        if (!da && !vorlage(z)) return null;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn ghost klein';
        b.textContent = da ? 'Blatt öffnen' : '＋ Arbeitsblatt';
        b.setAttribute('aria-label', `${da ? 'Blatt öffnen' : 'Neues Arbeitsblatt'}: ${z.name}`);
        b.addEventListener('click', () => { if (da) oeffnen(mappe, da); else neu(mappe, z); });
        return b;
    }

    return { GROSS, liste, finden, loeschen, groesse, alle, oeffnen, neu, start, ausDatei, zielKnopf,
        abholen, wartendesAblegen, materialAblegen, gleichnamig, wartet: () => wartend, verwerfen: () => { wartend = null; } };
})();
