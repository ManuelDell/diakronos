<template>
  <!-- VORL-S3: Personen und ihre Eigenschaften an EINER Stelle. Haken wirken
       sofort (Stammdaten der Gemeinde, kein Teil der Vorlage); Eigenschaften
       selbst gehören zur Vorlage und werden mit ihr gespeichert. -->
  <div class="pr-pt" data-test="pr-personentabelle">
    <div class="pr-pt-kopfzeile">
      <h3 class="pr-pt-titel">Personen und Eigenschaften</h3>
      <DkButton variant="secondary" size="sm" data-test="pr-pt-neu" @click="eigenschaftNeu">+ Eigenschaft</DkButton>
    </div>

    <p v-if="!plantyp" class="pr-pt-leise" role="status">
      Eigenschaften kannst du schon anlegen. Wer sie hat, lässt sich eintragen, sobald die Vorlage einmal angelegt ist.
    </p>
    <DkHint v-else-if="fehler" variant="err">{{ fehler }}</DkHint>
    <DkSkelett v-else-if="laedt && !stammdaten" kurz form="zeilen" :anzahl="3" text="Personen der Vorlage" />

    <div v-if="spalten.length || zeilen.length" class="pr-pt-rahmen">
      <table class="pr-pt-tabelle">
        <thead>
          <tr>
            <th scope="col" class="pr-pt-person">Person</th>
            <th v-for="s in spalten" :key="s.id || s.quelle" scope="col" class="pr-pt-spalte">
              <PrNameKennung
                v-model:name="s.quelle.name" v-model:kennung="s.quelle.id"
                platzhalter="predigt regelmäßig" name-label="Name der Eigenschaft" kennung-label="Kennung der Eigenschaft"
              />
              <span v-if="plantyp && !s.zuweisbar" class="pr-pt-notiz">nach dem Speichern zuweisbar</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="z in zeilen" :key="z.kennung" :data-person="z.kennung">
            <th scope="row" class="pr-pt-person">{{ z.anzeige }}</th>
            <td v-for="s in spalten" :key="s.id" class="pr-pt-zelle">
              <input
                type="checkbox" :checked="z.werte[s.id]" :disabled="!s.zuweisbar || schreibt === z.kennung + '|' + s.id"
                :aria-label="`${z.anzeige}: ${s.name}`" :data-haken="s.id"
                @change="hakenSetzen(z, s, $event.target.checked)"
              />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="plantyp && stammdaten && !zeilen.length" class="pr-pt-leise">Im Personenpool ist noch niemand. Wähle oben Gruppen aus.</p>
    <p v-if="!spalten.length" class="pr-pt-leise">Noch keine Eigenschaft. Mit „+ Eigenschaft“ legst du zum Beispiel „predigt regelmäßig“ an.</p>
    <p v-if="summe" class="pr-pt-leise" data-test="pr-pt-summe">{{ summe }}</p>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { usePlanrahmen } from '../../composables/usePlanrahmen.js'
import { showToast } from '../../composables/useToast.js'
import DkButton from '../ui/DkButton.vue'
import DkHint from '../ui/DkHint.vue'
import DkSkelett from '../ui/DkSkelett.vue'
import PrNameKennung from './PrNameKennung.vue'
import { eigenschaften, hakenAnfrage, personenZeilen, zusammenfassung } from './personentabelle.mjs'

const props = defineProps({
  /** Der Entwurf — Eigenschaften stehen in `merkmale.person`. */
  definition: { type: Object, required: true },
  /** Kennung der GESPEICHERTEN Vorlage; leer, solange sie noch nicht angelegt ist. */
  plantyp: { type: String, default: '' },
  /** Ändert sich nach jedem Speichern — dann wird neu geladen. */
  stand: { type: String, default: '' },
})

const { stammdatenHolen, merkmalePflegen } = usePlanrahmen()
const stammdaten = ref(null)
const laedt = ref(false)
const fehler = ref('')
const schreibt = ref('')
let nummer = 0

