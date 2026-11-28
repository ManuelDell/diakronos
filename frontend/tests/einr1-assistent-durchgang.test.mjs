/**
 * EINR-1 — Befunde aus dem Durchgang durch den Einrichtungsassistenten (28.11.).
 *
 *  1. „Zur Übersicht“ auf der Fertig-Seite brauchte zwei Klicks (der erste
 *     schloss nur ab, die Seite blieb stehen).
 *  2. Mailversand: Fehler bei Port/Absender/Passwort blieben unsichtbar —
 *     „Weiter“ tat scheinbar nichts. Nur `host` war einem Feld zugeordnet.
 *  3./4. (Einrichtungsseite, Backend) → backend/tests/test_einr1_einrichtungsseite.py
 *  5. Schritt „Module“ entfallen — die Schalter wirkten nicht.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

// Wie on3: im Image liegt das Frontend ohne den Ordner „frontend/“ davor.
const HIER = dirname(fileURLToPath(import.meta.url))
function lies(relativ) {
  const formen = [relativ, relativ.replace(/^frontend\//, '')]
  const hoch = HIER.split('/')
  for (let stufe = 0; stufe < 3; stufe += 1) {
    for (const form of formen) {
      const pfad = [...hoch, form].join('/')
      if (existsSync(pfad)) return readFileSync(pfad, 'utf8')
    }
    hoch.pop()
  }
  throw new Error(`Datei nicht gefunden: ${relativ} (gesucht ab ${HIER})`)
}

test('1: Fertig-Seite — „Zur Übersicht“ schließt ab UND führt weiter', () => {
  const s = lies('frontend/src/diakonos/pages/einrichtung/Assistent.vue')
  assert.match(s, /@abschliessen="abschliessenUndZurUebersicht"/)
  assert.match(s, /async function abschliessenUndZurUebersicht\(\)\s*\{\s*if \(await abschliessen\(\)\) zurUebersicht\(\)/)
})

test('2: Mailversand — jeder Prüfsatz landet an einem Feld oder unten', () => {
  const s = lies('frontend/src/diakonos/components/einrichtung/SchrittMailversand.vue')
  for (const feld of ['host', 'port', 'absender', 'benutzer', 'passwort']) {
    assert.match(s, new RegExp(`:error="fehlerFeld\\('${feld}'\\)"`), `Feld ${feld} ohne Fehleranzeige`)
  }
  assert.match(s, /ladeFehler \|\| sonstFehler/, 'kein Auffang für Sätze ohne Feld')
  const muster = s.match(/const FELD_MUSTER = Object\.freeze\((\{[\s\S]*?\})\)/)
  assert.ok(muster, 'FELD_MUSTER fehlt')
  const M = Function(`return ${muster[1]}`)()
  const feldVon = (t) => Object.keys(M).find((k) => M[k].test(t)) || '-'
  const faelle = [
    ['Bitte den Namen des Mailservers angeben – z. B. mail.example.org.', 'host'],
    ['Ohne http:// davor – z. B. mail.example.org.', 'host'],
    ['Bitte den Port als Zahl angeben (meist 587).', 'port'],
    ['Bitte eine Absenderadresse angeben.', 'absender'],
    ['Es fehlt das @ – z. B. maria.lang@example.org.', 'absender'],
    ['Ohne Verschlüsselung geht der Mailversand nur ohne Anmeldung.', 'benutzer'],
    ['Für die Anmeldung fehlt das Passwort.', 'passwort'],
    ['Speichern fehlgeschlagen. Deine Eingaben bleiben erhalten.', '-'],
  ]
  for (const [text, soll] of faelle) assert.equal(feldVon(text), soll, text)
})

test('5: kein Schritt „Module“ mehr (Manuel 28.11.: die Schalter wirkten nicht)', () => {
  const liste = lies('frontend/src/diakonos/composables/einrichtungAssistent.mjs')
  assert.doesNotMatch(liste, /schluessel: 'module'/)
  const seite = lies('frontend/src/diakonos/pages/einrichtung/Assistent.vue')
  assert.doesNotMatch(seite, /SchrittModule/)
  const gemeinde = lies('frontend/src/diakonos/pages/einstellungen/Gemeinde.vue')
  assert.doesNotMatch(gemeinde, /title="Module"/)
  assert.doesNotMatch(lies('frontend/src/diakonos/composables/useGemeinde.js'), /gemeinde_setze_modul/)
})
