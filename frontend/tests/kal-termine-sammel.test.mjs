/**
 * KAL-TERMINE (DMB-1e26ca39e9fa, Manuel 05.12.) — Bereich „Termine“ je Kalender
 * in der Verwaltung: Logik (Datumstext, Auswahl, Meldung) und Einbau.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  TERMINE_LISTE, TERMINE_SAMMEL, ZEITRAEUME, alleMarkiert, ergebnisText,
  gueltigeAuswahl, terminZeit, termineWort, umschalten,
} from '../src/diakonos/components/gruppen/kalender-termine.mjs'

const lies = (p) => readFileSync(new URL('../src/diakonos/' + p, import.meta.url), 'utf8')

test('KAL-TERMINE: Datumstext ohne Zeitzonenrechnung', () => {
  assert.equal(terminZeit('2026-12-12 10:00:00'), 'Sa., 12.12.2026 · 10:00')
  assert.equal(terminZeit('2026-12-13 00:00:00', true), 'So., 13.12.2026 · ganztägig')
  assert.equal(terminZeit('2026-01-01 23:30:00'), 'Do., 01.01.2026 · 23:30')
  assert.equal(terminZeit(''), '')
})

test('KAL-TERMINE: Auswahl umschalten, alle markiert, veraltete Auswahl fällt weg', () => {
  const liste = [{ name: 'a' }, { name: 'b' }]
  assert.deepEqual(umschalten([], 'a'), ['a'])
  assert.deepEqual(umschalten(['a', 'b'], 'a'), ['b'])
  assert.equal(alleMarkiert(liste, ['a']), false)
  assert.equal(alleMarkiert(liste, ['b', 'a']), true)
  assert.equal(alleMarkiert([], []), false, 'leere Liste ist nie „alle markiert“')
  assert.deepEqual(gueltigeAuswahl(liste, ['a', 'weg']), ['a'])
})

test('KAL-TERMINE: Meldungen nennen Zahl und Folge', () => {
  assert.equal(termineWort(1), '1 Termin')
  assert.equal(termineWort(3), '3 Termine')
  assert.match(ergebnisText({ aktion: 'loeschen', geaendert: 2, wiederherstellbar_tage: 7 }),
    /2 Termine in den Papierkorb gelegt \(7 Tage wiederherstellbar\)/)
  assert.equal(ergebnisText({ aktion: 'verschieben', geaendert: 1, ziel: 'x' }, 'Jugend'),
    '1 Termin nach „Jugend“ verschoben.')
})

test('KAL-TERMINE: Aufrufe und Zeiträume', () => {
  assert.equal(TERMINE_LISTE, 'diakronos.kronos.api.kalender_termine.get_kalender_termine')
  assert.equal(TERMINE_SAMMEL, 'diakronos.kronos.api.kalender_termine.update_kalender_termine_sammel')
  assert.deepEqual(ZEITRAEUME.map((z) => z.value), ['kommend', 'vergangen', 'alle'])
})

test('KAL-TERMINE: die Kalenderzeile bietet „Termine“, „Löschen“ steht im Bearbeiten-Fenster', () => {
  const flaeche = lies('components/gruppen/KalenderEinstellungen.vue')
  const aktionen = flaeche.slice(flaeche.indexOf('<template #actions>'), flaeche.indexOf('</template>', flaeche.indexOf('<template #actions>')))
  assert.match(aktionen, />Bearbeiten</)
  assert.match(aktionen, />Termine</)
  assert.doesNotMatch(aktionen, />Löschen</, '„Löschen“ steht nicht mehr in der Zeile')
  assert.match(flaeche, /class="ke-loeschen"[^>]*>Kalender löschen</)
  assert.match(flaeche, /<KalenderTermine/)
})

test('KAL-TERMINE: Löschen fragt im Fenster nach, Verschieben braucht ein Ziel', () => {
  const fenster = lies('components/gruppen/KalenderTermine.vue')
  assert.match(fenster, /data-test="kt-frage"/)
  assert.match(fenster, /data-test="kt-verschieben"[^>]*|:disabled="!ziel"/)
  assert.match(fenster, /if \(aktion === 'verschieben' && !ziel\.value\) return/)
  // Höchstens EIN gefüllter Hauptknopf je Ansicht: hier gar keiner.
  assert.doesNotMatch(fenster, /variant="primary"/)
})
