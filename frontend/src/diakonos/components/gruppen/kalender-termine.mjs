/**
 * KAL-TERMINE (DMB-1e26ca39e9fa, Manuel 05.12.) — reine Logik zum Bereich
 * „Termine“ der Kalenderverwaltung: Zeiträume, Datumstext, Auswahl, Meldung.
 * Kein Vue, kein DOM.
 */
export const TERMINE_LISTE = 'diakronos.kronos.api.kalender_termine.get_kalender_termine'
export const TERMINE_SAMMEL = 'diakronos.kronos.api.kalender_termine.update_kalender_termine_sammel'

export const ZEITRAEUME = [
  { value: 'kommend', label: 'Kommende' },
  { value: 'vergangen', label: 'Vergangene' },
  { value: 'alle', label: 'Alle' },
]

const TAGE = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.']

/** „Sa., 12.12.2026 · 10:00“ aus der Wandzeit des Servers (`YYYY-MM-DD HH:MM:SS`).
 *  Bewusst OHNE Zeitzonenrechnung: der Server liefert die Ortszeit der Gemeinde. */
export function terminZeit(start, ganztaegig = false) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(String(start || ''))
  if (!m) return ''
  const tag = TAGE[new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay()]
  const datum = `${tag}, ${m[3]}.${m[2]}.${m[1]}`
  return ganztaegig || !m[4] ? `${datum} · ganztägig` : `${datum} · ${m[4]}:${m[5]}`
}

export function termineWort(n) {
  return `${n} ${n === 1 ? 'Termin' : 'Termine'}`
}

/** Auswahl umschalten — gibt eine NEUE Liste zurück. */
export function umschalten(auswahl, name) {
  const liste = Array.isArray(auswahl) ? auswahl : []
  return liste.includes(name) ? liste.filter((n) => n !== name) : [...liste, name]
}

/** Sind alle sichtbaren Termine markiert? (leere Liste = nein) */
export function alleMarkiert(termine, auswahl) {
  const namen = (termine || []).map((t) => t.name)
  return namen.length > 0 && namen.every((n) => (auswahl || []).includes(n))
}

/** Auswahl auf das beschränken, was noch in der Liste steht. */
export function gueltigeAuswahl(termine, auswahl) {
  const namen = new Set((termine || []).map((t) => t.name))
  return (auswahl || []).filter((n) => namen.has(n))
}

/** Meldung nach einer Sammelaktion. */
export function ergebnisText(antwort, zielTitel = '') {
  const n = Number(antwort?.geaendert) || 0
  if (antwort?.aktion === 'loeschen') {
    return `${termineWort(n)} in den Papierkorb gelegt (${antwort.wiederherstellbar_tage || 7} Tage wiederherstellbar).`
  }
  return `${termineWort(n)} nach „${zielTitel || antwort?.ziel || ''}“ verschoben.`
}
