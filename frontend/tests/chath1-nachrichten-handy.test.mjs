/**
 * CHAT-H1 (Manuel 29.11., Vergleich mit WhatsApp; Entwürfe H1–H6, D1–D2).
 *
 *  * Eingabezeile: „+“ | Feld (bekommt die Breite) | Senden als Symbolknopf;
 *  * Handy: im offenen Gespräch keine Tab-Leiste, kein ☰ im Kopf;
 *  * Neuer Chat: „+“ → Personenliste (2 Klicks), ohne Gespräche steht sie
 *    direkt da (1 Klick);
 *  * SSOT: EIN Weg öffnet Direktgespräche, EINE Abfrage liefert Personen.
 */
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'

const lies = (p) => readFileSync(new URL('../src/diakonos/' + p, import.meta.url), 'utf8')
const seite = lies('pages/Nachrichten.vue')
const tpl = seite.slice(0, seite.indexOf('<script setup>'))
const css = seite.slice(seite.indexOf('<style'))

test('CHAT-H1: Eingabezeile = „+“, Feld, Senden-Symbol — sonst nichts', () => {
  const a = tpl.indexOf('class="dk-chat-eingabe-zeile"')
  const zeile = tpl.slice(a, tpl.indexOf('</form>', a))
  assert.equal((zeile.match(/<DkButton\b/g) || []).length, 2, 'genau zwei Knöpfe: „+“ und Senden')
  assert.match(zeile, /class="dk-chat-rundknopf dk-chat-plus"/)
  assert.match(zeile, /<DkSymbol name="senden"/)
  assert.doesNotMatch(zeile, /UMFRAGE_TEXTE\.neu/, '„Umfrage starten“ steht wieder als Textknopf in der Zeile')
  assert.match(css, /\.dk-chat-feld \{[^}]*flex: 1;[^}]*min-width: 0;/, 'das Feld darf schrumpfen und bekommt den Rest')
  assert.match(css, /\.dk-chat-rundknopf \{[^}]*width: 44px;[^}]*height: 44px;/, 'Tippziele 44 px (K4)')
  // Das Feld wächst mit dem Text und zoomt am iPhone nicht (16 px Schrift).
  assert.match(css, /\.dk-chat-feld \{[^}]*max-height: 132px;[^}]*resize: none;/)
  assert.match(css, /\.dk-app--handy \.dk-chat \.dk-chat-feld \{ font-size: var\(--fs-16\); \}/)
  assert.match(seite, /watch\(text, \(\) => \{ nextTick\(feldAnpassen\) \}\)/)
})

test('CHAT-H1: das „+“ bietet Datei/Foto und Umfrage mit gültigen Einträgen', () => {
  assert.match(seite, /key: 'datei', label: EINGABE_PLUS_DATEI, icon: 'klammer', aktion: dateiWaehlen/)
  assert.match(seite, /key: 'umfrage', label: UMFRAGE_TEXTE\.neu, icon: 'umfrage'/)
  // Die Menüeinträge brauchen `label` — Einträge mit `text` wirft DkAktionen
  // weg (so war „Neue Nachricht“ am Handy unbemerkt ein leeres Menü).
  assert.doesNotMatch(seite, /\{ text: NEUE_/, 'Menüeinträge mit `text` statt `label`')
  const symbole = lies('components/ui/symbole.mjs')
  for (const name of ['senden', 'umfrage', 'hinzufuegen', 'klammer']) {
    assert.match(symbole, new RegExp(`\\n  ${name}: \\{`), `Symbol ${name} fehlt im Vorrat`)
  }
})

test('CHAT-H1: offenes Gespräch ohne Tab-Leiste, Liste und Suche mit', () => {
  const router = lies('router.js')
  const a = router.indexOf('export function ohneFussleiste')
  const code = router.slice(a, router.indexOf('\n}\n', a) + 3).replace('export ', '')
  const ctx = {}
  vm.createContext(ctx)
  vm.runInContext(`${code}\nthis.f = ohneFussleiste`, ctx)
  assert.equal(ctx.f('#/nachrichten/chat-gespraech-1'), true)
  assert.equal(ctx.f('#/nachrichten/chat-gespraech-1?x=1'), true)
  assert.equal(ctx.f('#/nachrichten'), false)
  assert.equal(ctx.f('#/nachrichten/suche'), false)
  assert.equal(ctx.f('#/nachrichten/suche?q=anna'), false)
  assert.equal(ctx.f('#/kalender'), false)
  assert.match(lies('App.vue'), /<AppBottomNav\s+v-if="!vollbildRahmenLos && !ohneFussleiste\(currentHash\)"/)
  assert.match(css, /\.dk-app--handy \.dk-chat\.is-gespraech \{[^}]*padding-bottom: env\(safe-area-inset-bottom\) !important;/)
})

test('CHAT-H1: Neuer Chat — „+“ öffnet die Personenliste, leer steht sie direkt da', () => {
  assert.match(tpl, /<ChatNeuKnopf @neu="neuDialogOffen = true" \/>/)
  assert.match(tpl, /<ChatNeuDialog v-model="neuDialogOffen" @neue-runde="rundeDialogOeffnen" \/>/)
  assert.match(tpl, /v-if="!gespraeche\.length" class="dk-chat-leerstart"[\s\S]{0,400}<ChatPersonenListe/)
  const dialog = lies('components/chat/ChatNeuDialog.vue')
  assert.match(dialog, /<ChatPersonenListe/)
  assert.match(dialog, /NEUE_RUNDE/)
})

test('CHAT-H1/SSOT: eine Abfrage, ein Zeilen-Aufbau, ein Weg ins Gespräch', () => {
  const liste = lies('components/chat/ChatPersonenListe.vue')
  assert.match(liste, /apiGet\('chat\.personen_suchen',/)
  assert.match(liste, /\{ alle: 1 \}/, 'ohne Suchbegriff die Liste (alle=1)')
  assert.match(liste, /personenAusAntwort\(antwort\)/, 'dieselben Zeilen wie die Suche')
  assert.match(liste, /await direktOeffnen\(person\.mitglied\)/)
  assert.doesNotMatch(liste, /<button\b/, 'kein Eigenknopf (UX1g2)')
  // Im Dialog folgt `useZurueckSchliesst` jedem Link selbst — eine Zeile mit
  // eigener Logik muss deshalb ein DkButton sein, kein <a href>.
  assert.doesNotMatch(liste, /<a\b[^>]*dk-chat-personen-zeile/, 'Zeilen sind wieder Links (im Dialog wirkungslos)')
  assert.match(liste, /<DkButton[\s\S]{0,120}class="dk-chat-personen-zeile"[\s\S]{0,120}@click="waehlen\(person\)"/)
  const weg = lies('composables/useDirektOeffnen.js')
  assert.equal((weg.match(/chat\.direkt_oeffnen/g) || []).length >= 1, true)
  // Kein zweiter Aufrufer am gemeinsamen Weg vorbei.
  for (const datei of ['pages/MitgliedDetail.vue', 'pages/Nachrichten.vue', 'components/chat/ChatPersonenListe.vue']) {
    assert.doesNotMatch(lies(datei), /apiCall\('chat\.direkt_oeffnen'/, `${datei} ruft direkt_oeffnen selbst`)
  }
})
