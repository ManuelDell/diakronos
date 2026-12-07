// VORL-UX3 (Manuel 07.12.) — Fragen als Überschriften, Fachteile unter
// „Erweitert“, neue Vorlagen beginnen mit einem Muster.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

import { ABSCHNITTE } from '../src/diakonos/components/planrahmen/abschnitte.mjs'

const hier = dirname(fileURLToPath(import.meta.url))
const quelle = (pfad) => readFileSync(join(hier, '..', 'src', 'diakonos', pfad), 'utf8')
const EDITOR = quelle('pages/planrahmen/PlantypEditor.vue')
// VORL-S2: aus den sechs Fragen wurden fünf Schritte in Manuels Reihenfolge.
const FRAGEN = ['Wann?', 'Wer?', 'Was?', 'Wie einteilen?', 'Wie sieht es aus?']

test('die Sprungleiste nennt die Schritte als Fragen', () => {
  assert.deepEqual(ABSCHNITTE.map((a) => a.name), FRAGEN)
  assert.deepEqual(ABSCHNITTE.map((a) => a.id), ['termine', 'wer', 'felder', 'regeln', 'ansichten'])
})

test('die Abschnitte der Seite tragen dieselben Fragen', () => {
  for (const frage of ['Wer?', 'Wie einteilen?', 'Wie sieht es aus?', 'Besondere Termine', 'Name']) {
    assert.ok(EDITOR.includes(`class="pr-pe-titel">${frage}<PrHilfe`), frage)
  }
  assert.match(quelle('components/planrahmen/PrReihenEditor.vue'), />Was wird geplant\?<PrHilfe id="felder" \/><\/h4>/)
  assert.match(EDITOR, /<h2 v-show="schritt === 'termine'" class="pr-pe-titel">Wann\?<PrHilfe/)
})

test('Parameter, Angaben, Listen, Rollen und Versionen liegen unter „Erweitert“', () => {
  const anfang = EDITOR.indexOf('<details class="pr-pe-erweitert"')
  const ende = EDITOR.indexOf('</details>', anfang)
  assert.ok(anfang > 0 && ende > anfang)
  const block = EDITOR.slice(anfang, ende)
  assert.match(block, /<PrDeklarationenEditor/)
  assert.match(block, /Versionen<PrHilfe id="versionen" \/>/)
  assert.ok(EDITOR.indexOf('<PrAnsichtenEditor') < anfang, '„Erweitert“ steht am Ende des Formulars')
})

test('„Erweitert“ klappt auf, sobald die Prüfung dort etwas meldet', () => {
  assert.match(EDITOR, /const ERWEITERT_PFADE = \['parameter', 'merkmale', 'sammlungen', 'rollen'\]/)
  assert.match(EDITOR, /erweitertOffen\.value = true/)
})

test('neue Vorlage: Muster als Karten, dazu „Leere Vorlage“', () => {
  const seite = quelle('pages/planrahmen/Einrichten.vue')
  assert.match(seite, /<li v-for="name in kochbuch" :key="name">/)
  assert.match(seite, /:data-muster-karte="name" @click="musterGewaehlt\(name\)"/)
  assert.match(seite, /data-muster-karte="" @click="anlegen\(''\)"/)
  assert.doesNotMatch(seite, /<select id="pr-ein-vorlage"/)
  // Jedes mitgelieferte Muster mit Namen hat auch seinen Satz.
  const namen = [...seite.slice(seite.indexOf('const VORLAGEN_NAMEN'), seite.indexOf('const vorlagenName')).matchAll(/(\w+): '/g)].map((m) => m[1])
  const texte = seite.slice(seite.indexOf('const VORLAGEN_TEXTE'), seite.indexOf('const vorlagenText'))
  for (const n of namen) assert.match(texte, new RegExp(`\\b${n}: '`), `Satz für ${n}`)
})
