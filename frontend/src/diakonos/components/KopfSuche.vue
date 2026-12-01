<template>
  <!-- SEITENKOPF (Manuel 01.12.): EINE Suche. Das Feld durchsucht die aktuelle
       Seite; „Überall“ öffnet die Suche über alles (Strg K). Am Handy klappt
       das Feld über die ganze Leiste auf (`offen`). -->
  <div class="dk-kopfsuche" :class="{ 'is-offen': offen }" role="search">
    <DkButton
      class="dk-kopfsuche-auf"
      variant="ghost"
      aria-label="Diese Seite durchsuchen"
      :aria-expanded="String(offen)"
      @click="aufklappen"
    >
      <template #icon><DkSymbol name="suchen" :groesse="16" /></template>
    </DkButton>
    <label class="dk-kopfsuche-feld">
      <DkSymbol name="suchen" :groesse="16" />
      <input
        ref="feld"
        type="search"
        class="dk-kopfsuche-eingabe"
        data-test="kopfsuche"
        :value="suche.lesen() || ''"
        :placeholder="suche.platzhalter"
        :aria-label="suche.platzhalter"
        @input="suche.schreiben($event.target.value)"
        @keydown.esc="zuklappen"
      />
    </label>
    <DkButton
      class="dk-kopfsuche-ueberall"
      variant="ghost"
      title="Überall suchen (Strg K)"
      data-test="kopfsuche-ueberall"
      @click="$emit('ueberall')"
    >Überall</DkButton>
    <DkButton class="dk-kopfsuche-zu" variant="ghost" aria-label="Suche schließen" @click="zuklappen">
      <template #icon><DkSymbol name="abbrechen" :groesse="16" /></template>
    </DkButton>
  </div>
</template>

<script setup>
/**
 * KopfSuche — das Suchfeld der Kopfleiste, wenn die Seite eine Suche gemeldet
 * hat (`composables/seitenkopf.mjs`). Ohne Meldung zeigt `AppTopbar` den
 * bisherigen Knopf, der direkt die Befehlspalette öffnet.
 */
import { nextTick, ref } from 'vue'
import DkButton from './ui/DkButton.vue'
import DkSymbol from './ui/DkSymbol.vue'

defineProps({ suche: { type: Object, required: true } })
const emit = defineEmits(['ueberall', 'offen'])

const offen = ref(false)
const feld = ref(null)

async function aufklappen() {
  offen.value = true
  emit('offen', true)
  await nextTick()
  feld.value?.focus()
}
function zuklappen() {
  if (!offen.value) return
  offen.value = false
  emit('offen', false)
}
</script>
