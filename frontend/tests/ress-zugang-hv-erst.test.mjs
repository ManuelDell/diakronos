/**
 * RESS-ZUGANG + HV-ERST (Manuel 30.11.)
 *
 * 1. Ressourcen: Die Verwaltungsseite (#/ressourcen/verwalten) hatte keinen Weg
 *    aus der Oberfläche; „Buchen“ war wählbar, obwohl es keine Ressource gab.
 * 2. Gruppenrollen: Ohne amtierenden HV hieß der Knopf „HV-Amt übertragen“ und
 *    verlangte die Tipp-Probe — der Administrator fand den Weg nicht, sich
 *    selbst einzusetzen.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const lies = (pfad) => readFileSync(new URL(`../src/diakonos/${pfad}`, import.meta.url), 'utf8')

test('RESS-ZUGANG: Verweis zur Verwaltung nur für Verwalter, im Kopf und im Leerzustand', () => {
  const text = lies('pages/Ressourcen.vue')
  const kopf = text.slice(text.indexOf('<DkPageHeader'), text.indexOf('</DkPageHeader>'))
  assert.match(kopf, /<DkButton v-if="isModerator" as="a" variant="secondary" href="#\/ressourcen\/verwalten"/)
  const leer = text.slice(text.indexOf('<DkEmpty'), text.indexOf('</DkEmpty>'))
  assert.match(leer, /v-else-if="isModerator" as="a" variant="secondary"[^>]*href="#\/ressourcen\/verwalten"/)
  assert.match(leer, /Ressource anlegen/)
})

test('RESS-ZUGANG: die Adresse des Verweises ist eine echte Route', () => {
  assert.match(lies('router.js'), /'#\/ressourcen\/verwalten': 'RessourcenVerwaltung'/)
})

test('RESS-ZUGANG: „Buchen“ im Kopf nur, wenn es Ressourcen gibt', () => {
  const text = lies('pages/Ressourcen.vue')
  const kopf = text.slice(text.indexOf('<DkPageHeader'), text.indexOf('</DkPageHeader>'))
  assert.match(kopf, /v-if="kannBuchen" variant="primary"/)
  assert.doesNotMatch(kopf, /v-if="darfBuchen"/)
})

test('RESS-ZUGANG: der Leertext sagt, wer anlegt', () => {
  const text = lies('pages/Ressourcen.vue')
  assert.match(text, /legt die Ressourcenverwaltung oder der Administrator an/)
})

test('HV-ERST: ohne HV heißt es „einsetzen“, mit HV „übertragen“', () => {
  const text = lies('components/gruppen/RollenEinstellungen.vue')
  assert.match(text, /const hvErst = computed\(\(\) => geordnet\.value\.hv\.length === 0\)/)
  assert.match(text, /hvErst \? 'Hauptverantwortliche\/n einsetzen' : 'HV-Amt übertragen'/)
})

test('HV-ERST: beim ersten Festlegen keine Tipp-Probe — die Person genügt', () => {
  const text = lies('components/gruppen/RollenEinstellungen.vue')
  assert.match(text, /hvErst\.value \? Boolean\(hvPerson\.value\?\.benutzer\) : hvPruefung\.value\.ok/)
  const dialog = text.slice(text.indexOf('<DkDialog v-model="hvDialog"'), text.indexOf('</DkDialog>'))
  const probe = dialog.slice(dialog.indexOf('<template v-if="!hvErst">'))
  assert.match(probe, /data-hv-bestaetigung/, 'die Tipp-Probe steht im Zweig „nicht hvErst“')
  assert.match(probe, /alterHvWirdMv/, 'die Frage nach der bisherigen Person ebenso')
  assert.ok(dialog.indexOf('data-hv-auswahl') < dialog.indexOf('<template v-if="!hvErst">'),
    'die Personenauswahl bleibt in beiden Fällen')
})
