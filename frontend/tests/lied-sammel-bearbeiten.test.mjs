/**
 * LIED-SAMMEL (Manuel 01.12.) — Lieder markieren und im Stapel ändern.
 * Lauf: node --test tests/lied-sammel-bearbeiten.test.mjs   (cwd = frontend/)
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const lies = (p) => readFileSync(new URL('../src/diakonos/' + p, import.meta.url), 'utf8')
const m = await import('../src/diakonos/components/lieder/lied-sammel.mjs')

test('LIED-SAMMEL · 1 — nur Aktionen, die im Stapel Sinn ergeben', () => {
  assert.deepEqual(m.AKTIONEN.map((a) => a.aktion || a.key),
    ['rechte_status', 'streaming', 'streaming', 'kategorie_hinzu', 'anlass_hinzu', 'liedgruppe_hinzu', 'loeschen'])
  // Titel, Nummer, Strophen gehören zum einzelnen Lied
  assert.ok(!m.AKTIONEN.some((a) => /titel|nummer|strophe/i.test(a.key)))
  const menue = m.menueEintraege()
  assert.ok(menue.every((e) => e.label && e.icon), 'DkAktionen braucht label + icon')
  assert.deepEqual(menue.filter((e) => e.gefahr).map((e) => e.key), ['loeschen'])
})

test('LIED-SAMMEL · 2 — Auswahl: einzeln, alle sichtbaren, bereinigen', () => {
  let a = m.umschalten([], 'L1'); a = m.umschalten(a, 'L2')
  assert.deepEqual(a, ['L1', 'L2'])
  assert.deepEqual(m.umschalten(a, 'L1'), ['L2'])
  const sichtbar = [{ name: 'L1' }, { name: 'L2' }, { name: 'L3' }]
  assert.equal(m.alleZustand(a, sichtbar), 'einige')
  const alle = m.alleUmschalten(a, sichtbar)
  assert.deepEqual(alle, ['L1', 'L2', 'L3'])
  assert.equal(m.alleZustand(alle, sichtbar), 'alle')
  assert.deepEqual(m.alleUmschalten(alle, sichtbar), [])
  assert.equal(m.alleZustand([], []), 'keine')
  assert.deepEqual(m.auswahlBereinigen(['L1', 'L9'], sichtbar), ['L1'])
})

test('LIED-SAMMEL · 3 — Aufruf: Wert nötig, wo die Aktion einen braucht; Grenze wie am Server', () => {
  assert.equal(m.sammelAufruf('rechte_status', ['L1'], '').fehler, 'Bitte einen Rechte-Status wählen.')
  assert.deepEqual(m.sammelAufruf('rechte_status', ['L1'], 'Gemeinfrei').parameter,
    { lieder: ['L1'], aktion: 'rechte_status', wert: 'Gemeinfrei' })
  assert.deepEqual(m.sammelAufruf('streaming_aus', ['L1']).parameter, { lieder: ['L1'], aktion: 'streaming', wert: false })
  assert.deepEqual(m.sammelAufruf('loeschen', ['L1', 'L2']).parameter, { lieder: ['L1', 'L2'], aktion: 'loeschen', wert: null })
  assert.match(m.sammelAufruf('liedgruppe_hinzu', ['L1'], ' ').fehler, /eine Liedgruppe wählen/)
  assert.ok(m.sammelAufruf('loeschen', []).fehler)
  assert.ok(m.sammelAufruf('loeschen', Array.from({ length: m.MAX_LIEDER + 1 }, (_, i) => 'L' + i)).fehler)
  assert.ok(m.sammelAufruf('gibtsnicht', ['L1']).fehler)
})

test('LIED-SAMMEL · 4 — Rückmeldung nennt, was sich wirklich geändert hat', () => {
  assert.equal(m.ergebnisText('rechte_status', { gewaehlt: 3, geaendert: 2 }), '2 Lieder geändert (1 hatten es schon).')
  assert.equal(m.ergebnisText('streaming_an', { gewaehlt: 1, geaendert: 1 }), '1 Lied geändert.')
  assert.match(m.ergebnisText('kategorie_hinzu', { gewaehlt: 2, geaendert: 0 }), /Nichts zu ändern/)
  assert.equal(m.ergebnisText('loeschen', { gewaehlt: 2, geaendert: 2, wiederherstellbar_tage: 7 }),
    '2 Lieder im Papierkorb — 7 Tage wiederherstellbar.')
})

test('LIED-SAMMEL · 5 — Liste: Häkchen nur mit Schreibrecht, Leiste hängt an der Auswahl', () => {
  const q = lies('pages/Lieder.vue')
  assert.match(q, /<th v-if="darfSchreiben" class="ld-wahl-spalte">/)
  assert.match(q, /<td v-if="darfSchreiben" class="ld-wahl-spalte">/)
  assert.match(q, /<span v-if="darfSchreiben" class="ld-karte-wahl">/)
  assert.match(q, /<LiedSammelLeiste\s+v-if="darfSchreiben"\s+:auswahl="auswahl"/)
  assert.match(q, /@fertig="sammelFertig"/)
  assert.match(q, /async function sammelFertig\(\) \{\s+auswahl\.value = \[\]/)
})

test('LIED-SAMMEL · 6 — Leiste: erscheint nur mit Auswahl, Server entscheidet, Papierkorb ist Gefahr', () => {
  const q = lies('components/lieder/LiedSammelLeiste.vue')
  assert.match(q, /<div v-if="auswahl\.length" class="ls-leiste"/)
  assert.match(q, /apiCall\(SAMMELAKTION, aufruf\.parameter\)/)
  assert.match(q, /:variant="aktion && aktion\.gefahr \? 'danger' : 'primary'"/)
  assert.match(q, /ohne-ausloeser/)
  assert.equal(m.SAMMELAKTION, 'diakronos.psalmos.api.liedsammel.update_lieder_sammel')
})
