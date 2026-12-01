<template>
  <!-- SEITENKOPF-1 (Manuel 01.12.): Titel, Zurück-Weg und Kennzeichen stehen
       in der Kopfleiste der App (EIN Kopf je Seite). Die Aktionen der Seite
       stehen am Desktop ebenfalls dort (rechts neben dem Titel), am Handy
       mittig unter der Leiste. -->
  <Teleport v-if="$slots.actions" to="#dk-topbar-aktionen" defer :disabled="!inLeiste">
    <div class="dk-ui-pageheader" :class="{ 'is-leiste': inLeiste }">
      <div class="dk-ui-pageheader-aktionen">
        <slot name="actions" />
      </div>
    </div>
  </Teleport>
</template>

<script setup>
/**
 * DkPageHeader — der Seitenkopf MELDET, statt zu zeigen (SEITENKOPF-1,
 * Manuel 01.12.): Titel, übergeordnete Seite (aus `krumen`), Kennzeichen und
 * eine kurze Tatsache gehen an die Kopfzeile der App (`composables/
 * seitenkopf.mjs`). Im Seiteninhalt erscheinen nur noch die Aktionen.
 *
 * krumen: [{ text, href? }] — die letzte Krume MIT Adresse ist der Zurück-Weg.
 * badges: [{ text, variant? }] — nur Zustände/Abweichungen, nichts Selbstverständliches.
 * info:   kurze Tatsache („12 von 40 Personen“), keine Beschreibung der Seite.
 */
import { computed, onBeforeUnmount, onMounted, ref, watchEffect } from 'vue'
import { useHandyLage } from '../../composables/handyLage.mjs'
import { meldeSeitenkopf, neuerBesitzer, raeumeSeitenkopf } from '../../composables/seitenkopf.mjs'

const props = defineProps({
  title: { type: String, required: true },
  krumen: { type: Array, default: () => [] },
  badges: { type: Array, default: () => [] },
  info: { type: String, default: '' },
})

// Ziel in der Kopfleiste: fehlt es (Vollbild ohne Leiste, Test ohne Rahmen)
// oder gilt die Handy-Lage, bleiben die Aktionen im Seiteninhalt.
const { istHandyLage } = useHandyLage()
const zielDa = ref(false)
onMounted(() => { zielDa.value = !!globalThis.document?.getElementById('dk-topbar-aktionen') })
const inLeiste = computed(() => zielDa.value && !istHandyLage.value)

const besitzer = neuerBesitzer()
watchEffect(() => {
  meldeSeitenkopf(besitzer, {
    titel: props.title, krumen: props.krumen, marken: props.badges, info: props.info,
  })
})
onBeforeUnmount(() => raeumeSeitenkopf(besitzer))
</script>

<style scoped>
.dk-ui-pageheader {
  display: flex;
  justify-content: center;
  /* Der Abstand zum Inhalt gehört an EINE Stelle — hier (DES-R13). */
  margin-bottom: var(--sp-alt-20);
}
.dk-ui-pageheader.is-leiste { margin-bottom: 0; }
.dk-ui-pageheader-aktionen {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--sp-3);
  flex-wrap: wrap;
}
.dk-ui-pageheader.is-leiste .dk-ui-pageheader-aktionen { flex-wrap: nowrap; gap: var(--sp-2); }
</style>
