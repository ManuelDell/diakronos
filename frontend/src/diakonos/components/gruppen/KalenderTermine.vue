<template>
  <!-- KAL-TERMINE (DMB-1e26ca39e9fa, Manuel 05.12.): Termine EINES Kalenders
       markieren und im Stapel verschieben oder löschen. -->
  <DkDialog :model-value="!!kalender" :title="kalender ? `Termine in „${kalender.titel}“` : 'Termine'" size="lg" @update:model-value="$emit('schliessen')">
    <div v-if="kalender" class="kt" data-test="kt">
      <div class="kt-filter">
        <DkSegment :model-value="zeitraum" :options="ZEITRAEUME" aria-label="Zeitraum" @update:model-value="zeitraumWaehlen" />
        <input v-model="suche" class="dk-ui-eingabe kt-suche" type="search" placeholder="Titel suchen" aria-label="Termine nach Titel suchen" data-test="kt-suche" @input="sucheGeaendert" />
      </div>

      <DkHint v-if="fehler" variant="err" role="alert">{{ fehler }}</DkHint>
      <DkSkelett v-if="laedt && !termine.length" form="zeilen" :anzahl="4" text="Termine werden geladen" />
      <DkEmpty v-else-if="!termine.length && !fehler" icon="📅" title="Keine Termine" :text="leerText" />

      <template v-else-if="termine.length">
        <div class="kt-kopf">
          <DkCheckbox :model-value="alle" data-test="kt-alle" @update:model-value="alleUmschalten">
            {{ auswahl.length ? `${termineWort(auswahl.length)} markiert` : 'Alle markieren' }}
          </DkCheckbox>
          <span v-if="mehr" class="kt-mehr">Es werden die ersten {{ max }} gezeigt — mit der Suche eingrenzen.</span>
        </div>
        <ul class="kt-liste" data-test="kt-liste">
          <li v-for="t in termine" :key="t.name" class="kt-zeile">
            <DkCheckbox :model-value="auswahl.includes(t.name)" @update:model-value="auswahl = umschalten(auswahl, t.name)">
              <span class="kt-titel">{{ t.titel || 'Ohne Titel' }}</span>
              <span class="kt-zeit">{{ terminZeit(t.start, t.ganztaegig) }}<template v-if="t.serie"> · Serie</template></span>
            </DkCheckbox>
          </li>
        </ul>
      </template>

      <!-- Rückfrage vor dem Löschen: im selben Fenster, kein zweiter Dialog. -->
      <DkHint v-if="loeschFrage" variant="warn" data-test="kt-frage">
        {{ termineWort(auswahl.length) }} in den Papierkorb legen? Sie bleiben 7 Tage wiederherstellbar.
        <span class="kt-frage-knoepfe">
          <DkButton variant="danger" size="md" :loading="laeuft" data-test="kt-loeschen-ja" @click="anwenden('loeschen')">Löschen</DkButton>
          <DkButton variant="secondary" size="md" :disabled="laeuft" @click="loeschFrage = false">Abbrechen</DkButton>
        </span>
      </DkHint>
    </div>

    <template #footer>
      <template v-if="auswahl.length && !loeschFrage">
        <DkSelect v-if="ziele.length" v-model="ziel" class="kt-ziel" :options="ziele" placeholder="Verschieben nach …" aria-label="Zielkalender" data-test="kt-ziel" />
        <DkButton v-if="ziele.length" variant="secondary" :disabled="!ziel" :loading="laeuft" data-test="kt-verschieben" @click="anwenden('verschieben')">Verschieben</DkButton>
        <DkButton variant="ghost" :disabled="laeuft" data-test="kt-loeschen" @click="loeschFrage = true">Löschen</DkButton>
      </template>
      <DkButton variant="secondary" :disabled="laeuft" @click="$emit('schliessen')">Schließen</DkButton>
    </template>
  </DkDialog>
</template>

<script setup>
/**
 * KalenderTermine — der Bereich „Termine“ je Kalender in der Verwaltung.
 *
 * Der Server prüft das Recht (Kalender verwalten; beim Verschieben auch das
 * Ziel) und dass jeder markierte Termin zu diesem Kalender gehört. Die
 * Oberfläche bietet als Ziel nur Kalender an, die in der Verwaltungsliste
 * stehen — die Prüfung bleibt beim Server.
 */
import { computed, ref, watch } from 'vue'
import { apiCall } from '../../composables/useApi.js'
import { showToast } from '../../composables/useToast.js'
import DkButton from '../ui/DkButton.vue'
import DkCheckbox from '../ui/DkCheckbox.vue'
import DkDialog from '../ui/DkDialog.vue'
import DkEmpty from '../ui/DkEmpty.vue'
import DkHint from '../ui/DkHint.vue'
import DkSegment from '../ui/DkSegment.vue'
import DkSelect from '../ui/DkSelect.vue'
import DkSkelett from '../ui/DkSkelett.vue'
import {
  TERMINE_LISTE, TERMINE_SAMMEL, ZEITRAEUME, alleMarkiert, ergebnisText,
  gueltigeAuswahl, terminZeit, termineWort, umschalten,
} from './kalender-termine.mjs'

