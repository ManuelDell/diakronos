// VORL-S3 (Manuel 07.12.) — Personen und Eigenschaften im Schritt „Wer?“.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

import { eigenschaften, hakenAnfrage, personenZeilen, zusammenfassung } from '../src/diakonos/components/planrahmen/personentabelle.mjs'

const hier = dirname(fileURLToPath(import.meta.url))
const quelle = (pfad) => readFileSync(join(hier, '..', 'src', 'diakonos', pfad), 'utf8')

const ENTWURF = { merkmale: { person: [
  { id: 'prediger', art: 'tag', name: 'predigt regelmäßig' },
  { id: 'gast', art: 'tag', name: 'predigt als Gast' },
  { id: 'neu', art: 'tag', name: 'liest vor' },
  { id: 'instrument', art: 'auswahl', name: 'Instrument' },
] } }
const STAMM = {
  merkmale: { person: [{ id: 'prediger' }, { id: 'gast' }] },
  personen: [
    { kennung: 'p2', anzeige: 'Jonas Braun', merkmale: { prediger: true } },
    { kennung: 'p1', anzeige: 'Anna Becker', merkmale: { prediger: true, gast: false } },
    { kennung: 'p3', anzeige: 'Tim Roth', merkmale: { gast: true } },
    { kennung: 'p4', anzeige: 'Samuel Voss', merkmale: {} },
  ],
}

test('Spalten sind die Haken-Eigenschaften des Entwurfs; nur gespeicherte sind zuweisbar', () => {
  const spalten = eigenschaften(ENTWURF, STAMM)
  assert.deepEqual(spalten.map((s) => [s.id, s.zuweisbar]), [['prediger', true], ['gast', true], ['neu', false]])
  assert.equal(spalten[0].quelle, ENTWURF.merkmale.person[0], 'Umbenennen wirkt auf den Entwurf')
  assert.deepEqual(eigenschaften({}, null), [])
})

test('Zeilen sind die Personen, nach Namen sortiert, mit Haken je Eigenschaft', () => {
  const spalten = eigenschaften(ENTWURF, STAMM)
  const zeilen = personenZeilen(STAMM, spalten)
  assert.deepEqual(zeilen.map((z) => z.anzeige), ['Anna Becker', 'Jonas Braun', 'Samuel Voss', 'Tim Roth'])
  assert.deepEqual(zeilen[0].werte, { prediger: true, gast: false, neu: false })
  assert.deepEqual(personenZeilen(null, spalten), [])
})

test('die Zusammenfassung zählt je Eigenschaft und nennt Personen ohne', () => {
  const spalten = eigenschaften(ENTWURF, STAMM)
  assert.equal(zusammenfassung(personenZeilen(STAMM, spalten), spalten),
    '2 predigt regelmäßig · 1 predigt als Gast · 1 Person ohne Eigenschaft')
  assert.equal(zusammenfassung([], []), '')
})

test('ein Haken wird als Personen-Angabe an den Server geschrieben', () => {
  assert.deepEqual(hakenAnfrage('p1', 'gast', true), [{ ziel: 'person', schluessel: 'gast', ziel_id: 'p1', wert: true }])
  assert.equal(hakenAnfrage('p1', 'gast', 0)[0].wert, false)
})

test('die Tabelle steht im Schritt „Wer?“ und lädt nur für eine gespeicherte Vorlage', () => {
  const editor = quelle('pages/planrahmen/PlantypEditor.vue')
  const wer = editor.slice(editor.indexOf(`:id="zielId('wer')"`), editor.indexOf(`:id="zielId('anlaesse')"`))
  assert.match(wer, /<PrPersonenTabelle :definition="definition" :plantyp="gespeicherterPlantyp" :stand="grundstand" \/>/)
  assert.match(editor, /zustand\.value === 'bestehend' \? String\(definition\.value\.id \|\| ''\) : ''/)
  const tabelle = quelle('components/planrahmen/PrPersonenTabelle.vue')
  assert.match(tabelle, /if \(!props\.plantyp\) \{ stammdaten\.value = null; return \}/)
  assert.match(tabelle, /:disabled="!s\.zuweisbar \|\|/)
  assert.match(tabelle, /nach dem Speichern zuweisbar/)
  assert.match(tabelle, /d\.merkmale\.person\.push\(\{ id: '', art: 'tag', name: '' \}\)/)
})
