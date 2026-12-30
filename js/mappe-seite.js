'use strict';

// =============================================================================
// Übersicht einer Übemappe (Seite mappe.html)
// =============================================================================
// Liest eine Übemappe-Datei (Format: MAPPE.md in Übe-Timer und Würfel, Code: mappe.js)
// und zeigt Übe-Journal (Teil "uebetimer"), Lernstand der Akkorde (Teil "wuerfel")
// und die Lernziele der Lernlandkarte (Teil "lernziele", Liste und Rechnen: lernziele.js).
// Es können mehrere Mappen gleichzeitig offen sein; dann gibt es eine Übersicht (uebersicht.js).
// Eine Mappe hat fünf Reiter, sichtbar ist immer nur einer:
//   Auf einen Blick   was dran ist: Auftrag, Ziele, Abmachungen (Faden.blick in faden.js)
//   Lektion           die Lektion festhalten (Teil "unterricht", Code: lektion.js)
//   Üben              Übeplan und Journal
//   Roter Faden       Verlauf der letzten Lektionen und Vorschläge (faden.js)
//   Gespräch          Schülergespräch und Schuljahr (gespraech.js)
// Der Übeplan lässt sich bearbeiten und in die Mappe zurückschreiben.
// Alles passiert nur im Browser; die Mappe wird hier absichtlich NICHT gemerkt
// (gemeinsam genutzte Geräte, z. B. das Unterrichts-iPad).
// In Marcs SuS-Seite eingebettet (Zentrale.an) kommt die Mappe von dort und geht dorthin zurück: zentrale.js.

