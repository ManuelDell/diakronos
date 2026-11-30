/**
 * EINST-ORDNUNG (Manuel 30.11.) — Einstellungen: sechs Gruppen, deutliche
 * Überschriften, am Handy zwei Ebenen; kein Chat-Reiter am Kalender.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const lies = (p) => readFileSync(new URL('../src/diakonos/' + p, import.meta.url), 'utf8')
const seite = lies('pages/Einstellungen.vue')

test('EINST-ORDNUNG: der Seitenkopf trägt keinen Untertitel mehr', () => {
  assert.doesNotMatch(seite, /Gemeinde und Technik verwalten/)
  assert.match(seite, /<DkPageHeader v-if="!handyBereich" title="Einstellungen" \/>/)
})

test('EINST-ORDNUNG: Gruppentitel ist eine Überschrift mit Symbol, in Textfarbe', () => {
  assert.match(seite, /<h2 class="ei-gruppe-titel">\s*<DkSymbol class="ei-gruppe-symbol" :name="g\.symbol"/)
  const regel = seite.slice(seite.indexOf('.ei-gruppe-titel {'), seite.indexOf('}', seite.indexOf('.ei-gruppe-titel {')))
  assert.match(regel, /color: var\(--text\)/, 'Textfarbe, nicht gedämpft')
  assert.match(regel, /font-size: var\(--fs\)/, 'so groß wie die Einträge, nicht kleiner')
  assert.doesNotMatch(regel, /text-transform: uppercase/, 'keine Großbuchstaben')
  assert.match(seite, /\.ei-gruppe \+ \.ei-gruppe \{[^}]*border-top:/, 'Linie zwischen den Gruppen')
})

test('EINST-ORDNUNG: Handy — Übersicht und Bereich sind zwei Ebenen mit Rückweg', () => {
  assert.match(seite, /const handyUebersicht = computed\(\(\) => istHandyLage\.value && istUebersichtsAdresse\.value\)/)
  assert.match(seite, /const handyBereich = computed\(\(\) => istHandyLage\.value && !istUebersichtsAdresse\.value\)/)
  assert.match(seite, /<div v-if="!handyBereich" class="ei-navi">/, 'im Bereich steht die Liste nicht')
  assert.match(seite, /<div v-if="!handyUebersicht" class="ei-inhalt">/, 'in der Übersicht steht kein Inhalt')
  assert.match(seite, /<a v-else class="ei-zurueck" href="#\/einstellungen">/, 'Rückweg zur Übersicht')
  assert.match(seite, /handyUebersicht\.value \? null : aktiverAbschnitt\.value/, 'in der Übersicht ist nichts markiert')
})

test('EINST-ORDNUNG: über dem Inhalt steht KEINE zweite Gruppenzeile (Manuel 30.11.)', () => {
  assert.doesNotMatch(seite, /ei-ort|aktiveGruppe/, 'die Gruppe steht schon in der Liste links')
})

test('EINST-ORDNUNG: „Gemeldete Nachrichten“ ist ein Verweis nur für Chat-Prüfer', () => {
  assert.match(seite, /id: 'meldungen', label: 'Gemeldete Nachrichten', href: MELDUNGEN_ADRESSE,\s*gruppe: 'nachrichten', verweis: true, nurChatPruefer: true/)
  assert.match(seite, /!a\.nurChatPruefer \|\| window\.__DIakonosBOOT\?\.chat_moderieren === true/)
  assert.match(seite, /eigeneAbschnitte = computed\(\(\) => sichtbareAbschnitte\.value\.filter\(a => !a\.verweis\)\)/,
    'ein Verweis wird nie der aktive Abschnitt')
})

test('EINST-ORDNUNG: der Kalender hat keinen Chat-Einstieg mehr', () => {
  const kalender = lies('pages/Kalender.vue')
  assert.doesNotMatch(kalender, /chatZeileFelder|zurChatPruefung|:chatRecht=|MELDUNGEN_ADRESSE/)
})
