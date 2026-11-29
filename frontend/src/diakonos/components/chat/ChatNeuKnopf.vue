<template>
  <!-- CHAT-H1 (Manuel 29.11., Entwurf H1): das „+“ der LISTEN-Ansicht am
       Handy — ihre EINE Hauptaktion („Neue Nachricht“). Gefüllt, rund, 44 px.
       Die Gesprächs-Ansicht hat ihre eigene Hauptaktion (Senden); beide
       stehen nie gleichzeitig am Bildschirm. -->
  <DkButton
    variant="primary"
    class="dk-chat-neuknopf"
    :aria-label="NEUE_NACHRICHT"
    :title="NEUE_NACHRICHT"
    @click="$emit('neu')"
  ><template #icon><DkSymbol name="hinzufuegen" :groesse="20" /></template></DkButton>
</template>

<script setup>
import { NEUE_NACHRICHT } from '../../composables/nachrichtenDirekt.mjs'
import DkButton from '../ui/DkButton.vue'
import DkSymbol from '../ui/DkSymbol.vue'

defineEmits(['neu'])
</script>

<style scoped>
.dk-chat-neuknopf {
  flex: none;
  width: 44px;
  min-width: 44px;
  height: 44px;
  min-height: 44px;
  padding: 0;
  border-radius: var(--badge-r);
}
</style>
