/**
 * GRUPPEN-LEER (Manuel 30.11.) — Gruppenseite ohne Inhalt: Platzhalter mit dem
 * Konzept (Liste UND Organigramm) und EIN Knopf „Anlegen“ je nach Berechtigung.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  ANLEGE_TEXTE, KONZEPT_EBENEN, anlegeEintraege, anlegenRechte, anlegeAufruf, konzeptSchluss,
} from '../src/diakonos/composables/gruppenAnlegen.mjs'
import { SYMBOLNAMEN } from '../src/diakonos/components/ui/symbole.mjs'

const lies = (p) => readFileSync(new URL('../src/diakonos/' + p, import.meta.url), 'utf8')
const ADMIN = anlegenRechte({ can_create_dienstbereich: true, can_create_gruppe: true, can_create_untergruppe: true })
const NUR_UG = anlegenRechte({ can_create_untergruppe: true })
const NICHTS = anlegenRechte({})
const keys = (l) => l.map((e) => e.key)

test('GRUPPEN-LEER: Administrator im leeren System — nur „Dienstbereich anlegen“', () => {
  const e = anlegeEintraege(ADMIN, { dienstbereiche: [], gruppen: [] })
  assert.deepEqual(e, [{ key: 'dienstbereich', label: 'Dienstbereich anlegen' }])
})

test('GRUPPEN-LEER: die Auswahl wächst mit dem, was es gibt', () => {
  assert.deepEqual(keys(anlegeEintraege(ADMIN, { dienstbereiche: [{}], gruppen: [] })), ['dienstbereich', 'gruppe'])
  assert.deepEqual(keys(anlegeEintraege(ADMIN, { dienstbereiche: [{}], gruppen: [{}] })),
    ['dienstbereich', 'gruppe', 'untergruppe'])
})

test('GRUPPEN-LEER: je nach Berechtigung — sonst kein Eintrag (kein Knopf)', () => {
  assert.deepEqual(keys(anlegeEintraege(NUR_UG, { dienstbereiche: [{}], gruppen: [{}] })), ['untergruppe'])
  assert.deepEqual(anlegeEintraege(NICHTS, { dienstbereiche: [{}], gruppen: [{}] }), [])
  assert.deepEqual(anlegeEintraege(null), [], 'fehlende Angabe = nichts (fail closed)')
  assert.deepEqual(Object.values(ANLEGE_TEXTE), ['Dienstbereich anlegen', 'Gruppe anlegen', 'Untergruppe anlegen'])
})

test('GRUPPEN-LEER: das Konzept nennt die drei Ebenen, Symbole stammen aus dem Vorrat', () => {
  assert.deepEqual(KONZEPT_EBENEN.map((e) => e.name), ['Dienstbereich', 'Gruppe', 'Untergruppe'])
  for (const e of KONZEPT_EBENEN) {
    assert.ok(SYMBOLNAMEN.includes(e.symbol), `Symbol „${e.symbol}“ fehlt`)
    assert.ok(e.satz.length > 20 && /^Zum Beispiel: /.test(e.beispiel))
  }
})

test('GRUPPEN-LEER: der Platzhalter bietet den ERSTEN möglichen Schritt — oder keinen Knopf', () => {
  assert.equal(konzeptSchluss(anlegeEintraege(ADMIN, {})).typ, 'dienstbereich')
  assert.equal(konzeptSchluss(anlegeEintraege(ADMIN, {})).knopf, 'Dienstbereich anlegen')
  const ohne = konzeptSchluss([])
  assert.equal(ohne.typ, '')
  assert.match(ohne.text, /Sobald du einer Gruppe zugeordnet bist/)
})

test('GRUPPEN-LEER: Liste und Organigramm zeigen DENSELBEN Platzhalter', () => {
  const liste = lies('pages/Gruppen.vue')
  const org = lies('components/gruppen/OrganigrammAnsicht.vue')
  assert.match(liste, /<GruppenKonzept\s+v-if="!loading && meineGruppen\.length === 0/)
  assert.match(org, /<GruppenKonzept :eintraege="konzeptEintraege" @anlegen="\$emit\('anlegen', \$event\)" \/>/)
  assert.doesNotMatch(org, /Noch keine Gruppen vorhanden/)
  assert.doesNotMatch(liste, /Noch keine Gruppe sichtbar/)
  const baustein = lies('components/gruppen/GruppenKonzept.vue')
  assert.match(baustein, /variant="secondary"/, 'der gefüllte Knopf der Ansicht bleibt „Anlegen“ im Kopf')
  assert.doesNotMatch(baustein, /variant="primary"/)
})

test('GRUPPEN-LEER: der Seitenkopf hat EINEN Knopf — Menü bei mehreren, Name bei einer Möglichkeit', () => {
  const rahmen = lies('pages/gruppen/Bereich.vue')
  assert.match(rahmen, /<span v-if="eintraege\.length" ref="anlegenAnker"/, 'ohne Möglichkeit kein Knopf')
  assert.match(rahmen, /eintraege\.length === 1 \? eintraege\[0\]\.label : 'Anlegen'/)
  assert.match(rahmen, /<DkAktionen v-if="eintraege\.length > 1" ref="anlegenMenue" ohne-ausloeser\s+kennung="gruppen-anlegen"/)
  assert.equal((rahmen.match(/variant="primary"/g) || []).length, 1, 'genau EIN gefüllter Knopf')
  assert.match(rahmen, /<component :is="inhalt" ref="inhaltRef" embedded @anlegen="openCreate" \/>/)
  assert.match(lies('components/gruppen/OrganigrammAnsicht.vue'), /defineExpose\(\{ reload: loadData \}\)/)
})

test('GRUPPEN-LEER: der Dialog legt auch Dienstbereiche an (ohne Übergeordnetes)', () => {
  const dialog = lies('components/gruppen/GruppeAnlegenDialog.vue')
  assert.match(dialog, /dienstbereich: 'Neuer Dienstbereich'/)
  assert.match(dialog, /if \(f\.typ !== 'dienstbereich' && !f\.parent\)/)
  const a = anlegeAufruf('dienstbereich', { name: ' Musik ', farbe: '#112233' })
  assert.match(a.methode, /create_dienstbereich$/)
  assert.deepEqual(a.parameter, { name: 'Musik', farbe: '#112233' })
})
