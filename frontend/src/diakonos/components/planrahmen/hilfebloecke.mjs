/**
 * VORL-UX1 (Manuel 07.12.) — die Erklärungen der Vorlagen-Blöcke.
 *
 * Sie erscheinen am „i“ neben der Überschrift (`PrHilfe.vue`), beim
 * Überfahren, bei Tastaturfokus und auf Tippen. Fest ausgeschriebene
 * Erklärtexte gibt es im Editor nicht mehr — was hier steht, stand vorher als
 * Absatz über dem jeweiligen Block.
 *
 * Form je Block:
 *   titel      Überschrift des Blocks
 *   text       ein bis zwei Sätze, worum es geht
 *   schaubild  optional: Kennung eines Bildes aus `PrSchaubild.vue`
 *   tabelle    optional: { kopf: [..], zeilen: [[..], ..] }
 *   zusatz     optional: ein Nachsatz unter Bild/Tabelle
 */
export const HILFEBLOECKE = Object.freeze({
  grunddaten: {
    titel: 'Grunddaten',
    text: 'Die Vorlage beschreibt einmal, wie ein Dienstplan aufgebaut ist. Aus ihr entstehen danach beliebig viele Pläne, jeweils für einen Zeitraum.',
    schaubild: 'ablauf',
    zusatz: 'Die Vorlage enthält keine Namen und keine Daten. Was im Plan von Hand gesetzt wird, überschreibt die Automatik nie.',
  },
  personenpool: {
    titel: 'Personen aus Gruppen',
    text: 'Mit einer Auswahl können nur noch Mitglieder dieser Gruppen eingeplant werden; die Planer sehen nur diese Personen. Ohne Auswahl gilt: alle Personen.',
  },
  termine: {
    titel: 'Termine',
    text: 'Woher die Zeilen des Plans kommen. Die Quellen lassen sich mischen.',
    tabelle: {
      kopf: ['Quelle', 'Wofür'],
      zeilen: [
        ['Wiederholung', 'jeden Sonntag, jeden zweiten Freitag'],
        ['Zeitraum', 'jeder Tag zwischen zwei Daten (Freizeit)'],
        ['Kalender', 'Termine, die schon im Kalender stehen'],
        ['Feiertage', 'Karfreitag, Himmelfahrt …'],
        ['Von Hand', 'einzelne Sondertermine'],
      ],
    },
    zusatz: 'Ausnahmen streichen Termine wieder, als Datumsliste oder an Feiertagen.',
  },
  abgeleitet: {
    titel: 'Abgeleitete Termine',
    text: 'Diese Termine leiten sich aus einer anderen Reihe ab, zum Beispiel die Probe zwei Tage vor dem Gottesdienst. Ändert sich der Ursprungstermin, zieht diese Reihe nach.',
  },
  feiertage: {
    titel: 'Feiertage als Termine',
    text: 'Jeder ausgewählte Feiertag wird Termin und setzt zugleich einen Anlass gleichen Namens.',
  },
  felder: {
    titel: 'Felder',
    text: 'Ein Feld ist eine Spalte im Plan. Je Termin wird jedes Feld einmal besetzt.',
    schaubild: 'plan',
    tabelle: {
      kopf: ['Art', 'Inhalt'],
      zeilen: [
        ['Person / Personen', 'wer bestimmte Kriterien erfüllt'],
        ['Team', 'eine ganze Gruppe'],
        ['Eintrag', 'etwas aus einer Liste: Lied, Thema'],
        ['Text, Zahl, Datum, Auswahl', 'freie Angabe'],
        ['Gruppe mit Unterfeldern', 'mehrere Felder als Block'],
        ['Ablauf', 'frei sortierbare Liste'],
      ],
    },
  },
  kriterien: {
    titel: 'Wer kommt in Frage?',
    text: 'Kriterien sind ein Filter und keine Namensliste. Wer neu in die Gruppe kommt, ist automatisch dabei.',
    schaubild: 'trichter',
    zusatz: 'Kriterien: Gruppe oder Untergruppe, Angabe an der Person, Anmeldung, bestimmte Person — verknüpft mit UND, ODER, NICHT.',
  },
  fuellen: {
    titel: 'Wie wird das Feld gefüllt?',
    text: 'Die Automatik schlägt vor, der Planer entscheidet.',
    tabelle: {
      kopf: ['Auswahl', 'Wirkung'],
      zeilen: [
        ['Automatisch', 'Personen, Teams, Einträge: beste Wahl nach Regeln. Sonst von Hand.'],
        ['manuell', 'bleibt leer, bis jemand es setzt'],
        ['reihum', 'Personen der Reihe nach'],
        ['der Reihe nach', 'Einträge in Listenreihenfolge'],
        ['vorbelegen', 'Wert aus einem anderen Feld'],
        ['optimieren', 'beste Wahl nach Regeln, ausdrücklich'],
      ],
    },
  },
  anlaesse: {
    titel: 'Anlässe',
    text: 'Ein Anlass markiert einzelne Termine (Abendmahl, Kinderchor, Erntedank). Er kann Felder ausblenden, zusätzliche Felder zeigen oder eigene Regeln steuern.',
    zusatz: 'Ein Feiertag setzt seinen Anlass von selbst.',
  },
  regeln: {
    titel: 'Regeln',
    text: 'Für jedes Feld jedes Termins streichen Muss-Regeln Kandidaten, Sollte-Regeln sortieren die übrigen.',
    schaubild: 'automatik',
    tabelle: {
      kopf: ['Stufe', 'Bei Verstoß'],
      zeilen: [
        ['muss', 'wird nie automatisch verletzt; von Hand gesetzt: Fehler'],
        ['sollte', 'möglichst erfüllt, sonst Warnung'],
        ['Hinweis', 'wird nur angezeigt'],
      ],
    },
  },
  ansichten: {
    titel: 'Ansichten',
    text: 'Eine Ansicht ist eine Ausgabe des Plans: Aushang, Liste für die Leitung, Programmheft. In Formatvorlagen stehen Platzhalter in geschweiften Klammern.',
    tabelle: {
      kopf: ['Du schreibst', 'Im Plan steht'],
      zeilen: [
        ['{eintrag.titel}', 'Titel des Eintrags'],
        ['{dirigent.kuerzel}', 'Kürzel der Person im Feld'],
        ['{termin.datum}', 'Datum des Termins'],
        ['{gaeste: + {gaeste.vorname}}', 'Text nur, wenn „gaeste“ gefüllt ist'],
      ],
    },
  },
  versionen: {
    titel: 'Versionen',
    text: 'Jedes Speichern legt eine neue unveränderliche Version an. Bereits vergangene Termine behalten ihre alte Struktur.',
  },
  parameter: {
    titel: 'Planparameter',
    text: 'Parameter sind Platzhalter, die erst der einzelne Plan mit Werten füllt: Zeitraum, Thema, Themenreihe. In der Vorlage heißen sie {parameter.<id>}.',
  },
  angaben: {
    titel: 'Angaben',
    text: 'Angaben beschreiben Personen („spielt Klavier“) oder Listeneinträge (Standard-Dirigent eines Liedes). Eingebaute Angaben wie Kürzel oder Titel müssen nicht angelegt werden.',
  },
  listen: {
    titel: 'Eigene Listen',
    text: 'Benannte Listen, aus denen Felder der Art „Eintrag“ wählen: Bibelarbeiten, Spiele, Predigtreihen. Die Liedliste ist eingebaut.',
    zusatz: 'Umfang „Plan“ gehört zu einem einzelnen Plan und wird beim Vorbereiten befüllt.',
  },
  rollen: {
    titel: 'Benannte Rollen',
    text: 'Eine Rolle legt einmal fest, wer für Felder in Frage kommt, und lässt sich in mehreren Feldern wiederverwenden.',
    schaubild: 'trichter',
  },
  json: {
    titel: 'JSON',
    text: 'Die vollständige Definition als JSON. Gültige Änderungen wirken sofort im Formular; ein ungültiger Text bleibt erhalten und wird nicht verworfen.',
  },
})

/** Ein Block nach Kennung — `null`, wenn es ihn nicht gibt (dann kein „i“). */
export function hilfeblock(id) {
  return HILFEBLOECKE[id] || null
}
