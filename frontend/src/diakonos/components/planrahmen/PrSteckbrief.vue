<template>
  <!-- VORL-S2: was die Vorlage tut, in vier Sätzen — jeder führt per
       „ändern“ in seinen Schritt. -->
  <section class="pr-sk" aria-label="Steckbrief der Planvorlage" data-test="pr-pe-steckbrief">
    <h2 class="pr-sk-titel">Steckbrief</h2>
    <dl class="pr-sk-liste">
      <div v-for="z in zeilen" :key="z.schritt" class="pr-sk-zeile" :class="{ 'is-aktiv': z.schritt === aktiv }">
        <dt class="pr-sk-frage">{{ z.frage }}</dt>
        <dd class="pr-sk-text">{{ z.text }}</dd>
        <DkButton variant="ghost" size="sm" class="pr-sk-aendern" :aria-label="z.frage + ' ändern'" :data-steckbrief="z.schritt" @click="emit('aendern', z.schritt)">ändern</DkButton>
      </div>
    </dl>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import DkButton from '../ui/DkButton.vue'
import { steckbrief } from './steckbrief.mjs'

const props = defineProps({
  definition: { type: Object, required: true },
  /** Wählbare Gruppen `{kennung, name}` — für die Namen im Satz „Wer“. */
  gruppen: { type: Array, default: () => [] },
  /** Kennung des gerade sichtbaren Schritts. */
  aktiv: { type: String, default: '' },
})
const emit = defineEmits(['aendern'])
const zeilen = computed(() => steckbrief(props.definition, props.gruppen))
</script>

<style scoped>
.pr-sk {
  background: var(--dk-surface); border: var(--rahmen-breite) solid var(--rahmen-farbe);
  border-radius: var(--radius-lg); padding: var(--sp-3) var(--sp-4);
  display: flex; flex-direction: column; gap: var(--sp-2); min-width: 0;
}
.pr-sk-titel { margin: 0; font-size: var(--fs-12); font-weight: var(--fw-fett); text-transform: uppercase; letter-spacing: 0.08em; color: var(--accent-ink, var(--dk-text-muted)); }
.pr-sk-liste { margin: 0; display: flex; flex-direction: column; gap: var(--sp-1); }
.pr-sk-zeile { display: flex; align-items: baseline; gap: var(--sp-3); padding: var(--sp-1) var(--sp-2); border-radius: var(--radius); min-width: 0; }
.pr-sk-zeile.is-aktiv { background: var(--accent-soft); }
.pr-sk-frage { flex: none; width: var(--sp-8); font-size: var(--fs-12); font-weight: var(--fw-fett); color: var(--dk-text-muted); }
.pr-sk-text { flex: 1 1 auto; min-width: 0; margin: 0; font-size: var(--fs-14); color: var(--dk-text); overflow-wrap: anywhere; }
.pr-sk .pr-sk-aendern { flex: none; font-size: var(--fs-12); }
</style>
