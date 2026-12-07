// VORL-UX2 (Manuel 07.12.) — Name mit abgeleiteter Kennung, Klartext je Feld.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

import { kennungAus, folgtDemNamen, kennungenAus } from '../src/diakonos/components/planrahmen/namekennung.mjs'
import { feldKlartext, kriterienText } from '../src/diakonos/components/planrahmen/feldklartext.mjs'

const hier = dirname(fileURLToPath(import.meta.url))
const quelle = (pfad) => readFileSync(join(hier, '..', 'src', 'diakonos', pfad), 'utf8')

test('kennungAus: klein, Umlaute ausgeschrieben, nur a–z 0–9 _', () => {
  assert.equal(kennungAus('Jugendthemenplan'), 'jugendthemenplan')
  assert.equal(kennungAus('Jugend-Themenplan 2'), 'jugend_themenplan_2')
  assert.equal(kennungAus('Größe & Maß'), 'groesse_mass')
  assert.equal(kennungAus('  Café  '), 'cafe')
  assert.equal(kennungAus(''), '')
  assert.equal(kennungAus(null), '')
})

test('die Kennung folgt dem Namen, solange sie leer oder noch abgeleitet ist', () => {
  assert.equal(folgtDemNamen('', 'egal'), true)
  assert.equal(folgtDemNamen('leitung', 'Leitung'), true)
  assert.equal(folgtDemNamen('ltg', 'Leitung'), false, 'von Hand geändert: bleibt')
})

test('eine gespeicherte Kennung bleibt fest, auch wenn sie zum Namen passt', () => {
  const gespeichert = (k) => k === 'leitung'
  assert.equal(folgtDemNamen('leitung', 'Leitung', gespeichert), false)
  assert.equal(folgtDemNamen('musik', 'Musik', gespeichert), true)
  assert.equal(folgtDemNamen('', 'Musik', gespeichert), true)
})

test('kennungenAus sammelt id und typ beliebig tief', () => {
  const menge = kennungenAus({ id: 'plan', felder: [{ id: 'a', inhalt: [{ id: 'b' }], elemente: [{ typ: 'lied' }] }], name: 'x' })
  assert.deepEqual([...menge].sort(), ['a', 'b', 'lied', 'plan'])
  assert.equal(kennungenAus(null).size, 0)
})

test('der Editor fragt an keiner Stelle mehr Kennung und Name getrennt ab', () => {
  for (const d of ['pages/planrahmen/PlantypEditor.vue', 'components/planrahmen/PrFelderEditor.vue',
    'components/planrahmen/PrDeklarationenEditor.vue', 'components/planrahmen/PrReihenEditor.vue']) {
    const text = quelle(d)
    assert.doesNotMatch(text, /<input v-model="[a-z]+\.(id|typ)"/, `${d}: eigenes Kennung-Feld`)
    assert.match(text, /<PrNameKennung/, `${d}: nutzt den Baustein`)
  }
})

test('der Editor stellt die gespeicherten Kennungen bereit; bei einer neuen Vorlage ist ihre eigene frei', () => {
  const editor = quelle('pages/planrahmen/PlantypEditor.vue')
  assert.match(editor, /provide\(GESPEICHERTE_KENNUNGEN, \(kennung\) => gespeicherteKennungen\.value\.has\(kennung\)\)/)
  assert.match(editor, /istNeu\.value\) stand = \{ \.\.\.stand, id: '' \}/)
})

test('Klartext: Person mit Kriterien, automatisch, Pflicht', () => {
  const kontext = { gruppen: [{ kennung: 'g1', name: 'Jugend' }] }
  const feld = { id: 'leitung', art: 'person', pflicht: true, rolle: { alle: [{ gruppe: 'g1' }, { merkmal: 'leitet' }] } }
  assert.equal(feldKlartext(feld, kontext), '1 Person aus Jugend und mit Angabe „leitet“ · automatisch · Pflicht')
})

test('Klartext: Eintrag der Reihe nach, Team, freie Angabe, Block', () => {
  const kontext = { sammlungen: [{ id: 'themen', name: 'Themen' }], gruppen: [{ kennung: 'mt', name: 'Musikteams' }] }
  assert.equal(feldKlartext({ art: 'eintrag', sammlung: 'themen', fuellen: 'der_reihe_nach' }, kontext),
    '1 Eintrag aus der Liste „Themen“ · der Reihe nach')
  assert.equal(feldKlartext({ art: 'team', teams: { gruppe_unter: 'mt' }, bedingung: { anlass: 'x' } }, kontext),
    '1 Team unter „Musikteams“ · automatisch · nur unter Bedingung')
  assert.equal(feldKlartext({ art: 'text', pflicht: false }), 'Text · von Hand · freiwillig')
  assert.equal(feldKlartext({ art: 'personen', anzahl: '2..4', fuellen: 'manuell' }), '2 bis 4 Personen aus allen · von Hand')
  assert.equal(feldKlartext({ art: 'gruppe', inhalt: [{}, {}] }), 'Block mit 2 Unterfeldern')
})

test('Kriterien: ODER, NICHT, benannte Rolle', () => {
  assert.equal(kriterienText({ eine: [{ gruppe: 'a' }, { nicht: { merkmal: 'gast' } }] }), 'aus a oder nicht mit Angabe „gast“')
  assert.equal(feldKlartext({ art: 'person', rolle: '@prediger' }, { rollen: [{ id: 'prediger', name: 'Prediger' }] }),
    '1 Person in der Rolle „Prediger“ · automatisch')
})

test('die Klartext-Zeile steht nur am zugeklappten Feld', () => {
  assert.match(quelle('components/planrahmen/PrFelderEditor.vue'), /<p v-if="auf !== i" class="pr-fb-klartext" data-feld-klartext>/)
})
