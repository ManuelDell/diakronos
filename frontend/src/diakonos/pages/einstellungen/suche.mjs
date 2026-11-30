/**
 * suche.mjs — Einstellungen: Gruppen und Suche (Karte UX3h).
 *
 * Der Entwurf A6 und der Kartentext verlangen:
 *
 *   * die linke Liste in FÜNF Gruppen — Gemeinde · Zugang · Kommunikation ·
 *     Datenschutz · Erweitert (Prinzip N3: 3–7 je Gruppe, Seltenes unten);
 *   * ein Suchfeld OBEN, das sowohl die BEREICHE als auch die FELDNAMEN
 *     filtert (Stichwortliste je Bereich) und zum Feld springt.
 *
 * Diese Datei hält beides ohne Vue und ohne DOM — damit ist die Ordnung im
 * Node-Test prüfbar (`frontend/tests/ux3h-einstellungen-gruppen-suche.test.mjs`):
 * welche Gruppe ein Bereich hat, welche Stichworte er trägt, was ein
 * Suchbegriff trifft und welche Felder ein Bereich hat.
 *
 * GRUNDSÄTZE, die hier als Regel stehen (nicht als Meinung der Seite):
 *
 *   * Ein Eintrag trägt GENAU seine Stichworte — keine erfundenen. Die Liste
 *     ist aus den Feldern und Überschriften des jeweiligen Abschnitts
 *     abgeleitet (Quelle je Eintrag im Kommentar).
 *   * Die Suche ist unscharf im Sinne von „enthält“ (Kleinschreibung,
 *     Umlaute egal), NICHT im Sinne von Tippfehler-Toleranz: ein Suchbegriff,
 *     den niemand eingetippt hat, soll nicht plötzlich alles treffen.
 *   * Kein Bereich erfindet Felder: `FELDER` nennt nur Beschriftungen, die im
 *     Abschnitt wirklich stehen — ein Test vergleicht beides.
 */

/**
 * Die sechs Gruppen (EINST-ORDNUNG, Manuel 30.11.) — nach Zuständigkeit,
 * Persönliches zuerst. `symbol` ist ein Name aus `components/ui/symbole.mjs`
 * und steht vor dem Gruppentitel.
 */
export const GRUPPEN = [
  { id: 'konto', titel: 'Mein Konto', symbol: 'person' },
  { id: 'gemeinde', titel: 'Gemeinde', symbol: 'haus' },
  { id: 'personen', titel: 'Personen & Zugang', symbol: 'runde' },
  { id: 'nachrichten', titel: 'Nachrichten & E-Mail', symbol: 'nachricht' },
  { id: 'daten', titel: 'Daten & Sicherheit', symbol: 'schild' },
  { id: 'system', titel: 'System', symbol: 'regler' },
]

/**
 * Stichworte je Bereich. Sie sind DAS, was die Suche findet, wenn jemand nach
 * einem Feldnamen sucht („SMTP“, „Logo“, „Aufbewahrung“, „Passwort“).
 *
 * Herkunft je Zeile (Abschnittsdatei in pages/einstellungen/):
 *   gemeinde      Gemeinde.vue    — Name, Kurzname, Kontakt, Logo, Anschrift,
 *                                   Telefon, Website, öffentliche Adresse,
 *                                   Willkommenstext, Module
 *   website       Website.vue     — Anbindung des Website-Baukastens
 *   anmeldung     Anmeldung.vue   — Anmeldeverfahren, Authentik, Konten
 *   registrierung Registrierung.vue — Link-Vorgaben, Anmeldeformulare
 *   rollen        RollenRechte.vue — Rollen, Rechte, Verantwortliche
 *   mailversand   Mailversand.vue — SMTP, Absender, Passwort, Testmail
 *   datenschutz   DatenschutzTexte.vue — Einwilligung, Erklärung, Aufbewahrung
 *   datensicherung Datensicherung.vue — Sicherungen, Uhrzeit, Aufbewahrung
 *   papierkorb    Papierkorb.vue   — gelöschte Einträge zurückholen
 *   fristen       Fristen.vue      — Aufbewahrung der Chat-Nachrichten (Fristen)
 *   sperren       Sperren.vue      — eigene Kontaktsperren (CHAT-7b-UI-b)
 *   gestaltung    Gestaltung.vue   — Abstände, Rahmen, Rundungen
 *   dev-modus     DevModus.vue     — Demo-Daten, Befunde, Werkzeuge
 */
