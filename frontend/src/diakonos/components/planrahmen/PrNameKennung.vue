<template>
  <!-- VORL-UX2: EIN Eingabefeld für den Namen; die Kennung steht klein
       daneben und folgt dem Namen bis zum ersten Speichern. „ändern“ öffnet
       sie zum Bearbeiten (für alle, die genau wissen, was sie tun). -->
  <span class="pr-nk" :class="{ 'pr-nk--block': block }">
    <input
      :value="name" type="text" class="dk-form-input pr-nk-name"
      :placeholder="platzhalter" :aria-label="nameLabel"
      @input="nameGeaendert($event.target.value)"
    />
    <span v-if="!bearbeiten" class="pr-nk-kennung">
      <span class="pr-nk-wert" :title="kennungLabel">{{ kennung || '—' }}</span>
      <DkButton variant="ghost" size="sm" class="pr-nk-aendern" :aria-label="kennungLabel + ' ändern'" @click="oeffnen">ändern</DkButton>
    </span>
    <input
      v-else
      ref="eingabe"
      :value="kennung" type="text" class="dk-form-input pr-nk-eingabe"
      :aria-label="kennungLabel" :placeholder="kennungPlatzhalter"
      @input="emit('update:kennung', $event.target.value)"
      @keydown.enter.prevent="bearbeiten = false"
      @blur="bearbeiten = false"
    />
  </span>
</template>

<script setup>
import { inject, nextTick, ref } from 'vue'
import DkButton from '../ui/DkButton.vue'
import { GESPEICHERTE_KENNUNGEN, folgtDemNamen, kennungAus } from './namekennung.mjs'

const props = defineProps({
  name: { type: String, default: '' },
  kennung: { type: String, default: '' },
  platzhalter: { type: String, default: 'Name' },
  kennungPlatzhalter: { type: String, default: 'kennung' },
  nameLabel: { type: String, default: 'Name' },
  kennungLabel: { type: String, default: 'Kennung' },
  /** true = Name über der Kennung (Formularzeile); sonst nebeneinander. */
  block: { type: Boolean, default: false },
})
const emit = defineEmits(['update:name', 'update:kennung'])
const istGespeichert = inject(GESPEICHERTE_KENNUNGEN, null)
const bearbeiten = ref(false)
const eingabe = ref(null)

async function oeffnen() {
  bearbeiten.value = true
  await nextTick()
  eingabe.value?.focus?.()
}

function nameGeaendert(neu) {
  const folgt = folgtDemNamen(props.kennung, props.name, istGespeichert)
  emit('update:name', neu)
  if (folgt) emit('update:kennung', kennungAus(neu))
}
</script>

<style scoped>
.pr-nk { display: inline-flex; align-items: center; gap: var(--sp-2); flex-wrap: wrap; min-width: 0; flex: 1 1 auto; }
.pr-nk-name { flex: 1 1 180px; min-width: 0; max-width: 320px; }
.pr-nk-kennung { display: inline-flex; align-items: center; gap: var(--sp-1); min-width: 0; }
.pr-nk-wert {
  font-family: var(--font-mono); font-size: var(--fs-12); font-weight: var(--fw-normal);
  color: var(--dk-text-muted); overflow-wrap: anywhere; text-transform: none; letter-spacing: normal;
}
.pr-nk-eingabe { flex: 0 1 180px; min-width: 0; font-family: var(--font-mono); font-size: var(--fs-14); }
.pr-nk .pr-nk-aendern { font-size: var(--fs-12); color: var(--dk-text-subtle); }
</style>
