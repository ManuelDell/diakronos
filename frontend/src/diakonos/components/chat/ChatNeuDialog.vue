<template>
  <!-- CHAT-H1 (Entwurf H3) — „Neue Nachricht“: zwei Klicks bis zum Gespräch
       („+“ → Person). Oben der zweite Einstieg „Neue Runde“; die Personen
       kommen aus `ChatPersonenListe` (dieselbe Liste wie im Leerzustand).
       Dialog-Verhalten (Fokus, Esc, Zurück) ist `DkDialog`. -->
  <DkDialog
    :model-value="modelValue"
    :title="NEUE_NACHRICHT"
    size="md"
    @close="$emit('update:modelValue', false)"
  >
    <div class="dk-chat-neu-dialog">
      <DkButton variant="secondary" class="dk-chat-neu-runde" @click="runde">
        <template #icon><DkSymbol name="runde" :groesse="16" /></template>
        {{ NEUE_RUNDE }}
      </DkButton>
      <ChatPersonenListe
        v-if="modelValue"
        feld-id="chat-neu-personen"
        @geoeffnet="$emit('update:modelValue', false)"
      />
    </div>
  </DkDialog>
</template>

<script setup>
import { NEUE_NACHRICHT } from '../../composables/nachrichtenDirekt.mjs'
import { NEUE_RUNDE } from '../../composables/nachrichtenRunden.mjs'
import DkButton from '../ui/DkButton.vue'
import DkDialog from '../ui/DkDialog.vue'
import DkSymbol from '../ui/DkSymbol.vue'
import ChatPersonenListe from './ChatPersonenListe.vue'

defineProps({ modelValue: { type: Boolean, default: false } })
const emit = defineEmits(['update:modelValue', 'neueRunde'])

function runde() {
  emit('update:modelValue', false)
  emit('neueRunde')
}
</script>

<style scoped>
.dk-chat-neu-dialog { display: flex; flex-direction: column; gap: var(--sp-3); min-height: 0; }
.dk-chat-neu-runde { align-self: flex-start; }
</style>
