/**
 * LOESCH-1 / KONTO-1 (Manuel 29.11.) — Waechter fuer die Oberflaeche.
 *
 *  * „Endgültig löschen“ sitzt im Bearbeiten-Bereich der Personenseite, fragt
 *    vorher nach (kein confirm()) und schickt die Bestaetigung mit;
 *  * es ist kein zweiter gefuellter Hauptknopf (UX1h);
 *  * die Zugangskarte zeigt die Anmeldeadresse (`email`), nicht den Schluessel.
 */
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'

const lies = (p) => readFileSync(new URL('../src/diakonos/' + p, import.meta.url), 'utf8')
const detail = lies('pages/MitgliedDetail.vue')
const api = lies('composables/useAustritt.js')
const zugang = lies('components/ZugangKarte.vue')

test('Endgültig löschen: Knopf, Rückfrage, Endpunkt mit Bestätigung', () => {
  assert.match(detail, /variant="danger"[\s\S]{0,120}@click="endgueltigLoeschenFragen"[\s\S]{0,20}>Endgültig löschen</)
  const fn = detail.slice(detail.indexOf('async function endgueltigLoeschenFragen'))
  assert.match(fn.slice(0, 600), /await bestaetigen\(\{/)
  assert.match(fn.slice(0, 600), /gefahr: true/)
  assert.match(api, /mitglied_endgueltig_loeschen/)
  assert.match(api, /bestaetigt: true/)
  assert.ok(!/variant="primary"[^>]*endgueltigLoeschenFragen/.test(detail))
})

test('Zugangskarte zeigt die Anmeldeadresse', () => {
  assert.match(zugang, /<dt>Anmeldung mit<\/dt><dd>\{\{ konto\.email \|\| konto\.user \}\}<\/dd>/)
})
