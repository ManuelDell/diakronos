/**
 * LIED-IMP-1 (Manuel 01.12.) — reine Logik des Lieder-Imports.
 *
 * Kein Vue, kein DOM. Die Seite `pages/LiedImport.vue` wählt Dateien (einzeln
 * oder einen ganzen Ordner), diese Datei entscheidet, welche gelesen werden,
 * wandelt Bytes in Text und schneidet Stapel. Was ein Lied ist, entscheidet
 * der Server (`diakronos.psalmos.api.liedimport`).
 */

export const IMPORT_VORSCHAU = 'diakronos.psalmos.api.liedimport.import_lieder_vorschau'
export const IMPORT_UEBERNEHMEN = 'diakronos.psalmos.api.liedimport.import_lieder_uebernehmen'

/** Endungen, die der Server lesen kann. */
export const ENDUNGEN = ['sng', 'xml', 'txt']
export const ANNAHME = ENDUNGEN.map((e) => '.' + e).join(',')
/** Grenzen — dieselben wie am Server (`lied_import.MAX_ZEICHEN`, `MAX_DATEIEN`). */
export const MAX_BYTES = 200_000
export const STAPEL_DATEIEN = 25
export const STAPEL_ZEICHEN = 800_000

export function endung(name) {
  const m = /\.([A-Za-z0-9]{1,5})$/.exec(String(name || ''))
  return m ? m[1].toLowerCase() : ''
}

/**
 * Auswahl sortieren: lesbare Dateien und der Rest mit Grund. Ein Ordner
 * enthält fast immer auch anderes (Bilder, Sicherungen) — das ist kein Fehler,
 * es wird nur gezählt.
 * @param {{name:string, size:number}[]} dateien
 */
export function auswahlSortieren(dateien = []) {
  const lesbar = []
  const ausgelassen = []
  for (const d of Array.from(dateien || [])) {
    const name = String(d?.name || '')
    if (!name || name.startsWith('.')) continue
    if (!ENDUNGEN.includes(endung(name))) ausgelassen.push({ name, grund: 'anderes Format' })
    else if (Number(d.size) > MAX_BYTES) ausgelassen.push({ name, grund: 'zu groß für einen Liedtext' })
    else if (Number(d.size) === 0) ausgelassen.push({ name, grund: 'leer' })
    else lesbar.push(d)
  }
  lesbar.sort((a, b) => String(a.name).localeCompare(String(b.name), 'de', { numeric: true }))
  return { lesbar, ausgelassen }
}

/**
 * Bytes in Text. SongBeamer schreibt je nach Alter UTF-8 (mit Kennung),
 * UTF-16 oder Windows-1252; ein falsch geratener Zeichensatz machte aus „ü“
 * Zeichensalat. Reihenfolge: Kennung am Dateianfang → strenges UTF-8 →
 * Windows-1252 (liest jedes Byte, deshalb zuletzt).
 * @param {ArrayBuffer|Uint8Array} bytes
 */
export function bytesZuText(bytes) {
  const Bytes = globalThis.Uint8Array
  const b = bytes instanceof Bytes ? bytes : new Bytes(bytes)
  if (b.length >= 2 && b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b.subarray(2))
  if (b.length >= 2 && b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b.subarray(2))
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(b).replace(/^﻿/, '')
  } catch {
    return new TextDecoder('windows-1252').decode(b)
  }
}

/** Gelesene Dateien `{name, inhalt}` in Stapel für je einen Serveraufruf schneiden. */
export function stapel(dateien = [], maxDateien = STAPEL_DATEIEN, maxZeichen = STAPEL_ZEICHEN) {
  const aus = [[]]
  let zeichen = 0
  for (const d of dateien) {
    const laenge = String(d.inhalt || '').length
    const voll = aus[aus.length - 1].length >= maxDateien
      || (aus[aus.length - 1].length > 0 && zeichen + laenge > maxZeichen)
    if (voll) { aus.push([]); zeichen = 0 }
    aus[aus.length - 1].push(d)
    zeichen += laenge
  }
  return aus.filter((s) => s.length > 0)
}

/** Antworten mehrerer Stapel zu EINER Liste mit Summe zusammenlegen. */
export function antwortenVereinen(antworten = []) {
  const zeilen = []
  const summe = { neu: 0, dublette: 0, fehler: 0, angelegt: 0 }
  for (const a of antworten) {
    for (const z of (a?.zeilen || [])) zeilen.push(z)
    for (const k of Object.keys(summe)) summe[k] += Number(a?.summe?.[k]) || 0
  }
  return { zeilen, summe }
}

const STATUS = {
  neu: { wort: 'neu', variant: 'ok' },
  angelegt: { wort: 'angelegt', variant: 'ok' },
  dublette: { wort: 'gibt es schon', variant: 'warn' },
  fehler: { wort: 'nicht lesbar', variant: 'err' },
}
export function statusAnzeige(status) {
  return STATUS[status] || { wort: String(status || ''), variant: 'neutral' }
}

const FORMAT = { songbeamer: 'SongBeamer', openlyrics: 'OpenLP / OpenLyrics', text: 'Textdatei' }
export function formatName(format) { return FORMAT[format] || '' }

/** Hinweisspalte: Meldung des Servers, sonst seine Hinweise, sonst der Textanfang. */
export function zeilenHinweis(z) {
  if (z?.meldung) return z.meldung
  if (Array.isArray(z?.hinweise) && z.hinweise.length) return z.hinweise.join(' ')
  return z?.anfang ? `„${z.anfang}…“` : ''
}
