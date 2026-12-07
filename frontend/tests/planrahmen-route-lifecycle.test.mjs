import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { test } from 'node:test'
import { setImmediate as tick } from 'node:timers/promises'
import { ref, reactive, shallowRef, computed, watch, nextTick, effectScope } from 'vue'
import * as helpers from '../src/diakonos/components/planrahmen/editor.mjs'
// UX-C3a: Sprungleiste/Erklärspalte — die Seite nutzt die Regeln aus abschnitte.mjs.
import * as abschnitte from '../src/diakonos/components/planrahmen/abschnitte.mjs'

function harness(pageName = 'Plan', hash = '#/dienste/dienstplaene/plan/plan-a', erlaubt = true) {
  const scope = effectScope()
  let hashchange
  const window = {
    location: { hash },
    sessionStorage: { getItem: () => null, removeItem() {} },
    removeEventListener() {},
    __DIakonosBOOT: { is_admin: true },
    addEventListener(event, fn) { if (event === 'hashchange') hashchange = fn },
  }
  const calls = []
  const pending = []
  const imports = []
  const context = { ...helpers, ...abschnitte, jsonPruefen: helpers.jsonUebernehmen,
    window, console, ref, reactive, shallowRef, computed, watch,
    // P3-4b/B1: Fenstertitel liegt in fenstertitel.js (importfrei).
    setzeFenstertitel() {},
    lazyImport: () => new Promise((resolve, reject) => imports.push({ resolve, reject })),
    onUnmounted() {}, onMounted() {}, provide() {}, defineEmits: () => () => {}, defineExpose() {},
    // VORL-UX2: gespeicherte Kennungen für PrNameKennung — hier nicht Gegenstand.
    GESPEICHERTE_KENNUNGEN: Symbol('test'), kennungenAus: () => new Set(),
    // VORL-UX4: Plan-Vorschau — hier nicht Gegenstand.
    usePlanVorschau: () => ({ stand: {}, rechnen() {}, planen() {} }), VORSCHAU: Symbol('vorschau'), VORLAGE_ORT: Symbol('ort'), SCHRITT_ZEIGEN: Symbol('schritt'), anzeigeUebernehmen() {},
    // UX2d3a: Ladeplatzhalter — hier nicht Gegenstand des Tests.
    useLadeSkelett: laedt => ({ skelettSichtbar: laedt }),
    defineProps: () => ({ plantyp: '', plan: '' }), setTimeout: () => 0, clearTimeout() {},
    cacheLeeren() {}, showToast() {},
    // PLAN-W1: Einklapp-Zustand des Warnblocks (je Benutzer im localStorage).
    useWarnblock: () => ({ eingeklappt: () => false, setzen() {}, umschalten: () => false }),
    // PLAN-M1: Hinweis am Handy — hier nicht Gegenstand des Tests, der
    // Router-Ablauf darf aber nicht an seinem Fehlen scheitern.
    useHandyHinweis: () => ({ geschlossen: () => false, schliessen() { return true }, setzen() {} }),
    hinweisZeigen: () => false, istSchmal: () => false,
    // DEV-B6: die Seiten fragen die Handy-Lage ueber diese beiden
    // Exporte ab (Desktop-Lage: nie Handy, Hinweis aus).
    istHandyHinweisLage: () => false,
    handyHinweisLage: () => ({ grob: false, breite: 1366, hoehe: 800 }),
    fehlerMeldungen: e => [e.message],
    usePlanrahmen: () => ({
      schemaHolen: async () => ({}), kochbuchListe: async () => [], bedarf: async () => [],
      einrichtenRechte: async () => ({ darf_anlegen: erlaubt }),
      plantypenListe: async () => ['chorplan', 'musikteams'].map(schluessel => ({ schluessel, darf_plantyp_bearbeiten: erlaubt })),
      plantypPruefen: async () => ({ gueltig: true }),
      plantypVersionenListe: id => { calls.push(['versionen', id]); return new Promise(resolve => pending.push(resolve)) },
      stammdatenHolen: (typ, id) => { calls.push(['stammdaten', typ, id]); return new Promise(resolve => pending.push(resolve)) },
      planHolen: id => { calls.push(['plan', id]); return new Promise(resolve => pending.push(resolve)) },
      terminStruktur: async (id, termin) => { calls.push(['struktur', id, termin]); return {} },
    }),
  }
  vm.createContext(context)
  let router = readFileSync(new URL('../src/diakonos/router.js', import.meta.url), 'utf8')
  router = router.replace(/^import .*$/gm, '')
    // ON-3b: die Leitungsregel (einrichtungLeitung.mjs) wird durch feste
    // Rückgaben ersetzt — dieser Lauf prueft den Router selbst.
    .replace("import * as einrichtungLeitung from './einrichtungLeitung.mjs'",
      "({ EINRICHTUNG_ROUTE: '#/einrichtung', EINRICHTUNG_ZIEL_NACH_ABSCHLUSS: '#/einstellungen', " +
      "einrichtungGesehen: () => false, einrichtungsWeiterleitung: () => null, " +
      "einrichtungSeiteErlaubt: (b) => !b || b.is_admin === true })")
    .replace(/import\([^)]*\)/g, 'lazyImport()')
    // CHAT-R2a-2: `router.js` bindet `modulChatErlaubt` aus `modulRechte.mjs` (EINE
    // Fassung der Regel, DOM-frei) und gibt sie weiter. Die VM streicht Importe und
    // Exporte — hier tritt dieselbe Funktion als Attrappe ein.
    .replace(/^export \{ modulChatErlaubt \}$/gm,
      "const modulChatErlaubt = (boot = {}) => { if (boot.is_admin === true) return true; if (!Array.isArray(boot.module_sichtbar)) return false; return boot.module_sichtbar.includes('chat') }")
    .replace(/^export \{.*\}$/gm, '').replace(/^export /gm, '')
  vm.runInContext(router, context)
  const page = readFileSync(new URL(`../src/diakonos/pages/planrahmen/${pageName}.vue`, import.meta.url), 'utf8')
  // Mehrzeilige `import { … } from '…'` (z. B. in Stammdaten.vue) dürfen nicht
  // als Code im Skript stehen bleiben: bis zum abschließenden `from '…'` lesen.
  scope.run(() => vm.runInContext(page.split('<script setup>')[1].split('</script>')[0].replace(/^import[\s\S]*?from[^\n]+\n/gm, ''), context))
  const run = code => vm.runInContext(code, context)
  return { calls, pending, imports, run, stop: () => scope.stop(),
    async go(hash) { window.location.hash = hash; hashchange(); await nextTick() },
  }
}

