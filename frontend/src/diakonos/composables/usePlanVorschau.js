/**
 * VORL-UX4 (Manuel 07.12.) — die Plan-Vorschau im Vorlagen-Editor.
 *
 * „Immer wenn etwas am Ende ein Layout produziert, muss es eine Vorschau
 * geben.“ Die Vorschau rechnet den ENTWURF als Probelauf (acht Wochen ab
 * heute, nichts wird gespeichert) und zeigt ihn mit der gewählten Ansicht.
 *
 *   · Ändern sich Termine, Felder oder Regeln, rechnet sie im Hintergrund
 *     neu (verzögert, damit nicht jeder Tastendruck einen Lauf auslöst).
 *   · Ändert sich nur eine ANSICHT, wird nichts gerechnet: Spalten, Format
 *     und Art wirken sofort auf die schon vorhandenen Beispieltermine.
 */
import { onUnmounted, reactive, watch } from 'vue'

export const VORSCHAU = Symbol('pr-plan-vorschau')
export const VORSCHAU_WOCHEN = 8
const VERZOEGERUNG_MS = 900

/** Heute als YYYY-MM-DD in Ortszeit. */
export function heuteIso(jetzt = new Date()) {
  const zwei = (n) => String(n).padStart(2, '0')
  return `${jetzt.getFullYear()}-${zwei(jetzt.getMonth() + 1)}-${zwei(jetzt.getDate())}`
}

/** Der Teil der Definition, von dem die Beispieldaten abhängen (ohne Ansichten). */
export function datenSignatur(definition) {
  const { ansichten: _ansichten, ...rest } = definition || {}
  return JSON.stringify(rest)
}

/**
 * @param {() => object} definitionHolen  liefert den aktuellen Entwurf
 * @param {Function} trockenlauf  usePlanrahmen().trockenlauf
 * @param {{ aktiv?: () => boolean, anzeige?: Function }} [optionen]
 */
export function usePlanVorschau(definitionHolen, trockenlauf, optionen = {}) {
  const stand = reactive({
    /** Antwort des Probelaufs (termine, eintraege, …) oder null. */
    ergebnis: null,
    /** Die Definition, mit der `ergebnis` gerechnet wurde. */
    definition: null,
    fehler: [],
    rechnet: false,
  })
  let nummer = 0
  let wecker = null

  async function rechnen() {
    const n = ++nummer
    const def = JSON.parse(JSON.stringify(definitionHolen() || {}))
    stand.rechnet = true
    try {
      const antwort = await trockenlauf(def, {}, heuteIso(), VORSCHAU_WOCHEN)
      if (n !== nummer) return
      stand.ergebnis = antwort || null
      stand.definition = def
      stand.fehler = []
      optionen.anzeige?.(antwort?.anzeige || {})
    } catch (e) {
      if (n !== nummer) return
      // Eine Vorlage mit Fehlern lässt sich nicht rechnen — das ist kein
      // Störfall, sondern der Normalzustand beim Bauen. Die alte Vorschau
      // bleibt stehen, bis es wieder geht.
      stand.fehler = [String(e?.message || e || 'Vorschau nicht möglich')]
    } finally {
      if (n === nummer) stand.rechnet = false
    }
  }

  function planen() {
    if (optionen.aktiv && !optionen.aktiv()) return
    clearTimeout(wecker)
    wecker = setTimeout(rechnen, VERZOEGERUNG_MS)
  }

  watch(() => datenSignatur(definitionHolen()), planen)
  onUnmounted(() => { nummer += 1; clearTimeout(wecker) })

  return { stand, rechnen, planen }
}
