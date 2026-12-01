<template>
  <!-- LIED-SAMMEL (Manuel 01.12.): erscheint, sobald Lieder markiert sind.
       Eine Leiste: Anzahl · Aktion wählen · Auswahl aufheben. -->
  <div v-if="auswahl.length" class="ls-leiste" role="region" aria-label="Markierte Lieder" data-test="ls-leiste">
    <strong class="ls-zahl" role="status">{{ liederWort(auswahl.length) }} markiert</strong>
    <!-- Ein sichtbarer Knopf mit Wort öffnet das Menü (das „⋯“ allein wäre
         hier zu leise); das Menü selbst ist der gemeinsame Baustein. -->
    <DkButton variant="secondary" size="md" data-test="ls-aendern" aria-haspopup="menu" @click="menueOeffnen">Ändern …</DkButton>
    <DkAktionen
      ref="menue"
      ohne-ausloeser
      :eintraege="eintraege"
      label="Markierte Lieder ändern"
      menue-label="Aktion für die markierten Lieder"
      kennung="lied-sammel"
      @aktion="waehlen($event.eintrag)"
    />
    <DkButton variant="ghost" size="md" data-test="ls-aufheben" @click="$emit('aufheben')">Auswahl aufheben</DkButton>

    <DkDialog v-model="offen" :title="aktion ? aktion.titel : ''" size="sm">
      <p class="ls-text">
        Gilt für {{ liederWort(auswahl.length) }}.
        <template v-if="aktion && aktion.key === 'loeschen'">
          Die Lieder bleiben {{ 7 }} Tage im Papierkorb wiederherstellbar.
        </template>
      </p>
      <DkField v-if="aktion && aktion.eingabe" :label="aktion.feld">
        <DkSelect
          v-if="aktion.eingabe !== 'freitext'"
          v-model="wert"
          :options="optionen"
          placeholder="— bitte wählen —"
          data-test="ls-wert"
        />
        <template v-else>
          <input v-model="wert" class="dk-form-input" type="text" maxlength="140" :list="listenId" data-test="ls-wert" />
          <datalist :id="listenId">
            <option v-for="o in vorschlaege" :key="o" :value="o" />
          </datalist>
        </template>
      </DkField>
      <DkHint v-if="keineLiedgruppe" variant="info">
        Es gibt noch keine Liedgruppe. Lege zuerst eine im Reiter „Liedgruppen“ an.
      </DkHint>
      <DkHint v-if="fehler" variant="err" role="alert">{{ fehler }}</DkHint>
      <template #footer>
        <DkButton variant="secondary" :disabled="laeuft" @click="offen = false">Abbrechen</DkButton>
        <DkButton
          :variant="aktion && aktion.gefahr ? 'danger' : 'primary'"
          :loading="laeuft"
          :disabled="keineLiedgruppe"
          data-test="ls-anwenden"
          @click="anwenden"
        >{{ aktion ? aktion.knopf : '' }}</DkButton>
      </template>
    </DkDialog>
  </div>
</template>

<script setup>
/**
 * LiedSammelLeiste — Sammelaktionen für markierte Lieder. Die Liste hält die
 * Auswahl; diese Leiste fragt den nötigen Wert ab, ruft den Server und meldet
 * `fertig` (die Liste lädt neu). Logik ohne DOM: `lied-sammel.mjs`.
 */
import { computed, ref } from 'vue'
import { apiCall } from '../../composables/useApi.js'
import { showToast } from '../../composables/useToast.js'
import DkAktionen from '../ui/DkAktionen.vue'
import DkButton from '../ui/DkButton.vue'
import DkDialog from '../ui/DkDialog.vue'
import DkField from '../ui/DkField.vue'
import DkHint from '../ui/DkHint.vue'
import DkSelect from '../ui/DkSelect.vue'
import {
  RECHTE_STATUS, SAMMELAKTION, aktionZu, ergebnisText, liederWort, menueEintraege, sammelAufruf,
} from './lied-sammel.mjs'

const props = defineProps({
  /** Kennungen der markierten Lieder. */
  auswahl: { type: Array, default: () => [] },
  kategorien: { type: Array, default: () => [] },
  anlaesse: { type: Array, default: () => [] },
})
const emit = defineEmits(['aufheben', 'fertig'])

const eintraege = menueEintraege()
const listenId = 'ls-vorschlaege'
const offen = ref(false)
const aktion = ref(null)
const wert = ref('')
const fehler = ref('')
const laeuft = ref(false)
const liedgruppen = ref([])
const liedgruppenGeladen = ref(false)
const keineLiedgruppe = computed(() => aktion.value?.eingabe === 'liedgruppe' && liedgruppenGeladen.value && !liedgruppen.value.length)
const menue = ref(null)

function menueOeffnen(ereignis) {
  menue.value?.oeffnenAn(ereignis.currentTarget)
}

const vorschlaege = computed(() => (aktion.value?.key === 'anlass_hinzu' ? props.anlaesse : props.kategorien))
const optionen = computed(() => {
  if (aktion.value?.eingabe === 'liedgruppe') {
    return liedgruppen.value.map((g) => ({ value: g.name, label: g.typ ? `${g.gruppenname} (${g.typ})` : g.gruppenname }))
  }
  return RECHTE_STATUS.map((s) => ({ value: s, label: s }))
})

async function waehlen(eintrag) {
  aktion.value = aktionZu(eintrag?.key)
  if (!aktion.value) return
  wert.value = ''
  fehler.value = ''
  offen.value = true
  if (aktion.value.eingabe === 'liedgruppe' && !liedgruppen.value.length) {
    try {
      liedgruppen.value = (await apiCall('diakronos.psalmos.api.musik.get_liedgruppen', {})) || []
      liedgruppenGeladen.value = true
    } catch {
      fehler.value = 'Die Liedgruppen konnten nicht geladen werden.'
    }
  }
}

async function anwenden() {
  const key = aktion.value.key
  const aufruf = sammelAufruf(key, props.auswahl, wert.value)
  if (aufruf.fehler) { fehler.value = aufruf.fehler; return }
  laeuft.value = true
  fehler.value = ''
  try {
    const antwort = await apiCall(SAMMELAKTION, aufruf.parameter)
    offen.value = false
    showToast(ergebnisText(key, antwort), 'success')
    emit('fertig', { aktion: key, antwort })
  } catch (e) {
    fehler.value = e?.message || 'Die Änderung konnte nicht gespeichert werden.'
  } finally {
    laeuft.value = false
  }
}
</script>

<style scoped>
.ls-leiste {
  position: sticky;
  bottom: var(--sp-4);
  z-index: 5;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-3);
  margin-top: var(--sp-4);
  padding: var(--sp-3) var(--sp-4);
  background: var(--surface-2);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
}
.ls-zahl { margin-right: auto; color: var(--text); }
.ls-text { margin: 0 0 var(--sp-4); color: var(--muted); }
</style>
