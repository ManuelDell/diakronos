// BEF-1207a — vier Befunde aus dem Dev-Modus (07.12.):
// Automatik ohne Fehlermeldung, Untergruppen im Kriterium „Gruppe“,
// PDF im Browser öffnen, angepinnte Dateien in der Gruppenübersicht.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

import { gruppenMitUntergruppen } from '../src/diakonos/components/planrahmen/auswahl.mjs'
import { imBrowserOeffenbar, angepinnteAus } from '../src/diakonos/components/gruppen/gruppenDateien.mjs'

const hier = dirname(fileURLToPath(import.meta.url))
const quelle = (pfad) => readFileSync(join(hier, '..', 'src', 'diakonos', pfad), 'utf8')

test('Untergruppen stehen direkt unter ihrer Gruppe und nennen sie im Text', () => {
  const liste = gruppenMitUntergruppen(
    [{ kennung: 'g1', name: 'Jugend' }, { kennung: 'g2', name: 'Chor' }],
    [
      { kennung: 'u2', name: 'Sopran', gruppe: 'g2', gruppe_name: 'Chor' },
      { kennung: 'u1', name: 'Technik', gruppe: 'g1', gruppe_name: 'Jugend' },
    ],
  )
  assert.deepEqual(liste.map((o) => o.wert), ['g1', 'u1', 'g2', 'u2'])
  assert.equal(liste[1].text, 'Jugend › Technik')
})

test('ohne Untergruppen bleibt die Gruppenliste wie bisher', () => {
  const liste = gruppenMitUntergruppen([{ kennung: 'g1', name: 'Jugend' }], undefined)
  assert.deepEqual(liste.map((o) => o.wert), ['g1'])
})

test('eine Untergruppe ohne bekannte Gruppe geht nicht verloren', () => {
  const liste = gruppenMitUntergruppen([], [{ kennung: 'u9', name: 'Rest', gruppe: 'weg' }])
  assert.deepEqual(liste.map((o) => o.wert), ['u9'])
})

test('das Kriterium „Gruppe“ bietet Gruppen UND Untergruppen an', () => {
  const knoten = quelle('components/planrahmen/PrKnotenEditor.vue')
  assert.match(knoten, /gruppenMitUntergruppen\(props\.kontext\?\.gruppen, props\.kontext\?\.untergruppen\)/)
  const editor = quelle('pages/planrahmen/PlantypEditor.vue')
  assert.match(editor, /untergruppen: untergruppenAuswahl\.value/)
  assert.match(editor, /untergruppenAuswahl\.value = Array\.isArray\(rechte\?\.untergruppen\)/)
})

test('„Automatisch“ schreibt keinen leeren Wert in die Vorlage', () => {
  const felder = quelle('components/planrahmen/PrFelderEditor.vue')
  assert.doesNotMatch(felder, /v-model="f\.fuellen"/)
  assert.match(felder, /@change="fuellenSetzen\(f, \$event\.target\.value\)"/)
  const rumpf = felder.slice(felder.indexOf('function fuellenSetzen'))
  assert.match(rumpf.slice(0, 200), /delete feld\.fuellen/)
})

test('Bilder und PDF öffnet der Browser, alles andere nicht', () => {
  assert.equal(imBrowserOeffenbar({ mime: 'application/pdf' }), true)
  assert.equal(imBrowserOeffenbar({ mime: 'image/png' }), true)
  assert.equal(imBrowserOeffenbar({ mime: 'application/zip' }), false)
  assert.equal(imBrowserOeffenbar({ mime: '' }), false)
  assert.equal(imBrowserOeffenbar(null), false)
})

test('die Dateiliste öffnet Zeigbares über den Namen in einem eigenen Reiter', () => {
  const liste = quelle('components/gruppen/GruppenDateien.vue')
  assert.match(liste, /v-if="imBrowserOeffenbar\(z\)"\s+class="gd-name gd-name--link"/)
  assert.match(liste, /target="_blank"\s+rel="noopener"/)
})

test('angepinnteAus liefert nur angepinnte Zeilen', () => {
  const zeilen = angepinnteAus({ dateien: [
    { name: 'a', dateiname: 'a.pdf', angepinnt: 1 },
    { name: 'b', dateiname: 'b.pdf', angepinnt: 0 },
  ] })
  assert.deepEqual(zeilen.map((z) => z.name), ['a'])
})

test('die Übersicht zeigt die Karte „Angepinnte Dateien“ nur bei offenem Modul', () => {
  const seite = quelle('pages/GruppeDetail.vue')
  assert.match(seite, /<GruppenDateienAngepinnt\s+v-if="dateienOffen"/)
  const karte = quelle('components/gruppen/GruppenDateienAngepinnt.vue')
  assert.match(karte, /<DkCard v-if="zeilen\.length" title="Angepinnte Dateien"/)
})