// Erst starten, wenn die Seite geladen ist. «Mappe» (mappe.js), «Lektion» (lektion.js) und «Gespraech» (gespraech.js)
// sind dann bereits da und werden hier benutzt.
document.addEventListener('DOMContentLoaded', () => {
    // $('#name') findet das Element mit id="name" (eigene Abkürzung, keine fremde Bibliothek).
    const $ = (sel) => document.querySelector(sel);
    // el() baut ein Element mit CSS-Klasse und reinem Text (wie in gespraech.js).
    const el = (tag, cls, text) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    };

    // Akkorde der 1. Lage in der Reihenfolge des Würfels (akkorde.js)
    const AKKORDE = ['C', 'A', 'G', 'E', 'F', 'D', 'Am', 'Em', 'Dm', 'C7', 'A7', 'G7', 'E7', 'D7', 'B7', 'Am7', 'Em7', 'Dm7', 'Bm7'];

    // Alle offenen Mappen, z. B. die eines Unterrichtstages: [ { mappe, datei, gesichert } ].
    // Sie liegen nur im Arbeitsspeicher. «gesichert» ist der Inhalt beim ersten Anzeigen bzw. letzten
    // Speichern. Weicht er ab, gibt es ungespeicherte Änderungen; beim Wechseln bleiben sie erhalten.
    let offen = [];
    // Die angezeigte Mappe (null = keine, dann ist die Übersicht zu sehen).
    let mappe = null;
    const eintrag = () => offen.find((e) => e.mappe === mappe);
    const inhalt = (m) => JSON.stringify([m.name, m.tools]);
    const geaendert = (e) => e.gesichert !== undefined && inhalt(e.mappe) !== e.gesichert;

    // Eingebettet wird von selbst gespeichert, dann braucht es den Hinweis nicht
    const nochSpeichern = Zentrale.an ? '' : ' Speichere die Mappe noch.';

    // ---------- Zeit und Datum ----------
    // Sekunden → lesbarer Text wie «1 h 05 min», «3 min 20 s» oder «45 s».
    function dauer(sec) {
        sec = Math.max(0, Math.round(sec || 0));
        const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
        if (h) return `${h} h ${String(m).padStart(2, '0')} min`;
        if (m) return s ? `${m} min ${s} s` : `${m} min`;
        return `${s} s`;
    }
    // Schweizer Schreibweise: Datum lang, Datum kurz (Tag.Monat) und Uhrzeit.
    const tag = (d) => new Date(d).toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    const tagKurz = (d) => new Date(d).toLocaleDateString('de-CH', { day: 'numeric', month: 'numeric' });
    const uhr = (d) => new Date(d).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
    // Montag 00:00 der Woche eines Datums
    function wochenAnfang(d) {
        const x = new Date(d);
        x.setHours(0, 0, 0, 0);
        x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
        return x;
    }

    // ---------- Übe-Timer ----------
    // Zeigt das Journal: vier Kennzahlen, Säulen der letzten 8 Wochen und alle Sessions.
    function timerZeigen(t) {
        const journal = Array.isArray(t && t.journal) ? t.journal.filter((e) => e && e.start) : [];
        $('#blockTimer').hidden = false;
        const geuebt = (e) => (e.uebungen || []).reduce((s, u) => s + (u.geuebt || 0), 0);
        const total = journal.reduce((s, e) => s + geuebt(e), 0);
        // Zeitpunkt vor 7 Tagen. 864e5 = 86 400 000 Millisekunden = ein Tag.
        const vor7 = Date.now() - 7 * 864e5;
        const woche = journal.filter((e) => new Date(e.start) >= vor7).reduce((s, e) => s + geuebt(e), 0);

        const zahlen = $('#timerZahlen');
        zahlen.textContent = '';
        [
            [journal.length, journal.length === 1 ? 'Übesession' : 'Übesessions'],
            [dauer(total), 'geübt insgesamt'],
            [dauer(woche), 'in den letzten 7 Tagen'],
            [journal.length ? dauer(total / journal.length) : '–', 'pro Session'],
        ].forEach(([wert, text]) => {
            const d = el('div', 'mappe-zahl');
            d.append(el('b', '', String(wert)), el('span', '', text));
            zahlen.append(d);
        });

        // Übezeit pro Woche, die letzten 8 Wochen
        const wochen = $('#timerWochen');
        wochen.textContent = '';
        const jetzt = wochenAnfang(new Date());
        const summen = [];
        for (let i = 7; i >= 0; i--) {
            const von = new Date(jetzt); von.setDate(von.getDate() - 7 * i);
            const bis = new Date(von); bis.setDate(bis.getDate() + 7);
            summen.push({ von, sec: journal.filter((e) => { const d = new Date(e.start); return d >= von && d < bis; }).reduce((s, e) => s + geuebt(e), 0) });
        }
        const max = Math.max(1, ...summen.map((w) => w.sec));
        for (const w of summen) {
            const spalte = el('div', 'mappe-woche');
            spalte.title = `Woche ab ${tag(w.von)}: ${dauer(w.sec)}`;
            const balken = el('i');
            balken.style.height = Math.round((w.sec / max) * 100) + '%';
            spalte.append(el('span', 'wert', w.sec ? Math.round(w.sec / 60) + "'" : ''), el('div', 'saeule'), el('span', 'datum', tagKurz(w.von)));
            spalte.querySelector('.saeule').append(balken);
            wochen.append(spalte);
        }

        // Sessions, neueste zuerst (in einem eigenen Aufklapp-Menü)
        $('#timerSessionsTitel').textContent = `Alle Übesessions anzeigen (${journal.length})`;
        const box = $('#timerSessions');
        box.textContent = '';
        if (!journal.length) {
            box.append(el('p', 'mappe-hinweis', Zentrale.wort('Noch keine Übesessions in dieser Mappe.')));
            return;
        }
        for (const e of journal.slice().reverse()) {
            const sec = el('article', 'mappe-session');
            const planned = (e.uebungen || []).reduce((s, u) => s + (u.geplant || 0), 0);
            sec.append(el('h4', '', `${tag(e.start)}, ${uhr(e.start)}${e.ende ? '–' + uhr(e.ende) : ''}`));
            sec.append(el('p', 'mappe-info', `geübt ${dauer(geuebt(e))} von ${dauer(planned)}`));
            const ol = el('ol', 'mappe-uebungen');
            for (const u of e.uebungen || []) {
                const li = el('li');
                const zeile = el('div', 'zeile');
                zeile.append(el('span', 'thema', u.thema || 'Ohne Thema'),
                    el('span', 'zeit', `${dauer(u.geuebt)} / ${dauer(u.geplant)}`),
                    el('span', 'status' + (u.status === 'erledigt' ? ' ok' : ''), u.status || ''));
                li.append(zeile);
                if (u.notiz) li.append(el('p', 'notiz', u.notiz));
                ol.append(li);
            }
            sec.append(ol);
            if (e.notizen) sec.append(el('p', 'notiz allgemein', e.notizen));
            box.append(sec);
        }
    }

    // ---------- Würfel ----------
    // Zeigt den Lernstand: Kennzahlen, ein Kästchen pro Akkord (✓, ✗ oder nicht geübt)
    // und die letzten 20 Antworten.
    function wuerfelZeigen(t) {
        const lern = (t && t.lernstand) || {};
        const verlauf = Array.isArray(t && t.verlauf) ? t.verlauf : [];
        $('#blockWuerfel').hidden = false;
        let gewusst = 0, geuebt = 0;
        AKKORDE.forEach((n) => { const e = lern[n]; if (e) { geuebt++; if (e.zuletzt === 'ja') gewusst++; } });

        const zahlen = $('#wuerfelZahlen');
        zahlen.textContent = '';
        [
            [`${gewusst} / ${AKKORDE.length}`, 'zuletzt gewusst'],
            [geuebt, 'Akkorde geübt'],
            [verlauf.length, 'Antworten im Verlauf'],
            [verlauf.length ? new Date(verlauf[verlauf.length - 1].zeit).toLocaleDateString('de-CH') : '–', 'zuletzt geübt'],
        ].forEach(([wert, text]) => {
            const d = el('div', 'mappe-zahl');
            d.append(el('b', '', String(wert)), el('span', '', text));
            zahlen.append(d);
        });

        const raster = $('#wuerfelAkkorde');
        raster.textContent = '';
        for (const n of AKKORDE) {
            const e = lern[n];
            const k = el('div', 'mappe-akkord' + (e ? (e.zuletzt === 'ja' ? ' ja' : ' nein') : ''));
            k.append(el('b', '', n), el('span', 'marke', e ? (e.zuletzt === 'ja' ? '✓' : '✗') : '·'),
                el('span', 'zaehler', e ? `${e.ja || 0} ✓ · ${e.nein || 0} ✗` : 'nicht geübt'));
            k.title = e ? (e.zuletzt === 'ja' ? 'Zuletzt gewusst' : 'Zuletzt nicht gewusst') : 'Noch nicht geübt';
            raster.append(k);
        }

        const ol = $('#wuerfelVerlauf');
        ol.textContent = '';
        if (!verlauf.length) ol.append(el('li', 'mappe-hinweis', 'Noch keine Antworten.'));
        for (const v of verlauf.slice(-20).reverse()) {
            const li = el('li', v.gewusst ? 'ja' : 'nein');
            li.append(el('span', 'zeit', `${tag(v.zeit)} ${uhr(v.zeit)}`), el('b', '', v.akkord),
                el('span', '', v.gewusst ? '✓ gewusst' : '✗ nicht gewusst'));
            ol.append(li);
        }
    }

    // ---------- Lernlandkarte ----------
    // Zeigt, was sitzt und was dran ist. Geändert wird der Stand auf der Landkarte selbst.
    function zieleZeigen(t) {
        const st = LERNZIELE.staende(t);
        $('#blockZiele').hidden = false;
        const n = LERNZIELE.zaehlen(st, LERNZIELE.LISTE);
        const zahlen = $('#zieleZahlen');
        zahlen.textContent = '';
        [[n.sitzt, 'sitzt schon'], [n.dran, 'ist dran'], [n.neu, 'noch zu entdecken']].forEach(([wert, text]) => {
            const d = el('div', 'mappe-zahl');
            d.append(el('b', '', String(wert)), el('span', '', text));
            zahlen.append(d);
        });
        // Eine Liste füllen: Datum links, daneben der Name des Ziels als Link auf die Landkarte
        const liste = (box, ziele, leer) => {
            box.textContent = '';
            if (!ziele.length) box.append(el('li', 'mappe-hinweis', leer));
            for (const z of ziele) {
                const li = el('li');
                const a = el('a', '', z.name);
                a.href = 'https://caged.marcscheidegger.ch/landkarte.html?ziel=' + z.id;
                li.append(el('span', 'zeit', tag(st[z.id].seit)), a, el('span', '', `Stufe ${z.stufe}`));
                box.append(li);
            }
        };
        liste($('#zieleDran'), LERNZIELE.mitStand(st, 'dran'), 'Im Moment ist kein Ziel als «dran» markiert.');
        liste($('#zieleSitzt'), LERNZIELE.mitStand(st, 'sitzt'), 'Noch nichts markiert.');
        const bereiche = $('#zieleBereiche');
        bereiche.textContent = '';
        for (const b of LERNZIELE.BEREICHE) {
            const ziele = LERNZIELE.finden({ bereich: b.nr });
            const x = LERNZIELE.zaehlen(st, ziele);
            const li = el('li');
            li.append(el('span', '', b.name), el('span', 'zeit', `${x.sitzt} von ${ziele.length}` + (x.dran ? `, ${x.dran} dran` : '')));
            bereiche.append(li);
        }
    }

    // ---------- Übeplan bearbeiten ----------
    // Eine Zeile des Übeplans: Thema, Minuten, Knopf zum Entfernen.
    function planZeile(thema, minuten, links) {
        const li = el('li', 'plan-zeile');
        li.links = Array.isArray(links) ? links : [];   // Links aus der Bibliothek gehen beim Bearbeiten nicht verloren
        const t = el('input'); t.type = 'text'; t.className = 'thema'; t.maxLength = 80; t.value = thema || '';
        t.placeholder = 'Thema, z. B. Akkordwechsel C–G'; t.setAttribute('aria-label', 'Thema');
        const m = el('input'); m.type = 'number'; m.className = 'minuten'; m.min = 1; m.max = 600; m.value = minuten || 5;
        m.inputMode = 'numeric'; m.setAttribute('aria-label', 'Minuten');
        const weg = el('button', 'plan-weg', '✕'); weg.type = 'button'; weg.title = 'Übung entfernen';
        weg.addEventListener('click', () => li.remove());
        li.append(t, m, el('span', 'einheit', 'min'), weg);
        if (li.links.length) li.append(el('span', 'plan-links', 'Aus der Bibliothek, ' + Material.anzahl(li.links.length)));
        return li;
    }
    // Den gespeicherten Plan anzeigen; ohne Plan eine leere Zeile.
    function planZeigen(t) {
        const ol = $('#planZeilen');
        ol.textContent = '';
        const plan = Array.isArray(t && t.plan) ? t.plan : [];
        if (plan.length) plan.forEach((p) => ol.append(planZeile(p.thema, Math.max(1, Math.round((p.sekunden || 0) / 60)), p.links)));
        else ol.append(planZeile('', 5));
        $('#planMeldung').textContent = '';
    }
    $('#planNeu').addEventListener('click', () => {
        const z = planZeile('', 5);
        $('#planZeilen').append(z);
        z.querySelector('.thema').focus();
    });
    // Die Felder auslesen und als Plan in die Mappe schreiben
    // (Minuten × 60 = Sekunden, so erwartet es der Übe-Timer).
    $('#planUebernehmen').addEventListener('click', () => {
        if (!mappe) return;
        const plan = [...document.querySelectorAll('#planZeilen .plan-zeile')].map((z) => ({
            thema: z.querySelector('.thema').value.trim() || 'Ohne Thema',
            sekunden: Math.max(1, Math.round(Number(z.querySelector('.minuten').value) || 0)) * 60,
            ...(z.links.length ? { links: z.links } : {}),
        }));
        const t = Mappe.teil(mappe, 'uebetimer', () => ({ version: 1, plan: [], journal: [] }));
        if (!Array.isArray(t.journal)) t.journal = [];
        t.plan = plan;
        const summe = plan.reduce((s, p) => s + p.sekunden, 0);
        $('#planMeldung').textContent = `Übernommen: ${plan.length} ${plan.length === 1 ? 'Übung' : 'Übungen'}, ${dauer(summe)}.${Zentrale.an ? '' : ' Jetzt die Mappe teilen oder speichern.'}`;
        timerZeigen(t);
    });

    // ---------- Mappe öffnen, anzeigen, weitergeben ----------
    // Überschrift mit Namen, falls einer eingetragen ist.
    function titelZeigen() {
        $('#mappeTitel').textContent = mappe.name ? Zentrale.wort`Übemappe von ${mappe.name}` : Zentrale.wort('Übemappe');
    }
    // ---------- Reiter ----------
    const REITER = ['blick', 'lektion', 'ueben', 'faden', 'gespraech'];
    const LERNWUERFEL = 'https://caged.marcscheidegger.ch/wuerfel.html';
    // Einen Reiter zeigen. hinauf: an den Anfang der Mappe rollen, falls man weiter unten ist.
    function reiterZeigen(name, hinauf = true) {
        REITER.forEach((x) => {
            const an = x === name, knopf = $('#reiter-' + x);
            knopf.setAttribute('aria-selected', String(an));
            knopf.tabIndex = an ? 0 : -1;
            $('#tafel-' + x).classList.toggle('zu', !an);
        });
        if (name === 'blick') blickZeigen();
        ungesichertZeigen();
        const oben = $('#mappeInhalt').getBoundingClientRect().top;
        if (hinauf && oben < 0) window.scrollBy({ top: oben, behavior: 'instant' });
    }
    REITER.forEach((x, i) => {
        $('#reiter-' + x).addEventListener('click', () => reiterZeigen(x));
        // Mit den Pfeiltasten zum nächsten Reiter
        $('#reiter-' + x).addEventListener('keydown', (e) => {
            const weiter = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (!weiter) return;
            e.preventDefault();
            const ziel = REITER[(i + weiter + REITER.length) % REITER.length];
            reiterZeigen(ziel);
            $('#reiter-' + ziel).focus({ preventScroll: true });
        });
    });
    // Hinweis unter den Reitern, solange etwas nicht gespeichert ist
    function ungesichertZeigen() {
        const e = eintrag();
        $('#mappeUngesichert').textContent = e && !Zentrale.an && geaendert(e) ? 'Änderungen noch nicht gespeichert' : '';
    }
    ['click', 'change'].forEach((art) => $('#mappeInhalt').addEventListener(art, () => setTimeout(ungesichertZeigen)));

    function blickZeigen() {
        Faden.blick(mappe, $('#blickInhalt'), {
            // Heutige Lektion weiterführen oder eine neue beginnen
            lektion: () => { Lektion.heute(mappe); lektionZeigen(); fadenZeigen(); reiterZeigen('lektion'); },
            zu: reiterZeigen,
            wuerfel: (ids) => window.open(`${LERNWUERFEL}#ziele=${ids.join(',')}`, '_blank', 'noopener'),
        });
    }
    function fadenZeigen() {
        Faden.zeigen(mappe, $('#fadenInhalt'), {
            ziele: () => { zieleZeigen(mappe.tools.lernziele); lektionZeigen(); gespraechZeigen(); },
            lektion: (l) => {
                Lektion.waehlen(mappe, l);
                lektionZeigen();
                reiterZeigen('lektion');
            },
        });
    }
    // Lektion und Gespräch ändern beide den Lernstand: Danach die anderen Abschnitte nachführen.
    function lektionZeigen() {
        Lektion.zeigen(mappe, $('#lektionInhalt'), {
            ziele: () => { zieleZeigen(mappe.tools.lernziele); gespraechZeigen(); },
            geaendert: () => { fadenZeigen(); blattZeigen(); Material.zeigen(mappe, $('#blockMaterial')); },
            plan: () => planZeigen(mappe.tools.uebetimer),
            weitergeben: weitergebenKnopf,
        });
    }
    function gespraechZeigen() {
        Gespraech.zeigen(mappe, $('#gespraechInhalt'), () => { zieleZeigen(mappe.tools.lernziele); lektionZeigen(); });
    }
    // Arbeitsblätter: Kommt eines aus dem Baukasten zurück, liegt es bei der offenen Lektion.
    Blaetter.start({
        mappe: () => mappe,
        bereit: (m) => offen.some((e) => e.mappe === m),
        angenommen: (id) => {
            const l = Lektion.blattDazu(mappe, id);
            lektionZeigen();
            return Zentrale.wort`In der Mappe, bei der Lektion vom ${Lektion.tag(l.datum)}.${Zentrale.an ? '' : ' Speichere die Mappe dort noch.'}`;
        },
    });
    // Ein Blatt aus dem Baukasten oder ein Eintrag aus der Bibliothek wartet auf seine Mappe: Leiste am unteren Rand, bis es abgelegt ist.
    const seitentitel = document.title;
    function blattZeigen(meldung) {
        const w = Blaetter.wartet(), box = $('#blattWartet'), knoepfe = $('#blattKnoepfe');
        if (!w && !meldung) { if (!box.dataset.fertig) box.hidden = true; return; }
        box.hidden = false;
        box.dataset.fertig = w ? '' : 'ja';   // eine Meldung bleibt stehen, bis man sie schliesst
        const was = w && w.material ? 'Aus der Bibliothek:' : 'Arbeitsblatt';
        document.title = (w ? (w.material ? '● Bibliothek wartet · ' : '● Arbeitsblatt wartet · ') : '') + seitentitel;
        knoepfe.textContent = '';
        const knopf = (text, tun, cls) => { const b = el('button', cls || 'btn klein', text); b.type = 'button'; b.addEventListener('click', tun); knoepfe.append(b); };
        if (!w) {
            $('#blattText').textContent = meldung;
            knopf('Schliessen', () => { box.hidden = true; box.dataset.fertig = ''; }, 'btn ghost klein');
            return;
        }
        if (!mappe) $('#blattText').textContent = `${was} «${w.titel}» wartet. ${offen.length ? 'Wähle in der Übersicht die Mappe, in die es gehört.' : 'Öffne die Mappe, in die es gehört.'}`;
        else {
            const l = Lektion.offene(mappe), da = w.material ? null : Blaetter.gleichnamig(mappe);
            const wohin = l ? `zur Lektion vom ${Lektion.tag(l.datum)}` : 'zu einer neuen Lektion von heute';
            const materialAblegen = (alsAuftrag) => {
                const lektion = Lektion.materialDazu(mappe, Blaetter.materialAblegen(mappe), alsAuftrag);
                lektionZeigen();
                fadenZeigen();
                planZeigen(mappe.tools.uebetimer);
                blattZeigen(`«${w.titel}» liegt bei der Lektion vom ${Lektion.tag(lektion.datum)}${alsAuftrag ? ', auch im Auftrag' : ''}.${nochSpeichern}`);
                reiterZeigen('lektion');
            };
            const ablegen = (id) => {
                const lektion = Lektion.blattDazu(mappe, Blaetter.wartendesAblegen(mappe, id));
                lektionZeigen();
                blattZeigen(`«${w.titel}» liegt bei der Lektion vom ${Lektion.tag(lektion.datum)}.${nochSpeichern}`);
                reiterZeigen('lektion');
            };
            $('#blattText').textContent = `${was} «${w.titel}» ${wohin} legen?` + (da ? Zentrale.wort(' In dieser Mappe gibt es schon ein Blatt mit diesem Namen.') : '');
            if (w.material) { knopf('In den Auftrag', () => materialAblegen(true)); knopf('Nur zur Lektion', () => materialAblegen(false), 'btn ghost klein'); }
            if (da) knopf('Vorhandenes ersetzen', () => ablegen(da.id));
            if (!w.material) knopf(da ? 'Als neues Blatt' : 'Hier ablegen', () => ablegen(''), da ? 'btn ghost klein' : 'btn klein');
        }
        knopf('Verwerfen', () => { Blaetter.verwerfen(); document.title = seitentitel; box.dataset.fertig = ''; blattZeigen(); }, 'btn ghost klein');
    }
    // Eine erledigte Meldung ausblenden: nach dem Speichern oder beim Wechseln der Mappe
    function blattFertig() {
        const box = $('#blattWartet');
        if (box.dataset.fertig) { box.hidden = true; box.dataset.fertig = ''; }
    }
    Blaetter.abholen({
        offen: () => offen.length > 0,
        da: () => blattZeigen(),
        woanders: () => blattZeigen('Deine Mappen sind schon in einem anderen Tab offen. Dort wartet auch, was du eben geschickt hast. Diesen Tab kannst du schliessen.'),
    });
    // Interessen und Abmachungen aus dem Gespräch gehen in die Vorschläge des roten Fadens ein
    $('#gespraechInhalt').addEventListener('click', () => { if (mappe) fadenZeigen(); });
    // Nach dem Öffnen alle Abschnitte füllen. Teile, die in der Mappe fehlen, bleiben versteckt.
    function anzeigen() {
        $('#mappeInhalt').hidden = false;
        titelZeigen();
        $('#mappeName').value = mappe.name || '';
        $('#mappeInfo').textContent = mappe.geaendert ? `${Zentrale.an ? 'Stand' : 'Datei'} vom ${tag(mappe.geaendert)}, ${uhr(mappe.geaendert)}` : Zentrale.wort('Neue Mappe');
        $('#blockTimer').hidden = true;
        $('#blockWuerfel').hidden = true;
        $('#blockZiele').hidden = true;
        if (mappe.tools.uebetimer) timerZeigen(mappe.tools.uebetimer);
        if (mappe.tools.wuerfel) wuerfelZeigen(mappe.tools.wuerfel);
        if (mappe.tools.lernziele) zieleZeigen(mappe.tools.lernziele);
        Gespraech.jahrZeigen(mappe, $('#jahrInhalt'));
        fadenZeigen();
        lektionZeigen();
        gespraechZeigen();
        planZeigen(mappe.tools.uebetimer);
        Material.zeigen(mappe, $('#blockMaterial'));
        $('#mappeUebersicht').hidden = true;
        $('#mappeAlle').hidden = offen.length < 2;
        $('#mappeAlle').textContent = `← Alle Mappen (${offen.length})`;
        blattZeigen();
        const e = eintrag();
        if (e.gesichert === undefined) e.gesichert = inhalt(mappe);
        $('#mappeMehr').open = false;
        reiterZeigen('blick', false);
        $('#mappeInhalt').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Eine der offenen Mappen anzeigen
    function wechseln(e) {
        blattFertig();
        mappe = e.mappe;
        $('#mappeMeldung').textContent = '';
        anzeigen();
    }
    // Die Übersicht über alle offenen Mappen (uebersicht.js). Sie ist weg, sobald eine Mappe angezeigt
    // wird: So sieht niemand die Namen der anderen, wenn das Gerät auf dem Tisch liegt.
    function uebersichtZeigen(hinweis) {
        blattFertig();
        mappe = null;
        $('#mappeInhalt').hidden = true;
        $('#mappeUebersicht').hidden = false;
        $('#uebersichtMeldung').textContent = hinweis || '';
        Uebersicht.zeigen(offen, $('#uebersichtInhalt'), geaendert, wechseln);
        blattZeigen();
        $('#mappeUebersicht').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    $('#mappeAlle').addEventListener('click', () => uebersichtZeigen());
    $('#alleSchliessen').addEventListener('click', async () => {
        const n = offen.filter(geaendert).length;
        if (n && !await rueckfrage(`Alle Mappen schliessen? Bei ${n} ${n === 1 ? 'Mappe sind Änderungen' : 'Mappen sind Änderungen'} noch nicht gespeichert und gehen verloren.`, 'Trotzdem schliessen')) return;
        offen = [];
        $('#mappeUebersicht').hidden = true;
        $('#uebersichtInhalt').textContent = '';
        $('#mappeMeldung').textContent = 'Alle Mappen geschlossen.';
        blattZeigen();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Eingelesene Mappen zu den offenen legen → { neue: Einträge, meldungen: Texte }
    // Dieselbe Mappe erkennt man am Zeitpunkt des Anlegens und am Namen. Werden mehrere Fassungen
    // zusammen gewählt, zählt die neuste. Ungespeicherte Änderungen werden nie überschrieben.
    function dazulegen(gelesen) {
        const wer = (m) => m.erstellt + '|' + m.name.trim().toLowerCase();
        const neuste = new Map(), neue = [], meldungen = [];
        for (const g of gelesen) {
            const da = neuste.get(wer(g.mappe));
            if (da) meldungen.push(`Von ${Uebersicht.titel(g)} waren mehrere Fassungen dabei, geöffnet ist die neuste.`);
            if (!da || String(g.mappe.geaendert || '') > String(da.mappe.geaendert || '')) neuste.set(wer(g.mappe), g);
        }
        for (const [k, g] of neuste) {
            const alt = offen.find((e) => wer(e.mappe) === k);
            if (alt && geaendert(alt)) {
                meldungen.push(`${Uebersicht.titel(alt)} ist schon offen und noch nicht gespeichert. Diese Fassung ist geblieben.`);
                continue;
            }
            offen = offen.filter((e) => e !== alt);
            offen.push(g);
            neue.push(g);
        }
        return { neue, meldungen: [...new Set(meldungen)] };
    }

    // Dateien ausgewählt: mappe.js liest und prüft sie. Eine einzelne geht direkt auf, mehrere in der Übersicht.
    function dateienOeffnen(dateien, fehler = []) {
        // Jede Datei für sich lesen: Eine falsche Datei hält die anderen nicht auf
        Promise.all(dateien.map((d) => Mappe.oeffnen(d).then((m) => ({ mappe: m, datei: d.name }), (err) => {
            fehler.push(dateien.length > 1 ? `${d.name}: ${err.message}` : err.message);
            return null;
        }))).then((alle) => {
            const gelesen = alle.filter(Boolean);
            if (!gelesen.length) {
                // Die Meldung dort zeigen, wo man gerade ist; in einer offenen Mappe wäre sie nicht zu sehen
                const wo = $('#mappeUebersicht').hidden ? '#mappeMeldung' : '#uebersichtMeldung';
                $(wo).textContent = fehler.join(' ');
                if (mappe && fehler.length) alert(fehler.join('\n'));
                return;
            }
            const { neue, meldungen } = dazulegen(gelesen), texte = [...meldungen, ...fehler];
            $('#mappeMeldung').textContent = '';
            if (dateien.length === 1 && neue.length === 1 && !texte.length) wechseln(neue[0]);
            else uebersichtZeigen(texte.join(' '));
        });
    }
    $('#mappeDatei').addEventListener('change', (e) => {
        const dateien = [...e.target.files];
        // Auswahl leeren, damit dieselbe Datei nochmals gewählt werden kann.
        e.target.value = '';
        if (dateien.length) dateienOeffnen(dateien);
    });
    // Mappen aus dem Finder (oder der App «Dateien») auf die Seite ziehen. Ohne preventDefault würde der
    // Browser die Datei als Text öffnen und die Seite verlassen.
    const mitDateien = (e) => !!e.dataTransfer && [...e.dataTransfer.types].includes('Files');
    const ziehen = (an) => document.body.classList.toggle('mappe-ziehen', an);
    window.addEventListener('dragover', (e) => { if (mitDateien(e)) { e.preventDefault(); ziehen(true); } });
    window.addEventListener('dragleave', (e) => { if (!e.relatedTarget) ziehen(false); });
    window.addEventListener('drop', (e) => {
        if (!mitDateien(e)) return;
        e.preventDefault();
        ziehen(false);
        if (Zentrale.an) return;   // dort liest die SuS-Seite Dateien ein
        const dateien = [], fehler = [];
        for (const x of [...e.dataTransfer.items].filter((y) => y.kind === 'file')) {
            const was = x.webkitGetAsEntry && x.webkitGetAsEntry(), datei = x.getAsFile();
            if (was && was.isDirectory) fehler.push(`«${was.name}» ist ein Ordner. Öffne ihn und ziehe die Mappen darin auf die Seite.`);
            else if (datei) dateien.push(datei);
        }
        dateienOeffnen(dateien, fehler);
    });

    // Kann das Gerät Dateien teilen (iPad, Handy), heisst der Knopf «teilen», sonst «speichern».
    const teilen = Mappe.kannTeilen();
    // Macht aus einem Knopf «Mappe teilen» bzw. «Mappe speichern» (in der Leiste oben und bei der Lektion).
    function weitergebenKnopf(knopf) {
        knopf.textContent = teilen ? Zentrale.wort('↗ Mappe teilen') : Zentrale.an ? '⬇ Als Datei' : '⬇ Mappe speichern';
        knopf.addEventListener('click', () => {
            if (!mappe) return;
            const e = eintrag(), stand = inhalt(mappe);   // merken: Bis das Teilen fertig ist, kann eine andere Mappe offen sein
            const gespeichert = () => {
                const alt = knopf.textContent;
                knopf.textContent = Zentrale.an ? 'Heruntergeladen ✓' : 'Gespeichert ✓';
                setTimeout(() => { knopf.textContent = alt; }, 1800);
            };
            // Kann der Browser die Datei doch nicht teilen, wird sie heruntergeladen
            if (teilen) {
                Mappe.teilen(mappe).then((r) => {
                    if (r !== 'abgebrochen' && !Zentrale.an) { e.gesichert = stand; blattFertig(); ungesichertZeigen(); }
                    if (r === 'heruntergeladen') gespeichert();
                });
                return;
            }
            Mappe.herunterladen(mappe);
            if (!Zentrale.an) e.gesichert = stand;
            blattFertig();
            ungesichertZeigen();
            gespeichert();
        });
    }
    weitergebenKnopf($('#mappeWeitergeben'));
    // Vor dem Schliessen des Fensters warnen, wenn noch etwas ungespeichert ist
    window.addEventListener('beforeunload', (e) => { if (offen.some(geaendert)) e.preventDefault(); });

    // ---------- Mappe als Textdatei (lesbar, z. B. für Mail oder Notizen) ----------
    function mappeText() {
        const z = [];
        // strich() und titel() schreiben Überschriften, unterstrichen mit = bzw. -.
        const strich = (t) => { z.push(t, '='.repeat(t.length), ''); };
        const titel = (t) => { z.push(t, '-'.repeat(t.length)); };
        strich(mappe.name ? `ÜBEMAPPE VON ${mappe.name.toUpperCase()}` : 'ÜBEMAPPE');
        z.push(`Angelegt:  ${tag(mappe.erstellt)}`);
        if (mappe.geaendert) z.push(`Geändert:  ${tag(mappe.geaendert)}, ${uhr(mappe.geaendert)}`);
        z.push(`Erstellt:  ${tag(new Date())}, ${uhr(new Date())} – marcscheidegger.ch/mappe.html`, '');

        const ltext = Lektion.text(mappe);
        if (ltext) { titel('LEKTIONEN'); z.push(ltext, ''); }
        z.push(Gespraech.jahrText(mappe));
        const gtext = Gespraech.text(mappe);
        if (gtext) z.push(gtext);

        if (mappe.tools.lernziele) {
            const st = LERNZIELE.staende(mappe.tools.lernziele);
            const n = LERNZIELE.zaehlen(st, LERNZIELE.LISTE);
            titel('LERNZIELE (Lernlandkarte)');
            z.push(`Sitzt: ${n.sitzt} · dran: ${n.dran} · noch zu entdecken: ${n.neu}`, '');
            [['dran', 'Das ist dran:'], ['sitzt', 'Das sitzt:']].forEach(([stand, kopf]) => {
                const l = LERNZIELE.mitStand(st, stand);
                if (!l.length) return;
                z.push(kopf);
                l.forEach((x) => z.push(`  - ${x.name} (Stufe ${x.stufe}, seit ${tag(st[x.id].seit)})`));
                z.push('');
            });
        }

        const t = mappe.tools.uebetimer;
        const plan = Array.isArray(t && t.plan) ? t.plan : [];
        if (plan.length) {
            titel('ÜBEPLAN');
            plan.forEach((p, i) => {
                z.push(`${i + 1}. ${p.thema} – ${dauer(p.sekunden)}`);
                (Array.isArray(p.links) ? p.links : []).forEach((x) => z.push(`   ${x.titel}: ${x.link}`));
            });
            z.push(`   Total ${dauer(plan.reduce((s, p) => s + (p.sekunden || 0), 0))}`, '');
        }
        if (t) {
            const journal = Array.isArray(t.journal) ? t.journal.filter((e) => e && e.start) : [];
            const geuebt = (e) => (e.uebungen || []).reduce((s, u) => s + (u.geuebt || 0), 0);
            titel('ÜBE-JOURNAL (Übe-Timer)');
            z.push(`${journal.length} ${journal.length === 1 ? 'Übesession' : 'Übesessions'}, geübt ${dauer(journal.reduce((s, e) => s + geuebt(e), 0))}`, '');
            for (const e of journal.slice().reverse()) {
                const geplant = (e.uebungen || []).reduce((s, u) => s + (u.geplant || 0), 0);
                z.push(`${tag(e.start)}, ${uhr(e.start)}${e.ende ? '–' + uhr(e.ende) : ''} · geübt ${dauer(geuebt(e))} von ${dauer(geplant)}`);
                (e.uebungen || []).forEach((u) => {
                    z.push(`  - ${u.thema}: ${dauer(u.geuebt)} von ${dauer(u.geplant)} · ${u.status}`);
                    if (u.notiz) u.notiz.split('\n').forEach((l) => z.push(`      > ${l}`));
                });
                if (e.notizen) e.notizen.split('\n').forEach((l) => z.push(`  Notiz: ${l}`));
                z.push('');
            }
        }
        const w = mappe.tools.wuerfel;
        if (w) {
            const lern = w.lernstand || {};
            const verlauf = Array.isArray(w.verlauf) ? w.verlauf : [];
            const gewusst = AKKORDE.filter((n) => lern[n] && lern[n].zuletzt === 'ja');
            const nicht = AKKORDE.filter((n) => lern[n] && lern[n].zuletzt !== 'ja');
            const offen = AKKORDE.filter((n) => !lern[n]);
            titel('AKKORDE DER 1. LAGE (Würfel)');
            z.push(`Gewusst (${gewusst.length}):        ${gewusst.join(', ') || '–'}`);
            z.push(`Nicht gewusst (${nicht.length}):  ${nicht.join(', ') || '–'}`);
            z.push(`Noch nicht geübt (${offen.length}): ${offen.join(', ') || '–'}`, '');
            const geuebte = AKKORDE.filter((n) => lern[n]);
            if (geuebte.length) {
                z.push('Pro Akkord (gewusst / nicht gewusst):');
                geuebte.forEach((n) => z.push(`  ${n.padEnd(4)} ${lern[n].ja || 0} ✓  ${lern[n].nein || 0} ✗`));
                z.push('');
            }
            if (verlauf.length) {
                z.push('Letzte Antworten:');
                verlauf.slice(-20).reverse().forEach((v) => z.push(`  ${tag(v.zeit)} ${uhr(v.zeit)}  ${v.akkord.padEnd(4)} ${v.gewusst ? '✓ gewusst' : '✗ nicht gewusst'}`));
                z.push('');
            }
        }
        return z.join('\n');
    }
    // Textdatei herunterladen: Inhalt als «Blob» (Datei im Arbeitsspeicher), unsichtbaren Link
    // anklicken, wieder aufräumen. '\ufeff' am Anfang hilft Windows, die Umlaute richtig zu lesen.
    $('#mappeText').addEventListener('click', () => {
        if (!mappe) return;
        const name = Mappe.dateiname(mappe).replace(/\.json$/, '.txt');
        const blob = new Blob(['\ufeff' + mappeText()], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = name;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    // Name ändern (steht nur in der Datei)
    $('#mappeName').addEventListener('input', (e) => {
        if (!mappe) return;
        mappe.name = e.target.value.trim();
        titelZeigen();
    });

    // Neue, leere Mappe – z. B. für eine neue Schülerin mit dem ersten Übeplan
    $('#mappeNeu').addEventListener('click', () => {
        const e = { mappe: Mappe.neu(), datei: '' };
        offen.push(e);
        wechseln(e);
        $('#mappeMehr').open = true;
        $('#mappeName').focus({ preventScroll: true });
    });

    // Beim Drucken alles zeigen und aufklappen (Zugeklapptes würde sonst fehlen), danach wie vorher.
    // Die Reiter selber macht das Druck-CSS sichtbar.
    const abschnitte = () => [...document.querySelectorAll('#mappeInhalt details:not(.mappe-mehr)')];
    let vorDruck = null;
    window.addEventListener('beforeprint', () => {
        if (mappe) blickZeigen();
        vorDruck = abschnitte().map((d) => d.open);
        abschnitte().forEach((d) => { d.open = true; });
    });
    window.addEventListener('afterprint', () => {
        if (vorDruck) abschnitte().forEach((d, i) => { d.open = vorDruck[i]; });
        vorDruck = null;
    });

    $('#mappeDrucken').addEventListener('click', () => window.print());
    $('#mappeSchliessen').addEventListener('click', async () => {
        const e = eintrag();
        if (geaendert(e) && !await rueckfrage('Mappe schliessen? Die Änderungen sind noch nicht gespeichert und gehen verloren.', 'Trotzdem schliessen')) return;
        offen = offen.filter((x) => x !== e);
        if (offen.length) { uebersichtZeigen(); return; }
        mappe = null;
        $('#mappeInhalt').hidden = true;
        $('#mappeMeldung').textContent = 'Mappe geschlossen.';
        blattZeigen();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // ---------- Eingebettet in Marcs SuS-Seite ----------
    // Ein geänderter Übeplan geht sonst erst mit «übernehmen» in die Mappe. Hier passiert das beim Verlassen des Plans.
    if (Zentrale.an) $('#mappeMehr summary').textContent = 'Name, Drucken';
    let planOffen = false;
    const planFertig = () => { if (planOffen) { planOffen = false; $('#planUebernehmen').click(); } };
    if (Zentrale.an) {
        $('#planZeilen').addEventListener('input', () => { planOffen = true; });
        $('#planZeilen').addEventListener('click', (e) => { if (e.target.closest('.plan-weg')) { planOffen = true; planFertig(); } });
        $('#planZeilen').addEventListener('focusout', (e) => { if (!e.relatedTarget || !$('#planZeilen').contains(e.relatedTarget)) planFertig(); });
    }
    Zentrale.start({
        oeffnen: (m) => { const e = { mappe: m, datei: '' }; offen = [e]; wechseln(e); },
        dazu: (daten, wohin) => {
            if (!mappe) throw new Error('Es ist keine Mappe offen.');
            const neu = Material.lesen(daten), da = Material.liste(mappe).find((m) => m.id.toLowerCase() === neu.id.toLowerCase());
            if (da) neu.id = da.id;
            Material.ablegen(mappe, neu);
            let text = `«${neu.titel}» liegt im Reiter «Üben» unter «Stücke und Inhalte».`;
            if (wohin === 'mappe') Material.merken(mappe, neu.id, new Date().toLocaleDateString('sv-SE'));
            else {
                const l = Lektion.materialDazu(mappe, neu.id, wohin === 'auftrag');
                text = `«${neu.titel}» liegt bei der Lektion vom ${Lektion.tag(l.datum)}${wohin === 'auftrag' ? ', auch im Auftrag' : ''}.`;
                planZeigen(mappe.tools.uebetimer);
                reiterZeigen('lektion', false);
            }
            lektionZeigen();
            fadenZeigen();
            Material.zeigen(mappe, $('#blockMaterial'));
            return text;
        },
        mappe: () => mappe,
        inhalt: () => (mappe ? inhalt(mappe) : null),
        gesichert: (stand) => { const e = eintrag(); if (e) { e.gesichert = stand; blattFertig(); } },
        fertigmachen: () => { if (document.activeElement) document.activeElement.blur(); planFertig(); },
    });
});