export const STICHWORTE = {
  gemeinde: ['Name', 'Kurzname', 'Kontakt', 'E-Mail', 'Logo', 'Anschrift', 'Adresse',
    'Straße', 'PLZ', 'Ort', 'Telefon', 'Website', 'Öffentliche Adresse',
    'Willkommenstext', 'Module', 'Zeitzone'],
  website: ['Website', 'Website-Baukasten', 'Anbindung', 'Veröffentlichen', 'Primo'],
  anmeldung: ['Anmeldung', 'Login', 'Anmeldeverfahren', 'Passwort', 'Authentik',
    'Gruppe', 'Konten', 'Freischalten', 'Sperren'],
  registrierung: ['Registrierung', 'Anmeldelinks', 'Gültigkeitsdauer', 'Formulare',
    'Höchstzahl', 'QR-Code'],
  rollen: ['Rollen', 'Rechte', 'Verantwortliche', 'Bereiche', 'Gruppen', 'Zuweisen'],
  mailversand: ['E-Mail', 'Mailversand', 'SMTP', 'Mailserver', 'Absender',
    'Absenderadresse', 'Benutzername', 'Port', 'Verschlüsselung', 'Testmail',
    'Passwort'],
  datenschutz: ['Datenschutz', 'Einwilligung', 'Datenschutzerklärung',
    'Aufbewahrung', 'Löschung', 'Texte', 'Veröffentlichung'],
  datensicherung: ['Datensicherung', 'Sicherung', 'Backup', 'Automatisch sichern',
    'Uhrzeit', 'Aufbewahrung', 'Wiederherstellen'],
  papierkorb: ['Papierkorb', 'gelöscht', 'zurückholen', 'Wiederherstellen'],
  // CHAT-8-UI: der Abschnitt „Nachrichten aufbewahren“. Die Stichworte sind
  // seine Überschriften und Feldnamen (`pages/einstellungen/Fristen.vue`):
  // zwei Fristen, der Standard, der Rücksetz-Knopf, die festen Fristen.
  // CHAT-12c: dazu die „Höchstgröße je Anhang“ (MB) — sie steht im selben
  // Abschnitt, weil sie eine Grenze der Chat-Inhalte ist.
  fristen: ['Nachrichten aufbewahren', 'Aufbewahrung', 'Fristen', 'Frist', 'Monate',
    'Gruppengespräche', 'Direktnachrichten', 'Runden', 'Standard', 'Chat', 'Nachrichten',
    'Höchstgröße', 'Anhang', 'Anhänge', 'MB'],
  // CHAT-7b-UI-b: der Abschnitt „Gesperrte Personen“ (`Sperren.vue`) — seine
  // Wörter stehen als Überschrift, Einleitung, Leerzustand und Knopf dort.
  // „Nicht mehr anschreiben lassen“ und „Blockieren“ stehen in den
  // Gemeinsam-Texten (`composables/nachrichtenDirekt.mjs`: `SPERR_AKTION`,
  // `SPERR_EINLEITUNG`), die der Abschnitt bindet — deshalb dieselbe eigene
  // Quelle, die der Test unten ebenfalls als „kommt vor“ zählt.
  // Review R1, Punkt 9: „Kontaktsperre“ ist gestrichen — das Wort steht im
  // sichtbaren Text des Abschnitts nirgends. Ein Stichwort, das auf einen
  // Abschnitt zeigt, in dem es nicht vorkommt, führt in die Irre.
  sperren: ['Gesperrte Personen', 'Sperre', 'gesperrt', 'Nicht mehr anschreiben lassen',
    'Aufheben'],
  // CHAT-10b: der Abschnitt „Benachrichtigungen aufs Gerät“. Seine Stichworte
  // sind Überschrift, Schaltername und die Wörter der Sätze
  // (`pages/einstellungen/benachrichtigungen.mjs`): „benachrichtigen“,
  // „Handy“, „Browser“, „Berechtigung“. „Push“ steht bewusst NICHT hier — das
  // Wort kommt im sichtbaren Text des Abschnitts nicht vor (Prinzip: kein
  // Fachjargon), und ein Stichwort ohne Fundstelle führt in die Irre.
  benachrichtigungen: ['Benachrichtigungen', 'benachrichtigen', 'Gerät', 'Handy',
    'Browser', 'Home-Bildschirm', 'Berechtigung', 'gesperrt'],
  // CHAT-R2a: der umgezogene Personenbereich (Chat-Konzept 10.1 Punkt 5). Die
  // Stichworte sind die seiner bestehenden Seite (`pages/Personen.vue`): die
  // vier Reiter und die Werkzeuge der Liste — nichts davon ist erfunden.
  personenverwaltung: ['Personen', 'Personenverwaltung', 'Mitglieder', 'Adressbuch',
    'Liste', 'Anfragen', 'Datenschutz', 'Import', 'anlegen', 'Export',
    'Konto'],
  gestaltung: ['Gestaltung', 'Abstände', 'Rahmen', 'Rundungen', 'Musteransicht',
    'Zurücksetzen'],
  // ABN-3: der Abschnitt „Über Diakronos“ (`UeberDiakronos.vue`). Die
  // Stichworte sind woertlich sein Titel, seine Feldnamen und seine Woerter —
  // „Version“ und „Stand“ stehen dort als Beschriftung, „Update“ und
  // „Rückweg“ im Hinweissatz. „Build“ steht bewusst NICHT hier: das Wort
  // kommt im sichtbaren Text nicht vor („nicht im Build vermerkt“ zaehlt als
  // Fundstelle nur mit dem Wortlaut, der dort steht).
  'ueber-diakronos': ['Über Diakronos', 'Version', 'Stand', 'Git', 'Update', 'Rückweg'],
  'dev-modus': ['Entwicklermodus', 'Dev-Modus', 'Demo-Daten', 'Befunde', 'Werkzeuge'],
}

