// VORL-S5 (Manuel 07.12.) — Thema als Fortsetzung: „ein Evangelium … soweit
// einer kommt, soweit kommt er, der Nächste macht weiter“.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

import { feldKlartext } from '../src/diakonos/components/planrahmen/feldklartext.mjs'

const hier = dirname(fileURLToPath(import.meta.url))
const quelle = (pfad) => readFileSync(join(hier, '..', 'src', 'diakonos', pfad), 'utf8')
const ZELLEN = quelle('components/planrahmen/zellen.js')

// Die zwei reinen Funktionen ohne die Importe des Moduls laden.
const anfang = ZELLEN.indexOf('export function vorherigerStand')
const ende = ZELLEN.indexOf('/** Eine Zeile je Instanz eines einfachen Felds. */')
const { vorherigerStand, fortsetzungText } = new Function(
  `${ZELLEN.slice(anfang, ende).replace(/export /g, '')}\nreturn { vorherigerStand, fortsetzungText }`)()

const TERMINE = [{ id: 't1', datum: '2026-12-06' }, { id: 't2', datum: '2026-12-13' }, { id: 't3', datum: '2026-12-20' }]
const EINTRAEGE = [
  { termin: 't1', feld_pfad: 'thema', wert: 'Mk 3,6' },
  { termin: 't2', feld_pfad: 'thema', wert: ' Mk 4,20 ' },
  { termin: 't3', feld_pfad: 'thema', wert: '' },
  { termin: 't2', feld_pfad: 'anderes', wert: 'egal' },
]

test('der Stand kommt vom letzten Termin davor, der etwas eingetragen hat', () => {
  assert.equal(vorherigerStand(EINTRAEGE, TERMINE, TERMINE[2], 'thema'), 'Mk 4,20')
  assert.equal(vorherigerStand(EINTRAEGE, TERMINE, TERMINE[1], 'thema'), 'Mk 3,6')
  assert.equal(vorherigerStand(EINTRAEGE, TERMINE, TERMINE[0], 'thema'), '', 'der erste Termin hat keinen Vorgänger')
  assert.equal(vorherigerStand(EINTRAEGE, [], { id: 'x' }, 'thema'), '')
})

test('die Zelle nennt Thema, Anschluss und eigenen Stand', () => {
  const feld = { art: 'text', fortsetzung: 'Markus-Evangelium' }
  assert.equal(fortsetzungText(feld, 'Mk 4,20', 'Mk 3,6'), 'Markus-Evangelium · weiter ab Mk 3,6 · bis Mk 4,20')
  assert.equal(fortsetzungText(feld, '', 'Mk 4,20'), 'Markus-Evangelium · weiter ab Mk 4,20')
  assert.equal(fortsetzungText(feld, null, ''), 'Markus-Evangelium')
})

test('Tabelle und Blöcke reichen die Termine durch; ein Format der Ansicht gewinnt', () => {
  assert.match(quelle('components/planrahmen/PrTabelle.vue'), /format: s\.format, termine: props\.termine \}\)/)
  assert.match(ZELLEN, /if \(!text && feld\?\.fortsetzung\) \{/)
  assert.match(ZELLEN, /const w = dekl\?\.fortsetzung\s+\? fortsetzungText\(dekl, e\.wert, vorherigerStand\(eintraege, termine, termin, e\.feld_pfad\)\)/)
})

test('Klartext und Eingabe im Plan nennen die Fortsetzung', () => {
  assert.equal(feldKlartext({ art: 'text', fortsetzung: 'Markus-Evangelium' }),
    'Fortsetzung „Markus-Evangelium“ — jeder trägt ein, bis wohin er kam · von Hand')
  assert.match(quelle('components/planrahmen/PrEditor.vue'), /\$\{fortsetzungThema\}: bis wohin gekommen\?/)
})

test('der Vorlagen-Editor fragt „Woher kommt der Inhalt?“ und stellt das Feld passend ein', () => {
  const felder = quelle('components/planrahmen/PrFelderEditor.vue')
  assert.match(felder, /<div v-if="f\.art === 'eintrag' \|\| f\.art === 'text'" class="pr-fb-zeile" data-herkunft-wahl>/)
  const rumpf = felder.slice(felder.indexOf('function herkunftSetzen'), felder.indexOf('/** VORL-S3c: ein Eintrag-Feld'))
  assert.match(rumpf, /feld\.art = 'eintrag'\s+delete feld\.fortsetzung/)
  assert.match(rumpf, /feld\.art = 'text'\s+delete feld\.sammlung/)
  assert.match(rumpf, /delete feld\.fuellen/)
})

test('die Tabelle findet Unterfelder eines Blocks als Spalten (VORL-S5b)', () => {
  const start = ZELLEN.indexOf('export function felderMitUnterfeldern')
  const stop = ZELLEN.indexOf('/** Regelmeldungen einer Instanz')
  const { felderMitUnterfeldern } = new Function(`${ZELLEN.slice(start, stop).replace(/export /g, '')}\nreturn { felderMitUnterfeldern }`)()
  const felder = [{ id: 'predigt', art: 'gruppe', inhalt: [{ id: 'prediger', art: 'person' }, { id: 'thema', art: 'text', fortsetzung: 'Mk' }] }, { id: 'moderator', art: 'person' }]
  assert.deepEqual(felderMitUnterfeldern(felder).map((f) => f.pfad), ['predigt', 'predigt.prediger', 'predigt.thema', 'moderator'])
  assert.deepEqual(felderMitUnterfeldern(felder, 'probe:').map((f) => f.pfad)[1], 'probe:predigt.prediger')
  const tabelle = quelle('components/planrahmen/PrTabelle.vue')
  assert.match(tabelle, /felderMitUnterfeldern\(r\.felder, präfix\)/)
  assert.match(tabelle, /\.flatMap\(r => felderMitUnterfeldern\(r\.felder, reihePraefix\(r\.id\)\)\)/)
})
