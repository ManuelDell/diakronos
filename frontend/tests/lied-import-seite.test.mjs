/**
 * LIED-IMP-1 (Manuel 01.12.) — Lieder aus SongBeamer-, OpenLP- und
 * Textdateien importieren: Logik ohne DOM + Verdrahtung der Seite.
 * Lauf: node --test tests/lied-import-seite.test.mjs   (cwd = frontend/)
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const lies = (p) => readFileSync(new URL('../src/diakonos/' + p, import.meta.url), 'utf8')
const m = await import('../src/diakonos/components/lieder/lied-import.mjs')

test('LIED-IMP-1 · 1 — Auswahl: nur .sng/.xml/.txt, Rest wird mit Grund gezählt', () => {
  const { lesbar, ausgelassen } = m.auswahlSortieren([
    { name: 'b.sng', size: 500 }, { name: 'A.TXT', size: 20 }, { name: 'bild.jpg', size: 900 },
    { name: 'riesig.txt', size: m.MAX_BYTES + 1 }, { name: 'leer.xml', size: 0 },
    { name: '.DS_Store', size: 10 }, { name: '10.sng', size: 5 }, { name: '9.sng', size: 5 },
  ])
  assert.deepEqual(lesbar.map((d) => d.name), ['9.sng', '10.sng', 'A.TXT', 'b.sng'])
  assert.deepEqual(ausgelassen.map((d) => d.grund),
    ['anderes Format', 'zu groß für einen Liedtext', 'leer'])
})

test('LIED-IMP-1 · 2 — Zeichensatz: UTF-8 (mit Kennung), UTF-16, sonst Windows-1252', () => {
  const utf8 = new TextEncoder().encode('Größe')
  assert.equal(m.bytesZuText(utf8), 'Größe')
  assert.equal(m.bytesZuText(new Uint8Array([0xef, 0xbb, 0xbf, ...utf8])), 'Größe')
  // „Größe“ in Windows-1252: ö = F6, ß = DF — als UTF-8 ungültig
  assert.equal(m.bytesZuText(new Uint8Array([0x47, 0x72, 0xf6, 0xdf, 0x65])), 'Größe')
  assert.equal(m.bytesZuText(new Uint8Array([0xff, 0xfe, 0xfc, 0x00, 0x62, 0x00])), 'üb')
})

test('LIED-IMP-1 · 3 — Stapel: nach Anzahl und nach Zeichen, nichts geht verloren', () => {
  const d = Array.from({ length: 7 }, (_, i) => ({ name: i + '.txt', inhalt: 'x'.repeat(10) }))
  assert.deepEqual(m.stapel(d, 3, 1000).map((s) => s.length), [3, 3, 1])
  assert.deepEqual(m.stapel(d, 50, 25).map((s) => s.length), [2, 2, 2, 1])
  // eine einzelne übergroße Datei bleibt ein eigener Stapel (der Server lehnt sie ab)
  assert.deepEqual(m.stapel([{ name: 'a', inhalt: 'x'.repeat(99) }], 5, 10).map((s) => s.length), [1])
  assert.deepEqual(m.stapel([]), [])
  assert.ok(m.STAPEL_DATEIEN <= 50, 'höchstens so viele wie der Server je Aufruf annimmt')
})

test('LIED-IMP-1 · 4 — Antworten mehrerer Stapel werden zusammengelegt', () => {
  const e = m.antwortenVereinen([
    { zeilen: [{ status: 'neu' }], summe: { neu: 1, dublette: 0, fehler: 0, angelegt: 0 } },
    { zeilen: [{ status: 'fehler' }, { status: 'dublette' }], summe: { neu: 0, dublette: 1, fehler: 1, angelegt: 0 } },
    null,
  ])
  assert.equal(e.zeilen.length, 3)
  assert.deepEqual(e.summe, { neu: 1, dublette: 1, fehler: 1, angelegt: 0 })
})

test('LIED-IMP-1 · 5 — Statuswörter und Hinweisspalte', () => {
  assert.deepEqual(m.statusAnzeige('dublette'), { wort: 'gibt es schon', variant: 'warn' })
  assert.equal(m.statusAnzeige('angelegt').variant, 'ok')
  assert.equal(m.zeilenHinweis({ meldung: 'M', hinweise: ['H'], anfang: 'A' }), 'M')
  assert.equal(m.zeilenHinweis({ hinweise: ['H1', 'H2'] }), 'H1 H2')
  assert.equal(m.zeilenHinweis({ anfang: 'Großer Gott' }), '„Großer Gott…“')
})

test('LIED-IMP-1 · 6 — Seite ist erreichbar: Route, Menü, Titel, Knopf in der Liste', () => {
  const router = lies('router.js')
  assert.match(router, /LiedImport:\s+\(\) => import\('\.\/pages\/LiedImport\.vue'\)/)
  assert.match(router, /'#\/lieder\/import': 'LiedImport'/)
  assert.match(lies('menue.js'), /'LiedNeu', 'LiedImport'/)
  assert.match(lies('fenstertitel.js'), /LiedImport: 'Lieder importieren'/)
  const liste = lies('pages/Lieder.vue')
  assert.match(liste, /as="a" variant="secondary" href="#\/lieder\/import"/)
  // genau EIN Primärknopf im Kopf der Liste
  const kopf = liste.slice(liste.indexOf('dk-screen-header'), liste.indexOf('<!-- Toolbar -->'))
  assert.equal((kopf.match(/variant="primary"/g) || []).length, 1)
})

test('LIED-IMP-1 · 7 — Seite: Seitenrahmen, Server entscheidet, ein Primärknopf', () => {
  const s = lies('pages/LiedImport.vue')
  assert.match(s, /class="dk-screen dk-screen-enter"/)
  assert.match(s, /IMPORT_VORSCHAU/)
  assert.match(s, /IMPORT_UEBERNEHMEN/)
  assert.match(s, /webkitdirectory/)
  assert.match(s, /lied_rechte/)
  // EIN Primärknopf: erst importieren, danach zur Liste
  assert.equal((s.match(/variant="primary"/g) || []).length, 1)
  assert.match(s, /if \(fertig\.value\) navigate\('#\/lieder'\)\s+else uebernehmen\(\)/)
  // die Pfade der Schnittstelle stimmen mit dem Server überein
  assert.equal(m.IMPORT_VORSCHAU, 'diakronos.psalmos.api.liedimport.import_lieder_vorschau')
  assert.equal(m.IMPORT_UEBERNEHMEN, 'diakronos.psalmos.api.liedimport.import_lieder_uebernehmen')
})