/**
 * Felder je Bereich — die Ziele, zu denen die Suche springt.
 *
 * `id` ist die Kennung, die der Abschnitt dem Feld gibt (`dk-sprung-…`); der
 * Abschnitt setzt sie selbst (siehe `sprungZiel`), damit die Kennung im
 * Markup steht und nicht nur hier behauptet wird.
 */
export const FELDER = {
  gemeinde: [
    { id: 'name', label: 'Name der Gemeinde', stichworte: ['Name', 'Gemeindename'] },
    { id: 'kurzname', label: 'Kurzname', stichworte: ['Kürzel', 'Kurzname'] },
    { id: 'kontakt-email', label: 'Kontakt-E-Mail', stichworte: ['E-Mail', 'Kontakt'] },
    { id: 'logo', label: 'Logo', stichworte: ['Logo', 'Bild', 'Monogramm'] },
    { id: 'strasse', label: 'Straße und Hausnummer', stichworte: ['Anschrift', 'Straße'] },
    { id: 'plz', label: 'PLZ', stichworte: ['Postleitzahl', 'Anschrift'] },
    { id: 'ort', label: 'Ort', stichworte: ['Anschrift'] },
    { id: 'telefon', label: 'Telefon', stichworte: ['Telefon', 'Rufnummer'] },
    { id: 'website', label: 'Website', stichworte: ['Webseite', 'Internet'] },
    { id: 'oeffentliche-adresse', label: 'Öffentliche Adresse',
      stichworte: ['Adresse', 'URL', 'Links'] },
    { id: 'willkommenstext', label: 'Willkommenstext',
      stichworte: ['Begrüßung', 'Anmeldeseite'] },
  ],
  anmeldung: [
    // Die Feldnamen sind die der Seite: „Unbekannte Personen“ (Auswahl) und
    // „Gruppe in Authentik“ / „Rolle in Diakronos“ (Zuordnungen).
    { id: 'unbekannte-personen', label: 'Unbekannte Personen',
      stichworte: ['Anmeldeverfahren', 'neue Konten', 'Abweisen', 'Freischaltung'] },
    { id: 'authentik-gruppen', label: 'Authentik-Gruppen und Rollen',
      stichworte: ['Authentik', 'Gruppe', 'Rolle', 'Zuordnung'] },
  ],
  registrierung: [
    { id: 'gueltigkeit', label: 'Gültigkeitsdauer (Tage)',
      stichworte: ['Ablauf', 'Gültigkeit'] },
    { id: 'hoechstzahl', label: 'Höchstzahl Anmeldungen', stichworte: ['Maximum'] },
  ],
  mailversand: [
    { id: 'host', label: 'Name des Mailservers', stichworte: ['SMTP', 'Mailserver'] },
    { id: 'verschluesselung', label: 'Verschlüsselung', stichworte: ['TLS', 'SSL'] },
    { id: 'port', label: 'Port', stichworte: ['Port'] },
    { id: 'benutzername', label: 'Benutzername', stichworte: ['Anmeldung', 'Konto'] },
    { id: 'passwort', label: 'Passwort', stichworte: ['Passwort', 'Postfach'] },
    { id: 'absender', label: 'Absenderadresse', stichworte: ['Absender', 'E-Mail'] },
    { id: 'absendername', label: 'Absendername', stichworte: ['Absender'] },
    { id: 'testmail', label: 'Testmail', stichworte: ['Test', 'Probe'] },
  ],
  datenschutz: [
    { id: 'einwilligung', label: 'Einwilligungstext', stichworte: ['Einwilligung'] },
    { id: 'datenschutzerklaerung', label: 'Datenschutzerklärung',
      stichworte: ['Erklärung', 'DSGVO'] },
    { id: 'aufbewahrung', label: 'Hinweis zur Aufbewahrung', stichworte: ['Aufbewahrung'] },
    { id: 'veroeffentlichung', label: 'Veröffentlichung', stichworte: ['veröffentlichen'] },
  ],
  // Die Beschriftungen sind die der Seite (`Fristen.vue`, Feldtitel). Die
  // Sprungmarken setzt der Abschnitt selbst: `anker="gruppe"`/`"direkt"`.
  // CHAT-12c: drittes Feld „Höchstgröße je Anhang“ (`anker="anhang"`).
  fristen: [
    { id: 'gruppe', label: 'Gruppengespräche',
      stichworte: ['Fristen', 'Aufbewahrung', 'Chat', 'Gruppe', 'Monate'] },
    { id: 'direkt', label: 'Direktnachrichten',
      stichworte: ['Fristen', 'Aufbewahrung', 'Chat', 'Direktnachricht', 'Runden', 'Monate'] },
    { id: 'anhang', label: 'Höchstgröße je Anhang',
      stichworte: ['Anhang', 'Anhänge', 'Größe', 'MB', 'Chat', 'Höchstgröße'] },
  ],
  datensicherung: [
    { id: 'automatisch', label: 'Täglich automatisch sichern', stichworte: ['Automatik'] },
    { id: 'uhrzeit', label: 'Uhrzeit', stichworte: ['Uhrzeit', 'Zeitpunkt'] },
    { id: 'aufbewahrungstage', label: 'Sicherungen aufbewahren für',
      stichworte: ['Aufbewahrung', 'Frist'] },
  ],
  gestaltung: [
    { id: 'abstaende', label: 'Abstände', stichworte: ['Abstand', 'Skala'] },
    { id: 'rahmen', label: 'Rahmen', stichworte: ['Rahmenbreite'] },
    { id: 'rundungen', label: 'Rundungen', stichworte: ['Eckenradius', 'Radius'] },
  ],
}

