/**
 * VORL-S3c (Manuel 07.12.) — die Einträge einer eigenen Liste direkt am Feld
 * pflegen („wo wurde die Predigtreihe angelegt, was befüllt sie, wo kann ich
 * es ändern“). Reine Aufbereitung; geschrieben wird über `sammlung_pflegen`.
 */

/** Schlüssel für `provide`/`inject`: `{ plantyp: Ref<string>, stand: Ref<string> }` der gespeicherten Vorlage. */
export const VORLAGE_ORT = Symbol('pr-vorlage-ort')

/** Die Liste aus den Stammdaten — `null`, wenn sie dort (noch) nicht steht. */
export function listeAus(stammdaten, schluessel) {
  const liste = (stammdaten?.sammlungen || []).find((s) => s?.schluessel === schluessel)
  if (!liste) return null
  const eintraege = (liste.eintraege || [])
    .filter((e) => e && e.kennung)
    .map((e) => ({ id: String(e.kennung), titel: String(e.titel || ''), aktiv: e.aktiv !== false, reihenfolge: Number(e.reihenfolge) || 0 }))
    .sort((a, b) => a.reihenfolge - b.reihenfolge || a.id.localeCompare(b.id))
  return { schluessel, name: String(liste.name || schluessel), eintraege }
}

function zeile(e) {
  return { id: e.id, daten: { titel: e.titel }, reihenfolge: e.reihenfolge, aktiv: e.aktiv }
}

/** Neuer Eintrag ans Ende. */
export function anlegeAnfrage(titel, eintraege) {
  const letzte = (eintraege || []).reduce((m, e) => Math.max(m, e.reihenfolge), 0)
  return [{ daten: { titel: String(titel || '').trim() }, reihenfolge: letzte + 1, aktiv: true }]
}

/** Titel oder „aktiv“ eines Eintrags ändern. */
export function aenderAnfrage(eintrag, aenderung) {
  return [zeile({ ...eintrag, ...aenderung })]
}

/** Eintrag um eine Stelle verschieben: die zwei Nachbarn tauschen ihre Reihenfolge. */
export function tauschAnfrage(eintraege, index, delta) {
  const ziel = index + (delta < 0 ? -1 : 1)
  const a = eintraege?.[index]
  const b = eintraege?.[ziel]
  if (!a || !b) return []
  // Gleiche Reihenfolge-Werte (Altbestand) würden beim Tausch nichts ändern.
  const ra = a.reihenfolge === b.reihenfolge ? b.reihenfolge + (delta < 0 ? -1 : 1) : b.reihenfolge
  return [zeile({ ...a, reihenfolge: ra }), zeile({ ...b, reihenfolge: a.reihenfolge })]
}
