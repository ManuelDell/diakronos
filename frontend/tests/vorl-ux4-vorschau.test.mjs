// VORL-UX4 (Manuel 07.12.) — Plan-Vorschau im Vorlagen-Editor: neben dem
// Formular bei genug Breite, sonst unter jeder Ansicht.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const hier = dirname(fileURLToPath(import.meta.url))
const quelle = (pfad) => readFileSync(join(hier, '..', 'src', 'diakonos', pfad), 'utf8')
const LOGIK = quelle('composables/usePlanVorschau.js')

// Die reinen Funktionen ohne Vue laden (das Modul importiert `vue`).
const kopf = LOGIK.slice(0, LOGIK.indexOf('/**\n * @param {() => object} definitionHolen'))
  .replace(/^import .*$/m, '').replace(/export /g, '')
const rein = new Function(`${kopf}\nreturn { heuteIso, datenSignatur, VORSCHAU_WOCHEN }`)()

test('heuteIso liefert das Ortsdatum als YYYY-MM-DD', () => {
  assert.equal(rein.heuteIso(new Date(2026, 11, 7, 23, 30)), '2026-12-07')
  assert.equal(rein.heuteIso(new Date(2027, 0, 3, 0, 5)), '2027-01-03')
})

test('eine geänderte Ansicht löst keinen neuen Probelauf aus, ein geändertes Feld schon', () => {
  const basis = { id: 'p', felder: [{ id: 'a' }], ansichten: [{ art: 'tabelle' }] }
  assert.equal(rein.datenSignatur(basis), rein.datenSignatur({ ...basis, ansichten: [{ art: 'kalender', kw: true }] }))
  assert.notEqual(rein.datenSignatur(basis), rein.datenSignatur({ ...basis, felder: [{ id: 'a' }, { id: 'b' }] }))
  assert.equal(rein.VORSCHAU_WOCHEN, 8)
})

test('der Probelauf der Vorschau speichert nichts und läuft verzögert', () => {
  assert.match(LOGIK, /await trockenlauf\(def, \{\}, heuteIso\(\), VORSCHAU_WOCHEN\)/)
  assert.match(LOGIK, /wecker = setTimeout\(rechnen, VERZOEGERUNG_MS\)/)
  assert.match(LOGIK, /watch\(\(\) => datenSignatur\(definitionHolen\(\)\), planen\)/)
})

test('der Editor zeigt die Vorschau daneben ab 1400 px, sonst unter jeder Ansicht', () => {
  const editor = quelle('pages/planrahmen/PlantypEditor.vue')
  assert.match(editor, /const VORSCHAU_DANEBEN_AB_PX = 1400/)
  assert.match(editor, /<aside v-if="vorschauDaneben" class="pr-pe-vorschau"/)
  assert.match(editor, /:vorschau-darunter="!vorschauDaneben"/)
  assert.match(editor, /provide\(VORSCHAU, planVorschau\.stand\)/)
  assert.match(quelle('components/planrahmen/PrAnsichtenEditor.vue'), /<PrVorschau v-if="vorschauDarunter" class="pr-an-plan" :ansicht="a" \/>/)
})

test('die ausgeschriebene Erklärspalte ist weg', () => {
  assert.doesNotMatch(quelle('pages/planrahmen/PlantypEditor.vue'), /PrErklaerung/)
})

test('die Vorschau nennt den Grund, wenn sie nichts zeigen kann, und bietet „Groß ansehen“', () => {
  const v = quelle('components/planrahmen/PrVorschau.vue')
  assert.match(v, /Vorschau nicht möglich, solange die Vorlage Fehler hat/)
  assert.match(v, /entstehen keine Termine/)
  assert.match(v, />Groß ansehen<\/DkButton>/)
  assert.match(v, /nichts wird gespeichert/)
  assert.match(v, /:bearbeitbar="false"/)
})

test('die Vorschau übernimmt die Anzeigenamen des Probelaufs (Namen statt Kennungen)', () => {
  assert.match(quelle('pages/planrahmen/PlantypEditor.vue'), /anzeige: anzeigeUebernehmen,/)
  assert.match(LOGIK, /optionen\.anzeige\?\.\(antwort\?\.anzeige \|\| \{\}\)/)
})
