<template>
  <div class="dk-screen dk-screen-enter">
    <DkPageHeader
      title="Lieder importieren"
      sub="Liedtexte aus SongBeamer, OpenLP oder Textdateien übernehmen"
      :krumen="[{ text: 'Lieder', href: '#/lieder' }, { text: 'Importieren' }]"
    />

    <DkEmpty
      v-if="geprueft && !darfSchreiben"
      title="Kein Zugriff"
      :text="rechteHinweis || 'Für das Importieren von Liedern fehlt dir die Berechtigung.'"
      icon="🔒"
    >
      <template #aktion>
        <DkButton as="a" variant="secondary" href="#/lieder">Zur Liederliste</DkButton>
      </template>
    </DkEmpty>

    <div v-else-if="geprueft" class="li-stapel">
      <DkHint
        variant="info"
        :schritte="['Dateien wählen', 'Prüfen', 'Übernehmen']"
        :aktiv="schritt"
      >
        Nichts wird geschrieben, bevor du ausdrücklich übernimmst. Lieder, die
        es schon gibt, werden übersprungen.
      </DkHint>

      <DkHint v-if="meldung" variant="err" role="alert">{{ meldung }}</DkHint>

      <!-- Schritt 1 ------------------------------------------------------->
      <DkCard title="1. Dateien wählen">
        <p class="li-text">
          Gelesen werden SongBeamer-Dateien (.sng), der Lied-Export von OpenLP
          (OpenLyrics, .xml) und einfache Textdateien (.txt, Strophen durch
          Leerzeilen getrennt). Je Datei entsteht ein Lied.
        </p>
        <div class="li-wahl">
          <DkField label="Einzelne Dateien" help="Mehrere auf einmal sind möglich.">
            <input
              class="dk-ui-eingabe"
              type="file"
              multiple
              :accept="ANNAHME"
              data-test="li-dateien"
              :disabled="arbeitet"
              @change="gewaehlt"
            />
          </DkField>
          <DkField label="Ganzer Ordner" help="Zum Beispiel der Ordner „Songs“ von SongBeamer — mit allen Unterordnern.">
            <input
              class="dk-ui-eingabe"
              type="file"
              webkitdirectory
              multiple
              data-test="li-ordner"
              :disabled="arbeitet"
              @change="gewaehlt"
            />
          </DkField>
        </div>
        <p v-if="arbeitet" class="li-stand" role="status">
          <DkSpinner /> {{ stand }}
        </p>
        <p v-else-if="ausgelassen.length" class="li-stand" role="status">
          {{ ausgelassen.length }} {{ ausgelassen.length === 1 ? 'Datei wurde' : 'Dateien wurden' }}
          nicht gelesen (anderes Format, leer oder zu groß).
        </p>
      </DkCard>

      <!-- Schritt 2 + 3 --------------------------------------------------->
      <DkCard v-if="ergebnis" :title="fertig ? '3. Ergebnis' : '2. Prüfen und übernehmen'">
        <p class="li-zahlen" role="status">
          <DkBadge v-if="fertig" variant="ok">{{ ergebnis.summe.angelegt }} angelegt</DkBadge>
          <DkBadge v-else variant="ok">{{ ergebnis.summe.neu }} neu</DkBadge>
          <DkBadge variant="warn">{{ ergebnis.summe.dublette }} gibt es schon</DkBadge>
          <DkBadge variant="err">{{ ergebnis.summe.fehler }} nicht lesbar</DkBadge>
          <span class="li-gesamt">von {{ ergebnis.zeilen.length }} Dateien</span>
        </p>

        <DkTable :spalten="SPALTEN" :leer="!ergebnis.zeilen.length" leer-titel="Keine lesbaren Dateien in der Auswahl">
          <tr v-for="(z, i) in ergebnis.zeilen" :key="i">
            <td>
              <a v-if="z.lied" :href="'#/lieder/' + encodeURIComponent(z.lied)">{{ z.titel }}</a>
              <template v-else>{{ z.titel || '—' }}</template>
            </td>
            <td class="dk-text-muted">{{ z.datei }}</td>
            <td class="dk-text-muted">{{ z.strophen || '' }}</td>
            <td><DkBadge :variant="statusAnzeige(z.status).variant">{{ statusAnzeige(z.status).wort }}</DkBadge></td>
            <td class="dk-text-muted">{{ zeilenHinweis(z) }}</td>
          </tr>
        </DkTable>

        <template #footer>
          <div class="li-fuss">
            <!-- EIN Primärknopf (S1): erst „… importieren“, danach „Zur
                 Liederliste“ — derselbe Knopf, die Hauptaktion wechselt. -->
            <DkButton variant="secondary" :disabled="arbeitet" @click="neu">
              {{ fertig ? 'Weitere importieren' : 'Verwerfen' }}
            </DkButton>
            <DkButton
              variant="primary"
              data-test="li-haupt"
              :loading="arbeitet"
              :disabled="arbeitet || (!fertig && ergebnis.summe.neu === 0)"
              @click="hauptaktion"
            >
              {{ hauptText }}
            </DkButton>
          </div>
        </template>
      </DkCard>
    </div>
  </div>
</template>

