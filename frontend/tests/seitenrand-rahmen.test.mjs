/**
 * SEITENRAND (Manuel 1.12.): „Ressourcen verwalten“ klebte am Handy am
 * Bildschirmrand — die Seite hatte den gemeinsamen Seitenrahmen `.dk-screen`
 * nicht (ebenso „Kalender verwalten“). Der Rand hat EINE Quelle
 * (`index.css` → `.dk-screen`); jede Seite des Routers muss ihn tragen.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const SRC = new URL('../src/diakonos/', import.meta.url)
const lies = (p) => readFileSync(new URL(p, SRC), 'utf8')

test('SEITENRAND: jede Seite des Routers trägt den gemeinsamen Seitenrahmen', () => {
  const router = lies('router.js')
  const seiten = [...router.matchAll(/import\('\.\/(pages\/[^']+\.vue)'\)/g)].map((m) => m[1])
  assert.ok(seiten.length > 40, 'Seitenliste des Routers nicht gefunden')
  // Bewusste Ausnahmen — jede mit Grund; die Liste wird NICHT erweitert,
  // ohne dass die Seite ihren Rand nachweislich anders bekommt.
  const AUSNAHMEN = new Set([
    'pages/Kalender.vue',              // eigener Rahmen fürs Raster (volle Höhe)
    'pages/KalenderImport.vue',        // eigener, schmaler Rahmen
    'pages/einrichtung/Assistent.vue', // Vollbild-Assistent mit eigener Kopfzeile
    'pages/mitglieder/Bereich.vue',    // reine Hülle, lädt pages/Personen.vue
  ])
  const ohne = [...new Set(seiten)].filter((p) => {
    if (AUSNAHMEN.has(p)) return false
    const text = lies(p)
    const vorlage = text.slice(0, text.lastIndexOf('</template>'))
    return !/class="[^"]*\bdk-screen\b/.test(vorlage) && !/\bdk-screen\b/.test(vorlage)
  })
  assert.deepEqual(ohne, [], 'Seiten ohne .dk-screen — ihnen fehlt der Abstand zum Bildschirmrand')
})

test('SEITENRAND: die Verwaltungsseiten haben den Rahmen am Wurzelelement', () => {
  for (const p of ['pages/RessourcenVerwaltung.vue', 'pages/KalenderVerwaltung.vue']) {
    assert.match(lies(p), /^<template>\s*<div class="dk-screen dk-screen-enter /, p)
  }
})

test('SEITENRAND: keine eigene Randangabe neben der einen Quelle', () => {
  for (const [p, klasse] of [['pages/RessourcenVerwaltung.vue', 'rv-seite'], ['pages/KalenderVerwaltung.vue', 'kv-seite']]) {
    const regel = lies(p).match(new RegExp(`\\.${klasse}\\s*\\{([^}]*)\\}`))?.[1] || ''
    assert.doesNotMatch(regel, /padding|margin/, `${p}: der Rand kommt aus .dk-screen`)
  }
})