test('Plan → Editor startet keine Plan-Abfrage mit Plantyp-Kennung vor dem Unmount', async () => {
  const h = harness()
  try {
    await h.go('#/dienste/vorlagen/chorplan')
    assert.deepEqual(h.calls, [['plan', 'plan-a']])
    h.pending[0]({ plan: { id: 'plan-a' }, termine: [{ id: 't1', plantyp_version: 'v1' }] })
    await nextTick(); await nextTick()
    assert.equal(h.run('planDaten.value'), null)
    assert.equal(h.calls.length, 1)
    await h.run('neuLaden()')
    assert.equal(h.calls.length, 1)
  } finally { h.stop() }
})

test('Echter Plan-ID-Wechsel und Reload bleiben möglich; alte Antworten werden verworfen', async () => {
  const h = harness()
  try {
    await h.go('#/dienste/dienstplaene/plan/plan-b')
    assert.deepEqual(h.calls, [['plan', 'plan-a'], ['plan', 'plan-b']])
    h.pending[0]({ plan: { id: 'plan-a' }, termine: [] })
    h.pending[1]({ plan: { id: 'plan-b' }, termine: [] })
    await nextTick(); await nextTick()
    assert.equal(h.run('plan.value.id'), 'plan-b')
    const reload = h.run('neuLaden()')
    assert.deepEqual(h.calls[2], ['plan', 'plan-b'])
    h.pending[2]({ plan: { id: 'plan-b' }, termine: [] })
    await reload
    assert.equal(h.run('laden.value'), false)
  } finally { h.stop() }
})

