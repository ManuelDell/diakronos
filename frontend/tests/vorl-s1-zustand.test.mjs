// VORL-S1 (Manuel 07.12.) — „es ist nicht klar, ob ein bestehender Plan
// überschrieben oder ein neuer angelegt wird“: der Kopf sagt es immer, und
// ein Muster, das es schon gibt, fragt vorher.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const hier = dirname(fileURLToPath(import.meta.url))
const quelle = (pfad) => readFileSync(join(hier, '..', 'src', 'diakonos', pfad), 'utf8')
const EDITOR = quelle('pages/planrahmen/PlantypEditor.vue')
const LISTE = quelle('pages/planrahmen/Einrichten.vue')

test('die Zustandszeile kennt neu, kollision und bestehend', () => {
  assert.match(EDITOR, /data-test="pr-pe-zustand"/)
  assert.match(EDITOR, /wird als „\$\{definition\.name\}“ neu angelegt/)
  assert.match(EDITOR, /Speichern legt Version \{\{ naechsteVersion \}\} an/)
  assert.match(EDITOR, /bleibt für vergangene Termine/)
})

test('nach dem ersten Speichern einer neuen Vorlage gilt sie als bestehend', () => {
  assert.match(EDITOR, /gespeicherteTypId\.value && gespeicherteTypId\.value === definition\.value\.id\)\) return 'bestehend'/)
})

test('der Speichern-Knopf sagt, was passiert', () => {
  assert.doesNotMatch(EDITOR, />Als neue Version speichern …</)
  assert.match(EDITOR, /if \(zustand\.value === 'neu'\) return 'Vorlage anlegen'/)
  assert.match(EDITOR, /`Als Version \$\{/)
  assert.match(EDITOR, /:title="speichernText"/)
})

test('bei vergebenem Namen: bestehende bearbeiten oder eigenen Namen vergeben', () => {
  const karte = EDITOR.slice(EDITOR.indexOf('data-test="pr-pe-kennung-kollision"'))
  assert.match(karte.slice(0, 1200), /Bestehende Vorlage bearbeiten/)
  assert.match(karte.slice(0, 1200), /einen eigenen Namen vergeben/)
})

test('ein Muster, das es schon gibt, fragt vor dem Öffnen', () => {
  assert.match(LISTE, /if \(!bekannteKennungen\.value\.has\(muster\)\) \{ anlegen\(muster\); return \}/)
  assert.match(LISTE, /data-frage="bestehende" @click="bestehendeOeffnen"/)
  assert.match(LISTE, /data-frage="neu" @click="anlegen\(frageMuster, true\)"/)
})

test('„neu aus dem Muster“ beginnt ohne Namen und Kennung', () => {
  assert.match(LISTE, /sessionStorage\.setItem\('pr-editor-vorlage-eigener-name', '1'\)/)
  assert.match(EDITOR, /definition\.value = \{ \.\.\.vorlagenDefinition, id: '', name: '' \}/)
  assert.match(EDITOR, /removeItem\('pr-editor-vorlage-eigener-name'\)/)
})
