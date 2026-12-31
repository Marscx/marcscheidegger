// =============================================================================
// Lernziele: Marcs Stoffplan Gitarre als Liste mit festen Kennungen (Anzeige: landkarte.html und marcscheidegger.ch/mappe.html)
// =============================================================================
// EINE Liste für alles, was mit Lernzielen arbeitet: Lernlandkarte, Lerndashboard, später Schülergespräch, Journal und Moodle.
// Das Original liegt im Projekt CAGEDSystem; gleiche Kopien haben die Website (js/lernziele.js) und die Bibliothek (oeffentlich/lernziele.js). Nach Änderungen dorthin kopieren.
//
// Ein Ziel: [Kennung, Stufe, Bereich, kurzer Name, "Ich kann …", Arbeitsblatt (freiwillig)]
//   Kennung       NIE umbenennen und nie für etwas anderes verwenden: Mappen, Gespräche und Links merken sich nur sie.
//                 Stufe, Bereich, Name und Text darf man ändern; die Kennung sagt darum nichts über die Stufe.
//                 Fällt ein Ziel weg, kommt seine Kennung in ALT (mit dem Nachfolger oder ""), nicht in eine neue Zeile.
//   Arbeitsblatt  Module des Baukastens (module.js), mit « | » getrennt, zum Beispiel "akkorde&liste=C+G | sm_ab".
//                 Was nicht dasteht, hat den Startwert des Moduls. Beginnt der Text mit «blatt.html» oder «https:», ist es ein gewöhnlicher Link.
//                 Nur eintragen, was das Ziel wirklich übt. Kein Blatt ist in Ordnung: Vieles lernt man am Instrument oder in der Band.

