/**
 * VORL-S2 (Manuel 07.12.) — der Steckbrief einer Planvorlage: vier Sätze, die
 * sagen, was sie tut. Jeder Satz gehört zu einem Schritt des Editors und
 * führt per „ändern“ dorthin. Reine Darstellung.
 */
import { feldPfadListe, wiederholungText } from './editor.mjs'
import { lesbarerName } from './klartext.mjs'

function wannText(definition) {
  const reihen = Array.isArray(definition.terminreihen) && definition.terminreihen.length
    ? definition.terminreihen.map((r) => r?.termine || {})
    : [definition.termine || {}]
  const teile = []
  for (const t of reihen) {
    if (t.abgeleitet) { teile.push('abgeleitete Termine'); continue }
    const regel = wiederholungText(t.regel)
    if (regel) teile.push(regel[0].toLocaleUpperCase('de-DE') + regel.slice(1))
    const feiertage = Array.isArray(t.feiertage) ? t.feiertage.length : 0
    if (feiertage) teile.push(`${feiertage} ${feiertage === 1 ? 'Feiertag' : 'Feiertage'}`)
    if (t.zeitraum) teile.push('jeder Tag eines Zeitraums')
    if (t.kalender) teile.push('Termine aus dem Kalender')
    const manuell = Array.isArray(t.manuell) ? t.manuell.length : 0
    if (manuell) teile.push(`${manuell} von Hand`)
  }
  return teile.length ? teile.join(' · ') : 'Noch keine Termine festgelegt'
}

function werText(definition, gruppen) {
  const gewaehlt = Array.isArray(definition.gruppen) ? definition.gruppen : []
  if (!gewaehlt.length) return 'Alle Personen der Gemeinde'
  const name = (k) => (gruppen || []).find((g) => g?.kennung === k)?.name || k
  return `Personen aus ${gewaehlt.map(name).join(', ')}`
}

function wasText(definition) {
  const felder = Array.isArray(definition.terminreihen) && definition.terminreihen.length
    ? definition.terminreihen.flatMap((r) => r?.felder || [])
    : (definition.felder || [])
  // Blöcke („Gruppe mit Unterfeldern“) sind nur der Rahmen — genannt wird,
  // was darin geplant wird. Ohne Anzeigenamen wird die Kennung lesbar gemacht.
  const namen = feldPfadListe(felder)
    .filter((f) => f.art !== 'gruppe')
    .map((f) => {
      const kennung = String(f.pfad || '').split(/[./:]/).pop()
      return f.name && f.name !== kennung ? f.name : lesbarerName(kennung)
    })
    .filter(Boolean)
  if (!namen.length) return 'Noch nichts zu planen angelegt'
  return namen.length > 5 ? `${namen.slice(0, 5).join(', ')} und ${namen.length - 5} weitere` : namen.join(', ')
}

function wieText(definition) {
  const n = Array.isArray(definition.regeln) ? definition.regeln.length : 0
  if (!n) return 'Ohne Regeln — die Automatik wählt frei'
  return `${n} ${n === 1 ? 'Regel' : 'Regeln'} für die Einteilung`
}

/** @returns {{schritt: string, frage: string, text: string}[]} */
export function steckbrief(definition, gruppen) {
  const d = definition && typeof definition === 'object' ? definition : {}
  return [
    { schritt: 'termine', frage: 'Wann', text: wannText(d) },
    { schritt: 'wer', frage: 'Wer', text: werText(d, gruppen) },
    { schritt: 'felder', frage: 'Was', text: wasText(d) },
    { schritt: 'regeln', frage: 'Wie', text: wieText(d) },
  ]
}
