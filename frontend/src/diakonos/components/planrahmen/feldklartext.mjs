/**
 * VORL-UX2 (Manuel 07.12.) — die Klartext-Zeile eines Feldes.
 *
 * Zugeklappt liest man die Vorlage wie eine Liste: „1 Person aus Jugend mit
 * Angabe „leitet“ · automatisch · Pflicht“. Aufklappen muss man nur zum
 * Ändern. Reine Darstellung — nichts hier ändert die Definition.
 */
import { anzahlLesen } from './editor.mjs'

const FUELLEN = {
  manuell: 'von Hand',
  reihum: 'reihum',
  der_reihe_nach: 'der Reihe nach',
  vorbelegen: 'vorbelegt',
  optimieren: 'beste Wahl nach Regeln',
}
const AUTOMATISCH = new Set(['person', 'personen', 'eintrag', 'team'])

function nameAus(liste, kennung) {
  for (const e of liste || []) {
    if (!e || typeof e !== 'object') continue
    if ((e.kennung ?? e.id ?? e.name) === kennung) return e.name || e.gruppenname || kennung
  }
  return kennung
}

function anzahlText(feld, einzahl, mehrzahl) {
  const { min, max, offen } = anzahlLesen(feld.anzahl)
  if (offen) return `mindestens ${min} ${min === 1 ? einzahl : mehrzahl}`
  if (max !== null && max !== min) return `${min} bis ${max} ${mehrzahl}`
  return `${min} ${min === 1 ? einzahl : mehrzahl}`
}

/** Ein Kriterienbaum als Halbsatz: „aus Jugend mit Angabe „leitet““. */
export function kriterienText(knoten, kontext = {}) {
  if (!knoten || typeof knoten !== 'object') return ''
  const teile = (liste, wort) => (liste || []).map((k) => kriterienText(k, kontext)).filter(Boolean).join(` ${wort} `)
  if (Array.isArray(knoten.alle)) return teile(knoten.alle, 'und')
  if (Array.isArray(knoten.eine)) return teile(knoten.eine, 'oder')
  if (knoten.nicht) { const t = kriterienText(knoten.nicht, kontext); return t ? `nicht ${t}` : '' }
  if (knoten.gruppe) return `aus ${nameAus([...(kontext.gruppen || []), ...(kontext.untergruppen || [])], knoten.gruppe)}`
  if (knoten.merkmal) return `mit Angabe „${nameAus(kontext.merkmale, knoten.merkmal)}“`
  if (knoten.anmeldung) return `angemeldet in „${nameAus(kontext.sammlungen, knoten.anmeldung)}“`
  if (knoten.person) return 'eine bestimmte Person'
  return ''
}

function inhaltText(feld, kontext) {
  const art = feld.art || 'text'
  if (art === 'person' || art === 'personen') {
    const basis = anzahlText(feld, 'Person', 'Personen')
    if (typeof feld.rolle === 'string' && feld.rolle.startsWith('@')) {
      return `${basis} in der Rolle „${nameAus(kontext.rollen, feld.rolle.slice(1))}“`
    }
    const wer = kriterienText(feld.rolle, kontext)
    return wer ? `${basis} ${wer}` : `${basis} aus allen`
  }
  if (art === 'team') {
    const basis = anzahlText(feld, 'Team', 'Teams')
    const unter = feld.teams && !Array.isArray(feld.teams) ? feld.teams.gruppe_unter : ''
    if (unter) return `${basis} unter „${nameAus(kontext.gruppen, unter)}“`
    if (Array.isArray(feld.teams) && feld.teams.length) return `${basis} aus ${feld.teams.length} Gruppen`
    return basis
  }
  if (art === 'eintrag') {
    const basis = anzahlText(feld, 'Eintrag', 'Einträge')
    return feld.sammlung ? `${basis} aus der Liste „${nameAus(kontext.sammlungen, feld.sammlung)}“` : basis
  }
  if (art === 'auswahl') {
    const werte = (feld.werte || []).slice(0, 3).join(', ')
    return werte ? `Auswahl: ${werte}${(feld.werte || []).length > 3 ? ' …' : ''}` : 'Auswahl aus einer Liste'
  }
  if (art === 'gruppe') {
    const n = (feld.inhalt || []).length
    return `Block mit ${n} ${n === 1 ? 'Unterfeld' : 'Unterfeldern'}`
  }
  if (art === 'ablauf') {
    const n = (feld.elemente || []).length
    return `Ablauf mit ${n} ${n === 1 ? 'Art' : 'Arten'} von Einträgen`
  }
  if (art === 'text' && feld.fortsetzung) return `Fortsetzung „${feld.fortsetzung}“ — jeder trägt ein, bis wohin er kam`
  return { text: 'Text', zahl: 'Zahl', datum: 'Datum' }[art] || art
}

/**
 * Die ganze Zeile: Inhalt · Füllart · Pflicht · Bedingung.
 * @param {object} feld
 * @param {object} [kontext]  wie im Editor: gruppen, untergruppen, rollen, sammlungen
 */
export function feldKlartext(feld, kontext = {}) {
  if (!feld || typeof feld !== 'object') return ''
  const art = feld.art || 'text'
  const teile = [inhaltText(feld, kontext)]
  if (art !== 'gruppe' && art !== 'ablauf') {
    teile.push(feld.fuellen ? (FUELLEN[feld.fuellen] || feld.fuellen) : (AUTOMATISCH.has(art) ? 'automatisch' : 'von Hand'))
  }
  if (feld.pflicht === true) teile.push('Pflicht')
  if (feld.pflicht === false) teile.push('freiwillig')
  if (feld.bedingung && typeof feld.bedingung === 'object') teile.push('nur unter Bedingung')
  return teile.filter(Boolean).join(' · ')
}
