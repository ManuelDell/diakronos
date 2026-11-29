/**
 * CHAT-H2 (Entwurf H1, Manuel 29.11.): Filterzeile über der Gesprächsliste —
 * „Alle · Ungelesen · Gruppen · Direkt“, mit den Chips des Systems.
 */
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  LISTEN_FILTER, LISTEN_FILTER_LEER, gefilterteGespraeche, gruppierteListe, listenFilterChips,
} from '../src/diakonos/composables/nachrichtenLogik.mjs'

const lies = (p) => readFileSync(new URL('../src/diakonos/' + p, import.meta.url), 'utf8')

const G = [
  { name: 'g1', art: 'gruppe', titel: 'Chor', ungelesen: 2 },
  { name: 'u1', art: 'untergruppe', titel: 'Sopran', ungelesen: 0 },
  { name: 'd1', art: 'direkt', titel: 'Anna', ungelesen: 1 },
  { name: 'r1', art: 'runde', titel: 'Planung', ungelesen: 0 },
]

test('CHAT-H2: vier Chips in fester Reihenfolge, Zahl = Gespräche der Auswahl', () => {
  assert.deepEqual(listenFilterChips(G), [
    { id: 'alle', label: 'Alle', anzahl: 4 },
    { id: 'ungelesen', label: 'Ungelesen', anzahl: 2 },
    { id: 'gruppen', label: 'Gruppen', anzahl: 2 },
    { id: 'direkt', label: 'Direkt', anzahl: 2 },
  ])
})

test('CHAT-H2: die Auswahl filtert; Unbekanntes und Leeres heißt „alle“', () => {
  const namen = (f) => gefilterteGespraeche(G, f).map((e) => e.name)
  assert.deepEqual(namen('ungelesen'), ['g1', 'd1'])
  assert.deepEqual(namen('gruppen'), ['g1', 'u1'])
  assert.deepEqual(namen('direkt'), ['d1', 'r1'], 'Runden sind Gespräche zwischen Menschen')
  assert.deepEqual(namen('alle'), ['g1', 'u1', 'd1', 'r1'])
  assert.deepEqual(namen('gibtsnicht'), ['g1', 'u1', 'd1', 'r1'])
  assert.deepEqual(gefilterteGespraeche(null, 'direkt'), [])
  // Die gefilterte Liste läuft durch dieselbe Gruppierung wie die volle.
  assert.deepEqual(gruppierteListe(gefilterteGespraeche(G, 'direkt')).map((a) => a.id), ['runde', 'direkt'])
})

test('CHAT-H2: jeder Filter außer „Alle“ hat einen Satz für die leere Auswahl', () => {
  for (const f of LISTEN_FILTER.filter((x) => x.id !== 'alle')) {
    assert.ok(LISTEN_FILTER_LEER[f.id], `kein Leertext für ${f.id}`)
  }
})

test('CHAT-H2: Liste nutzt DkFilterChips; die Seite hält Auswahl und Chips aus der einen Regel-Liste', () => {
  const liste = lies('components/chat/ChatListe.vue')
  assert.match(liste, /<DkFilterChips[\s\S]*?:chips="filterChips"[\s\S]*?scrollbar[\s\S]*?@waehlen="\$emit\('filter', \$event\)"/)
  assert.match(liste, /filterLeerText && !gruppen\.length/)
  const seite = lies('pages/Nachrichten.vue')
  assert.match(seite, /const filterChips = computed\(\(\) => listenFilterChips\(gespraeche\.value\)\)/)
  assert.match(seite, /gruppierteListe\(gefilterteGespraeche\(gespraeche\.value, listenFilter\.value\)\)/)
  // Der Start ohne Gespräche hängt an den GESPRÄCHEN, nicht an der gefilterten Liste —
  // sonst zeigte „Ungelesen“ ohne Treffer plötzlich „Noch keine Gespräche“.
  assert.match(seite, /v-if="!gespraeche\.length" class="dk-chat-leerstart"/)
})
