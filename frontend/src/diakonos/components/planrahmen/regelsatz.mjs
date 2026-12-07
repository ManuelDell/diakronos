/**
 * VORL-S4 (Manuel 07.12.) — Regeln lesen sich als Sätze:
 * „Gastprediger predigen höchstens 2× im Monat.“ Reine Darstellung; die
 * Einstellungen selbst stehen weiter im Formular der Regel („ändern“).
 */
import { lesbarerName } from './klartext.mjs'
import { kriterienText } from './feldklartext.mjs'

const ZEITRAUM = { woche: 'in der Woche', monat: 'im Monat', quartal: 'im Quartal', jahr: 'im Jahr', plan: 'im Plan' }
const ORDNUNG = { 1: '1.', 2: '2.', 3: '3.', 4: '4.', '-1': 'letzten' }

function feldName(pfad, kontext) {
  const treffer = (kontext?.feldPfade || []).find((f) => f.pfad === pfad)
  const letzte = String(pfad || '').split(/[./:]/).pop()
  return (treffer?.name && treffer.name !== letzte ? treffer.name : lesbarerName(letzte)) || 'Feld'
}

/** Wen die Regel betrifft — „Personen mit Angabe „gast““ oder „Alle“. */
function wer(regel, kontext) {
  if (regel.person) return String(regel.person)
  if (regel.team) return `Team „${regel.team}“`
  const text = kriterienText(regel.rolle, kontext)
  if (text) return `Personen ${text}`
  if (regel.feld) return `Wer bei „${feldName(regel.feld, kontext)}“ eingeteilt ist,`
  return 'Jede Person'
}

function musterText(muster) {
  if (typeof muster === 'string') return muster
  if (muster && typeof muster === 'object') {
    if (muster.termin_im_monat !== undefined) return `am ${ORDNUNG[muster.termin_im_monat] || muster.termin_im_monat + '.'} Termin im Monat`
    if (muster.termin_nr?.jede) return `an jedem ${muster.termin_nr.jede}. Termin`
    if (Array.isArray(muster.wochentag)) return `nur ${muster.wochentag.join('/')}`
  }
  return 'nach festem Muster'
}

const liste = (werte) => (werte || []).map(String).join(' und ')

/** Der Satz zu einer Regel; unbekannte Bausteine nennen ihren Namen. */
export function regelSatz(regel, kontext = {}) {
  const r = regel && typeof regel === 'object' ? regel : {}
  switch (r.baustein) {
    case 'abwesenheit_beachten': return 'Wer abwesend ist, wird nicht eingeteilt.'
    case 'mindestabstand': return `„${feldName(r.feld, kontext)}“ wiederholt sich frühestens nach ${r.wochen ?? '?'} Wochen.`
    case 'max_pro_zeitraum': return `${wer(r, kontext)} ${r.rolle || r.person ? 'kommen' : 'kommt'} höchstens ${r.anzahl ?? '?'}× ${ZEITRAUM[r.zeitraum] || r.zeitraum || ''} dran.`.replace('  ', ' ')
    case 'min_pro_zeitraum': return `${wer(r, kontext)} ${r.rolle || r.person ? 'kommen' : 'kommt'} mindestens ${r.anzahl ?? '?'}× ${ZEITRAUM[r.zeitraum] || r.zeitraum || ''} dran.`.replace('  ', ' ')
    case 'gleich_verteilen': return `${wer(r, kontext)} ${r.rolle ? 'kommen' : 'kommt'} gleich oft dran.`
    case 'nicht_gleichzeitig': return `Niemand steht am selben Termin in ${liste((r.felder || []).map((f) => `„${feldName(f, kontext)}“`))}.`
    case 'zusammen': return `${liste(r.personen)} werden gemeinsam eingeteilt.`
    case 'nicht_zusammen': return `${liste(r.personen)} werden nie gemeinsam eingeteilt.`
    case 'vorher_geuebt': return `„${feldName(r.feld, kontext)}“ kommt erst dran, wenn es ${r.mindestens ? r.mindestens + '×' : 'vorher'} geübt wurde.`
    case 'passend_zum_anlass': return `„${feldName(r.feld, kontext)}“ passt zum Anlass des Termins.`
    case 'verfuegbarkeit': return `${wer(r, kontext)} ist ${musterText(r.muster)} dran.`
    default: return r.baustein ? `Regel „${r.baustein}“` : 'Neue Regel — bitte einen Baustein wählen.'
  }
}

/** Stufe als Wort neben dem Satz. */
export function stufeText(stufe) {
  return { muss: 'muss', sollte: 'sollte', hinweis: 'Hinweis' }[stufe] || 'sollte'
}
