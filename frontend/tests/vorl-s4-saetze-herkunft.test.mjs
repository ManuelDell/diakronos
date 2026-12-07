// VORL-S4 (Manuel 07.12.) — Regeln als Sätze, Herkunft am Feld sichtbar.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

import { regelSatz, stufeText } from '../src/diakonos/components/planrahmen/regelsatz.mjs'

const hier = dirname(fileURLToPath(import.meta.url))
const quelle = (pfad) => readFileSync(join(hier, '..', 'src', 'diakonos', pfad), 'utf8')

test('die Regeln des Predigerplans lesen sich als Sätze', () => {
  assert.equal(regelSatz({ baustein: 'abwesenheit_beachten', stufe: 'muss' }), 'Wer abwesend ist, wird nicht eingeteilt.')
  assert.equal(regelSatz({ baustein: 'max_pro_zeitraum', rolle: { merkmal: 'gastprediger' }, anzahl: 2, zeitraum: 'monat' }),
    'Personen mit Angabe „gastprediger“ kommen höchstens 2× im Monat dran.')
  assert.equal(regelSatz({ baustein: 'gleich_verteilen', rolle: { merkmal: 'prediger' } }),
    'Personen mit Angabe „prediger“ kommen gleich oft dran.')
  assert.equal(regelSatz({ baustein: 'verfuegbarkeit', person: 'anna', muster: '1.So' }), 'anna ist 1.So dran.')
})

test('weitere Bausteine: Abstand, Höchstzahl ohne Rolle, zusammen, Muster als Objekt', () => {
  const kontext = { feldPfade: [{ pfad: 'lieder', name: 'Lieder' }] }
  assert.equal(regelSatz({ baustein: 'mindestabstand', feld: 'lieder', wochen: 8 }, kontext), '„Lieder“ wiederholt sich frühestens nach 8 Wochen.')
  assert.equal(regelSatz({ baustein: 'max_pro_zeitraum', anzahl: 2, zeitraum: 'monat' }), 'Jede Person kommt höchstens 2× im Monat dran.')
  assert.equal(regelSatz({ baustein: 'nicht_gleichzeitig', felder: ['dirigent', 'klavier'] }), 'Niemand steht am selben Termin in „Dirigent“ und „Klavier“.')
  assert.equal(regelSatz({ baustein: 'zusammen', personen: ['anna', 'bruno'] }), 'anna und bruno werden gemeinsam eingeteilt.')
  assert.equal(regelSatz({ baustein: 'verfuegbarkeit', team: 'Gruppe 3', muster: { termin_im_monat: 1 } }), 'Team „Gruppe 3“ ist am 1. Termin im Monat dran.')
})

test('unbekannte und leere Regeln bleiben benannt', () => {
  assert.equal(regelSatz({ baustein: 'neu_erfunden' }), 'Regel „neu_erfunden“')
  assert.match(regelSatz({}), /bitte einen Baustein wählen/)
  assert.equal(stufeText('muss'), 'muss')
  assert.equal(stufeText(undefined), 'sollte')
})

test('eine Regel zeigt zuerst ihren Satz; Einstellungen auf „ändern“ oder bei Meldungen', () => {
  const regeln = quelle('components/planrahmen/PrRegelnEditor.vue')
  assert.match(regeln, /<span class="pr-rg-satz">\{\{ regelSatz\(r, kontext\) \}\}<\/span>/)
  assert.match(regeln, /<div v-show="offen === i \|\| hatMeldung\(i\)" class="pr-rg-einstellungen">/)
  assert.match(regeln, /offen\.value = props\.regeln\.length - 1/)
})

test('ein zugeklappter Block zeigt seine Unterfelder samt Listenpflege', () => {
  const felder = quelle('components/planrahmen/PrFelderEditor.vue')
  assert.match(felder, /<ul v-if="auf !== i && f\.art === 'gruppe' && \(f\.inhalt \|\| \[\]\)\.length" class="pr-fb-unterzeilen"/)
  assert.match(felder, /<PrListenPflege v-if="eigeneListe\(u\)" :sammlung="u\.sammlung"/)
})

test('„Personen ansehen“ am Personenfeld führt in den Schritt „Wer?“', () => {
  const felder = quelle('components/planrahmen/PrFelderEditor.vue')
  assert.match(felder, /data-herkunft="wer" @click="schrittZeigen\('wer'\)">Personen ansehen</)
  assert.match(felder, /const schrittZeigen = inject\(SCHRITT_ZEIGEN, null\)/)
  assert.match(quelle('pages/planrahmen/PlantypEditor.vue'), /provide\(SCHRITT_ZEIGEN, \(id\) => springen\(id\)\)/)
})

test('Sätze nennen den Namen der Eigenschaft, wenn der Editor ihn kennt', () => {
  const kontext = { merkmale: [{ id: 'gastprediger', name: 'predigt gelegentlich (Gast)' }] }
  assert.equal(regelSatz({ baustein: 'max_pro_zeitraum', rolle: { merkmal: 'gastprediger' }, anzahl: 2, zeitraum: 'monat' }, kontext),
    'Personen mit Angabe „predigt gelegentlich (Gast)“ kommen höchstens 2× im Monat dran.')
  assert.match(quelle('pages/planrahmen/PlantypEditor.vue'), /merkmale: Array\.isArray\(definition\.value\.merkmale\?\.person\)/)
})