const spalten = computed(() => eigenschaften(props.definition, stammdaten.value))
const zeilen = computed(() => personenZeilen(stammdaten.value, spalten.value))
const summe = computed(() => zusammenfassung(zeilen.value, spalten.value))

async function laden() {
  const n = ++nummer
  if (!props.plantyp) { stammdaten.value = null; return }
  laedt.value = true
  fehler.value = ''
  try {
    const antwort = await stammdatenHolen(props.plantyp)
    if (n === nummer) stammdaten.value = antwort
  } catch (e) {
    if (n === nummer) fehler.value = 'Die Personen konnten nicht geladen werden.'
  } finally {
    if (n === nummer) laedt.value = false
  }
}

function eigenschaftNeu() {
  const d = props.definition
  if (!d.merkmale || typeof d.merkmale !== 'object') d.merkmale = {}
  if (!Array.isArray(d.merkmale.person)) d.merkmale.person = []
  d.merkmale.person.push({ id: '', art: 'tag', name: '' })
}

async function hakenSetzen(zeile, spalte, an) {
  if (!props.plantyp || !spalte.zuweisbar) return
  schreibt.value = zeile.kennung + '|' + spalte.id
  try {
    await merkmalePflegen(props.plantyp, hakenAnfrage(zeile.kennung, spalte.id, an))
    const person = (stammdaten.value?.personen || []).find((p) => p.kennung === zeile.kennung)
    if (person) person.merkmale = { ...(person.merkmale || {}), [spalte.id]: an }
  } catch (e) {
    showToast(`„${spalte.name}“ konnte für ${zeile.anzeige} nicht gespeichert werden.`, 'error')
    await laden()
  } finally {
    schreibt.value = ''
  }
}

watch(() => [props.plantyp, props.stand], laden, { immediate: true })
</script>

<style scoped>
.pr-pt { display: flex; flex-direction: column; gap: var(--sp-3); min-width: 0; }
.pr-pt-kopfzeile { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-3); flex-wrap: wrap; }
.pr-pt-titel { margin: 0; font-size: var(--fs-12); font-weight: var(--fw-fett); text-transform: uppercase; letter-spacing: 0.05em; color: var(--dk-text-muted); }
.pr-pt-leise { margin: 0; font-size: var(--fs-12); color: var(--dk-text-muted); }
.pr-pt-rahmen { overflow-x: auto; border: var(--rahmen-breite) solid var(--rahmen-farbe); border-radius: var(--radius); background: var(--dk-surface); }
.pr-pt-tabelle { border-collapse: collapse; width: 100%; font-size: var(--fs-14); }
.pr-pt-tabelle th, .pr-pt-tabelle td { padding: var(--sp-2) var(--sp-3); border-bottom: var(--rahmen-breite) solid var(--rahmen-farbe); text-align: left; vertical-align: middle; }
.pr-pt-tabelle thead th { background: var(--dk-surface-2); font-size: var(--fs-12); color: var(--dk-text-muted); vertical-align: top; }
.pr-pt-tabelle tbody tr:last-child th, .pr-pt-tabelle tbody tr:last-child td { border-bottom: none; }
/* Die Namensspalte bleibt stehen, wenn die Eigenschaften seitlich rollen. */
.pr-pt-person { position: sticky; left: 0; z-index: 1; background: var(--dk-surface); font-weight: var(--fw-normal); color: var(--dk-text); white-space: nowrap; }
.pr-pt-tabelle thead .pr-pt-person { background: var(--dk-surface-2); }
.pr-pt-spalte { min-width: 180px; }
.pr-pt-zelle { text-align: left; }
.pr-pt-notiz { display: block; margin-top: var(--sp-1); font-size: var(--fs-12); font-weight: var(--fw-normal); color: var(--dk-warning); }
</style>
