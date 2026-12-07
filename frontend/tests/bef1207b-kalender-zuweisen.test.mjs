// BEF-1207b — „Gehört zu“ im Bearbeiten-Fenster eines Kalenders:
// einen bestehenden Kalender einer Gruppe unterstellen (nur Administrator).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const hier = dirname(fileURLToPath(import.meta.url))
const quelle = readFileSync(join(hier, '..', 'src', 'diakonos', 'components', 'gruppen', 'KalenderEinstellungen.vue'), 'utf8')

test('das Feld „Gehört zu“ hängt am Serverurteil darf_zuweisen', () => {
  assert.match(quelle, /<DkField v-if="darfZuweisen" v-slot="feld" label="Gehört zu"/)
  assert.match(quelle, /const darfZuweisen = computed\(\(\) => verwaltung\.value\?\.darf_zuweisen === true\)/)
})

test('die Auswahl bietet „Keine Gruppe“ und die Gruppen des Servers', () => {
  assert.match(quelle, /\{ value: '', label: 'Keine Gruppe \(Gemeinde-Kalender\)' \}/)
  assert.match(quelle, /verwaltung\.value\.zuweisen_gruppen/)
})

test('zugewiesen wird nur bei geänderter Auswahl, über den eigenen Endpunkt', () => {
  assert.match(quelle, /const ZUWEISEN = 'kronos\.kalender_verwaltung\.update_kalender_gruppe'/)
  const rumpf = quelle.slice(quelle.indexOf('async function bearbeitenSpeichern'))
  const stelle = rumpf.indexOf('apiCall(ZUWEISEN')
  assert.ok(stelle > rumpf.indexOf('apiCall(AENDERN'), 'erst speichern, dann zuweisen')
  assert.match(rumpf.slice(0, stelle), /bearbeitenForm\.gruppe !== String\(bearbeitet\.value\.gruppe \|\| ''\)/)
})

test('der Formularschutz kennt die Auswahl (ungespeicherte Änderung)', () => {
  const schutz = quelle.slice(quelle.indexOf('const schutzBearbeiten'), quelle.indexOf('const darfZuweisen'))
  assert.match(schutz, /gruppe: bearbeitenForm\.gruppe/)
})
