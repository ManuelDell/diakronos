// VORL-S2 (Manuel 07.12.) — der Vorlagen-Editor als Abfolge
// Wann? → Wer? → Was? → Wie einteilen? → Wie sieht es aus?, mit Steckbrief.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

import { ABSCHNITTE, nachbarSchritt } from '../src/diakonos/components/planrahmen/abschnitte.mjs'
import { steckbrief } from '../src/diakonos/components/planrahmen/steckbrief.mjs'

const hier = dirname(fileURLToPath(import.meta.url))
const quelle = (pfad) => readFileSync(join(hier, '..', 'src', 'diakonos', pfad), 'utf8')
const EDITOR = quelle('pages/planrahmen/PlantypEditor.vue')

test('Zurück/Weiter folgen der Reihenfolge der Schritte', () => {
  assert.equal(nachbarSchritt('termine', -1), '')
  assert.equal(nachbarSchritt('termine', 1), 'wer')
  assert.equal(nachbarSchritt('wer', 1), 'felder')
  assert.equal(nachbarSchritt('ansichten', 1), '')
  assert.equal(nachbarSchritt('ansichten', -1), 'regeln')
  assert.equal(nachbarSchritt('gibt-es-nicht', 1), '')
  assert.equal(ABSCHNITTE.length, 5)
})

test('es steht immer nur EIN Schritt im Bild; Termine und Felder teilen sich den Baustein', () => {
  assert.match(EDITOR, /<section v-show="schritt === 'termine' \|\| schritt === 'felder'" :id="zielId\('termine'\)"/)
  assert.match(EDITOR, /:teil="schritt === 'felder' \? 'felder' : 'termine'"/)
  for (const id of ['wer', 'regeln', 'ansichten']) {
    assert.match(EDITOR, new RegExp(`<section v-show="schritt === '${id}'" :id="zielId\\('${id}'\\)"`))
  }
  // Besondere Termine (Anlässe) gehören zum Schritt „Wann?“.
  assert.match(EDITOR, /<section v-show="schritt === 'termine'" :id="zielId\('anlaesse'\)"/)
  const reihen = quelle('components/planrahmen/PrReihenEditor.vue')
  assert.match(reihen, /<PrTermineEditor v-show="teil !== 'felder'"/)
  assert.match(reihen, /<PrFelderEditor v-show="teil !== 'termine'"/)
})

test('der Personenpool steht im Schritt „Wer?“, nicht mehr bei den Grunddaten', () => {
  const wer = EDITOR.slice(EDITOR.indexOf(`:id="zielId('wer')"`), EDITOR.indexOf(`:id="zielId('anlaesse')"`))
  assert.match(wer, /Personen aus Gruppen/)
  assert.match(wer, /gruppeToggle/)
  const name = EDITOR.slice(EDITOR.indexOf(`:id="zielId('grunddaten')"`), EDITOR.indexOf(`:id="zielId('termine')"`))
  assert.doesNotMatch(name, /gruppeToggle/)
})

test('ein Sprung zu „Besondere Termine“ zeigt den Schritt „Wann?“', () => {
  assert.match(EDITOR, /const SCHRITT_ZU = \{ anlaesse: 'termine', grunddaten: '' \}/)
  assert.match(EDITOR, /if \(SCHRITTWEISE\) \{ schrittZeigen\(id\); return \}/)
})

test('Steckbrief: vier Sätze, jeder mit seinem Schritt', () => {
  const zeilen = steckbrief({
    termine: { regel: 'FREQ=WEEKLY;BYDAY=SU', feiertage: ['karfreitag', 'ostersonntag'] },
    gruppen: ['g1'],
    felder: [{ id: 'prediger', name: 'Prediger', art: 'person' }, { id: 'thema', art: 'eintrag' }],
    regeln: [{}, {}],
  }, [{ kennung: 'g1', name: 'Älteste' }])
  assert.deepEqual(zeilen.map((z) => z.schritt), ['termine', 'wer', 'felder', 'regeln'])
  assert.match(zeilen[0].text, /Sonntag/)
  assert.match(zeilen[0].text, /2 Feiertage/)
  assert.equal(zeilen[1].text, 'Personen aus Älteste')
  assert.equal(zeilen[2].text, 'Prediger, Thema')
  assert.equal(zeilen[3].text, '2 Regeln für die Einteilung')
})

test('Steckbrief einer leeren Vorlage sagt, was fehlt', () => {
  const zeilen = steckbrief({})
  assert.equal(zeilen[0].text, 'Noch keine Termine festgelegt')
  assert.equal(zeilen[1].text, 'Alle Personen der Gemeinde')
  assert.equal(zeilen[2].text, 'Noch nichts zu planen angelegt')
  assert.match(zeilen[3].text, /Ohne Regeln/)
})

test('„ändern“ im Steckbrief führt in den Schritt', () => {
  assert.match(EDITOR, /<PrSteckbrief :definition="definition" :gruppen="gruppenAuswahl" :aktiv="aktiverAbschnittId" @aendern="springen" \/>/)
  assert.match(quelle('components/planrahmen/PrSteckbrief.vue'), /@click="emit\('aendern', z\.schritt\)"/)
})

test('Steckbrief „Was“ nennt die Felder eines Blocks, nicht den Block', () => {
  const zeilen = steckbrief({ felder: [{ id: 'predigt', art: 'gruppe', inhalt: [{ id: 'prediger', art: 'person' }, { id: 'thema', art: 'eintrag' }] }, { id: 'moderator', art: 'person', name: 'Moderation' }] })
  assert.equal(zeilen[2].text, 'Prediger, Thema, Moderation')
})
