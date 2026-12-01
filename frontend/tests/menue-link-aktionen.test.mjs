/**
 * MENUE-LINK (Manuel 01.12.) — „Kalender importieren“ / „Kalender verwalten“
 * im ⋯-Menü des Kalenders taten nichts: die Einträge tragen ein `href`, die
 * Menüzeile ist aber ein <button>, und niemand ging den Weg.
 *
 * Eine Quelle: `DkAktionen` navigiert bei Einträgen mit `href` selbst.
 * Lauf: node --test tests/menue-link-aktionen.test.mjs   (cwd = frontend/)
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const lies = (p) => readFileSync(new URL('../src/diakonos/' + p, import.meta.url), 'utf8')
const { kalenderMenue } = await import('../src/diakonos/components/kronos/kalenderRechte.mjs')
const { mobilMenue } = await import('../src/diakonos/components/kronos/mobilAnsicht.mjs')

test('MENUE-LINK · 1 — DkAktionen geht bei Einträgen mit href den Weg', () => {
  const q = lies('components/ui/DkAktionen.vue')
  const waehlen = q.slice(q.indexOf('function waehlen('), q.indexOf('function waehlen(') + 900)
  assert.match(waehlen, /eintrag\.href[^\n]*window\.location\.assign\(eintrag\.href\)/)
  // eigene Funktions-Aktion geht vor und navigiert nicht zusätzlich
  assert.ok(waehlen.indexOf("typeof eintrag.aktion === 'function'") < waehlen.indexOf('location.assign'))
  // das Ereignis bleibt (Aufrufer schließen z. B. Blätter)
  assert.match(waehlen, /emit\('aktion', \{ eintrag, index \}\)/)
})

test('MENUE-LINK · 2 — Verwalten und Importieren tragen ihr Ziel als href (Desktop + Handy)', () => {
  for (const liste of [
    kalenderMenue({ istKalenderAdmin: true, darfVerwalten: true }),
    mobilMenue({ istKalenderAdmin: true, darfVerwalten: true }),
  ]) {
    const nach = Object.fromEntries(liste.map((e) => [e.key, e.href]))
    assert.equal(nach.importieren, '#/kalender/import')
    assert.equal(nach.verwalten, '#/kalender/verwalten')
  }
})

test('MENUE-LINK · 3 — kein Menü-Aufrufer navigiert selbst noch einmal', () => {
  for (const p of ['components/kronos/KronosTopbar.vue', 'components/kronos/KalenderKopfMobil.vue']) {
    assert.doesNotMatch(lies(p), /echte Links/)
  }
})
