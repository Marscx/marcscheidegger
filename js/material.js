'use strict';

// =============================================================================
// Inhalte aus der Bibliothek in der Übemappe (Seite mappe.html)
// =============================================================================
// Die Bibliothek (bibliothek.marcscheidegger.ch) ist Marcs Sammlung von Inhalten. Ihr Knopf «In die Übemappe» schickt
// einen Eintrag oder eine Sammlung hierher. In der Mappe steht er im Teil "unterricht":
//   material: [ { id, geaendert, titel, interpret?, links: [ { titel, link } ] } ]
// id = die bleibende Kennung des Eintrags in der Bibliothek. Kommt derselbe Eintrag nochmals, ersetzt er den alten.
// Lektionen und Aufträge merken sich nur die Kennung (l.material, a.material).
// Die Übergabe läuft gleich wie bei den Arbeitsblättern: Blaetter.abholen in blaetter.js.

const Material = (() => {
    const HERKUNFT = location.hostname === 'localhost' ? 'http://localhost:8801' : 'https://bibliothek.marcscheidegger.ch';
    const istNetz = (a) => typeof a === 'string' && /^https?:\/\//i.test(a);

    function liste(mappe) {
        const t = mappe.tools.unterricht;
        return t && Array.isArray(t.material) ? t.material.filter((m) => m && m.id && m.titel) : [];
    }
    const finden = (mappe, id) => liste(mappe).find((m) => m.id === id) || null;
    // Die Links eines Eintrags. Nur Internetadressen: Die Mappe kann von irgendwoher kommen.
    const links = (mappe, id) => {
        const m = finden(mappe, id);
        return m && Array.isArray(m.links) ? m.links.filter((x) => x && istNetz(x.link)).map((x) => ({ titel: String(x.titel || x.link), link: x.link })) : [];
    };

    // Prüft, was aus der Bibliothek kommt; wirft einen Fehler mit verständlichem Text
    function lesen(d) {
        const kurz = (t) => (typeof t === 'string' ? t.trim().slice(0, 200) : '');
        if (!d || d.art !== 'bibliothek-material' || !/^[0-9a-f-]{36}$/i.test(d.id) || !kurz(d.titel) || !Array.isArray(d.links)) throw new Error('Das ist kein Eintrag aus der Bibliothek.');
        const m = { id: d.id, titel: kurz(d.titel), links: d.links.filter((x) => x && istNetz(x.link)).slice(0, 200).map((x) => ({ titel: kurz(x.titel) || x.link, link: x.link })) };
        if (kurz(d.interpret)) m.interpret = kurz(d.interpret);
        return m;
    }
    function ablegen(mappe, neu) {
        const t = Mappe.teil(mappe, 'unterricht', () => ({ version: 1, lektionen: [] }));
        const m = { ...neu, geaendert: new Date().toISOString() };
        t.material = [...liste(mappe).filter((x) => x.id !== neu.id), m];
    }
    // Was keine Lektion und kein Auftrag mehr braucht, aus der Mappe nehmen
    function aufraeumen(mappe) {
        const t = mappe.tools.unterricht;
        if (!t || !Array.isArray(t.material)) return;
        const da = new Set((t.lektionen || []).flatMap((l) => [...(l.material || []), ...(l.auftrag || []).map((a) => a.material)]));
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

    return { HERKUNFT, liste, finden, links, lesen, ablegen, aufraeumen, linkListe, anzahl };
})();
