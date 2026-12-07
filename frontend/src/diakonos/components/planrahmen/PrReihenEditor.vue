<template>
  <div class="pr-re">
    <!-- Kurzform: eine Zeitachse, Felder ohne Präfix -->
    <template v-if="!reihen.length">
      <PrTermineEditor v-show="teil !== 'felder'" :termine="sicherTermine()" :reihen-ids="['standard']" :kontext="kontext" :meldungen="meldungen" basis-pfad="termine" />
      <!-- UX-C3a: Kennung der Zwischenüberschrift „Felder pro Termin“ kommt von
           außen (Sprungziel „Felder“ des Plantyp-Editors) — hier nur der Halt. -->
      <h4 v-show="teil !== 'termine'" class="pr-re-titel" :id="felderAnker || undefined" :data-abschnitt="felderAnker || undefined">Was wird geplant?<PrHilfe id="felder" /></h4>
      <PrFelderEditor v-show="teil !== 'termine'" :felder="sicherFelder()" :kontext="kontext" :meldungen="meldungen" basis-pfad="felder/" />
      <DkButton
        v-show="teil !== 'felder'"
        variant="secondary"
        size="md"
        @click="zuReihenWechseln"
      >+ Zweite Terminreihe (z. B. Probe am Freitag)</DkButton>
    </template>

    <!-- Mehrere Reihen: jede mit eigener Zeitachse und eigenen Feldern -->
    <template v-else>
      <!-- UX-C3b (Operator-Zusatz aus Review UX-C3a): Bei mehreren Terminreihen
           gab es keine Kennung für die Sprungleiste — „Felder“ bewirkte nichts.
           Die Kennung hängt jetzt an der Feld-Überschrift der ERSTEN Reihe
           (Sprungziel = ihre Felder). Eine Kennung, die von außen kommt
           (`felderAnker`), gewinnt: in der Kurzform trägt sie „Felder pro
           Termin“ bereits selbst. -->
      <div v-for="(reihe, ri) in reihen" :key="ri" class="pr-re-reihe">
        <div class="pr-re-kopf">
          <PrNameKennung
            v-model:name="reihe.name" v-model:kennung="reihe.id"
            platzhalter="Gottesdienst" kennung-platzhalter="gottesdienst" name-label="Name der Reihe" kennung-label="Kennung der Reihe"
          />
          <span v-if="reihe.termine?.abgeleitet" class="dk-badge dk-badge-brand">abgeleitet</span>
          <PrPfadMeldungen :meldungen="meldungen" :pfad="'terminreihen/' + ri + '/id'" />
          <PrPfadMeldungen :meldungen="meldungen" :pfad="'terminreihen/' + ri + '/name'" />
          <DkButton
            v-if="reihen.length > 1"
            variant="ghost"
            size="md"
            aria-label="Terminreihe entfernen"
            @click="reiheLoeschen(ri)"
          >✕</DkButton>
        </div>
        <PrTermineEditor v-show="teil !== 'felder'" :termine="sicherReihenTermine(reihe)" :reihen-ids="reihenIds" :kontext="kontext" :meldungen="meldungen" :basis-pfad="'terminreihen/' + ri + '/termine'" />
        <h5
          v-show="teil !== 'termine'"
          class="pr-re-unter-titel"
          :id="ri === 0 && felderAnker ? felderAnker : undefined"
          :data-abschnitt="ri === 0 && felderAnker ? felderAnker : undefined"
        >Felder dieser Reihe<span v-if="reihe.id"> — Pfade beginnen mit „{{ reihe.id }}:“</span></h5>
        <PrFelderEditor
          v-show="teil !== 'termine'"
          :felder="sicherReihenFelder(reihe)" :kontext="kontext"
          :meldungen="meldungen" :basis-pfad="'terminreihen/' + ri + '/felder/'"
        />
      </div>
      <div v-show="teil !== 'felder'" class="pr-re-knopfzeile">
        <DkButton
          variant="secondary"
          size="md"
          @click="reiheHinzufuegen(false)"
        >+ Eigene Terminreihe</DkButton>
        <DkButton
          variant="secondary"
          size="md"
          @click="reiheHinzufuegen(true)"
        >+ Abgeleitete Terminreihe (z. B. Probe vor dem Gottesdienst)</DkButton>
        <DkButton
          variant="ghost"
          size="md"
          @click="zurKurzform"
        >Zur einfachen Form zurück (nur eine Reihe)</DkButton>
      </div>
    </template>
  </div>
</template>

<script setup>
/**
 * Termine + Felder einer Plantyp-Definition: Kurzform (termine/felder auf
 * oberster Ebene) oder mehrere Terminreihen mit eigener Zeitachse, inklusive
 * abgeleiteter Reihen. Die Umstellung ist verlustfrei — bestehende Werte
 * wandern in die erste Reihe.
 */
