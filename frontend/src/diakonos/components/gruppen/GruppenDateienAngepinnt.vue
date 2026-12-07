<template>
  <!-- BEF-1207a — angepinnte Dateien in der Gruppenübersicht.

       Die Karte erscheint NUR, wenn es angepinnte Dateien gibt: kein
       Leerzustand, kein Ladebild — die Übersicht soll ohne sie nicht springen.
       Quelle ist dieselbe Liste wie im Reiter „Dateien“ (`dateien.liste`,
       der Server prüft LESEN); verwaltet wird weiterhin nur dort. -->
  <DkCard v-if="zeilen.length" title="Angepinnte Dateien" data-angepinnte-dateien>
    <template #actions>
      <DkButton variant="ghost" size="md" @click="emit('alle')">Alle Dateien</DkButton>
    </template>
    <ul class="gda-liste">
      <li v-for="z in zeilen" :key="z.name" class="gda-zeile" :data-datei="z.name">
        <span class="gda-symbol" aria-hidden="true"><DkSymbol name="pin" :groesse="16" /></span>
        <a
          v-if="imBrowserOeffenbar(z)"
          class="gda-name"
          :href="urlFuer(z)"
          target="_blank"
          rel="noopener"
          :title="`${TEXTE.oeffnen}: ${z.dateiname}`"
        >{{ z.dateiname }}</a>
        <a
          v-else
          class="gda-name"
          :href="urlFuer(z)"
          :download="z.dateiname"
          :title="`${TEXTE.herunterladen}: ${z.dateiname}`"
        >{{ z.dateiname }}</a>
        <span v-if="z.groesseText" class="gda-meta">{{ z.groesseText }}</span>
      </li>
    </ul>
  </DkCard>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { apiCall, apiUrl } from '../../composables/useApi.js'
import DkCard from '../ui/DkCard.vue'
import DkButton from '../ui/DkButton.vue'
import DkSymbol from '../ui/DkSymbol.vue'
import { PFADE, TEXTE, angepinnteAus, imBrowserOeffenbar } from './gruppenDateien.mjs'

const props = defineProps({
  /** Kennung der HAUPTgruppe (auf einer Untergruppen-Seite: der Obergruppe). */
  gruppe: { type: String, required: true },
  /** Kennung dieser Untergruppe (leer auf einer Gruppenseite). */
  untergruppe: { type: String, default: '' },
})
const emit = defineEmits(['alle'])

const rohdaten = ref(null)
const zeilen = computed(() => angepinnteAus(rohdaten.value))
let ladeNr = 0

function urlFuer(z) {
  const pfad = String(apiUrl(PFADE.datei) || '')
  if (!pfad || !z?.name) return ''
  return `${pfad}?name=${encodeURIComponent(z.name)}`
}

async function laden() {
  const nr = ++ladeNr
  if (!props.gruppe) { rohdaten.value = null; return }
  const p = { gruppe: props.gruppe }
  if (props.untergruppe) p.untergruppe = props.untergruppe
  try {
    const antwort = await apiCall(PFADE.liste, p)
    if (nr === ladeNr) rohdaten.value = antwort
  } catch {
    // Kein Leserecht oder Modul aus: die Karte bleibt einfach weg.
    if (nr === ladeNr) rohdaten.value = null
  }
}

onMounted(laden)
watch(() => [props.gruppe, props.untergruppe], laden)
</script>

<style scoped>
.gda-liste { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--sp-2); }
.gda-zeile { display: flex; align-items: center; gap: var(--sp-2); min-width: 0; }
.gda-symbol { display: inline-flex; color: var(--muted); flex: none; }
.gda-name {
  flex: 1;
  min-width: 0;
  color: var(--text);
  font-size: var(--fs-sm);
  overflow-wrap: anywhere;
  text-decoration: none;
}
.gda-name:hover { text-decoration: underline; }
.gda-meta { color: var(--muted); font-size: var(--fs-xs); flex: none; }
</style>