/** Kleinschreibung + Umlaute aufgelöst — „Öffentliche“ == „oeffentliche“. */
export function normalisiere(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
}

/** Enthält `text` den Suchbegriff `begriff` (beide normalisiert)? */
export function enthaelt(text, begriff) {
  const n = normalisiere(begriff).trim()
  if (!n) return false
  return normalisiere(text).includes(n)
}

/**
 * Felder eines Bereichs, die auf den Suchbegriff passen.
 * Leerer Begriff → leere Liste (die Seite zeigt dann den ganzen Abschnitt).
 */
export function trefferFelder(bereichId, begriff) {
  const felder = FELDER[bereichId] || []
  if (!normalisiere(begriff).trim()) return []
  return felder.filter((f) => enthaelt([f.label, f.id, ...(f.stichworte || [])].join(' '), begriff))
}

/**
 * Bereiche, die auf den Suchbegriff passen — über Stichworte UND Felder.
 * Ergebnis: Map id → { bereich, felder } in der Reihenfolge der Gruppen.
 */
export function trefferBereiche(abschnitte, begriff) {
  const out = new Map()
  if (!normalisiere(begriff).trim()) return out
  for (const a of abschnitte) {
    const felder = trefferFelder(a.id, begriff)
    const stichworte = (STICHWORTE[a.id] || []).join(' ')
    if (felder.length || enthaelt([a.label, stichworte].join(' '), begriff)) {
      out.set(a.id, { bereich: a, felder })
    }
  }
  return out
}

/** Felder in der Reihenfolge des Entwurfs (leere Gruppen fallen weg). */
export function gruppiere(abschnitte) {
  const out = GRUPPEN.map((g) => ({ ...g, eintraege: [] }))
  const nach = new Map(out.map((g) => [g.id, g]))
  for (const a of abschnitte) {
    const ziel = nach.get(a.gruppe) || nach.get('system')
    ziel.eintraege.push(a)
  }
  return out.filter((g) => g.eintraege.length)
}
