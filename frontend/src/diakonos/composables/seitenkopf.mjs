/**
 * SEITENKOPF-1 (Manuel 01.12.) — EIN Kopf je Seite.
 *
 * Der Seitentitel steht genau einmal: fett in der Kopfzeile der App
 * (`AppTopbar`). Die Seite MELDET ihn hier (über `DkPageHeader`), statt ihn
 * selbst noch einmal zu zeigen — keine Brotkrumen, keine zweite Überschrift,
 * keine erklärende Unterzeile im Seiteninhalt.
 *
 * Gemeldet werden:
 *   titel   — der Name der Seite bzw. des Gegenstands („Jugend“, „Meine Dienste“)
 *   zurueck — Adresse der übergeordneten Seite (zeigt den Zurück-Pfeil)
 *   marken  — Kennzeichen, die eine ABWEICHUNG oder einen Zustand nennen
 *   info    — eine kurze Tatsache („12 von 40“), nie eine Beschreibung
 *
 * Kein DOM. Der Zustand gehört immer der zuletzt gemeldeten Seite; beim
 * Verlassen räumt nur der EIGENE Eintrag ab (ein später Abbau der alten Seite
 * löscht nicht den Kopf der neuen).
 */
import { reactive } from 'vue'

const LEER = { besitzer: 0, titel: '', zurueck: '', marken: [], info: '' }

export const seitenkopf = reactive({ ...LEER })

let zaehler = 0
/** Eine Kennung je meldender Stelle (Baustein-Instanz). */
export function neuerBesitzer() {
  zaehler += 1
  return zaehler
}

/** Nur Text, begrenzt — die Kopfzeile ist eine Zeile. */
export function kopfText(wert, grenze = 80) {
  return String(wert ?? '').replace(/\s+/g, ' ').trim().slice(0, grenze)
}

/** Die übergeordnete Seite aus Krumen `[{text, href?}]`: die letzte MIT Adresse. */
export function zurueckAus(krumen = []) {
  const liste = Array.isArray(krumen) ? krumen : []
  for (let i = liste.length - 1; i >= 0; i -= 1) {
    const href = liste[i] && typeof liste[i].href === 'string' ? liste[i].href : ''
    if (href.startsWith('#/')) return href
  }
  return ''
}

function markenListe(marken) {
  return (Array.isArray(marken) ? marken : [])
    .map((m) => ({ text: kopfText(m && m.text, 32), variant: (m && m.variant) || 'neutral' }))
    .filter((m) => m.text)
    .slice(0, 3)
}

export function meldeSeitenkopf(besitzer, { titel = '', zurueck = '', krumen = [], marken = [], info = '' } = {}) {
  seitenkopf.besitzer = besitzer
  seitenkopf.titel = kopfText(titel)
  seitenkopf.zurueck = (typeof zurueck === 'string' && zurueck.startsWith('#/')) ? zurueck : zurueckAus(krumen)
  seitenkopf.marken = markenListe(marken)
  seitenkopf.info = kopfText(info, 60)
}

export function raeumeSeitenkopf(besitzer) {
  if (seitenkopf.besitzer !== besitzer) return
  Object.assign(seitenkopf, { ...LEER, marken: [] })
}

// ── Die EINE Suche (Manuel 01.12.) ──────────────────────────────────────────
//
// Das Suchfeld der Kopfleiste durchsucht ZUERST die aktuelle Seite: die Seite
// meldet hier ihr Suchmodell (lesen/schreiben) und einen Platzhalter, ein
// eigenes Suchfeld im Seiteninhalt gibt es nicht mehr. „Überall suchen“ öffnet
// daneben die Befehlspalette (Strg K). Meldet keine Seite etwas, öffnet das
// Feld wie bisher direkt die Palette.
//
// Ein STAPEL statt eines Platzes: ein eingebetteter Abschnitt (Personen in den
// Einstellungen) meldet über der Seite, die ihn trägt; verschwindet er, gilt
// wieder die Suche der Seite.
export const seitensuche = reactive({ stapel: [] })

/** Die geltende Suche (zuletzt gemeldet) — oder null. */
export function aktiveSeitensuche() {
  return seitensuche.stapel.length ? seitensuche.stapel[seitensuche.stapel.length - 1] : null
}

export function meldeSeitensuche(besitzer, { platzhalter = '', lesen, schreiben } = {}) {
  if (typeof lesen !== 'function' || typeof schreiben !== 'function') return
  raeumeSeitensuche(besitzer)
  seitensuche.stapel.push({
    besitzer, platzhalter: kopfText(platzhalter, 60) || 'Diese Seite durchsuchen …', lesen, schreiben,
  })
}

export function raeumeSeitensuche(besitzer) {
  const i = seitensuche.stapel.findIndex((e) => e.besitzer === besitzer)
  if (i >= 0) seitensuche.stapel.splice(i, 1)
}

/**
 * Fokus auf die EINE Überschrift (Titel in der Kopfleiste) — nach dem Aufbau
 * einer Leseseite stünde er sonst auf `body`. `tabindex="-1"` macht die h1
 * programmatisch erreichbar, ohne sie in den Tab-Strom zu nehmen.
 */
export function fokusAufSeitentitel() {
  const el = globalThis.document?.querySelector?.('.dk-topbar-titel')
  if (!el) return
  el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
}