var LERNZIELE = (function () {
    "use strict";
    var STUFEN = [
        { nr: 1, name: "Einstieg", ziel: "Ich begleite einfache Songs mit offenen Akkorden und spiele erste Riffs und Solos." },
        { nr: 2, name: "Grundstufe", ziel: "Ich begleite Songs sauber und spiele erste Melodien, Riffs und Solos." },
        { nr: 3, name: "Aufbaustufe", ziel: "Ich spiele in der Band und an der Jamsession mit und greife erste Barréakkorde." },
        { nr: 4, name: "Mittelstufe", ziel: "Ich finde mich auf dem ganzen Griffbrett zurecht und gestalte Songs selbst." }
    ];
    var BEREICHE = [
        { nr: 1, name: "Akkorde und Harmonie" }, { nr: 2, name: "Skalen, Lagen und Griffbrett" }, { nr: 3, name: "Improvisation und Arpeggios" },
        { nr: 4, name: "Technik linke Hand" }, { nr: 5, name: "Rechte Hand" }, { nr: 6, name: "Rhythmus und Groove" },
        { nr: 7, name: "Gehör und Lesen" }, { nr: 8, name: "Sound, Stil und Band" }, { nr: 9, name: "Eigenes Gestalten und Üben" }
    ];
    var TIMER = "https://uebetimer.marcscheidegger.ch/";
    // Alle Ziele. Gezeigt werden nur die Stufen 1 bis 4. Danach wählen die SuS selbst eine Richtung (kurzer Ausblick in landkarte.html).
    // Die Ziele mit Stufe 5 und 6 bleiben hier stehen: Einen alten Link oder Eintrag in einer Mappe findet ziel() weiterhin.
    var ALLE = [
        // ---------- Stufe 1 ----------
        ["mini-akkorde", 1, 1, "Mini-Akkorde", "mit Mini-Akkorden auf den drei hohen Saiten erste Songs begleiten", "mini"],
        ["ukulele-akkorde", 1, 1, "Ukulele-Akkorde auf der Gitarre", "Ukulele-Akkorde auf den vier hohen Saiten der Gitarre spielen", "ukegriffe"],
        ["offene-dur", 1, 1, "Offene Dur-Akkorde", "die offenen Dur-Akkorde C, A, G, E, D greifen und wechseln", "akkorde&liste=C+A+G+E+D"],
        ["offene-moll", 1, 1, "Offene Moll-Akkorde", "die Moll-Akkorde Em, Am, Dm greifen", "akkorde&liste=Em+Am+Dm"],
        ["power-2-finger", 1, 1, "Powerchords mit 2 Fingern", "Powerchords mit 2 Fingern auf der E- und A-Saite spielen", "power"],
        ["kadenz-145", 1, 1, "Kadenz 1–4–5", "Songs mit 3–4 Akkorden begleiten und die Kadenz 1–4–5 in C, G und D erkennen", "kadenz&ton=C | kadenz&ton=G | kadenz&ton=D"],
        ["basston-begleitung", 1, 1, "Mit Basstönen begleiten", "einen Song mit Basstönen auf den tiefen Saiten (E, A, d) begleiten", "toene2&saiten=6,5,4 | form"],
        ["stammtoene-3-saiten", 1, 2, "Stammtöne auf e, h und g", "die Stammtöne auf den Saiten e, h und g in der 1. Lage spielen und benennen", "toene"],
        ["melodie-lage1", 1, 2, "Ganze Melodie spielen", "eine ganze Melodie in der 1. Lage oder auf einer Saite spielen"],
        ["penta-3-saiten", 1, 2, "Pentatonik auf 3 Saiten", "die Pentatonik in der Em-Form auf den drei hohen Saiten (Diskantsaiten) auf und ab spielen", "penta1&form=G"],
        ["stimmen", 1, 2, "Gitarre stimmen", "die Gitarre stimmen (Stimmgerät) und die Saiten benennen", "text&text=Zupf+eine+Saite+und+lies+den+Buchstaben+am+Stimmger%C3%A4t+ab.+Dreh+langsam%2C+bis+die+Anzeige+in+der+Mitte+steht.%0AIst+der+Ton+zu+tief%2C+spannst+du+die+Saite.+Ist+er+zu+hoch%2C+lass+sie+zuerst+etwas+tiefer+und+stimm+dann+hinauf.+So+h%C3%A4lt+sie+besser.%0AMerksatz+von+tief+nach+hoch%3A+%2A%2AE%2A%2Ain+%2A%2AA%2A%2Anf%C3%A4nger+%2A%2Ad%2A%2Aer+%2A%2AG%2A%2Aitarre+%2A%2Ah%2A%2Aat+%2A%2AE%2A%2Aifer.+Viele+Stimmger%C3%A4te+zeigen+f%C3%BCr+die+h-Saite+ein+%2A%2AB%2A%2A. | riff&noten=nur&h=Die+sechs+leeren+Saiten&t=2_6-0_E,2_5-0_A,2_4-0_d,2_3-0_g,2_2-0_h,2_1-0_e | riff&noten=nur&gr=k&h=Kontrolle+nach+Geh%C3%B6r%3A+Beide+T%C3%B6ne+klingen+gleich&t=2_6-5,2_5-0_A,2_5-5,2_4-0_d,2_4-5,2_3-0_g,2_3-4,2_2-0_h,2_2-5,2_1-0_e"],
        ["improv-erste", 1, 3, "Erstes Improvisieren", "mit wenigen Tönen der Pentatonik über ein Riff oder zwei Akkorde improvisieren", "penta1&form=G&saiten=21 | form&liste=Em+D&griffe=uke&wdh=ja"],
        ["riffjam-solo", 1, 3, "Riffjam: mein erstes Solo", "beim Riffjam ein kurzes Solo spielen und danach wieder ins Riff einsteigen", "penta1"],
        ["locker-greifen", 1, 4, "Locker und sauber greifen", "aufrecht sitzen oder stehen und mit lockerer Hand und Fingerkuppen greifen, sodass alle Saiten klingen"],
        ["finger-pro-bund", 1, 4, "Ein Finger pro Bund", "in der 1. Lage für jeden Bund den passenden Finger nehmen (Fingersatz)", "text&text=Jeder+Finger+hat+seinen+Bund%3A+Zeigefinger+1,+Mittelfinger+2,+Ringfinger+3,+kleiner+Finger+4.+Die+Zahlen+unter+der+TAB+sind+die+Finger.%0ALass+die+Finger+liegen,+solange+du+auf+der+gleichen+Saite+hinaufspielst.+Ist+der+Abstand+zu+gross,+beginne+im+5.+Bund. | riff&noten=nurtab&h=Hinauf&t=8_6-1_1,8_6-2_2,8_6-3_3,8_6-4_4,8_5-1_1,8_5-2_2,8_5-3_3,8_5-4_4,8_4-1_1,8_4-2_2,8_4-3_3,8_4-4_4,8_3-1_1,8_3-2_2,8_3-3_3,8_3-4_4,8_2-1_1,8_2-2_2,8_2-3_3,8_2-4_4,8_1-1_1,8_1-2_2,8_1-3_3,8_1-4_4 | riff&noten=nurtab&h=Hinunter&t=8_1-4_4,8_1-3_3,8_1-2_2,8_1-1_1,8_2-4_4,8_2-3_3,8_2-2_2,8_2-1_1,8_3-4_4,8_3-3_3,8_3-2_2,8_3-1_1,8_4-4_4,8_4-3_3,8_4-2_2,8_4-1_1,8_5-4_4,8_5-3_3,8_5-2_2,8_5-1_1,8_6-4_4,8_6-3_3,8_6-2_2,8_6-1_1 | riff&noten=nurtab&h=Andere+Reihenfolge%3A+1+3+2+4&t=8_6-1_1,8_6-3_3,8_6-2_2,8_6-4_4,8_5-1_1,8_5-3_3,8_5-2_2,8_5-4_4,8_4-1_1,8_4-3_3,8_4-2_2,8_4-4_4,8_3-1_1,8_3-3_3,8_3-2_2,8_3-4_4,8_2-1_1,8_2-3_3,8_2-2_2,8_2-4_4,8_1-1_1,8_1-3_3,8_1-2_2,8_1-4_4"],
        ["schlag-daumen", 1, 5, "Erste Schlagmuster", "Schlagmuster mit Daumen und Zeigefinger spielen", "sm_ab"],
        ["pick-abschlag", 1, 5, "Abschläge mit dem Pick", "mit dem Pick Abschläge spielen, für Melodie und Begleitung", "sm_ab&p=dddd&worte="],
        ["rhythmus-viertel-achtel", 1, 6, "Ganze bis Achtel und Pausen", "Ganze, Halbe, Viertel, Achtel und Pausen lesen und mit Rhythmussprache (ta, tate) klatschen", "rhythmus"],
        ["im-tempo-bleiben", 1, 6, "Im Tempo bleiben", "zum Metronom oder zu einem Playalong im Tempo bleiben"],
        ["griffbilder-lesen", 1, 7, "Akkordsymbole und Griffbilder", "Akkordsymbole und Griffbilder lesen", "akkorde"],
        ["tab-lesen", 1, 7, "TAB lesen", "einfache TAB lesen", "toene&bilder=alle&noten=grifftab"],
        ["dur-moll-hoeren", 1, 7, "Dur und Moll hören", "hören, ob ein Akkord Dur oder Moll ist"],
        ["nachsingen", 1, 7, "Nachsingen", "einen Ton und eine kurze Melodie nachsingen"],
        ["verstaerker-start", 1, 8, "Verstärker anschliessen", "E-Gitarre und Verstärker einstecken, einschalten und einstellen"],
        ["rock-riffs-erste", 1, 8, "Erste Rock-Riffs", "bekannte Rock-Riffs auf einer oder zwei Saiten spielen"],
        ["riffjam-loop", 1, 8, "Riffjam: ein Riff halten", "beim Riffjam ein Riff im Loop halten, auf ein Zeichen ein- und aussteigen und leiser oder lauter spielen"],
        ["adhoc-band", 1, 8, "Ad-hoc-Band: ein Song zusammen", "einen Song mit 2–4 Akkorden mit anderen durchspielen und der Form (Strophe, Refrain) folgen"],
        ["zuhoeren", 1, 8, "Zuhören und anpassen", "zuhören, ob ich mit den anderen zusammen bin, und mich anpassen"],
        ["vorspielen", 1, 8, "Vorspielen", "ein Stück vor anderen vorspielen"],
        ["regelmaessig-ueben", 1, 9, "Regelmässig üben", "regelmässig kurz üben und weiss, was ich bis zur nächsten Stunde übe", TIMER],
        ["eigene-begleitung", 1, 9, "Eigene Begleitung", "aus zwei Akkorden und einem Rhythmus eine eigene kleine Begleitung erfinden", "eigeneakkorde&liste=Em+D | sm_ab&worte="],
        ["eigenes-riff-kurz", 1, 9, "Erstes eigenes Riff", "ein eigenes kurzes Riff für den Riffjam erfinden", "leer"],
        // ---------- Stufe 2 ----------
        ["septakkorde", 2, 1, "Septakkorde", "die Septakkorde C7, A7, G7, E7, D7, H7 und die Mollseptakkorde Em7, Am7, Dm7 spielen", "sept"],
        ["erweiterte-akkorde", 2, 1, "Erweiterte Akkorde", "erweiterte Akkorde aus der Akkordtabelle spielen", "eigeneakkorde&text=aus&liste=Cadd9=x32033+Cmaj7=x32000+Csus4=x33013+Asus2=x02200+Asus4=x02230+Amaj7=x02120+Am6=x02212+Dsus2=xx0230+Dsus4=xx0233+Dmaj7=xx0222+D6=xx0202+Gmaj7=3x0432"],
        ["power-3-finger", 2, 1, "Powerchords mit 3 Fingern", "Powerchords mit 3 Fingern auf der E-, A- und D-Saite spielen", "power3"],
        ["pop-folgen", 2, 1, "Stufen und Pop-Folgen", "die Stufen einer Dur-Tonart benennen und typische Pop-Folgen wie 1–5–6m–4 und 6m–4–1–5 spielen", "folge&liste=1+5+6m+4&ton=G | folge&liste=6m+4+1+5&ton=G"],
        ["stammtoene-alle", 2, 2, "Alle Stammtöne der 1. Lage", "alle Stammtöne von E bis a'' in der 1. Lage spielen", "toene2"],
        ["dur-tonleitern-lage1", 2, 2, "Dur-Tonleitern der 1. Lage", "die Dur-Tonleitern C, G, D, A, F und B in der 1. Lage spielen", "leiter&ton=C | leiter&ton=G | leiter&ton=D | leiter&ton=A | leiter&ton=F | leiter&ton=B"],
        ["penta-2-formen", 2, 2, "Pentatonik in 2 Formen", "die Pentatonik in der Em-/G- und der Am-/C-Form spielen", "penta"],
        ["improv-penta-kadenz", 2, 3, "Mit der Pentatonik improvisieren", "mit der Pentatonik über einfache Kadenzen improvisieren", "penta&form=em&ton=Em | folge&liste=6m+4+1+5&ton=G"],
        ["improv-blues", 2, 3, "Blues-Solo", "über einen 12-taktigen Blues improvisieren", "blues"],
        ["hammer-pull-slide", 2, 4, "Hammer-On, Pull-Off, Slide", "Hammer-On, Pull-Off und Slide spielen", "text&text=Schlage+nur+den+ersten+Ton+unter+dem+Bogen+an.+Der+zweite+kommt+von+der+Greifhand.%0A%2A%2AH%2A%2A+%3D+Hammer-On%3A+Finger+kr%C3%A4ftig+auf+die+Saite+setzen.+%2A%2AP%2A%2A+%3D+Pull-Off%3A+Finger+leicht+nach+unten+abziehen.+%2A%2ASchr%C3%A4ge+Linie%2A%2A+%3D+Slide%3A+auf+der+Saite+rutschen%2C+ohne+loszulassen. | riff&gr=k&noten=nur&h=Hammer-On&t=8~_3-5,8_3-7_H,8~_3-5,8_3-7_H,8~_2-5,8_2-8_H,8~_2-5,8_2-8_H | riff&gr=k&noten=nur&h=Pull-Off&t=8~_2-8,8_2-5_P,8~_2-8,8_2-5_P,8~_3-7,8_3-5_P,8~_3-7,8_3-5_P | riff&gr=k&noten=nur&h=Slide&t=8~_3-5,8_3-7_S,8~_3-7,8_3-9_S,8~_3-9,8_3-7_S,8~_3-7,8_3-5_S | riff&gr=k&noten=nur&h=Alles+zusammen%3A+Lick+in+A-Moll&t=8~_3-5,8_3-7_H,8_2-5,8_1-5,8~_2-8,8_2-5_P,4_3-7,8~_3-7,8_3-5_P,8~_4-5,8_4-7_S,2_4-7"],
        ["bending-einfach", 2, 4, "Erste Bendings", "einfache Bendings spielen", "text&text=Spiel+zuerst+den+Zielton+und+merk+ihn+dir.+Zieh+dann+die+Saite%2C+bis+sie+gleich+klingt.+Lass+jeden+Ton+zwei+Schl%C3%A4ge+klingen.%0A%2A%2APfeil+mit+%C2%BD%2A%2A+%3D+einen+Halbton+ziehen+%28wie+1+Bund+h%C3%B6her%29.+%2A%2APfeil+mit+full%2A%2A+%3D+einen+Ganzton+ziehen+%28wie+2+B%C3%BCnde+h%C3%B6her%29.%0AZieh+mit+dem+Ringfinger%2C+Zeige-+und+Mittelfinger+helfen+dahinter+mit. | riff&noten=nurtab&h=Halbton+auf+der+g-Saite&t=2_3-8_Ziel,2_3-7_B+½,2_3-8_Ziel,2_3-7_B+½ | riff&noten=nurtab&h=Ganzton+auf+der+g-Saite&t=2_3-9_Ziel,2_3-7_B+1,2_3-9_Ziel,2_3-7_B+1 | riff&noten=nurtab&h=Ganzton+auf+der+h-Saite&t=2_2-10_Ziel,2_2-8_B+1,2_2-10_Ziel,2_2-8_B+1 | riff&noten=nurtab&h=Lick+in+A-Moll%2C+Rhythmus+frei&t=4_3-7_B+1,8_2-5,8_2-8,4_2-5,4_3-7,8_3-7,8_3-5,2._4-7"],
        ["melodie-daumen", 2, 5, "Melodien mit dem Daumen", "Melodien mit dem Daumen spielen", "text&text=Der+Daumen+zupft+von+oben+nach+unten+durch+die+Saite.+Die+Bewegung+kommt+aus+dem+ganzen+Daumen%2C+die+Hand+bleibt+ruhig.%0AZupf+jeden+Ton+gleich+laut+und+lass+ihn+klingen%2C+bis+der+n%C3%A4chste+kommt. | riff&noten=nur&gr=k&h=Aufw%C3%A4rmen+auf+leeren+Saiten&t=4_6-0,4_5-0,4_4-0,4_5-0,4_6-0,4_5-0,4_4-0,4_3-0 | riff&noten=nur&gr=k&h=Auf+einer+Saite%3A+gleichm%C3%A4ssig+in+Achteln&t=8_5-0,8_5-0,8_5-2,8_5-2,8_5-3,8_5-3,8_5-2,8_5-2,8_4-0,8_4-0,8_4-2,8_4-2,8_4-3,8_4-3,8_4-2,8_4-2 | riff&noten=nur&gr=k&h=Saitenwechsel%3A+zur+n%C3%A4chsten+Saite+und+zur%C3%BCck&t=8_6-0,8_5-0,8_6-3,8_5-0,8_6-0,8_5-0,8_6-3,8_5-0,8_5-0,8_4-0,8_5-3,8_4-0,8_5-0,8_4-0,8_5-3,8_4-0 | leer&gr=k&zeilen=1&takte=4&h=Platz+f%C3%BCr+deine+Melodie"],
        ["melodie-tirando", 2, 5, "Melodien mit Zeige- und Mittelfinger", "Melodien mit Zeige- und Mittelfinger im Wechsel spielen (Tirando)", "text&text=%2A%2AZ%2A%2A+%3D+Zeigefinger%2C+%2A%2AM%2A%2A+%3D+Mittelfinger.+Die+beiden+wechseln+sich+immer+ab%2C+auch+beim+Saitenwechsel.%0A%2A%2ATirando%2A%2A+heisst%3A+Der+Finger+zupft+Richtung+Handfl%C3%A4che+und+bleibt+danach+in+der+Luft.+Er+ber%C3%BChrt+die+n%C3%A4chste+Saite+nicht. | riff&noten=nur&gr=k&h=Aufw%C3%A4rmen+auf+leeren+Saiten&t=8_1-0_Z,8_1-0_M,8_1-0_Z,8_1-0_M,8_2-0_Z,8_2-0_M,8_2-0_Z,8_2-0_M,8_3-0_Z,8_3-0_M,8_3-0_Z,8_3-0_M,8_2-0_Z,8_2-0_M,8_2-0_Z,8_2-0_M | riff&noten=nur&gr=k&h=Auf+einer+Saite%3A+Greifhand+und+Zupfhand+zusammen&t=8_2-0_Z,8_2-1_M,8_2-3_Z,8_2-1_M,8_2-0_Z,8_2-1_M,8_2-3_Z,8_2-1_M,8_1-0_Z,8_1-1_M,8_1-3_Z,8_1-1_M,8_1-0_Z,8_1-1_M,8_1-3_Z,8_1-1_M | riff&noten=nur&gr=k&h=Drei+T%C3%B6ne+pro+Saite%3A+Der+erste+Finger+wechselt&t=8t_3-0_Z,8t_3-2_M,8t_3-4_Z,8t_2-0_M,8t_2-1_Z,8t_2-3_M,8t_1-0_Z,8t_1-1_M,8t_1-3_Z,8t_2-3_M,8t_2-1_Z,8t_2-0_M | leer&gr=k&zeilen=1&takte=4&h=Platz+f%C3%BCr+deine+Melodie"],
        ["schlag-ab-auf", 2, 5, "Schlagmuster ab und auf", "Schlagmuster mit Ab- und Aufschlag in Unterteilung (Subdivision) spielen", "sm_achtel"],
        ["zupf-einfach", 2, 5, "Einfache Zupfmuster", "einfache Zupfmuster spielen (Tirando)", "zupf"],
        ["pick-wechselschlag", 2, 5, "Wechselschlag mit dem Pick", "mit dem Pick Wechselschlag spielen, für Melodie und Begleitung", "sm_achtel&p=dudududu"],
        ["palm-mute", 2, 5, "Palm Mute", "Palm Mute spielen", "text&text=Leg+die+Handkante+der+Anschlagshand+leicht+auf+die+Saiten%2C+gleich+beim+Steg.+Zu+weit+vorne+klingt+es+nur+noch+dumpf.%0A%2A%2AP.M.%2A%2A+%3D+ged%C3%A4mpft%2C+so+weit+die+gestrichelte+Linie+reicht.+Ohne+Linie+%3D+offen%2C+die+Hand+kurz+abheben.+Alles+mit+Abschl%C3%A4gen. | riff&gr=k&noten=nur&h=Nur+d%C3%A4mpfen&t=8_6-0_PM,8_6-0_PM,8_6-0_PM,8_6-0_PM,8_6-0_PM,8_6-0_PM,8_6-0_PM,8_6-0_PM | riff&gr=k&noten=nur&h=Ged%C3%A4mpft+und+offen&t=8_6-0_PM,8_6-0_PM,8_6-0_PM,8_6-0+5-2,8_6-0_PM,8_6-0_PM,8_6-0_PM,8_6-0+5-2 | riff&gr=k&noten=nur&h=Mit+Powerchords%3A+E5%2C+A5%2C+D5%2C+A5&t=4_6-0+5-2,8_6-0_PM,8_6-0_PM,8_6-0_PM,8_6-0_PM,8_6-0_PM,8_6-0_PM,4_5-0+4-2,8_5-0_PM,8_5-0_PM,8_5-0_PM,8_5-0_PM,8_5-0_PM,8_5-0_PM,4_4-0+3-2,8_4-0_PM,8_4-0_PM,8_4-0_PM,8_4-0_PM,8_4-0_PM,8_4-0_PM,4_5-0+4-2,8_5-0_PM,8_5-0_PM,8_5-0_PM,8_5-0_PM,8_5-0_PM,8_5-0_PM"],
        ["ghost-notes-einfach", 2, 5, "Einfache Ghost Notes", "einfache Ghost Notes (gedämpfte Schläge) spielen", "schlagbau&takt=4/4&unter=8&p=duxuduxu"],
        ["schoener-ton", 2, 5, "Schöner Ton", "mit einem schönen, vollen Ton spielen und Nebengeräusche vermeiden"],
        ["rhythmus-sechzehntel", 2, 6, "Sechzehntel lesen", "Sechzehntelfiguren (tagatege, tagate, tatege) lesen und spielen", "rhythmus2"],
        ["binaer-ternaer", 2, 6, "Gerade und geswingte Achtel", "gerade (binär) und geswingte (ternär) Achtel unterscheiden und spielen", "sm_achtel&p=dudududu | sm_shuffle"],
        ["auf-2-und-4", 2, 6, "Auf 2 und 4", "auf 2 und 4 mitklatschen und zum Click spielen", "schlagbau&takt=4/4&unter=4&p=0d0d"],
        ["leadsheet-einfach", 2, 7, "Einfaches Leadsheet lesen", "ein einfaches Leadsheet lesen: Akkordsymbole, Wiederholungen, Teile wie Strophe und Refrain", "form&wdh=ja"],
        ["riffs-hoeren", 2, 7, "Riffs nach Gehör", "einfache Riffs nach Gehör nachspielen", "leer"],
        ["grundton-finden", 2, 7, "Grundton finden", "den Grundton eines Songs finden", "toene2&saiten=6,5"],
        ["clean-crunch", 2, 8, "Clean und Crunch", "Clean- und Crunch-Sound am Verstärker einstellen"],
        ["saiten-wechseln", 2, 8, "Saiten wechseln", "Saiten wechseln"],
        ["rock-riffs", 2, 8, "Rock-Riffs im Originaltempo", "Rock-Riffs mit Powerchords und Palm Mute zur Aufnahme mitspielen"],
        ["begleiten-rock-pop", 2, 8, "Begleiten in Rock und Pop", "typische Begleitmuster für Rock und Pop spielen", "sm_achtel&p=d-dud-du | sm_achtel&p=dddudddu"],
        ["riffjam-zweites-riff", 2, 8, "Riffjam: ein zweites Riff", "beim Riffjam zu einem Riff passend ein zweites Riff oder eine Begleitung spielen"],
        ["band-part-halten", 2, 8, "Band: meinen Part halten", "in der Band meinen Part im Song sicher halten, Einsätze und Schlüsse mitmachen und in der Probe aufmerksam sein"],
        ["auftritt", 2, 8, "Auftritt vorbereiten", "einen Auftritt vorbereiten, auswendig spielen und nach einem Fehler weiterspielen"],
        ["rolle-erkennen", 2, 8, "Rhythmus oder Lead", "meine Rolle erkennen: Begleitung (Rhythmusgitarre) oder Melodie und Riff (Leadgitarre)"],
        ["langsam-ueben", 2, 9, "Langsam üben, Tempo steigern", "schwierige Stellen langsam üben und das Tempo schrittweise steigern", TIMER],
        ["laut-leise", 2, 9, "Mit laut und leise gestalten", "ein Stück mit laut und leise gestalten, sodass Strophe und Refrain verschieden klingen"],
        ["eigenes-riff", 2, 9, "Eigenes Riff", "ein eigenes Riff erfinden", "penta&form=em | leer"],
        // ---------- Stufe 3 ----------
        ["kleiner-barre", 3, 1, "F und kleiner Barré", "Akkorde mit kleinem Barré und F, Hm, Fism, Cism, Gism spielen", "klein"],
        ["barre-e-a", 3, 1, "Barré in E- und A-Form", "Barréakkorde in der E- und A-Form spielen", "barre"],
        ["dreiklaenge-saitengruppen", 3, 1, "Dreiklänge auf Saitengruppen", "Dreiklänge auf den hohen und den tiefen Saitengruppen in allen Umkehrungen spielen", "drei"],
        ["tonart-transponieren", 3, 1, "Tonart erkennen, transponieren", "die Tonart an den Vorzeichen erkennen und einen Song in eine andere Tonart transponieren", "eigenekadenz&liste=1+4+6m+5&ton=C | eigenekadenz&liste=1+4+6m+5&ton=D"],
        ["penta-griffbrett", 3, 2, "Pentatonik über das ganze Griffbrett", "die Pentatonik in Moll (Am, Em) und Dur (C, G) über das Griffbrett spielen", "hals&ton=C&sicht=beide | hals&ton=G&sicht=beide"],
        ["penta-stuhlform", 3, 2, "Pentatonik in der Stuhlform", "die Pentatonik mit der Stuhlform diagonal über das Griffbrett spielen: 1 2 3 auf einer Saite, 5 6 auf der nächsten, dann wieder von vorn", "stuhl"],
        ["dur-moll-zusammenhang", 3, 2, "Zusammenhang von Dur und Moll", "den Zusammenhang von Dur und Moll erklären und anwenden", "leiter3&sicht=beide"],
        ["moll-tonleiter-lage", 3, 2, "Molltonleiter in einer Lage", "die natürliche Molltonleiter in einer Lage spielen", "leiter3&form=G&sicht=moll"],
        ["improv-penta-modal", 3, 3, "Pentatonik über modale Strukturen", "mit der Pentatonik über modale Strukturen improvisieren", "hals&ton=C&sicht=moll"],
        ["improv-blues-tonleiter", 3, 3, "Mit der Blues-Tonleiter improvisieren", "mit der Blues-Tonleiter (Pentatonik mit Blue Note) improvisieren", "text&text=Die+Blues-Tonleiter+ist+die+Moll-Pentatonik+mit+einem+Ton+mehr%3A+der+%2A%2ABlue+Note%2A%2A+%28b5%2C+schwarz%29.+Sie+reibt+sich+sch%C3%B6n%2C+bleib+darum+nicht+lange+auf+ihr+stehen.%0ASpiel+zuerst+nur+mit+zwei+oder+drei+T%C3%B6nen.+Lass+Pausen%2C+und+ende+oft+auf+dem+Grundton+%281%29. | bluesleiter&gr=sg&noten=griff&h=A-Blues-Tonleiter%2C+5.+Lage | riff&noten=nur&gr=k&h=Drei+Ideen+mit+der+Blue+Note&t=8_3-7,8_3-8_b5,8_3-7,8_3-5,4_4-7,4_z,8_4-7,8_3-5,8_3-7,8_3-8_b5,4_2-5,4_z,8_1-5,8_2-8,8_2-5,8_3-8_b5,8_3-7,8_3-5,4_4-7 | form&griffe=nein&penta=aus&h=Blues+in+A+zum+Improvisieren&liste=A7+%7C+D7+%7C+A7+%7C+A7+%7C+D7+%7C+D7+%7C+A7+%7C+A7+%7C+E7+%7C+D7+%7C+A7+%7C+E7"],
        ["bending-varianten", 3, 4, "Bendings: Smear, Release, Unison", "Bendings mit Smear, Release und Unison spielen", "text&text=%2A%2ASmear%2A%2A+%28Pfeil+mit+%C2%BC%29+%3D+nur+ganz+wenig+ziehen%2C+der+Ton+wird+bluesig.+%2A%2ARelease%2A%2A+%28Pfeil+nach+unten%29+%3D+gezogene+Saite+wieder+loslassen%2C+ohne+neu+anzuschlagen.%0A%2A%2AUnison%2A%2A+%3D+zwei+Saiten+zusammen%3A+Die+h%C3%B6here+bleibt%2C+die+tiefere+ziehst+du%2C+bis+beide+gleich+klingen. | riff&noten=nurtab&h=Smear&t=4_3-5_B+¼,4_4-7,4_3-5_B+¼,4_4-7,4_2-8_B+¼,4_2-5,4_2-8_B+¼,4_2-5 | riff&noten=nurtab&h=Release&t=4~_3-7_B+1,4_3-7_R,2_3-5,4~_2-8_B+1,4_2-8_R,2_2-5 | riff&noten=nurtab&h=Unison%3A+tiefere+Saite+ziehen&t=2_3-7+2-5_B+1,2_3-7+2-5_B+1,2_2-8+1-5_B+1,2_2-8+1-5_B+1 | riff&noten=nurtab&h=Lick+in+A-Moll%2C+Rhythmus+frei&t=4_3-7+2-5_B+1,4_2-5,4~_3-7_B+1,4_3-7_R,4_3-5_B+¼,4_4-7,2_4-7"],
        ["vibrato", 3, 4, "Vibrato", "Vibrato kreisend und im Rock-Stil spielen", "text&text=Die+Wellenlinie+zeigt%2C+wo+du+vibrierst.+Lass+den+Ton+zuerst+gerade+klingen+und+beginne+dann+mit+der+Bewegung%2C+gleichm%C3%A4ssig+und+im+Takt.%0A%2A%2AKreisend%3A%2A%2A+kleine%2C+runde+Bewegung+mit+der+Fingerkuppe%2C+der+Ton+schwebt+leicht.+%2A%2ARock-Stil%3A%2A%2A+Saite+aus+dem+Handgelenk+quer+hin+und+her+ziehen%2C+deutlich+h%C3%B6rbar. | riff&noten=nur&h=Zuerst+gerade%2C+dann+Vibrato&t=2~_3-7_gerade,2_3-7_V,2~_2-8_gerade,2_2-8_V | riff&noten=nur&h=Die+Bewegung+im+Takt%3A+langsam%2C+mittel%2C+schnell&t=2~_3-7_V+Achtel,2_3-7_V,2~_3-7_V+Triolen,2_3-7_V,2~_3-7_V+16tel,2_3-7_V | riff&noten=nur&h=Vibrato+auf+den+langen+T%C3%B6nen&t=4_2-5,4_2-8,2_1-5_V,4_2-8,4_2-5,2_3-7_V,4_3-5,4_3-7,2_2-5_V,4_3-7,4_3-5,2_4-7_V"],
        ["flageolett-natuerlich", 3, 4, "Natürliche Flageoletts", "natürliche Flageoletts spielen", "text&text=Leg+einen+Finger+ganz+leicht+auf+die+Saite%2C+genau+%2A%2A%C3%BCber+dem+Bundst%C3%A4bchen%2A%2A%2C+nicht+dahinter.+Nicht+hinunterdr%C3%BCcken.%0AZupf+nahe+beim+Steg+und+heb+den+Finger+gleich+nach+dem+Anschlag+weg.+Der+Ton+klingt+wie+eine+Glocke.+%2A%2A%3C12%3E%2A%2A+in+der+TAB+%3D+Flageolett+im+12.+Bund. | riff&noten=nurtab&h=Die+drei+besten+Stellen%3A+12.%2C+7.+und+5.+Bund&t=2_6-12_Fl,2_5-12_Fl,2_6-7_Fl,2_5-7_Fl,2_6-5_Fl,2_5-5_Fl | riff&noten=nurtab&h=Akkorde+aus+Flageoletts&t=1_4-12+3-12+2-12_Fl+G,1_4-7+3-7+2-7_Fl+D,1_4-5+3-5+2-5_Fl+G,1_4-12+3-12+2-12_Fl+G | riff&noten=nurtab&h=Akkorde+zerlegt%2C+alles+klingen+lassen&t=4_4-12_Fl,4_3-12_Fl,4_2-12_Fl,4_3-12_Fl,4_4-7_Fl,4_3-7_Fl,4_2-7_Fl,4_3-7_Fl,4_4-5_Fl,4_3-5_Fl,4_2-5_Fl,4_3-5_Fl,1_4-12+3-12+2-12_Fl | riff&noten=nurtab&h=Stimmen+mit+Flageoletts%3A+Beide+T%C3%B6ne+klingen+gleich&t=2_6-5_Fl,2_5-7_Fl,2_5-5_Fl,2_4-7_Fl,2_4-5_Fl,2_3-7_Fl,2_6-7_Fl,2_2-0_h,2_2-5_Fl,2_1-7_Fl"],
        ["schlag-spanisch", 3, 5, "Spanische Schlagmuster", "spanische Schlagmuster spielen", "schlagbau&takt=6/8&unter=8&p=duuduu"],
        ["zupf-geschlossen", 3, 5, "Geschlossene Zupfmuster", "geschlossene Zupfmuster spielen", "zupf2"],
        ["brushing-mute", 3, 5, "Brushing und Mute", "Brushing und Mute spielen", "schlagbau&takt=4/4&unter=8&p=duxuduxu | schlagbau&takt=4/4&unter=8&p=ddxuddxu"],
        ["funk-scratch", 3, 5, "Sechzehntel-Funk", "Sechzehntel-Funk mit gedämpften Anschlägen (Scratch) spielen", "sm_funk"],
        ["rhythmus-triolen-synkopen", 3, 6, "Triolen und Synkopen", "Triolen, punktierte Rhythmen und Synkopen lesen und spielen", "rhythmus3"],
        ["taktarten", 3, 6, "Taktarten 3/4, 4/4, 6/8", "3/4-, 6/8- und 4/4-Takt unterscheiden", "schlagbau&takt=4/4&unter=8&p=dudududu | schlagbau&takt=3/4&unter=8&p=dududu | schlagbau&takt=6/8&unter=8&p=duuduu"],
        ["shuffle", 3, 6, "Shuffle", "Shuffle (ternäre Achtel) spielen", "sm_shuffle"],
        ["band-groove", 3, 6, "Grooven mit Bass und Schlagzeug", "mit Schlagzeug und Bass zusammen grooven und mein Timing halten"],
        ["akkordfolgen-hoeren", 3, 7, "Akkordfolgen hören", "Akkordfolgen mit 1, 4, 5 und 6m nach Gehör erkennen", "eigenekadenz&liste=1+4+5+6m&ton=C | eigenekadenz&liste=1+4+5+6m&ton=G"],
        ["blattspiel-leicht", 3, 7, "Leichtes vom Blatt spielen", "kurze, leichte Stücke vom Blatt spielen", "rhythmusbau&fig=ta,tate,pause&zeilen=4"],
        ["leadsheet-form", 3, 7, "Leadsheet mit Formangaben", "ein Leadsheet mit Formangaben (D.S., Coda, Wiederholungsklammern) lesen", "text&text=%2A%2AWiederholung%2A%2A+%7C%3A+%3A%7C+%3D+diesen+Teil+nochmals+spielen.+%2A%2AKlammer+1%2A%2A+gilt+beim+ersten+Mal%2C+%2A%2AKlammer+2%2A%2A+beim+zweiten+Mal.%0A%2A%2AD.S.%2A%2A+%28dal+Segno%29+%3D+zur%C3%BCck+zum+Zeichen+Segno.+%2A%2AD.C.%2A%2A+%28da+capo%29+%3D+zur%C3%BCck+zum+Anfang.%0A%2A%2Aal+Coda%2A%2A+%3D+weiterspielen+bis+%C2%ABzur+Coda%C2%BB%2C+dann+zur+Coda+springen.+Beim+ersten+Mal+gilt+%C2%ABzur+Coda%C2%BB+noch+nicht.+%2A%2Aal+Fine%2A%2A+%3D+weiterspielen+bis+%C2%ABFine%C2%BB%2C+dort+ist+Schluss. | form&griffe=nein&gr=k&h=Wiederholung+mit+Klammern&liste=%7B+G+%7C+D+%7C+Em+%7C+1.+C+%7D+%7C+2.+C+%7C+G | form&griffe=nein&gr=k&h=D.S.+al+Coda&liste=%5BIntro%5D+G+%7C+C+%7C+%5BA%5D+Segno+G+%7C+D+%7C+Em+%7C+C+zur+Coda+%7C+%5BB%5D+Am+%7C+C+%7C+G+%7C+D+D.S.+al+Coda+%7C+Coda+C+%7C+D+%7C+G | text&text=%2A%2AAufgabe%3A%2A%2A+Fahr+beide+Beispiele+zuerst+mit+dem+Finger+nach.+Nummeriere+dann+die+Takte+und+schreib+auf%2C+in+welcher+Reihenfolge+du+sie+spielst.%0AKlammern%3A+______________________________________%0AD.S.+al+Coda%3A+______________________________________"],
        ["effekte", 3, 8, "Effekte einsetzen", "Effekte gezielt einsetzen (Verzerrer, Delay, Hall, Chorus)"],
        ["tonabnehmer-klang", 3, 8, "Tonabnehmer und Klangregler", "Tonabnehmer und Klangregler passend zum Stil wählen"],
        ["begleiten-stile", 3, 8, "Begleiten in Blues, Funk, Reggae, Country", "typische Begleitmuster für Blues, Funk, Reggae und Country spielen", "sm_shuffle | sm_funk | sm_reggae | sm_country"],
        ["band-form-cueing", 3, 8, "Band: Form und Einsätze", "in der Band meine Rolle finden, die Form halten, Einsätze geben und verstehen (Cueing)"],
        ["jam-blues", 3, 8, "Jamsession: Blues mitspielen", "den Aufbau des 12-taktigen Blues erklären und ihn an der Jamsession spontan mitspielen, dazu einfache Jam-Stücke, Solos abwechseln und die anderen beim Solo begleiten", "blues"],
        ["eigener-part", 3, 9, "Eigener Part", "einen eigenen Part zu einem Song erfinden", "leer"],
        ["uebeplan", 3, 9, "Eigener Übeplan", "einen Übeplan für einen Monat erstellen", TIMER],
        // ---------- Stufe 4 ----------
        ["barre-caged", 4, 1, "Barré in allen CAGED-Formen", "Barréakkorde in allen CAGED-Formen spielen", "caged"],
        ["barre-moll", 4, 1, "Moll-Barré", "Moll-Barréakkorde in der Am-, Em- und Dm-Form spielen", "mollbarre"],
        ["vierklaenge-dur", 4, 1, "Vierklänge als Stufenakkorde", "die Vierklänge 7, maj7, m7 und m7b5 als Stufenakkorde in Dur spielen", "vier"],
        ["akkorde-finden", 4, 1, "Akkorde selber finden", "zu einem Akkordsymbol selber einen Griff finden (Grundton, Terz, Quinte, Septime)", "lage&lage=alle&skala=dur&bilder=alle&text=ton | griffbau"],
        ["parallelen-zwischendominanten", 4, 1, "Parallelen und Zwischendominanten", "Moll-Parallelen und Zwischendominanten in Songs erkennen", "zwischen"],
        ["penta-dur-caged", 4, 2, "Dur-Pentatonik in CAGED", "die Dur-Pentatonik in den CAGED-Formen spielen", "penta3&sicht=dur"],
        ["penta-moll-formen", 4, 2, "Moll-Pentatonik in 5 Formen", "die Moll-Pentatonik in den Formen Am, Em, Dm, Cm, Gm spielen", "penta3&sicht=moll"],
        ["noten-lage2", 4, 2, "Noten in der II. Lage", "in der II. Lage Noten lesen (Umfang E–a')", "lage2"],
        ["improv-ionisch-aeolisch", 4, 3, "Mit Ionisch und Äolisch improvisieren", "mit Ionisch und Äolisch über diatonische Kadenzen und modale Strukturen improvisieren", "leiter3&sicht=beide | improv&zeige=tonleiter"],
        ["improv-dreiklangsarpeggios", 4, 3, "Mit Dreiklangsarpeggios improvisieren", "mit Dreiklangsarpeggios über diatonische Kadenzen improvisieren", "improv"],
        ["improv-mixolydisch", 4, 3, "Mit Mixolydisch improvisieren", "mit Mixolydisch über Dominantakkorde improvisieren", "mixo"],
        ["arpeggios-dreiklang", 4, 3, "Dreiklangsarpeggios", "Dreiklangsarpeggios in den CAGED-Formen und in Am, Dm, Em, Cm, Gm spielen", "arp3&arten=dur | arp3&arten=moll"],
        ["arpeggios-aug-dim", 4, 3, "Arpeggios übermässig und vermindert", "übermässige und verminderte Dreiklangsarpeggios spielen", "arp3&arten=aug | arp3&arten=dim"],
        ["doppelgriffe-oktaven", 4, 4, "Doppelgriffe und Oktaven", "Doppelgriffe und Oktaven spielen", "oktave"],
        ["daumengriff", 4, 4, "Daumengriff", "Akkorde greifen, bei denen der Daumen über den Hals den Basston nimmt", "eigeneakkorde&text=aus&liste=F=1x3211+Fm=1x3111+G=3x5433+D/Fis=2x0232"],
        ["zupf-kombinieren", 4, 5, "Zupfmuster kombinieren", "Zupfmuster kombinieren", "zupf3&p=b.3.2.1.b..321."],
        ["folkpicking", 4, 5, "Folkpicking", "Folkpicking spielen", "zupf3"],
        ["fingerstyle", 4, 5, "Fingerstyle", "Melodie und Begleitung zusammen spielen (Fingerstyle)", "zupf3&p=b1.2.4.3.b.2.4.3"],
        ["percussive-fingerstyle", 4, 5, "Percussive Fingerstyle", "mit der Zupfhand zusätzlich perkussive Schläge spielen (Percussive Fingerstyle)"],
        ["hybrid-picking", 4, 5, "Hybrid Picking", "Hybrid Picking (Pick und Finger) spielen", "text&text=%2A%2APl%2A%2A+%3D+Plektrum+%28Abschlag%29,+%2A%2AM%2A%2A+%3D+Mittelfinger,+%2A%2AR%2A%2A+%3D+Ringfinger.+Das+Plektrum+bleibt+zwischen+Daumen+und+Zeigefinger.%0AAchte+darauf,+dass+Plektrum+und+Finger+gleich+laut+klingen. | akkorde&liste=C+Am | riff&gr=k&noten=nur&h=Zerlegt&t=8_5-3_Pl,8_3-0_M,8_2-1_R,8_3-0_M,8_5-3_Pl,8_3-0_M,8_2-1_R,8_3-0_M,8_5-0_Pl,8_3-2_M,8_2-1_R,8_3-2_M,8_5-0_Pl,8_3-2_M,8_2-1_R,8_3-2_M | riff&gr=k&noten=nur&h=Bass+und+zwei+Saiten+zusammen&t=4_5-3_Pl,4_3-0+2-1_MR,4_5-3_Pl,4_3-0+2-1_MR,4_5-0_Pl,4_3-2+2-1_MR,4_5-0_Pl,4_3-2+2-1_MR | riff&gr=k&noten=nur&h=Saiten+%C3%BCberspringen%3A+A-Moll-Pentatonik&t=8_3-7_Pl,8_1-5_M,8_3-5_Pl,8_1-5_M,8_4-7_Pl,8_2-5_M,8_3-5_Pl,8_2-5_M,1_4-7_Pl"],
        ["polyrhythmen", 4, 6, "3 über 2 und 4 über 3", "3 über 2, 2 über 3, 4 über 3 und 3 über 4 laufen und klatschen"],
        ["melodien-heraushoeren", 4, 7, "Melodien und Solos heraushören", "kurze Melodien und Solos heraushören", "leer"],
        ["intervalle", 4, 7, "Intervalle hören und finden", "Intervalle bis zur Oktave hören und auf dem Griffbrett finden", "text&text=Ein+Intervall+ist+der+Abstand+zwischen+zwei+T%C3%B6nen.+Jedes+Intervall+hat+auf+dem+Griffbrett+eine+feste+Form%2C+die+du+auf+jeden+Grundton+verschieben+kannst.+Nur+beim+Schritt+von+der+g-+auf+die+h-Saite+rutscht+der+h%C3%B6here+Ton+einen+Bund+weiter.%0A%2A%2AFinden%3A%2A%2A+Spiel+den+Grundton+%281%29%2C+dann+den+zweiten+Ton.+%2A%2AH%C3%B6ren%3A%2A%2A+Sing+den+zweiten+Ton%2C+bevor+du+ihn+spielst. | intervall&ton=A&saite=6&h=Alle+Intervalle+ab+A%2C+Grundton+auf+der+E-Saite | intervall&ton=D&saite=5&inter=3,4,5,7,8,9,10,12&text=aus&namen=nein&reihe=gemischt&h=Welches+Intervall+ist+es%3F+Zuerst+spielen+und+h%C3%B6ren%2C+dann+aufschreiben"],
        ["nashville-numbers", 4, 7, "Nashville Numbers", "Nashville Numbers lesen", "eigenekadenz&liste=1+5+6m+4&ton=C | eigenekadenz&liste=1+5+6m+4&ton=G"],
        ["ton-haende", 4, 8, "Ton aus den Händen", "meinen Ton mit den Händen formen: wo und wie stark ich anschlage, wie ich greife und dämpfe"],
        ["note-for-note", 4, 8, "Mit Arrangements arbeiten", "mich in Arrangements und Note-for-Note-Ausgaben selbständig zurechtfinden"],
        ["gestalten", 4, 9, "Musikalisch gestalten", "ein Stück mit Dynamik, Artikulation und Klangfarbe selber gestalten"],
        ["sich-aufnehmen", 4, 9, "Mich aufnehmen", "mich mit dem Handy oder einer DAW aufnehmen und mein Spiel beurteilen"],
        // ---------- Stufe 5 (ausgeblendet) ----------
        ["shell-voicings", 5, 1, "3/7-Akkorde (Shell Voicings)", "3/7-Akkorde (Shell Voicings) spielen", "shell"],
        ["voicings-drop3", 5, 1, "Drop-3-Voicings", "Drop-3-Voicings (m7, 7, maj7, m7b5) mit Umkehrungen spielen", "drop3"],
        ["akkorde-dim-aug", 5, 1, "Verminderte und übermässige Akkorde", "verminderte und übermässige Akkorde spielen", "dimaug"],
        ["akkorde-optionstoene", 5, 1, "Akkorde mit 9, 11 und 13", "Akkorde mit Optionstönen (9, 11, 13) spielen", "option"],
        ["stimmungen-kapo", 5, 1, "Drop-D, offene Stimmungen, Kapo", "Drop-D und offene Stimmungen anwenden, mit Kapodaster arbeiten"],
        ["dur-moll-caged", 5, 2, "Dur und Moll in allen CAGED-Formen", "Dur und Moll in allen CAGED-Formen spielen", "leiter3&form=C,A,G,E,D&sicht=dur | leiter3&form=C,A,G,E,D&sicht=moll"],
        ["chromatik", 5, 2, "Chromatische Tonleiter", "die chromatische Tonleiter spielen und chromatische Durchgänge einsetzen", "chromatik"],
        ["noten-lage5", 5, 2, "Noten in der V. Lage", "in der V. Lage Noten lesen (Umfang E–c'')", "lage5"],
        ["fingersatz-diagonal", 5, 2, "Diagonale Fingersätze", "diagonale Fingersätze mit Lagenwechsel spielen", "diagonal"],
        ["improv-hm-mm", 5, 3, "Mit harmonisch und melodisch Moll improvisieren", "mit harmonisch und melodisch Moll über modale Strukturen improvisieren", "mollarten"],
        ["improv-sekundaerdominanten", 5, 3, "Über Sekundärdominanten improvisieren", "mit Pentatonik, Guide Tone Lines und Arpeggios über Kadenzen mit Sekundärdominanten improvisieren", "sekundaer&zeige=arpeggio | sekundaer&zeige=penta | guide&folge=1maj7,37,6m7,4maj7"],
        ["kirchentonarten", 5, 3, "Kirchentonarten", "die Kirchentonarten herleiten und mit ihnen, vor allem mit Dorisch und Lydisch, über modale Strukturen improvisieren", "modi&ton=D&art=dorisch | modi&ton=F&art=lydisch"],
        ["arpeggios-vierklang", 5, 3, "Vierklangsarpeggios", "Vierklangsarpeggios 7, maj7, m7, m7b5, aug und dim in CAGED-Formen spielen", "arp4"],
        ["vibrato-weit", 5, 4, "Weitere Vibrato-Technik", "eine weitere Vibrato-Technik spielen"],
        ["flageolett-kuenstlich", 5, 4, "Künstliche Flageoletts", "künstliche Flageoletts und Pinch Harmonics spielen"],
        ["bending-anderthalb", 5, 4, "Bendings um 1½ Töne", "Bendings um 1½ Töne spielen"],
        ["bottleneck", 5, 4, "Slide mit Bottleneck", "Slide mit Bottleneck spielen"],
        ["sweeping-tapping", 5, 5, "Sweeping, Economy Picking, Tapping", "Sweeping, Economy Picking, Tapping und den Vibratohebel einsetzen"],
        ["chicken-picking", 5, 5, "Chicken Picking", "Chicken Picking spielen"],
        ["ghost-notes", 5, 6, "Ghost Notes und Phrasierung", "Ghost Notes und Phrasierung gezielt einsetzen"],
        ["grooves-swing-latin", 5, 6, "Swing, Shuffle, Halftime, Latin", "Swing, Shuffle, Halftime und Latin-Grooves spielen", "groove"],
        ["taktarten-ungerade", 5, 6, "Ungerade Taktarten", "in ungeraden Taktarten wie 5/4 und 7/8 spielen", "ungerade"],
        ["transkribieren", 5, 7, "Transkribieren", "ganze Gitarrenparts und Solos transkribieren", "leer&zeilen=6"],
        ["akkordqualitaeten-hoeren", 5, 7, "Akkordqualitäten hören", "Akkordqualitäten (maj7, m7, 7, m7b5) nach Gehör unterscheiden"],
        ["blattspiel", 5, 7, "Vom Blatt spielen", "vom Blatt einfache Melodien und Rhythmen spielen", "rhythmusbau&fig=ta,tate,tagatege,triole,tage,synkope&zeilen=4"],
        ["eigener-sound", 5, 8, "Eigener Sound", "meinen eigenen Sound für Begleitung, Riff und Solo aufbauen"],
        ["begleiten-stilgerecht", 5, 8, "Stilgerecht begleiten", "Stile wie Jazz, Funk, Rock und Pop stilgerecht begleiten"],
        ["band-eigene-version", 5, 8, "Band: eigene Version", "in einer Bandprobe nach Leadsheet eine eigene Version mitgestalten"],
        ["jam-standards", 5, 8, "Jamsession: Standards", "an der Jamsession Standards und Jam-Stücke nach Leadsheet spontan begleiten und solieren und auf die Mitspielenden reagieren"],
        ["song-schreiben", 5, 9, "Song schreiben", "einen Song schreiben oder arrangieren", "folge | linien"],
        ["aufnehmen-mischen", 5, 9, "Aufnehmen und mischen", "einen Gitarrenpart aufnehmen und mischen (DAW)"],
        // ---------- Stufe 6 (ausgeblendet) ----------
        ["voicings-drop2", 6, 1, "Drop-2-Voicings", "Drop-2-Voicings (m7, 7, maj7, m7b5) mit Umkehrungen spielen"],
        ["noten-lage7", 6, 2, "Noten in der VII. Lage", "in der VII. Lage Noten lesen (Umfang E–e'')", "lage2&lage=7"],
        ["drei-noten-pro-saite", 6, 2, "3 Noten pro Saite", "Tonleitern mit 3 Noten pro Saite in allen 7 Fingersätzen spielen"],
        ["improv-zwei-fuenf-eins", 6, 3, "Über II–V–I improvisieren", "mit Dorisch und Mixolydisch über Kadenzen mit Sekundärdominanten und Related Two's (II–V–I) improvisieren", "eigenekadenz&liste=3m7+67+2m7+57+1maj7&zeige=tonleiter&form=A"],
        ["improv-alteriert", 6, 3, "Mit alterierten Skalen improvisieren", "mit alterierten Skalen (HM5, MM5, Alt, HTGT) über alterierte Sekundärdominanten improvisieren, zuerst isoliert, dann in Kadenzen"],
        ["arpeggios-optionstoene", 6, 3, "Arpeggios mit Optionstönen", "Arpeggios aus harmonisch und melodisch Moll und Arpeggios mit Optionstönen spielen"],
        ["modal-interchange", 6, 3, "Modal Interchange", "Modal Interchange und die Modi von harmonisch und melodisch Moll anwenden"],
        ["real-book", 6, 7, "Real Book vom Blatt", "Jazz-Standards aus dem Real Book vom Blatt begleiten und die Melodie spielen"],
        ["besetzungen", 6, 8, "In jeder Besetzung reagieren", "in verschiedenen Besetzungen spontan reagieren und interagieren"],
        ["jam-leiten", 6, 8, "Jamsession oder Band leiten", "eine Jamsession oder Band leiten: Stücke ansagen, Form und Solos einteilen, Zeichen geben"],
        ["band-arrangieren", 6, 9, "Für Band schreiben", "eigene Stücke und Arrangements für eine Band schreiben und leiten"]
    ].map(function (x) { return { id: x[0], stufe: x[1], bereich: x[2], name: x[3], text: x[4], blatt: x[5] || "" }; });
    var LISTE = ALLE.filter(function (z) { return z.stufe <= STUFEN.length; });   // was Karte, Auswahl, Sammelbuch und Würfel zeigen
    var ALT = {};   // frühere Kennungen: { "alte-kennung": "neue-kennung" }

    function ziel(id) { id = ALT[id] || id; return ALLE.filter(function (z) { return z.id === id; })[0] || null; }
    // Link zum Arbeitsblatt eines Ziels, "" = keines
    function link(z) {
        if (!z.blatt || /^(https:|blatt\.html)/.test(z.blatt)) return z.blatt;
        return "blatt.html#bau=1&titel=" + encodeURIComponent(z.name) + z.blatt.split(" | ").map(function (m) { return "&m=" + encodeURIComponent("thema=" + m); }).join("");
    }
    function finden(f) {   // f = { stufe, bereich, suche, mitBlatt }, alles freiwillig; Suche: jedes Wort muss vorkommen
        var worte = (f.suche || "").toLowerCase().split(/\s+/).filter(Boolean);
        return LISTE.filter(function (z) {
            var t = (z.name + " " + z.text + " " + BEREICHE[z.bereich - 1].name).toLowerCase();
            return (!f.stufe || z.stufe === f.stufe) && (!f.bereich || z.bereich === f.bereich) && (!f.mitBlatt || z.blatt) && worte.every(function (w) { return t.indexOf(w) >= 0; });
        });
    }
    // ---------- Lernstand: Teil «lernziele» der Übemappe (Format: MAPPE.md) ----------
    //   { version: 1, ziele: { kennung: { stand: "dran" | "sitzt", seit: Zeit } }, verlauf: [ { zeit, ziel, stand } ] }
    //   Was nicht dasteht, ist «neu». Unbekannte Kennungen bleiben in der Datei erhalten.
    var STAENDE = [["neu", "neu"], ["dran", "dran"], ["sitzt", "sitzt"]];
    function leererTeil() { return { version: 1, ziele: {}, verlauf: [] }; }
    function objekt(x) { return x && typeof x === "object" && !Array.isArray(x) ? x : {}; }
    function staende(teil) {   // → { kennung: { stand, seit } }, nur gültige Einträge, frühere Kennungen übersetzt
        var aus = {}, z = objekt(objekt(teil).ziele);
        Object.keys(z).forEach(function (id) { var x = ziel(id), e = z[id]; if (x && e && (e.stand === "dran" || e.stand === "sitzt") && (x.id === id || !z[x.id])) aus[x.id] = { stand: e.stand, seit: e.seit }; });
        return aus;
    }
    function gleicherTag(a, b) { return new Date(a).toDateString() === new Date(b).toDateString(); }
    // Stand ändern. Im Verlauf steht je Ziel und Tag höchstens ein Eintrag: Hin und her tippen hinterlässt keine Spuren.
    function setzen(teil, id, stand) {
        teil.ziele = objekt(teil.ziele); if (!Array.isArray(teil.verlauf)) teil.verlauf = [];
        var jetzt = new Date().toISOString();
        Object.keys(ALT).forEach(function (a) { if (ALT[a] === id) delete teil.ziele[a]; });
        if (stand === "neu") delete teil.ziele[id]; else teil.ziele[id] = { stand: stand, seit: jetzt };
        teil.verlauf = teil.verlauf.filter(function (v) { return !(v && v.ziel === id && gleicherTag(v.zeit, jetzt)); });
        var davor = teil.verlauf.filter(function (v) { return v && v.ziel === id; }).pop();
        if ((davor ? davor.stand : "neu") !== stand) teil.verlauf.push({ zeit: jetzt, ziel: id, stand: stand });
        else if (davor && stand !== "neu") teil.ziele[id].seit = davor.zeit;   // wieder wie vorher: altes Datum behalten
    }
    // Zahlen für eine Liste von Zielen: { sitzt, dran, neu }
    function zaehlen(st, liste) {
        var n = { neu: 0, dran: 0, sitzt: 0 }; liste.forEach(function (z) { n[st[z.id] ? st[z.id].stand : "neu"]++; }); return n;
    }
    // Alle Ziele mit diesem Stand, das neuste zuerst
    function mitStand(st, stand) {
        return ALLE.filter(function (z) { return st[z.id] && st[z.id].stand === stand; }).sort(function (a, b) { return String(st[b.id].seit).localeCompare(String(st[a.id].seit)); });
    }
    return { STAENDE: STAENDE, leererTeil: leererTeil, staende: staende, setzen: setzen, zaehlen: zaehlen, mitStand: mitStand, STUFEN: STUFEN, BEREICHE: BEREICHE, LISTE: LISTE, ALT: ALT, ziel: ziel, link: link, finden: finden };
})();
if (typeof module !== "undefined") module.exports = LERNZIELE;
