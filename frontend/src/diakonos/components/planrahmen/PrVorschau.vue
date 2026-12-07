<template>
  <!-- VORL-UX4: der Plan, wie er mit dieser Vorlage aussieht — Beispieltermine
       aus dem Probelauf, nichts wird gespeichert. Die Ansicht kommt LIVE aus
       dem Entwurf (Spalten, Format, Art wirken sofort). -->
  <section class="pr-vs" data-plan-vorschau :aria-busy="vorschau?.rechnet ? 'true' : 'false'">
    <header class="pr-vs-kopf">
      <span class="pr-vs-marke">Vorschau</span>
      <span class="pr-vs-leise">Beispieltermine der nächsten {{ VORSCHAU_WOCHEN }} Wochen · nichts wird gespeichert</span>
      <DkButton v-if="hatDaten && !gross" variant="secondary" size="sm" class="pr-vs-gross" @click="grossOffen = true">Groß ansehen</DkButton>
    </header>

    <p v-if="vorschau?.fehler?.length || fehlerInVorlage" class="pr-vs-hinweis" role="status" data-vorschau-fehler>
      Vorschau nicht möglich, solange die Vorlage Fehler hat. Die Regelprüfung oben nennt sie.
    </p>
    <p v-else-if="!vorschau?.ergebnis" class="pr-vs-leise" role="status">
      {{ vorschau?.rechnet ? 'Vorschau wird gerechnet …' : 'Noch keine Vorschau.' }}
    </p>
    <p v-else-if="!termine.length" class="pr-vs-leise" role="status">
      In den nächsten {{ VORSCHAU_WOCHEN }} Wochen entstehen keine Termine. Lege unter „Wann?“ fest, wann etwas stattfindet.
    </p>

    <div v-if="hatDaten" class="pr-vs-blatt">
      <label v-if="brauchtTermin && termine.length > 1" class="pr-vs-wahl">Termin
        <select v-model="terminId" class="dk-form-select">
          <option v-for="t in termine" :key="t.id" :value="t.id">{{ datumText(t.datum) }}</option>
        </select>
      </label>
      <PrAnsicht
        :plan="plan" :termine="termine" :eintraege="vorschau.ergebnis.eintraege || []"
        :definitionen="definitionen" :ansicht="wirksameAnsicht" :termin="termin" :bearbeitbar="false"
      />
    </div>

    <DkDialog v-if="!gross" v-model="grossOffen" :title="'Vorschau: ' + ansichtName" size="lg">
      <PrVorschau v-if="grossOffen" :ansicht="ansicht" gross />
    </DkDialog>
  </section>
</template>

<script setup>
import { computed, inject, ref } from 'vue'
import { datumText } from '../../composables/usePlanrahmen.js'
import { VORSCHAU, VORSCHAU_WOCHEN } from '../../composables/usePlanVorschau.js'
import DkButton from '../ui/DkButton.vue'
import DkDialog from '../ui/DkDialog.vue'
import PrAnsicht from './PrAnsicht.vue'

defineOptions({ name: 'PrVorschau' })

const props = defineProps({
  /** Die Ansicht aus dem ENTWURF (live); ohne Angabe: einfache Tabelle. */
  ansicht: { type: Object, default: null },
  /** true = Darstellung im großen Fenster (kein eigener „Groß ansehen“-Knopf). */
  gross: { type: Boolean, default: false },
  /** true = die Regelprüfung meldet Fehler; die gezeigten Beispieltermine sind dann der letzte gültige Stand. */
  fehlerInVorlage: { type: Boolean, default: false },
})

const vorschau = inject(VORSCHAU, null)
const grossOffen = ref(false)
const terminId = ref('')

const wirksameAnsicht = computed(() => props.ansicht || { art: 'tabelle' })
const ansichtName = computed(() => wirksameAnsicht.value.name || 'Plan')
const termine = computed(() => vorschau?.ergebnis?.termine || [])
const hatDaten = computed(() => Boolean(vorschau?.ergebnis) && termine.value.length > 0)
const brauchtTermin = computed(() => ['programm', 'ablauf'].includes(wirksameAnsicht.value.art))
const termin = computed(() => termine.value.find((t) => t.id === terminId.value) || termine.value[0] || null)
const definitionen = computed(() => new Map([['probelauf', vorschau?.definition || {}]]))
const plan = computed(() => ({
  titel: vorschau?.definition?.name || 'Vorschau',
  parameter: {},
  ansichten: [wirksameAnsicht.value],
}))
</script>

<style scoped>
.pr-vs { display: flex; flex-direction: column; gap: var(--sp-3); min-width: 0; }
.pr-vs-kopf { display: flex; align-items: center; flex-wrap: wrap; gap: var(--sp-2); }
.pr-vs-marke { font-size: var(--fs-12); font-weight: var(--fw-fett); text-transform: uppercase; letter-spacing: 0.08em; color: var(--accent-ink, var(--dk-text-muted)); }
.pr-vs-leise { font-size: var(--fs-12); color: var(--dk-text-muted); margin: 0; flex: 1 1 0; min-width: 0; }
.pr-vs-hinweis { font-size: var(--fs-12); color: var(--dk-warning); margin: 0; }
.pr-vs-blatt {
  background: var(--dk-surface); border: var(--rahmen-breite) solid var(--rahmen-farbe); border-radius: var(--radius);
  padding: var(--sp-3); min-width: 0; overflow-x: auto; display: flex; flex-direction: column; gap: var(--sp-3);
}
.pr-vs-wahl { display: flex; flex-direction: column; gap: var(--sp-1); font-size: var(--fs-12); font-weight: var(--fw-fett); color: var(--dk-text-muted); max-width: 240px; }
</style>