const props = defineProps({
  /** Der Kalender ({name, titel}) — `null` = Fenster zu. */
  kalender: { type: Object, default: null },
  /** Alle Kalender der Verwaltungsliste ({name, titel}) — mögliche Ziele. */
  alleKalender: { type: Array, default: () => [] },
})
const emit = defineEmits(['schliessen', 'geaendert'])

const zeitraum = ref('kommend')
const suche = ref('')
const termine = ref([])
const mehr = ref(false)
const max = ref(500)
const auswahl = ref([])
const ziel = ref('')
const laedt = ref(false)
const laeuft = ref(false)
const fehler = ref('')
const loeschFrage = ref(false)
let anfrage = 0
let sucheUhr = null

const ziele = computed(() => props.alleKalender
  .filter((k) => k.name !== props.kalender?.name)
  .map((k) => ({ value: k.name, label: k.titel || k.name })))
const alle = computed(() => alleMarkiert(termine.value, auswahl.value))
const leerText = computed(() => (suche.value.trim()
  ? 'Kein Termin passt zur Suche.'
  : zeitraum.value === 'kommend' ? 'In diesem Kalender steht kein kommender Termin.'
    : zeitraum.value === 'vergangen' ? 'In diesem Kalender steht kein vergangener Termin.'
      : 'In diesem Kalender steht kein Termin.'))

async function laden() {
  if (!props.kalender) return
  const nummer = ++anfrage
  laedt.value = true
  fehler.value = ''
  try {
    const antwort = await apiCall(TERMINE_LISTE, {
      kalender: props.kalender.name, zeitraum: zeitraum.value, suche: suche.value.trim(),
    })
    if (nummer !== anfrage) return
    termine.value = Array.isArray(antwort?.termine) ? antwort.termine : []
    mehr.value = antwort?.mehr === true
    max.value = Number(antwort?.max) || 500
    auswahl.value = gueltigeAuswahl(termine.value, auswahl.value)
  } catch (e) {
    if (nummer !== anfrage) return
    termine.value = []
    fehler.value = e?.message || 'Die Termine konnten nicht geladen werden.'
  } finally {
    if (nummer === anfrage) laedt.value = false
  }
}

function zeitraumWaehlen(wert) {
  zeitraum.value = wert || 'kommend'
  auswahl.value = []
  loeschFrage.value = false
  laden()
}

function sucheGeaendert() {
  clearTimeout(sucheUhr)
  sucheUhr = setTimeout(laden, 250)
}

function alleUmschalten(an) {
  auswahl.value = an ? termine.value.map((t) => t.name) : []
}

async function anwenden(aktion) {
  if (laeuft.value || !auswahl.value.length) return
  if (aktion === 'verschieben' && !ziel.value) return
  laeuft.value = true
  fehler.value = ''
  try {
    const antwort = await apiCall(TERMINE_SAMMEL, {
      kalender: props.kalender.name, termine: auswahl.value, aktion,
      wert: aktion === 'verschieben' ? ziel.value : undefined,
    })
    const zielTitel = ziele.value.find((z) => z.value === ziel.value)?.label || ''
    showToast(ergebnisText(antwort, zielTitel))
    auswahl.value = []
    ziel.value = ''
    loeschFrage.value = false
    emit('geaendert', antwort)
    await laden()
  } catch (e) {
    fehler.value = e?.message || 'Die Änderung konnte nicht gespeichert werden.'
  } finally {
    laeuft.value = false
  }
}

watch(() => props.kalender?.name, (name) => {
  zeitraum.value = 'kommend'
  suche.value = ''
  termine.value = []
  auswahl.value = []
  ziel.value = ''
  fehler.value = ''
  loeschFrage.value = false
  if (name) laden()
}, { immediate: true })
</script>

<style scoped>
.kt { display: flex; flex-direction: column; gap: var(--sp-3); }
.kt-filter { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-3); }
.kt-suche { flex: 1 1 200px; min-width: 0; }
.kt-kopf { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--sp-2); }
.kt-mehr { font-size: var(--fs-sm); color: var(--muted); }
.kt-liste { list-style: none; margin: 0; padding: 0; max-height: 50vh; overflow-y: auto; display: flex; flex-direction: column; }
.kt-zeile { padding: var(--sp-2) 0; border-top: var(--rahmen-breite) solid var(--rahmen-farbe); }
.kt-titel { display: block; color: var(--text); }
.kt-zeit { display: block; font-size: var(--fs-sm); color: var(--muted); }
.kt-frage-knoepfe { display: flex; gap: var(--sp-2); margin-top: var(--sp-2); }
.kt-ziel { min-width: 0; flex: 1 1 180px; }
</style>