test('Verweigerter Vorlagenzugriff erzeugt keine ungespeicherten Änderungen', async () => {
  const h = harness('PlantypEditor', '#/dienste/vorlagen/neu', false)
  try {
    await tick()
    assert.equal(h.run('dirty.value'), false)
    assert.equal(h.run('darfVorlageBearbeiten.value'), false)
    assert.equal(h.run('seitenFehler.value.length'), 1)
    await h.go('#/') // window.confirm fehlt absichtlich: es darf nicht aufgerufen werden.
    assert.equal(h.run('currentPageName.value'), 'Home')
  } finally { h.stop() }
})

test('Editor → Plan lädt weder Versionen der Plan-ID noch eine neue Definition', async () => {
  const h = harness('PlantypEditor', '#/dienste/vorlagen/chorplan')
  try {
    await tick()
    assert.deepEqual(h.calls, [['versionen', 'chorplan']])
    await h.go('#/dienste/dienstplaene/plan/plan-a')
    h.pending[0]([{ definition: { id: 'chorplan', name: 'Veraltet' } }])
    await nextTick(); await nextTick()
    assert.deepEqual(h.calls, [['versionen', 'chorplan']])
    assert.notEqual(h.run('definition.value.name'), 'Veraltet')
  } finally { h.stop() }
})

test('Plan → Editor → Plan vor Lazy-Unmount veröffentlicht niemals alte Editor-Parameter', async () => {
  const h = harness()
  try {
    await h.go('#/dienste/vorlagen/chorplan')
    await h.go('#/dienste/dienstplaene/plan/plan-b')
    assert.deepEqual(h.calls, [['plan', 'plan-a'], ['plan', 'plan-b']])
    h.pending[0]({ plan: { id: 'plan-a' }, termine: [] })
    h.pending[1]({ plan: { id: 'plan-b' }, termine: [] })
    await nextTick(); await nextTick()
    assert.equal(h.run('plan.value.id'), 'plan-b')
  } finally { h.stop() }
})

test('Editor → Plan → Editor vor Lazy-Unmount veröffentlicht niemals alte Plan-Parameter', async () => {
  const h = harness('PlantypEditor', '#/dienste/vorlagen/chorplan')
  try {
    await tick()
    await h.go('#/dienste/dienstplaene/plan/plan-a')
    await h.go('#/dienste/vorlagen/musikteams')
    await tick()
    assert.deepEqual(h.calls, [['versionen', 'chorplan'], ['versionen', 'musikteams']])
    h.pending[0]([{ definition: { id: 'chorplan', name: 'Veraltet' } }])
    h.pending[1]([{ definition: { id: 'musikteams', name: 'Aktuell' } }])
    await tick()
    assert.equal(h.run('definition.value.name'), 'Aktuell')
  } finally { h.stop() }
})

test('Verspäteter Lazy-Import und Importfehler überschreiben nicht die zurückgekehrte Seite', async () => {
  const h = harness()
  try {
    await h.go('#/dienste/vorlagen/chorplan')
    await h.go('#/dienste/dienstplaene/plan/plan-b')
    h.imports[2].resolve({ default: 'AktuellerPlan' })
    await tick()
    h.imports[1].resolve({ default: 'VeralteterEditor' })
    h.imports[0].reject(new Error('Veralteter Importfehler'))
    await tick()
    assert.equal(h.run('currentComponent.value'), 'AktuellerPlan')
  } finally { h.stop() }
})

test('Stammdaten → Editor sendet keine kontextlose Anfrage', async () => {
  const h = harness('Stammdaten', '#/dienste/vorlagen/chorplan/stammdaten/chorplan')
  try {
    assert.deepEqual(h.calls, [['stammdaten', 'chorplan', null]])
    await h.go('#/dienste/vorlagen/chorplan')
    h.pending[0]({ definition: { id: 'chorplan' } })
    await nextTick(); await nextTick()
    assert.deepEqual(h.calls, [['stammdaten', 'chorplan', null]])
    assert.equal(h.run('daten.value'), null)
  } finally { h.stop() }
})
