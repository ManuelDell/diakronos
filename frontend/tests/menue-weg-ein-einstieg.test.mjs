/**
 * MENUE-WEG (Manuel 29.11.: „Ja, es soll wegfallen, wenn man über die Leiste
 * unten immer weiter kommt“): am Handy gibt es kein ☰ in den Kopfzeilen mehr.
 * Bedingung dafür: die untere Leiste trägt für JEDEN „Mehr“ (die Schublade).
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fusstabs } from '../src/diakonos/components/fusstabs.mjs'

const SRC = fileURLToPath(new URL('../src/diakonos', import.meta.url))
function alle(v = SRC) {
  return readdirSync(v).flatMap((n) => {
    const p = join(v, n)
    return statSync(p).isDirectory() ? alle(p) : (/\.(vue|mjs|js)$/.test(n) ? [p] : [])
  })
}

test('MENUE-WEG: „Mehr“ steht für jeden in der unteren Leiste — Gast, Mitglied ohne Chat, Admin', () => {
  for (const lage of [
    { istGast: true, istAdmin: false, module: [] },
    { istGast: false, istAdmin: false, module: [] },
    { istGast: false, istAdmin: false, module: ['chat'] },
    { istGast: false, istAdmin: true, module: null },
  ]) {
    const tabs = fusstabs({ ...lage, boot: {} })
    assert.equal(tabs.filter((t) => t.schublade).length, 1, `kein „Mehr“ für ${JSON.stringify(lage)}`)
  }
})

test('MENUE-WEG: der Baustein und jede Verwendung sind entfernt', () => {
  assert.equal(existsSync(join(SRC, 'components/MenueKnopf.vue')), false)
  for (const p of alle()) {
    const text = readFileSync(p, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '')
    assert.doesNotMatch(text, /<MenueKnopf\b|MenueKnopf\.vue|MENUE_KNOPF_TEXT/, p.slice(SRC.length + 1))
  }
})

test('MENUE-WEG: genau EIN Einstieg in die Schublade — „Mehr“ der Leiste', () => {
  const app = readFileSync(join(SRC, 'App.vue'), 'utf8')
  assert.equal((app.match(/@open-menu=/g) || []).length, 1)
  assert.match(app, /<AppBottomNav[\s\S]{0,400}@open-menu="menueOeffnen"/)
})