import { computed } from 'vue'
import PrTermineEditor from './PrTermineEditor.vue'
import PrFelderEditor from './PrFelderEditor.vue'
import PrPfadMeldungen from './PrPfadMeldungen.vue'
import PrHilfe from './PrHilfe.vue'
import PrNameKennung from './PrNameKennung.vue'
import DkButton from '../../components/ui/DkButton.vue'

const props = defineProps({
  definition: { type: Object, required: true },
  kontext: { type: Object, default: () => ({}) },
  meldungen: { type: Array, default: () => [] },
  /**
   * UX-C3a: Kennung, die die Zwischenüberschrift „Felder pro Termin“ als
   * Sprungziel trägt (`pr-pe-felder`). Sie kommt aus `abschnitte.mjs`, damit
   * Sprungliste und Markup dieselbe Quelle nutzen. Leer = kein Sprungziel.
   */
  felderAnker: { type: String, default: '' },
  /** VORL-S2: 'termine' oder 'felder' zeigt nur diesen Teil (Schritt „Wann?“ bzw. „Was?“); 'alles' beide. */
  teil: { type: String, default: 'alles' },
})

const reihen = computed(() => (Array.isArray(props.definition.terminreihen) ? props.definition.terminreihen : []))
const reihenIds = computed(() => ['standard', ...reihen.value.map((r) => r.id).filter(Boolean)])

function sicherTermine() {
  if (!props.definition.termine || typeof props.definition.termine !== 'object') props.definition.termine = {}
  return props.definition.termine
}
function sicherFelder() {
  if (!Array.isArray(props.definition.felder)) props.definition.felder = []
  return props.definition.felder
}
function sicherReihenTermine(reihe) {
  if (!reihe.termine || typeof reihe.termine !== 'object') reihe.termine = {}
  return reihe.termine
}
function sicherReihenFelder(reihe) {
  if (!Array.isArray(reihe.felder)) reihe.felder = []
  return reihe.felder
}

function zuReihenWechseln() {
  const quelle = { termine: sicherTermine(), felder: sicherFelder() }
  props.definition.terminreihen = [{ id: 'standard', name: 'Hauptreihe', ...quelle }]
  delete props.definition.termine
  delete props.definition.felder
}

function reiheHinzufuegen(abgeleitet) {
  if (!Array.isArray(props.definition.terminreihen)) props.definition.terminreihen = []
  const neu = { id: '', name: '', termine: {}, felder: [] }
  if (abgeleitet) {
    const ziel = reihenIds.value.find((id) => id) || 'standard'
    neu.termine = { abgeleitet: { von: ziel, versatz: '-2T' } }
    neu.name = 'Probe'
  }
  props.definition.terminreihen.push(neu)
}

function reiheLoeschen(ri) { reihen.value.splice(ri, 1) }

function zurKurzform() {
  if (reihen.value.length !== 1) return
  const r = reihen.value[0]
  props.definition.termine = r.termine || {}
  props.definition.felder = r.felder || []
  delete props.definition.terminreihen
}
</script>

<style scoped>
.pr-re { display: flex; flex-direction: column; gap: var(--sp-3); }
/* UX-C3a: „Felder pro Termin“ kann ein Sprungziel des Plantyp-Editors sein
   (`felderAnker`). Der Abstand zur Lesekante muss HIER stehen: das scoped-CSS
   der Seite erreicht ein Element im Kind nicht (Scoped-Attribut fehlt), die
   Überschrift klebte sonst unter dem Band der Sprungleiste. */
/* VORL-UX3: „Was wird geplant?“ steht wie die übrigen Fragen der Seite. */
.pr-re-titel { scroll-margin-top: 90px; font-size: var(--fs-20); font-weight: var(--fw-fett); color: var(--dk-text); margin: var(--sp-4) 0 0; }
.pr-re-reihe { border: 1px solid var(--dk-border); border-radius: 12px; background: var(--dk-surface); padding: var(--sp-3); display: flex; flex-direction: column; gap: var(--sp-2); }
.pr-re-kopf { display: flex; align-items: center; gap: var(--sp-2); flex-wrap: wrap; }
.pr-re-id { max-width: 180px; font-family: var(--font-mono); }
.pr-re-unter-titel { scroll-margin-top: 90px; font-size: var(--fs-12); font-weight: var(--fw-fett); text-transform: uppercase; letter-spacing: 0.05em; color: var(--dk-text-muted); margin: var(--sp-1) 0 0; }
.pr-re-knopfzeile { display: flex; gap: var(--sp-2); flex-wrap: wrap; }
</style>
