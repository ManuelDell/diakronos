// VORL-UX1 (Manuel 07.12.) — Erklärungen der Vorlagen-Blöcke stehen am „i“
// (Überfahren/Tippen), nicht mehr als ausgeschriebener Text im Editor.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

import { HILFEBLOECKE, hilfeblock } from '../src/diakonos/components/planrahmen/hilfebloecke.mjs'

const hier = dirname(fileURLToPath(import.meta.url))
const quelle = (pfad) => readFileSync(join(hier, '..', 'src', 'diakonos', pfad), 'utf8')
const DATEIEN = [
  'pages/planrahmen/PlantypEditor.vue',
  'components/planrahmen/PrReihenEditor.vue',
  'components/planrahmen/PrTermineEditor.vue',
  'components/planrahmen/PrFelderEditor.vue',
  'components/planrahmen/PrDeklarationenEditor.vue',
  'components/planrahmen/PrRegelnEditor.vue',
  'components/planrahmen/PrAnsichtenEditor.vue',
]
const SCHAUBILDER = ['ablauf', 'plan', 'trichter', 'automatik']

test('jeder Block hat Titel und Text; Schaubilder und Tabellen sind wohlgeformt', () => {
  for (const [id, b] of Object.entries(HILFEBLOECKE)) {
    assert.ok(b.titel && b.text, `${id}: Titel und Text`)
    if (b.schaubild) assert.ok(SCHAUBILDER.includes(b.schaubild), `${id}: bekanntes Schaubild`)
    if (b.tabelle) {
      assert.ok(b.tabelle.kopf.length >= 2, `${id}: Tabellenkopf`)
      for (const z of b.tabelle.zeilen) assert.equal(z.length, b.tabelle.kopf.length, `${id}: Zeilenbreite`)
    }
  }
  assert.equal(hilfeblock('gibt-es-nicht'), null)
})

test('jedes Schaubild eines Blocks zeichnet der Baustein auch', () => {
  const bild = quelle('components/planrahmen/PrSchaubild.vue')
  for (const art of SCHAUBILDER) assert.match(bild, new RegExp(`art === '${art}'`))
})

test('jedes „i“ im Editor zeigt auf einen vorhandenen Block, und jeder Block wird benutzt', () => {
  const benutzt = new Set()
  for (const d of DATEIEN) {
    for (const m of quelle(d).matchAll(/<PrHilfe id="([a-z]+)" \/>/g)) {
      assert.ok(hilfeblock(m[1]), `${d}: Block „${m[1]}“ fehlt`)
      benutzt.add(m[1])
    }
  }
  assert.deepEqual([...benutzt].sort(), Object.keys(HILFEBLOECKE).sort())
})

test('die ausgeschriebenen Erklärtexte sind aus dem Editor verschwunden', () => {
  const alle = DATEIEN.map(quelle).join('\n')
  for (const satz of ['Binde diese Planvorlage', 'Anlässe markieren einzelne Termine', 'Ansichten sind Ausgaben',
    'Regeln sind Bausteine mit Stufe', 'Parameter sind Platzhalter', 'Angaben beschreiben Personen']) {
    assert.ok(!alle.includes(satz), `„${satz}“ steht noch im Editor`)
  }
  for (const klasse of ['pr-an-hinweis', 'pr-rg-hinweis', 'pr-dek-hinweis', 'pr-te-hinweis']) {
    assert.ok(!alle.includes(klasse), `${klasse} wird nicht mehr gebraucht`)
  }
})

test('das „i“ öffnet bei Überfahren, Fokus und Tippen; am Handy nur auf Tippen', () => {
  const hilfe = quelle('components/planrahmen/PrHilfe.vue')
  assert.match(hilfe, /\.pr-hilfe:hover \.pr-hilfe-block,\s*\.pr-hilfe:focus-within \.pr-hilfe-block,\s*\.pr-hilfe\.is-offen \.pr-hilfe-block \{ display: flex; \}/)
  assert.match(hilfe, /@click="umschalten"/)
  assert.match(hilfe, /ereignis\?\.preventDefault\?\.\(\)/)
  assert.match(hilfe, /role="tooltip"/)
  assert.match(hilfe, /@media \(max-width: 640px\)/)
})
