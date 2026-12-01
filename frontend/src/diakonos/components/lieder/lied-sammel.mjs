/**
 * LIED-SAMMEL (Manuel 01.12.) — mehrere Lieder markieren und EINE Aktion auf
 * alle anwenden. Reine Logik: Auswahl, Aktionsliste, Texte. Was erlaubt ist
 * und was sich wirklich ändert, entscheidet der Server
 * (`diakronos.psalmos.api.liedsammel.update_lieder_sammel`).
 */

export const SAMMELAKTION = 'diakronos.psalmos.api.liedsammel.update_lieder_sammel'
/** Wie am Server (`liedsammel.MAX_LIEDER`). */
export const MAX_LIEDER = 200
export const RECHTE_STATUS = ['Ungeklärt', 'Gemeinfrei', 'Lizenz vorhanden', 'Lizenz nötig']

/**
 * Was sich im Stapel sinnvoll ändern lässt. Titel, Nummer und Strophen
 * gehören zum einzelnen Lied und stehen hier bewusst nicht.
 * `eingabe`: 'auswahl' (feste Liste), 'freitext' (Vorschläge + neuer Name),
 * 'liedgruppe' (Auswahl einer Liedgruppe) oder '' (nur bestätigen).
 */
export const AKTIONEN = [
  { key: 'rechte_status', label: 'Rechte-Status ändern …', icon: 'schild', eingabe: 'auswahl',
    titel: 'Rechte-Status ändern', feld: 'Neuer Rechte-Status', fehlt: 'einen Rechte-Status', knopf: 'Status setzen' },
  { key: 'streaming_an', aktion: 'streaming', wert: true, label: 'Streaming erlauben', icon: 'freigeben', eingabe: '',
    titel: 'Streaming erlauben', knopf: 'Erlauben' },
  { key: 'streaming_aus', aktion: 'streaming', wert: false, label: 'Streaming nicht erlauben', icon: 'abbrechen', eingabe: '',
    titel: 'Streaming nicht erlauben', knopf: 'Nicht erlauben' },
  { key: 'kategorie_hinzu', label: 'Kategorie ergänzen …', icon: 'hinzufuegen', eingabe: 'freitext',
    titel: 'Kategorie ergänzen', feld: 'Kategorie', fehlt: 'eine Kategorie', knopf: 'Ergänzen' },
  { key: 'anlass_hinzu', label: 'Anlass ergänzen …', icon: 'kalender', eingabe: 'freitext',
    titel: 'Anlass ergänzen', feld: 'Anlass', fehlt: 'einen Anlass', knopf: 'Ergänzen' },
  { key: 'liedgruppe_hinzu', label: 'In Liedgruppe aufnehmen …', icon: 'gruppe', eingabe: 'liedgruppe',
    titel: 'In Liedgruppe aufnehmen', feld: 'Liedgruppe (Projekt, Sammlung, Mappe …)', fehlt: 'eine Liedgruppe', knopf: 'Aufnehmen' },
  { key: 'loeschen', label: 'In den Papierkorb', icon: 'loeschen', eingabe: '', gefahr: true, getrennt: true,
    titel: 'In den Papierkorb legen', knopf: 'In den Papierkorb' },
]

export function aktionZu(key) {
  return AKTIONEN.find((a) => a.key === key) || null
}

/** Die Menüeinträge für `DkAktionen` (label/icon/…) — eine Quelle. */
export function menueEintraege() {
  return AKTIONEN.map((a) => ({ key: a.key, label: a.label, icon: a.icon, gefahr: a.gefahr === true, getrennt: a.getrennt === true }))
}

// ── Auswahl (Liste von Kennungen, Reihenfolge des Markierens) ───────────────

export function umschalten(auswahl = [], name) {
  const liste = Array.isArray(auswahl) ? auswahl : []
  if (!name) return liste
  return liste.includes(name) ? liste.filter((n) => n !== name) : [...liste, name]
}

/** „Alle“ der sichtbaren Liste: sind alle markiert, wird abgewählt — sonst ergänzt. */
export function alleUmschalten(auswahl = [], sichtbare = []) {
  const namen = sichtbare.map((l) => (l && l.name) || l).filter(Boolean)
  const alle = namen.length > 0 && namen.every((n) => auswahl.includes(n))
  if (alle) return auswahl.filter((n) => !namen.includes(n))
  return [...auswahl, ...namen.filter((n) => !auswahl.includes(n))]
}

/** Zustand des Kopf-Häkchens: 'alle' | 'einige' | 'keine'. */
export function alleZustand(auswahl = [], sichtbare = []) {
  const namen = sichtbare.map((l) => (l && l.name) || l).filter(Boolean)
  const treffer = namen.filter((n) => auswahl.includes(n)).length
  if (!namen.length || !treffer) return 'keine'
  return treffer === namen.length ? 'alle' : 'einige'
}

/** Nach dem Neuladen: nur behalten, was es in der Liste noch gibt. */
export function auswahlBereinigen(auswahl = [], sichtbare = []) {
  const namen = new Set(sichtbare.map((l) => (l && l.name) || l))
  return auswahl.filter((n) => namen.has(n))
}

export function liederWort(n) {
  return `${n} ${n === 1 ? 'Lied' : 'Lieder'}`
}

/** Aufruf für den Server aus Aktion + gewähltem Wert; `fehler` = fehlende Angabe. */
export function sammelAufruf(key, auswahl = [], wert = '') {
  const a = aktionZu(key)
  if (!a) return { fehler: 'Diese Aktion gibt es nicht.' }
  if (!auswahl.length) return { fehler: 'Bitte markiere mindestens ein Lied.' }
  if (auswahl.length > MAX_LIEDER) return { fehler: `Höchstens ${MAX_LIEDER} Lieder auf einmal.` }
  let sende = a.wert
  if (a.eingabe) {
    sende = String(wert ?? '').trim()
    if (!sende) return { fehler: `Bitte ${a.fehlt} wählen.` }
  }
  return { parameter: { lieder: [...auswahl], aktion: a.aktion || a.key, wert: sende ?? null } }
}

/** Rückmeldung nach der Aktion — nennt, was sich WIRKLICH geändert hat. */
export function ergebnisText(key, antwort = {}) {
  const n = Number(antwort.geaendert) || 0
  const gesamt = Number(antwort.gewaehlt) || 0
  if (key === 'loeschen') {
    return `${liederWort(n)} im Papierkorb — ${antwort.wiederherstellbar_tage || 7} Tage wiederherstellbar.`
  }
  if (n === 0) return 'Nichts zu ändern — alle markierten Lieder hatten das schon.'
  const rest = gesamt > n ? ` (${gesamt - n} hatten es schon)` : ''
  return `${liederWort(n)} geändert${rest}.`
}
