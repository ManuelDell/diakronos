<template>
  <!-- CHAT-H1 (Manuel 29.11., Entwürfe H2/H3/D2) — „Wem möchtest du
       schreiben?“: die Personen stehen SOFORT da (ohne Suchbegriff), ein Tipp
       öffnet das Gespräch. Dieselbe Abfrage wie die Suche
       (`chat.personen_suchen`, hier mit `alle=1`), dieselben Zeilen
       (`personTreffer`), derselbe Weg ins Gespräch (`direktOeffnen`). -->
  <div class="dk-chat-personen">
    <div v-if="!ohneFeld" class="dk-chat-personen-feld">
      <DkSymbol name="suchen" :groesse="16" />
      <input
        :id="feldId"
        v-model="begriff"
        class="dk-chat-personen-input"
        type="search"
        autocomplete="off"
        :placeholder="PERSONEN_FILTER"
        :aria-label="PERSONEN_FILTER"
      />
    </div>
    <DkSkelett v-if="laedt && !zeilen.length" form="zeilen" :anzahl="4" text="Personen werden geladen …" />
    <p v-else-if="fehler" class="dk-chat-personen-hinweis" role="alert">
      {{ fehler }}
      <DkButton variant="ghost" size="sm" @click="holen">Erneut versuchen</DkButton>
    </p>
    <p v-else-if="!zeilen.length" class="dk-chat-personen-hinweis" role="status">
      {{ begriff.trim() ? PERSONEN_NICHTS : PERSONEN_KEINE }}
    </p>
    <ul v-else class="dk-chat-personen-liste">
      <li v-for="person in zeilen" :key="person.mitglied">
        <!-- Eine Zeile ist ein KNOPF (DkButton), kein Link: in einem Dialog
             fängt `useZurueckSchliesst` Link-Klicks in der Capture-Phase ab
             und folgt dem `href` — eigene Logik (Gespräch anlegen) liefe
             dort nie. -->
        <DkButton
          variant="ghost"
          class="dk-chat-personen-zeile"
          :disabled="oeffnet !== ''"
          @click="waehlen(person)"
        >
          <span v-if="person.bild" class="dk-chat-personen-av"><img :src="person.bild" alt="" /></span>
          <span v-else class="dk-chat-personen-av" aria-hidden="true">{{ initialen(null, person.name) }}</span>
          <span class="dk-chat-personen-name">{{ person.name }}</span>
        </DkButton>
      </li>
    </ul>
    <p v-if="oeffnenFehler" class="dk-chat-personen-hinweis" role="alert">{{ oeffnenFehler }}</p>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { apiGet } from '../../composables/useApi.js'
import { direktOeffnen } from '../../composables/useDirektOeffnen.js'
import { chatAdresse, PROFIL_NICHT_MOEGLICH } from '../../composables/nachrichtenDirekt.mjs'
import { initialen } from '../../composables/anzeigename.mjs'
import { PERSONEN_FILTER, PERSONEN_KEINE, PERSONEN_NICHTS } from '../../composables/nachrichtenLogik.mjs'
import {
  ENTPRELLUNG_MS, darfPersonenFragen, personenAusAntwort, suchbegriff,
} from '../../composables/nachrichtenSuche.mjs'
import { aktionsfehler } from '../../../shared/fehlertexte.js'
import DkButton from '../ui/DkButton.vue'
import DkSkelett from '../ui/DkSkelett.vue'
import DkSymbol from '../ui/DkSymbol.vue'

defineProps({
  /** Eindeutige Kennung des Filterfelds (zwei Listen können im DOM stehen). */
  feldId: { type: String, default: 'chat-personen-filter' },
  /** Ohne eigenes Filterfeld — wo die Seite bereits EINE Suche trägt. */
  ohneFeld: { type: Boolean, default: false },
})
const emit = defineEmits(['geoeffnet'])

const begriff = ref('')
const zeilen = ref([])
const laedt = ref(false)
const fehler = ref('')
const oeffnet = ref('')
const oeffnenFehler = ref('')
let nummer = 0
let timer = null
let aktiv = true

async function holen() {
  const meine = ++nummer
  laedt.value = true
  fehler.value = ''
  try {
    const q = begriff.value.trim()
    // Unter der Mindestlänge der Suche: die Liste (alle, denen man schreiben kann).
    const antwort = await apiGet('chat.personen_suchen',
      darfPersonenFragen(q) ? { q: suchbegriff(q) } : { alle: 1 })
    if (!aktiv || meine !== nummer) return
    zeilen.value = personenAusAntwort(antwort).filter(p => p.darfSchreiben || p.gespraech)
  } catch (f) {
    if (!aktiv || meine !== nummer) return
    zeilen.value = []
    fehler.value = aktionsfehler(f)
  } finally {
    if (aktiv && meine === nummer) laedt.value = false
  }
}

async function waehlen(person) {
  if (oeffnet.value) return
  oeffnenFehler.value = ''
  if (person.gespraech) {
    window.location.hash = chatAdresse(person.gespraech)
    emit('geoeffnet', person.gespraech)
    return
  }
  oeffnet.value = person.mitglied
  try {
    const kennung = await direktOeffnen(person.mitglied)
    if (kennung) emit('geoeffnet', kennung)
    else oeffnenFehler.value = 'Das Gespräch konnte nicht geöffnet werden. Bitte versuche es noch einmal.'
  } catch (f) {
    oeffnenFehler.value = Number(f?.status) === 403 ? PROFIL_NICHT_MOEGLICH : aktionsfehler(f)
  } finally {
    oeffnet.value = ''
  }
}

watch(begriff, () => {
  clearTimeout(timer)
  timer = setTimeout(holen, ENTPRELLUNG_MS)
})
onMounted(holen)
onBeforeUnmount(() => { aktiv = false; clearTimeout(timer) })
</script>

<style scoped>
.dk-chat-personen { display: flex; flex-direction: column; gap: var(--sp-2); min-height: 0; }
.dk-chat-personen-feld {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  min-height: 44px;
  padding: 0 var(--sp-3);
  border-radius: var(--badge-r);
  background: var(--surface-2);
  color: var(--muted);
}
.dk-chat-personen-feld:focus-within { outline: var(--rahmen-breite) solid var(--focus-ring); }
.dk-chat-personen-input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: var(--fs-16);
}
.dk-chat-personen-liste { list-style: none; margin: 0; padding: 0; overflow-y: auto; }
/* Zwei Klassen: schlägt `.dk-ui-btn { justify-content: center }` sicher. */
.dk-chat-personen .dk-chat-personen-zeile {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: var(--sp-3);
  width: 100%;
  height: auto;
  min-height: 56px;
  padding: var(--sp-2);
  color: var(--text);
  text-align: left;
}
.dk-chat-personen .dk-chat-personen-zeile :deep(.dk-ui-btn-label) {
  display: flex;
  align-items: center;
  /* `.dk-ui-btn-label` zentriert von Haus aus – hier beginnt die Zeile links. */
  justify-content: flex-start;
  gap: var(--sp-3);
  flex: 1;
  min-width: 0;
}
.dk-chat-personen-av {
  flex: none;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  overflow: hidden;
  background: var(--surface-2);
  color: var(--muted);
  font-size: var(--fs-14);
  font-weight: var(--fw-fett);
}
.dk-chat-personen-av img { width: 100%; height: 100%; object-fit: cover; }
.dk-chat-personen-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--fs-16);
  font-weight: var(--fw-mittel);
}
.dk-chat-personen-hinweis { margin: 0; padding: var(--sp-2); color: var(--muted); font-size: var(--fs-14); }
</style>