<script setup>
/**
 * LIED-IMP-1 (Manuel 01.12.) — Lieder aus Dateien importieren.
 *
 * Drei Schritte wie beim Personen-Import: wählen → prüfen → übernehmen. Die
 * Dateien werden im Browser nur in Text gewandelt und in Stapeln an den
 * Server geschickt; was ein Lied ist und was doppelt wäre, entscheidet er.
 * Die Logik ohne DOM steht in `components/lieder/lied-import.mjs`.
 */
import { ref, computed, onMounted } from 'vue'
import { apiCall } from '../composables/useApi.js'
import { navigate } from '../router.js'
import DkPageHeader from '../components/ui/DkPageHeader.vue'
import DkEmpty from '../components/ui/DkEmpty.vue'
import DkButton from '../components/ui/DkButton.vue'
import DkCard from '../components/ui/DkCard.vue'
import DkField from '../components/ui/DkField.vue'
import DkHint from '../components/ui/DkHint.vue'
import DkBadge from '../components/ui/DkBadge.vue'
import DkTable from '../components/ui/DkTable.vue'
import DkSpinner from '../components/ui/DkSpinner.vue'
import {
  ANNAHME, IMPORT_VORSCHAU, IMPORT_UEBERNEHMEN, auswahlSortieren, bytesZuText,
  stapel, antwortenVereinen, statusAnzeige, zeilenHinweis,
} from '../components/lieder/lied-import.mjs'

const SPALTEN = [
  { key: 'titel', label: 'Titel' },
  { key: 'datei', label: 'Datei' },
  { key: 'strophen', label: 'Abschnitte' },
  { key: 'status', label: 'Status' },
  { key: 'hinweis', label: 'Hinweis' },
]

const darfSchreiben = ref(false)
const rechteHinweis = ref('')
const geprueft = ref(false)
const meldung = ref('')
const arbeitet = ref(false)
const stand = ref('')
const ausgelassen = ref([])
/** Gelesene Dateien `{name, inhalt}` — die Übernahme schickt dieselben noch einmal. */
const gelesen = ref([])
const ergebnis = ref(null)
const fertig = ref(false)

const schritt = computed(() => (fertig.value ? 2 : ergebnis.value ? 1 : 0))

onMounted(async () => {
  try {
    const erg = await apiCall('diakronos.planrahmen.api.lied_rechte', { plantyp: null, plan: null })
    darfSchreiben.value = !!erg?.darf_schreiben
    rechteHinweis.value = erg?.hinweis || ''
  } catch {
    darfSchreiben.value = false
  } finally {
    geprueft.value = true
  }
})

function neu() {
  gelesen.value = []
  ausgelassen.value = []
  ergebnis.value = null
  fertig.value = false
  meldung.value = ''
}

/** Alle Stapel nacheinander an den Server — ein Aufruf je Stapel. */
async function inStapeln(methode, wort) {
  const teile = stapel(gelesen.value)
  const antworten = []
  let erledigt = 0
  for (const teil of teile) {
    stand.value = `${wort} ${erledigt + 1}–${erledigt + teil.length} von ${gelesen.value.length} …`
    antworten.push(await apiCall(methode, { dateien: teil }))
    erledigt += teil.length
  }
  return antwortenVereinen(antworten)
}

async function gewaehlt(ereignis) {
  const feld = ereignis.target
  const { lesbar, ausgelassen: rest } = auswahlSortieren(feld.files)
  neu()
  ausgelassen.value = rest
  if (!lesbar.length) {
    meldung.value = 'In der Auswahl ist keine lesbare Datei (.sng, .xml oder .txt).'
    feld.value = ''
    return
  }
  arbeitet.value = true
  try {
    const dateien = []
    for (const d of lesbar) {
      stand.value = `Lese ${dateien.length + 1} von ${lesbar.length} …`
      dateien.push({ name: d.webkitRelativePath || d.name, inhalt: bytesZuText(await d.arrayBuffer()) })
    }
    gelesen.value = dateien
    ergebnis.value = await inStapeln(IMPORT_VORSCHAU, 'Prüfe')
  } catch (e) {
    meldung.value = e?.message || 'Die Dateien konnten nicht geprüft werden.'
    gelesen.value = []
  } finally {
    arbeitet.value = false
    feld.value = ''
  }
}

const hauptText = computed(() => {
  if (fertig.value) return 'Zur Liederliste'
  const n = ergebnis.value?.summe?.neu || 0
  return `${n} ${n === 1 ? 'Lied' : 'Lieder'} importieren`
})

function hauptaktion() {
  if (fertig.value) navigate('#/lieder')
  else uebernehmen()
}

async function uebernehmen() {
  arbeitet.value = true
  meldung.value = ''
  try {
    ergebnis.value = await inStapeln(IMPORT_UEBERNEHMEN, 'Importiere')
    fertig.value = true
    gelesen.value = []
  } catch (e) {
    meldung.value = (e?.message || 'Der Import wurde unterbrochen.')
      + ' Bereits angelegte Lieder bleiben; ein zweiter Lauf überspringt sie.'
  } finally {
    arbeitet.value = false
  }
}
</script>

<style scoped>
.li-stapel { display: grid; gap: var(--sp-5); }
.li-text { margin: 0 0 var(--sp-4); color: var(--muted); }
.li-wahl { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: var(--sp-4); }
.li-stand { display: flex; align-items: center; gap: var(--sp-2); margin: var(--sp-4) 0 0; color: var(--muted); }
.li-zahlen { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-2); margin: 0 0 var(--sp-4); }
.li-gesamt { color: var(--muted); }
.li-fuss { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--sp-3); }
</style>
