/**
 * VORL-UX2 (Manuel 07.12.) — „Name wird festgelegt, die Kennung daraus
 * abgeleitet“. Eingegeben wird nur der Name; die Kennung steht klein daneben.
 *
 * Die Kennung folgt dem Namen, solange sie noch nie gespeichert wurde UND
 * niemand sie von Hand geändert hat. Danach bleibt sie fest: Formatvorlagen,
 * Regeln und Bedingungen verweisen auf die Kennung — ein späteres Umbenennen
 * darf nichts brechen.
 */

const UMLAUTE = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' }

/** „Jugend-Themenplan 2“ → „jugend_themenplan_2“ (klein, a–z 0–9 _). */
export function kennungAus(name) {
  return String(name ?? '')
    .toLocaleLowerCase('de-DE')
    .replace(/[äöüß]/g, (z) => UMLAUTE[z])
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

/**
 * Folgt die Kennung dem Namen noch?
 * @param {string} kennung  aktuelle Kennung
 * @param {string} alterName  Name VOR der Änderung
 * @param {(k: string) => boolean} [istGespeichert]  steht die Kennung im gespeicherten Stand?
 */
export function folgtDemNamen(kennung, alterName, istGespeichert) {
  const k = String(kennung ?? '')
  if (k && typeof istGespeichert === 'function' && istGespeichert(k)) return false
  return k === '' || k === kennungAus(alterName)
}

/** Alle Kennungen (`id`, `typ`) eines gespeicherten Standes — beliebig tief. */
export function kennungenAus(stand) {
  const menge = new Set()
  const lauf = (wert) => {
    if (Array.isArray(wert)) { wert.forEach(lauf); return }
    if (!wert || typeof wert !== 'object') return
    for (const [schluessel, inhalt] of Object.entries(wert)) {
      if ((schluessel === 'id' || schluessel === 'typ') && typeof inhalt === 'string' && inhalt) menge.add(inhalt)
      else lauf(inhalt)
    }
  }
  lauf(stand)
  return menge
}

/** Schlüssel für `provide`/`inject`: Prüffunktion „steht im gespeicherten Stand“. */
export const GESPEICHERTE_KENNUNGEN = Symbol('pr-gespeicherte-kennungen')
