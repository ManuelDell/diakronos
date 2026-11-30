/**
 * UX2e — Symbol-Vorrat für Menüeinträge (eine Strichfamilie).
 *
 * Bewusst eine eigene .mjs-Datei und NICHT im `<script setup>` von
 * DkSymbol.vue: eine SFC mit `<script setup>` darf nichts exportieren
 * (@vue/compiler-sfc bricht sonst ab). Hier liegt der Vorrat, dort nur das
 * Zeichnen; die Node-Tests prüfen jeden in den Seiten benutzten Namen gegen
 * diese Liste.
 *
 * Alle Pfade stammen aus lucide (ISC-Lizenz), 24er-Raster, Strichstärke 2.
 *   p = Pfade (je Pfad ein Eintrag), c = Kreise [cx, cy, r]
 */
export const SYMBOLE = {
  // Bearbeiten (Stift)
  bearbeiten: { p: ['M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z'] },
  // Sehen / Profil öffnen
  ansehen: { p: ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z'], c: [[12, 12, 3]] },
  // Teilen / weitergeben
  teilen: { p: ['M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7', 'M16 6l-4-4-4 4', 'M12 2v13'] },
  // Nachricht (Briefumschlag)
  nachricht: { p: ['M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z', 'm22 7-10 6L2 7'] },
  // Antworten (Pfeil zurück) — CHAT-3a-5: Eintrag „Antworten“ im Handy-Menü
  // der Nachricht; dieselbe Strichfamilie wie alle anderen Menüsymbole.
  antworten: { p: ['M9 14 4 9l5-5', 'M4 9h10a6 6 0 0 1 0 12h-3'] },
  // Melden (Fähnchen) — CHAT-6-UI: Eintrag „Melden“ im Handy-Menü der
  // Nachricht und Symbol in der Desktop-Aktionszeile (lucide „flag“).
  melden: { p: ['M4 22V4', 'M4 4h11l-1.5 3.5L15 11H4'] },
  // Gruppe / Personen
  gruppe: { p: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M22 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'], c: [[9, 7, 4]] },
  // Kalender
  kalender: { p: ['M8 2v4', 'M16 2v4', 'M3 10h18', 'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z'] },
  // Erneut versuchen (Kreispfeil)
  erneut: { p: ['M3 12a9 9 0 1 0 3-6.7L3 8', 'M3 3v5h5'] },
  // Herunterladen
  herunterladen: { p: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'm7 10 5 5 5-5', 'M12 15V3'] },
  // Entfernen (aus etwas heraus): Tür mit Pfeil — „Aus Gruppe entfernen"
  entfernen: { p: ['M14 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3', 'M10 8l-4 4 4 4', 'M6 12h9'] },
  // Löschen (dauerhaft): Mülleimer
  loeschen: { p: ['M3 6h18', 'M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2', 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6', 'M10 11v6', 'M14 11v6'] },
  // Rolle ändern (Ebenen)
  rolle: { p: ['M12 2 2 7l10 5 10-5-10-5Z', 'm2 17 10 5 10-5', 'm2 12 10 5 10-5'] },
  // Notiz / Text
  notiz: { p: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z', 'M14 2v6h6', 'M8 13h8', 'M8 17h5'] },
  // Kopie
  kopie: { p: ['M8 8h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V8Z', 'M4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2'] },
  // Wartung (Schlüssel)
  wartung: { p: ['m14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z'] },
  // Freigeben (Haken)
  freigeben: { p: ['M21.8 10A10 10 0 1 1 17 3.34', 'm9 12 2 2 4-4'] },
  // Prüfen (Lupe)
  pruefen: { p: ['m21 21-4.35-4.35'], c: [[11, 11, 8]] },
  // A10-N2 (Review 09.11., Punkt 4): Haken OHNE Kreis — für den Menüpunkt
  // „… ist dein Standard“. Vorher stand dort die Lupe (`pruefen`), die in
  // diesem Menü nach „Prüfen“ aussah. Dieselbe Strichfamilie (lucide „check“).
  haekchen: { p: ['M20 6 9 17l-5-5'] },
  // Abbrechen (X)
  abbrechen: { p: ['M18 6 6 18', 'M6 6l12 12'] },
  // UX3i (A4): Schreibrecht in der Kalenderauswahl — „Eintragen erlaubt“ nur
  // als dezentes Symbol mit Tooltip, nicht als Text in jeder Zeile.
  stift: { p: ['M12 20h9', 'M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z'] },
  // UX3i (A4): Pfeil „Prüfen ›“ in der rechten Spalte.
  weiter: { p: ['M9 6l6 6-6 6'] },
  zurueck: { p: ['M15 6l-6 6 6 6'] },

  // UX3f — Suchen (Lupe) für die Suchzeile der Befehlspalette. Gleiche
  // Strichfamilie wie alle übrigen Symbole (lucide, ISC).
  suchen: { p: ['m21 21-4.35-4.35'], c: [[11, 11, 8]] },
  // UX3f — Hinzufügen (Plus) für die Aktionen „Termin anlegen“ /
  // „Person anlegen“.
  hinzufuegen: { p: ['M12 5v14', 'M5 12h14'] },
  // UX3j (Entwurf A3): „Filter“ in der Kopfzeile von „Personen“ — Trichter,
  // dieselbe Strichfamilie (lucide, ISC).
  filter: { p: ['M22 3H2l8 9.46V19l4 2v-8.54L22 3Z'] },
  // UX3j (Entwurf A3): „Person anlegen“ — Person mit Plus (lucide
  // „user-plus“), damit der Primärknopf in allen Reitern dasselbe Zeichen
  // trägt.
  'person-plus': {
    p: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
      'M22 21v-2a4 4 0 0 0-3-3.87',
      'M19 8v6',
      'M22 11h-6'],
    c: [[9, 7, 4]],
  },
  // A11 (Entwurf „A11 Mobil Termin“): die Zeilen des Termin-Blatts tragen
  // Symbole — Uhr (Zeit), Ort (Pin) und Gruppe (`gruppe`, schon oben).
  // Auch diese beiden stammen aus lucide (ISC), 24er-Raster, Strichstärke 2.
  uhr: { p: ['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z', 'M12 6v6l4 2'] },
  // Pin/Marker: Nadel mit AUSGESTANZTEM Kreis (siehe GEFUELLT), damit die
  // Mitte leer bleibt wie in der übrigen Strichfamilie.
  ort: {
    p: ['M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0Z',
      'M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z'],
  },
  // „Weitere Aktionen“ (drei Punkte) — Entwurf A11 setzt das ⋯ in die Kopfzeile
  // des Blattes. Bisher kam es als Textzeichen; als Symbol sitzt es auf der
  // Textlinie wie jedes andere Zeichen (Auflage Manuel 04.11.).
  mehr: {
    p: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'],
  },
  // CHAT-7b-UI: eine RUNDE (drei Personen im Kreis, lucide „users-round“) —
  // sie steht in der Gesprächsliste vor dem Namen einer Runde, damit Runde,
  // Gruppe (zwei Personen) und 1:1 auf einen Blick zu unterscheiden sind.
  runde: {
    p: ['M18 21a8 8 0 0 0-16 0', 'M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3'],
    c: [[10, 8, 5]],
  },
  // CHAT-12b: „Datei anhängen“ (lucide „paperclip“) — der Knopf in der
  // Eingabezeile. Waagerecht gezeichnet wie im Vorrat (24er-Raster, Strich 2).
  klammer: {
    p: ['M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48'],
  },
  // CHAT-H1: „Senden“ (lucide „send“) — der runde Knopf der Eingabezeile.
  senden: {
    p: ['M22 2 11 13', 'M22 2 15 22l-4-9-9-4 20-7Z'],
  },
  // CHAT-H1: „Umfrage“ (lucide „bar-chart“) — Eintrag im „+“ der Eingabezeile.
  umfrage: {
    p: ['M6 20V10', 'M12 20V4', 'M18 20v-6'],
  },
  // CHAT-12b: „Ton/Audio“ (lucide „music“) — Dateizeile einer Audio-Datei in
  // der Blase und in der offenen Anhangsliste.
  ton: {
    p: ['M9 18V5l12-2v13', 'M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', 'M18 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z'],
  },
  // CHAT-12b: „Bild“ (lucide „image“) — Dateizeile/Platzhalter eines Bildes.
  bild: {
    p: ['M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z', 'M8 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z', 'm21 15-5-5L5 21'],
  },
  // DATEIEN-4: „Anpinnen“ (lucide „pin“) — Datei oben in der Liste anheften.
  pin: {
    p: ['M12 17v5', 'M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1Z'],
  },
  // DATEIEN-4: „Datei“ (lucide „file-text“) — Zeile einer Datei ohne Bild/Ton.
  datei: {
    p: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z', 'M14 2v6h6', 'M8 13h8', 'M8 17h5'],
  },
  // EINST-ORDNUNG: Gruppenköpfe der Einstellungen (lucide „user“, „home“,
  // „shield-check“, „sliders-horizontal“).
  person: { p: ['M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2'], c: [[12, 7, 4]] },
  haus: { p: ['M3 10.5 12 3l9 7.5', 'M5 9v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9', 'M10 21v-6h4v6'] },
  schild: { p: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z', 'm9 12 2 2 4-4'] },
  regler: { p: ['M3 7h9', 'M16 7h5', 'M3 17h5', 'M12 17h9'], c: [[14, 7, 2], [10, 17, 2]] },
}

/**
 * Symbole, deren Pfade AUSGESTANZT werden (`fill-rule: evenodd`): ein zweiter
 * Pfad innerhalb des ersten bleibt leer, statt ihn zu füllen. Nur dort nötig,
 * wo zwei geschlossene Formen zusammenspielen (z. B. `ort`).
 */
export const GEFUELLT = Object.freeze(['ort'])

/** Alle verfügbaren Symbolnamen — für die Node-Tests. */
export const SYMBOLNAMEN = Object.keys(SYMBOLE)

export default SYMBOLE
