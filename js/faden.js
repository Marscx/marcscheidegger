'use strict';

// =============================================================================
// Roter Faden: Übersicht über die Lektionen (Seite mappe.html)
// =============================================================================
// Rechnet nur zusammen, was schon in der Mappe steht (Lektionen, Lernziele, Schülergespräch),
// und speichert selber nichts. Einzig den Stand eines Ziels (neu, dran, sitzt) kann man hier
// ändern; er steht wie überall im Teil "lernziele".
//
// Reiter «Auf einen Blick»: blick() mit Auftrag, Zielen, Abmachungen und Liegengebliebenem.
// Reiter «Roter Faden»: zeigen() mit
//   Zahlen            letzte Lektion, Schuljahr, geübt, Aufträge
//   Bereiche          Tabelle: neun Bereiche × letzte Lektionen, ein Punkt = kam vor
//   Liegen geblieben  Ziele und Aufträge, die nicht weitergehen
//   Wie weiter        Vorschläge; entscheiden tut die Lehrperson

const Faden = (() => {
    const SPALTEN = 10;       // so viele Lektionen zeigt die Tabelle
    const LIEGT_NACH = 3;     // so viele Lektionen ohne ein Ziel, bis es als liegen geblieben gilt
    const LANDKARTE = 'https://caged.marcscheidegger.ch/landkarte.html';

    // ---------- Kleine Helfer ----------
    const el = (tag, cls, text) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    };
    const datum = (d) => new Date(d + 'T12:00:00');   // Mittag, damit der Tag nie verrutscht
    const lang = (d) => datum(d).toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    const isoTag = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    const tageSeit = (l) => Math.round((datum(isoTag(new Date())) - datum(l.datum)) / 864e5);

    // ---------- Rechnen ----------
    // Die neuste Fassung des Gesprächs mit Lernzielen (oder null)
    function gespraech(mappe) {
        const t = mappe.tools.gespraech, alle = Array.isArray(t && t.gespraeche) ? t.gespraeche : [];
        return alle.filter((g) => g && g.art === 'lernziele').pop() || null;
    }

    // Was liegen geblieben ist: [ { ziel | thema, grund } ]
    function liegt(mappe, lektionen, st) {
        const aus = [];
        // Ziele, die «dran» sind, aber in den letzten Lektionen nicht mehr vorkamen.
        // Gezählt werden Lektionen, nicht Tage: Ferien sind kein Stillstand.
        for (const z of LERNZIELE.mitStand(st, 'dran')) {
            const mit = lektionen.filter((l) => l.ziele.includes(z.id)).pop();
            const seit = isoTag(new Date(st[z.id].seit));
            const zuletzt = mit && mit.datum > seit ? mit.datum : seit;
            const ohne = lektionen.filter((l) => l.datum > zuletzt).length;
            if (ohne >= LIEGT_NACH) aus.push({ ziel: z, ohne, grund: `seit ${ohne} Lektionen nicht mehr vorgekommen, zuletzt ${mit ? 'am ' + lang(mit.datum) : 'nie in einer Lektion'}` });
        }
        aus.sort((a, b) => b.ohne - a.ohne);
        // Aufträge, die mindestens zweimal nicht oder nur teilweise gemacht wurden und seither nie ganz
        const offen = new Map();
        for (const l of lektionen.slice(-SPALTEN)) {
            for (const a of l.auftrag) {
                const k = (a.thema || '').trim();
                if (!k) continue;
                if (a.erledigt === 'ja') offen.delete(k);
                else if (a.erledigt) { const x = offen.get(k) || { n: 0, ziel: a.ziel }; x.n++; offen.set(k, x); }
            }
        }
        for (const [thema, x] of offen) {
            if (x.n < 2 || (x.ziel && st[x.ziel] && st[x.ziel].stand === 'sitzt')) continue;
            const grund = `Auftrag ${x.n}-mal nicht oder nur teilweise gemacht`, z = x.ziel && LERNZIELE.ziel(x.ziel);
            const da = z && aus.find((y) => y.ziel === z);
            if (da) da.grund += '; ' + grund; else aus.push(z ? { ziel: z, grund } : { thema, grund });
        }
        return aus;
    }

    // Vorschläge für neue Ziele: [ { ziel, grund } ], jedes nur einmal, höchstens sechs
    function vorschlaege(mappe, lektionen, st) {
        const aus = new Map(), g = gespraech(mappe), letzte = lektionen.slice(-SPALTEN);
        const neu = (z) => z && !st[z.id];
        const dazu = (z, grund) => { if (neu(z) && !aus.has(z.id)) aus.set(z.id, { ziel: z, grund }); };
        if (g) {
            (g.handlungen || []).forEach((h) => dazu(h.kennung && LERNZIELE.ziel(h.kennung), `abgemacht am ${lang(g.datum)}`));
            (g.interessen || []).forEach((id) => dazu(LERNZIELE.ziel(id), 'interessiert mich, aus dem Gespräch'));
        }
        // Stufe, auf der jemand in einem Bereich steht. Ohne Einträge dort: die häufigste Stufe der übrigen Ziele.
        const markiert = LERNZIELE.LISTE.filter((z) => st[z.id]);
        const haeufig = [1, 2, 3, 4, 5].map((s) => [s, markiert.filter((z) => z.stufe === s).length]).sort((a, b) => b[1] - a[1])[0][0];
        const naechstes = (nr) => {
            const stufe = Math.max(0, ...markiert.filter((z) => z.bereich === nr).map((z) => z.stufe)) || haeufig;
            return LERNZIELE.finden({ bereich: nr }).find((z) => z.stufe >= stufe && neu(z) && !aus.has(z.id));
        };
        const bereiche = new Map();   // Bereich → Grund; der erste Grund zählt
        const bereich = (nr, grund) => { if (!bereiche.has(nr)) bereiche.set(nr, grund); };
        if (g) Gespraech.schwerpunkte(g).slice(0, 2).forEach((x) => bereich(x.b.nr, `${x.b.name}: im Gespräch wichtig, geht noch nicht so gut`));
        if (letzte.length >= 4) {
            const da = new Set(letzte.flatMap((l) => Lektion.zieleVon(l).map((z) => z.bereich)));
            LERNZIELE.BEREICHE.filter((b) => !da.has(b.nr)).slice(0, 2).forEach((b) => bereich(b.nr, `${b.name}: in den letzten ${letzte.length} Lektionen nicht vorgekommen`));
        }
        const fertig = LERNZIELE.mitStand(st, 'sitzt')[0];
        if (fertig) bereich(fertig.bereich, `weiter nach «${fertig.name}», das zuletzt neu sitzt`);
        bereiche.forEach((grund, nr) => dazu(naechstes(nr), grund));
        return [...aus.values()].slice(0, 6);
    }

    // ---------- Anzeige ----------
    // Hier angetippte Ziele bleiben stehen, bis eine andere Mappe geöffnet wird. Sonst wären sie nach
    // dem Antippen weg und ein Versehen liesse sich nicht rückgängig machen.
    let gezeigteMappe = null, angetippt = new Map(), verlaufOffen = false;

    // melden.ziele(): der Lernstand wurde geändert. melden.lektion(l): diese Lektion im Formular öffnen.
    function zeigen(mappe, box, melden) {
        if (gezeigteMappe !== mappe) { gezeigteMappe = mappe; angetippt = new Map(); verlaufOffen = false; }
        const fokus = box.contains(document.activeElement) && document.activeElement.dataset.k;
        const alle = Lektion.liste(mappe), gehalten = alle.filter((l) => !l.ausgefallen);
        const st = LERNZIELE.staende(mappe.tools.lernziele), letzte = gehalten.slice(-SPALTEN);
        box.textContent = '';
        if (!gehalten.length) box.append(el('p', 'mappe-hinweis', 'Der rote Faden entsteht aus den Lektionen. Halte im Reiter «Lektion» die erste fest.'));
        else {
            zahlen(mappe, box, alle, gehalten);
            tabelle(mappe, box, letzte, melden);
        }

        const setzen = (wo, e, stand) => {
            angetippt.set(e.ziel.id, { wo, ...e });
            LERNZIELE.setzen(Mappe.teil(mappe, 'lernziele', LERNZIELE.leererTeil), e.ziel.id, stand);
            zeigen(mappe, box, melden);
            melden.ziele();
        };
        const abschnitt = (wo, titel, eintraege, leer) => {
            const l = eintraege.filter((e) => !e.ziel || !angetippt.has(e.ziel.id));
            l.unshift(...[...angetippt.values()].filter((e) => e.wo === wo));
            if (!l.length && !leer) return;
            box.append(el('h4', '', titel));
            if (!l.length) { box.append(el('p', 'mappe-hinweis', leer)); return; }
            const ol = el('ol', 'ziele');
            l.forEach((e) => ol.append(zeile(mappe, e, st, (stand) => setzen(wo, e, stand))));
            box.append(ol);
        };
        abschnitt('liegt', 'Liegen geblieben', liegt(mappe, gehalten, st), gehalten.length > LIEGT_NACH ? 'Nichts, alles ist in Bewegung.' : '');
        abschnitt('weiter', 'Wie weiter?', vorschlaege(mappe, gehalten, st), '');
        if ([...box.querySelectorAll('h4')].some((h) => h.textContent === 'Wie weiter?')) box.append(el('p', 'mappe-hinweis fd-fuss', 'Vorschläge aus Gespräch und Lernlandkarte. Was du auf «dran» setzt, steht in der Lektion zur Auswahl.'));

        if (fokus) {
            const b = [...box.querySelectorAll('[data-k]')].find((x) => x.dataset.k === fokus);
            if (b) b.focus({ preventScroll: true });
        }
    }

    // Eine Zeile: Ziel mit Grund und Stand-Knöpfen, oder ein freier Auftrag ohne Knöpfe
    function zeile(mappe, e, st, setzen) {
        const li = el('li', 'gz-zeile'), links = el('div');
        if (!e.ziel) { links.append(el('span', 'ziel-name', e.thema), el('span', 'ziel-werte', e.grund)); li.append(links); return li; }
        const z = e.ziel, a = el('a', 'ziel-name', z.name), d = el('div', 'gz-wahl');
        a.href = `${LANDKARTE}?ziel=${z.id}`;
        a.target = '_blank';
        a.rel = 'noopener';
        links.append(a, el('span', 'ziel-werte', `Stufe ${z.stufe} · ${e.grund}`));
        d.setAttribute('role', 'group');
        d.setAttribute('aria-label', 'Stand: ' + z.name);
        const stand = st[z.id] ? st[z.id].stand : 'neu';
        LERNZIELE.STAENDE.forEach(([id, t]) => {
            const b = el('button', id, t);
            b.type = 'button';
            b.dataset.k = `faden-${z.id}-${id}`;
            b.setAttribute('aria-pressed', String(stand === id));
            b.addEventListener('click', () => { if (stand !== id) setzen(id); });
            d.append(b);
        });
        const rechts = el('div', 'gz-knoepfe'), blatt = Blaetter.zielKnopf(mappe, z);
        if (blatt) rechts.append(blatt);
        rechts.append(d);
        li.append(links, rechts);
        return li;
    }

    // Vier Zahlen zum laufenden Schuljahr
    function zahlen(mappe, box, alle, gehalten) {
        const sj = Gespraech.schuljahrVon(new Date()), imJahr = (l) => Gespraech.schuljahrVon(datum(l.datum)) === sj;
        const jahr = gehalten.filter(imJahr), ausgefallen = alle.filter((l) => l.ausgefallen && imJahr(l)).length;
        const gefragt = jahr.filter((l) => ['ja', 'etwas', 'nein'].includes(l.geuebt));
        const punkte = jahr.flatMap((l) => l.auftrag).filter((a) => a.erledigt);
        const neuste = gehalten[gehalten.length - 1];
        const tage = tageSeit(neuste);
        const d = el('div', 'mappe-zahlen');
        [
            [tage <= 0 ? 'heute' : tage === 1 ? 'gestern' : `vor ${tage} Tagen`, 'letzte Lektion'],
            [jahr.length, `Lektionen ${sj}` + (ausgefallen ? `, dazu ${ausgefallen} ausgefallen` : '')],
            [gefragt.length ? `${gefragt.filter((l) => l.geuebt !== 'nein').length} von ${gefragt.length}` : '–', 'Mal geübt oder etwas geübt'],
            [punkte.length ? `${punkte.filter((a) => a.erledigt === 'ja').length} von ${punkte.length}` : '–', 'Auftragspunkten ganz gemacht'],
        ].forEach(([wert, text]) => {
            const k = el('div', 'mappe-zahl');
            k.append(el('b', '', String(wert)), el('span', '', text));
            d.append(k);
        });
        box.append(d);
    }

    // ---------- Auf einen Blick ----------
    // tun.lektion(): Lektion von heute · tun.zu(reiter): anderen Reiter zeigen · tun.wuerfel(ids): Lernwürfel füllen
    function blick(mappe, box, tun) {
        const gehalten = Lektion.liste(mappe).filter((l) => !l.ausgefallen), st = LERNZIELE.staende(mappe.tools.lernziele);
        const neuste = gehalten[gehalten.length - 1], heute = isoTag(new Date());
        box.textContent = '';
        const knopf = (text, cls, klick) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', klick); return b; };

        // Oben: wann war die letzte Lektion, und der Einstieg in die heutige
        const oben = el('div', 'bl-oben'), tage = neuste ? tageSeit(neuste) : null;
        oben.append(el('p', '', !neuste ? 'Noch keine Lektion festgehalten.' : 'Letzte Lektion: ' + (tage <= 0 ? 'heute' : tage === 1 ? 'gestern' : `vor ${tage} Tagen`)),
            knopf(Lektion.liste(mappe).some((l) => l.datum === heute) ? 'Lektion von heute öffnen' : '＋ Lektion von heute beginnen', 'btn', tun.lektion));
        box.append(oben);

        // Links Auftrag und Abmachungen, rechts was dran ist und was liegen geblieben ist
        const raster = el('div', 'bl-raster'), spalten = [el('div'), el('div')];
        raster.append(...spalten);
        box.append(raster);
        // Eine Karte. zeilen: [ [Text, Zusatz, Link, weitere Links] ]
        const karte = (cls, titel, zusatz, zeilen, leer, ...knoepfe) => {
            const k = el('section', 'bl-karte ' + cls), ul = el('ul');
            k.append(el('h3', '', titel));
            if (zusatz) k.append(el('p', 'bl-zusatz', zusatz));
            zeilen.forEach(([text, rechts, link, links]) => {
                const li = el('li'), t = el(link ? 'a' : 'span', 'bl-text', text);
                if (link) { t.href = link; t.target = '_blank'; t.rel = 'noopener'; }
                li.append(t);
                if (rechts) li.append(el('small', '', rechts));
                if (links && links.length) li.append(Material.linkListe(links));
                ul.append(li);
            });
            k.append(zeilen.length ? ul : el('p', 'mappe-hinweis', leer));
            if (knoepfe.length) { const d = el('div', 'bl-knoepfe'); d.append(...knoepfe); k.append(d); }
            spalten[['auftrag', 'abgemacht'].includes(cls) ? 0 : 1].append(k);
        };
        const zielZeile = (z, rechts) => [z.name, rechts, `${LANDKARTE}?ziel=${z.id}`];

        const l = gehalten.slice().reverse().find((x) => x.auftrag.some((a) => (a.thema || '').trim()));
        const punkte = l ? l.auftrag.filter((a) => (a.thema || '').trim()) : [];
        karte('auftrag', 'Auftrag', l ? `vom ${lang(l.datum)}, zusammen ${punkte.reduce((s, a) => s + (a.minuten || 0), 0)} min` : '',
            punkte.map((a) => [a.thema.trim(), `${a.minuten} min`, '', Material.links(mappe, a.material)]), 'Noch kein Auftrag. Du gibst ihn in der Lektion.');

        const dran = LERNZIELE.mitStand(st, 'dran'), ZEILEN = 6;
        const wuerfeln = dran.length ? [knopf('🎲 Damit würfeln', 'btn ghost klein', () => tun.wuerfel(dran.map((z) => z.id)))] : [];
        karte('dran', 'Das ist dran', '', dran.slice(0, ZEILEN).map((z) => zielZeile(z, `Stufe ${z.stufe}`)).concat(dran.length > ZEILEN ? [[`und ${dran.length - ZEILEN} weitere`]] : []),
            'Noch kein Ziel. Was du in der Lektion wählst, steht danach hier.', ...wuerfeln);

        const g = gespraech(mappe);
        const offen = g ? (g.handlungen || []).filter((h) => !(h.kennung && st[h.kennung] && st[h.kennung].stand === 'sitzt')) : [];
        if (offen.length) karte('abgemacht', 'Abgemacht', `im Gespräch vom ${lang(g.datum)}`, offen.map((h) => [h.ziel || 'Ziel', h.bis ? `bis ${h.bis}` : '']), '');

        const liegen = liegt(mappe, gehalten, st);
        if (liegen.length) karte('liegt', 'Liegen geblieben', '', liegen.slice(0, 4).map((x) => (x.ziel ? zielZeile(x.ziel, '') : [x.thema, ''])), '', knopf('Mehr im roten Faden', 'btn ghost klein', () => tun.zu('faden')));
    }

    // Bereiche × Lektionen. Ein Punkt = der Bereich kam vor, eine Linie = auch in der Lektion davor.
    function tabelle(mappe, box, letzte, melden) {
        box.append(el('h4', '', letzte.length === 1 ? 'Bereiche in der letzten Lektion' : `Bereiche in den letzten ${letzte.length} Lektionen`));
        const t = el('table', 'fd-tabelle'), kopf = el('tr');
        kopf.append(el('td'));
        letzte.forEach((l) => {
            const th = el('th'), b = el('button'), d = datum(l.datum);
            b.append(el('span', '', d.getDate() + '.'), el('span', '', d.getMonth() + 1 + '.'));   // auf dem Handy untereinander
            th.scope = 'col';
            b.type = 'button';
            b.dataset.k = 'faden-lektion-' + l.id;
            b.title = `Lektion vom ${lang(l.datum)} öffnen`;
            b.setAttribute('aria-label', b.title);
            b.addEventListener('click', () => melden.lektion(l));
            th.append(b);
            kopf.append(th);
        });
        t.append(kopf);
        // Eine Tabellenzeile; inhalt(l) gibt [Text, Erklärung, Klasse]
        const reihe = (titel, cls, inhalt) => {
            const tr = el('tr', cls), th = el('th', '', titel);
            th.scope = 'row';
            tr.append(th);
            letzte.forEach((l, i) => {
                const [text, erklaerung, klasse] = inhalt(l, i), td = el('td', klasse || ''), s = el('span', '', text);
                if (erklaerung) { td.title = erklaerung; s.setAttribute('role', 'img'); s.setAttribute('aria-label', erklaerung); }
                td.append(s);
                tr.append(td);
            });
            t.append(tr);
        };
        for (const b of LERNZIELE.BEREICHE) {
            const kam = letzte.map((l) => Lektion.zieleVon(l).filter((z) => z.bereich === b.nr));
            reihe(Gespraech.KURZ[b.nr], kam.some((x) => x.length) ? '' : 'leer', (l, i) => (kam[i].length
                ? ['●', kam[i].map((z) => z.name).join(', '), 'an' + (i && kam[i - 1].length ? ' weiter' : '')] : ['', '']));
        }
        const GEUEBT = { ja: ['✓', 'geübt'], etwas: ['~', 'etwas geübt'], nein: ['✗', 'nicht geübt'], unbekannt: ['?', 'nicht bekannt'] };
        reihe('Geübt', 'unten', (l) => GEUEBT[l.geuebt] || ['', '']);
        reihe('Auftrag gemacht', '', (l) => {
            const v = Lektion.vorherige(mappe, l), p = v ? v.auftrag.filter((a) => a.erledigt) : [];
            const ja = p.filter((a) => a.erledigt === 'ja').length;
            return p.length ? [`${ja}/${p.length}`, `${ja} von ${p.length} Punkten ganz gemacht`] : ['', ''];
        });
        const rahmen = el('div', 'fd-rahmen');
        rahmen.append(t);
        box.append(rahmen, el('p', 'mappe-hinweis fd-fuss', 'Geübt: ✓ ja, ~ etwas, ✗ nein, ? weiss nicht. Auf ein Datum tippen öffnet die Lektion.'));
        const d = el('details', 'mappe-unter');
        d.open = verlaufOffen;
        d.addEventListener('toggle', () => { verlaufOffen = d.open; });
        d.append(el('summary', '', 'Dieselben Lektionen als Text'), ...letzte.slice().reverse().map((l) => el('pre', 'lk-text', Lektion.lektionText(mappe, l))));
        box.append(d);
    }

    // Das Wichtigste in Kürze, für die Übersicht über mehrere Mappen (uebersicht.js)
    function kurz(mappe) {
        const gehalten = Lektion.liste(mappe).filter((l) => !l.ausgefallen), st = LERNZIELE.staende(mappe.tools.lernziele);
        const neuste = gehalten[gehalten.length - 1], mitAuftrag = gehalten.slice().reverse().find((l) => l.auftrag.some((a) => (a.thema || '').trim()));
        return {
            tage: neuste ? tageSeit(neuste) : null,
            auftrag: mitAuftrag ? mitAuftrag.auftrag.filter((a) => (a.thema || '').trim()).map((a) => a.thema.trim()).join(', ') : '',
            geuebt: gehalten.map((l) => l.geuebt).filter((x) => ['ja', 'etwas', 'nein', 'unbekannt'].includes(x)).slice(-6),
            dran: LERNZIELE.mitStand(st, 'dran').map((z) => z.name),
            liegt: liegt(mappe, gehalten, st).map((x) => (x.ziel ? x.ziel.name : x.thema)),
        };
    }

    return { zeigen, blick, kurz };
})();
