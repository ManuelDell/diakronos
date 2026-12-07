<template>
  <!-- VORL-S3c: die Einträge der Liste, aus der dieses Feld wählt — direkt
       hier ansehen, anlegen, umbenennen und sortieren. Änderungen wirken
       sofort (Stammdaten), sie gehören nicht zur Vorlagen-Version. -->
  <details class="pr-lp" data-test="pr-listenpflege" @toggle="aufgeklappt($event.target.open)">
    <summary class="pr-lp-kopf">
      Liste „{{ liste?.name || name || sammlung }}“<template v-if="liste"> · {{ liste.eintraege.length }} {{ liste.eintraege.length === 1 ? 'Eintrag' : 'Einträge' }}</template> · pflegen
    </summary>

    <p v-if="!ort?.plantyp?.value" class="pr-lp-leise">Einträge lassen sich anlegen, sobald die Vorlage einmal angelegt ist.</p>
    <DkHint v-else-if="fehler" variant="err">{{ fehler }}</DkHint>
    <p v-else-if="geladen && !liste" class="pr-lp-leise">Diese Liste ist neu. Nach dem Speichern der Vorlage kannst du hier Einträge anlegen.</p>

    <template v-if="liste">
      <ol class="pr-lp-liste">
        <li v-for="(e, i) in liste.eintraege" :key="e.id" class="pr-lp-zeile" :data-eintrag="e.id">
          <span class="pr-lp-nr">{{ i + 1 }}</span>
          <input
            class="dk-form-input pr-lp-titel" type="text" :value="e.titel" :aria-label="`Eintrag ${i + 1}`"
            :disabled="schreibt" @change="schreiben(aenderAnfrage(e, { titel: $event.target.value.trim() }))"
          />
          <DkButton variant="ghost" size="sm" aria-label="Nach oben" :disabled="schreibt || i === 0" @click="schreiben(tauschAnfrage(liste.eintraege, i, -1))">↑</DkButton>
          <DkButton variant="ghost" size="sm" aria-label="Nach unten" :disabled="schreibt || i === liste.eintraege.length - 1" @click="schreiben(tauschAnfrage(liste.eintraege, i, 1))">↓</DkButton>
        </li>
      </ol>
      <form class="pr-lp-neu" @submit.prevent="anlegen">
        <input v-model="neuerTitel" class="dk-form-input pr-lp-titel" type="text" placeholder="Neuer Eintrag" aria-label="Neuer Eintrag" :disabled="schreibt" />
        <DkButton variant="secondary" size="sm" type="submit" :disabled="schreibt || !neuerTitel.trim()" data-test="pr-lp-anlegen">Eintrag anlegen</DkButton>
      </form>
    </template>
  </details>
</template>

<script setup>
import { computed, inject, ref, watch } from 'vue'
import { usePlanrahmen } from '../../composables/usePlanrahmen.js'
import DkButton from '../ui/DkButton.vue'
import DkHint from '../ui/DkHint.vue'
import { VORLAGE_ORT, aenderAnfrage, anlegeAnfrage, listeAus, tauschAnfrage } from './listenpflege.mjs'

const props = defineProps({
  /** Kennung der Liste (`sammlung` des Feldes). */
  sammlung: { type: String, required: true },
  /** Anzeigename aus dem Entwurf (solange die Stammdaten nicht geladen sind). */
  name: { type: String, default: '' },
})

const ort = inject(VORLAGE_ORT, null)
const { stammdatenHolen, sammlungPflegen } = usePlanrahmen()
const stammdaten = ref(null)
const geladen = ref(false)
const offen = ref(false)
const fehler = ref('')
const schreibt = ref(false)
const neuerTitel = ref('')
let nummer = 0

const liste = computed(() => listeAus(stammdaten.value, props.sammlung))

async function laden() {
  const n = ++nummer
  const plantyp = ort?.plantyp?.value
  if (!plantyp) { stammdaten.value = null; geladen.value = false; return }
  fehler.value = ''
  try {
    const antwort = await stammdatenHolen(plantyp)
    if (n === nummer) { stammdaten.value = antwort; geladen.value = true }
  } catch (e) {
    if (n === nummer) fehler.value = 'Die Liste konnte nicht geladen werden.'
  }
}

function aufgeklappt(an) {
  offen.value = an
  if (an && !geladen.value) laden()
}

async function schreiben(eintraege) {
  const plantyp = ort?.plantyp?.value
  if (!plantyp || !eintraege.length || schreibt.value) return false
  schreibt.value = true
  fehler.value = ''
  try {
    await sammlungPflegen(plantyp, props.sammlung, eintraege)
    await laden()
    return true
  } catch (e) {
    fehler.value = 'Die Änderung konnte nicht gespeichert werden.'
    return false
  } finally {
    schreibt.value = false
  }
}

async function anlegen() {
  const titel = neuerTitel.value.trim()
  if (!titel || !liste.value) return
  if (await schreiben(anlegeAnfrage(titel, liste.value.eintraege))) neuerTitel.value = ''
}

watch(() => [ort?.plantyp?.value, ort?.stand?.value, props.sammlung], () => { geladen.value = false; if (offen.value) laden() })
</script>

<style scoped>
.pr-lp { margin: var(--sp-1) 0 0 var(--sp-6); min-width: 0; }
.pr-lp-kopf { cursor: pointer; font-size: var(--fs-12); font-weight: var(--fw-fett); color: var(--accent-ink, var(--dk-text-muted)); }
.pr-lp-leise { margin: var(--sp-2) 0 0; font-size: var(--fs-12); color: var(--dk-text-muted); }
.pr-lp-liste { list-style: none; margin: var(--sp-2) 0 0; padding: 0; display: flex; flex-direction: column; gap: var(--sp-1); }
.pr-lp-zeile, .pr-lp-neu { display: flex; align-items: center; gap: var(--sp-2); min-width: 0; }
.pr-lp-neu { margin-top: var(--sp-2); }
.pr-lp-nr { flex: none; width: var(--sp-5); font-size: var(--fs-12); color: var(--dk-text-muted); text-align: right; }
.pr-lp-titel { flex: 1 1 auto; min-width: 0; }
</style>
