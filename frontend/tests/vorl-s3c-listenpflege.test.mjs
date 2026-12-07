// VORL-S3c (Manuel 07.12.) — Einträge einer eigenen Liste direkt am Feld pflegen.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

import { aenderAnfrage, anlegeAnfrage, listeAus, tauschAnfrage } from '../src/diakonos/components/planrahmen/listenpflege.mjs'

const hier = dirname(fileURLToPath(import.meta.url))
const quelle = (pfad) => readFileSync(join(hier, '..', 'src', 'diakonos', pfad), 'utf8')
const STAMM = { sammlungen: [{ schluessel: 'predigtreihe', name: 'Predigtreihe', eintraege: [
  { kennung: 'e2', titel: 'Gnade', reihenfolge: 2, aktiv: true },
  { kennung: 'e1', titel: 'Glaube', reihenfolge: 1, aktiv: true },
  { kennung: 'e3', titel: 'Hoffnung', reihenfolge: 3, aktiv: false },
] }] }

test('die Liste kommt sortiert aus den Stammdaten; eine unbekannte Liste ist null', () => {
  const liste = listeAus(STAMM, 'predigtreihe')
  assert.equal(liste.name, 'Predigtreihe')
  assert.deepEqual(liste.eintraege.map((e) => e.titel), ['Glaube', 'Gnade', 'Hoffnung'])
  assert.equal(liste.eintraege[2].aktiv, false)
  assert.equal(listeAus(STAMM, 'gibt-es-nicht'), null)
  assert.equal(listeAus(null, 'predigtreihe'), null)
})

test('ein neuer Eintrag kommt ans Ende', () => {
  const liste = listeAus(STAMM, 'predigtreihe')
  assert.deepEqual(anlegeAnfrage('  Liebe ', liste.eintraege), [{ daten: { titel: 'Liebe' }, reihenfolge: 4, aktiv: true }])
  assert.equal(anlegeAnfrage('Erstes', [])[0].reihenfolge, 1)
})

test('Umbenennen behält Kennung und Platz', () => {
  const e = listeAus(STAMM, 'predigtreihe').eintraege[0]
  assert.deepEqual(aenderAnfrage(e, { titel: 'Vertrauen' }), [{ id: 'e1', daten: { titel: 'Vertrauen' }, reihenfolge: 1, aktiv: true }])
})

test('Verschieben tauscht die Reihenfolge der zwei Nachbarn', () => {
  const eintraege = listeAus(STAMM, 'predigtreihe').eintraege
  const runter = tauschAnfrage(eintraege, 0, 1)
  assert.deepEqual(runter.map((z) => [z.id, z.reihenfolge]), [['e1', 2], ['e2', 1]])
  assert.deepEqual(tauschAnfrage(eintraege, 0, -1), [], 'am Rand passiert nichts')
  const gleich = [{ id: 'a', titel: 'A', aktiv: true, reihenfolge: 0 }, { id: 'b', titel: 'B', aktiv: true, reihenfolge: 0 }]
  const t = tauschAnfrage(gleich, 0, 1)
  assert.ok(t[0].reihenfolge > t[1].reihenfolge, 'gleiche Werte werden beim Tausch unterscheidbar')
})

test('die Pflege steht am Eintrag-Feld mit eigener Liste, nicht bei der Liedliste', () => {
  const felder = quelle('components/planrahmen/PrFelderEditor.vue')
  assert.match(felder, /<PrListenPflege v-if="eigeneListe\(f\)" :sammlung="f\.sammlung"/)
  assert.match(felder, /feld\.sammlung !== 'lieder'/)
  const editor = quelle('pages/planrahmen/PlantypEditor.vue')
  assert.match(editor, /provide\(VORLAGE_ORT, \{ plantyp: gespeicherterPlantyp, stand: grundstand \}\)/)
  const pflege = quelle('components/planrahmen/PrListenPflege.vue')
  assert.match(pflege, /sobald die Vorlage einmal angelegt ist/)
  assert.match(pflege, /Nach dem Speichern der Vorlage kannst du hier Einträge anlegen/)
})

test('die normalisierte Form von stammdatenHolen wird gelesen (Objekt je Schlüssel)', () => {
  const normal = {
    definition: { sammlungen: [{ id: 'predigtreihe', name: 'Predigtreihe' }] },
    sammlungen: { predigtreihe: [{ id: 'e2', titel: 'Gnade', reihenfolge: 2 }, { id: 'e1', daten: { titel: 'Glaube' }, reihenfolge: 1 }], lieder: [] },
  }
  const liste = listeAus(normal, 'predigtreihe')
  assert.equal(liste.name, 'Predigtreihe')
  assert.deepEqual(liste.eintraege.map((e) => [e.id, e.titel]), [['e1', 'Glaube'], ['e2', 'Gnade']])
  assert.equal(listeAus(normal, 'fehlt'), null)
  assert.deepEqual(listeAus({ sammlungen: { leer: [] } }, 'leer').eintraege, [])
})
