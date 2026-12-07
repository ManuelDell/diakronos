<template>
  <div class="dk-screen dk-screen-enter">
    <!-- UX3c: Die Reiterzeile zeichnet der Rahmen (pages/dienste/Bereich.vue).
         Diese Seite ist der Inhalt des Reiters „Vorlagen“. -->
    <DkPageHeader title="Vorlagen" />

    <!-- UX2d3a: Laden zeigt den Umriss (Skelett, erst nach 300 ms), keinen Satz. -->
    <DkSkelett v-if="skelettSichtbar" form="zeilen" :anzahl="5" text="Planvorlagen werden geladen …" />
    <PrMeldungen :meldungen="fehler" />
    <DkButton
      variant="secondary"
      v-if="fehler.length" @click="neuLaden"
    >Erneut versuchen</DkButton>
    <!-- Leerzustand nur bei erfolgreich geladener, aber leerer Liste.
         Beim Laden erscheint weder dieser Hinweis noch die Liste: veraltete
         Rendererstände dürfen keine Planvorlagen behaupten, die es nicht gibt. -->
    <!-- UXP-R21: Der Anlege-Bereich steht auch OHNE vorhandene Vorlagen bereit —
         sonst kommt man auf einer frischen Installation nie zur ersten Vorlage. -->
    <section v-if="!laden && !fehler.length && rechte.darf_anlegen" class="pr-ein-neu">
      <h2>Neue Planvorlage: Womit möchtest du anfangen?</h2>
      <!-- VORL-UX3: Muster statt leerem Formular. Ein Muster ist nur der
           Anfang — der Name wird im Editor vergeben, die Kennung folgt ihm. -->
      <ul class="pr-ein-muster" data-muster>
        <li v-for="name in kochbuch" :key="name">
          <DkButton variant="secondary" class="pr-ein-karte" :data-muster-karte="name" @click="musterGewaehlt(name)">
            <span class="pr-ein-karte-inhalt">
              <strong class="pr-ein-karte-titel">{{ vorlagenName(name) }}</strong>
              <span class="pr-ein-karte-text">{{ vorlagenText(name) }}</span>
              <span v-if="bekannteKennungen.has(name)" class="pr-ein-karte-notiz">Gibt es schon</span>
            </span>
          </DkButton>
        </li>
        <li>
          <DkButton variant="ghost" class="pr-ein-karte pr-ein-karte--leer" data-muster-karte="" @click="anlegen('')">
            <span class="pr-ein-karte-inhalt">
              <strong class="pr-ein-karte-titel">Leere Vorlage</strong>
              <span class="pr-ein-karte-text">Alles selbst anlegen.</span>
            </span>
          </DkButton>
        </li>
      </ul>
    </section>
    <!-- VORL-S1: das Muster gibt es schon — VORHER fragen, was gemeint ist. -->
    <DkDialog v-model="frageOffen" :title="`„${vorlagenName(frageMuster)}“ gibt es schon`" size="md">
      <div class="pr-ein-frage" data-muster-frage>
        <DkButton variant="secondary" class="pr-ein-karte" data-frage="bestehende" @click="bestehendeOeffnen">
          <span class="pr-ein-karte-inhalt">
            <strong class="pr-ein-karte-titel">Bestehende Vorlage bearbeiten</strong>
            <span class="pr-ein-karte-text">Speichern legt dort eine weitere Version an. Vergangene Termine bleiben, wie sie sind.</span>
          </span>
        </DkButton>
        <DkButton variant="secondary" class="pr-ein-karte" data-frage="neu" @click="anlegen(frageMuster, true)">
          <span class="pr-ein-karte-inhalt">
            <strong class="pr-ein-karte-titel">Neue Vorlage aus dem Muster anlegen</strong>
            <span class="pr-ein-karte-text">Du vergibst einen eigenen Namen. Die bestehende Vorlage bleibt unberührt.</span>
          </span>
        </DkButton>
      </div>
    </DkDialog>
    <template v-if="!laden && !fehler.length && typen.length">
      <section v-for="typ in typen" :key="typ.id" class="pr-ein-typ">
        <div class="pr-ein-kopf">
          <div><h2>{{ typ.name }}</h2><p>{{ typ.bereich || 'Gemeindeweit' }}</p></div>
          <DkButton
            variant="secondary"
            as="a"
            v-if="typ.darf_plantyp_bearbeiten" :href="editorRoute(typ.schluessel)"
          >Planvorlage bearbeiten</DkButton>
        </div>
        <p v-if="!typ.darf_plantyp_bearbeiten">Du kannst deine eigenen Pläne vorbereiten. Die Vorlage selbst pflegen die Bereichsverantwortlichen.</p>
        <template v-else>
          <DkButton
            variant="ghost"
            size="md"
            as="a"
            :href="stammdatenRoute(typ.schluessel)"
          >Stammdaten einrichten</DkButton>
          <details @toggle="versionenOeffnen(typ, $event.target.open)">
            <summary>Versionen ansehen · aktuell {{ typ.letzte_version?.versionsnummer || '—' }}</summary>
            <DkSkelett v-if="versionLaedt[typ.id]" kurz form="zeilen" :anzahl="2" text="Versionen werden geladen …" />
            <PrMeldungen :meldungen="versionFehler[typ.id] || []" />
            <DkButton
              variant="secondary"
              size="md"
              v-if="versionFehler[typ.id]?.length" @click="versionenOeffnen(typ, true)"
            >Versionen neu laden</DkButton>
            <ul class="pr-ein-versionen">
              <li v-for="v in versionen[typ.id] || []" :key="v.id">
                <strong>Version {{ v.versionsnummer }}</strong> · gilt ab {{ datumText(v.gueltig_ab) }}
                <span>{{ v.kommentar || 'Ohne Kommentar' }}</span>
                <!-- UXP-R23: Die Spalte heißt `erstellt_von` (nicht `created_by`) —
                     deshalb stand hier immer „—“. -->
                <small>Erstellt von {{ v.erstellt_von || v.created_by || 'unbekannt' }} · {{ datumText(v.created?.slice(0, 10)) }}</small>
              </li>
            </ul>
          </details>
        </template>
      </section>
    </template>
    <p v-else-if="!laden && !fehler.length" class="dk-empty-desc" data-test="pr-ein-leer">
      Noch keine Planvorlagen vorhanden. Beginne mit einer Vorlage oder einem leeren Formular.
    </p>
  </div>
</template>

<script setup>
import DkPageHeader from '../../components/ui/DkPageHeader.vue'
// UX3c: Reiterzeile und aktiver Reiter kommen aus dem Rahmen
// (pages/dienste/Bereich.vue) — die Seite selbst kennt nur ihren Inhalt.
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { usePlanrahmen, fehlerMeldungen, datumText } from '../../composables/usePlanrahmen.js'
import { stammdatenRoute } from '../../components/planrahmen/einrichten-flow.mjs'
import PrMeldungen from '../../components/planrahmen/PrMeldungen.vue'
import DkSkelett from '../../components/ui/DkSkelett.vue'
import DkDialog from '../../components/ui/DkDialog.vue'
import { useLadeSkelett } from '../../composables/useLadeSkelett.js'
import DkButton from '../../components/ui/DkButton.vue'

const { plantypenListe, einrichtenRechte, kochbuchListe, plantypVersionenListe } = usePlanrahmen()
const typen = ref([])
const rechte = ref({ darf_anlegen: false })
const kochbuch = ref([])
const vorlage = ref('')
const laden = ref(true)
// UX2d3a: Platzhalter erst, wenn das Laden merklich dauert (300 ms).
const { skelettSichtbar } = useLadeSkelett(laden)
const fehler = ref([])
const versionen = ref({})
const versionLaedt = ref({})
const versionFehler = ref({})
let request = 0
let aktiv = true
const editorRoute = key => '#/dienste/vorlagen/' + encodeURIComponent(key)
// UXP-R9/R23: Anzeigenamen fuer ALLE Kochbuch-Vorlagen (vorher nur vier).
const VORLAGEN_NAMEN = {
  chorplan: 'Chorplan', freizeit: 'Freizeit', musikteams: 'Musikteams',
  programm: 'Programmablauf', gottesdienstablauf: 'Gottesdienstablauf',
  kindergottesdienst: 'Kindergottesdienst', musikerplan: 'Musikerplan',
  predigerplan: 'Predigerplan', putzplan: 'Putzplan', technik: 'Technik',
}
const vorlagenName = key => VORLAGEN_NAMEN[key] || key
// VORL-UX3: ein Satz je Muster, damit die Auswahl ohne Öffnen verständlich ist.
const VORLAGEN_TEXTE = {
  chorplan: 'Lieder je Chortermin, mit Dirigent und Klavier.',
  freizeit: 'Tagesprogramm einer Freizeit in Blöcken.',
  musikteams: 'Musikteams wechseln sich an den Gottesdiensten ab.',
  programm: 'Ablauf eines einzelnen Programms.',
  gottesdienstablauf: 'Ablauf des Gottesdienstes, frei sortierbar.',
  kindergottesdienst: 'Mitarbeitende im Kindergottesdienst.',
  musikerplan: 'Einzelne Musiker je Gottesdienst.',
  predigerplan: 'Wer predigt an welchem Sonntag.',
  putzplan: 'Putzdienst der Reihe nach.',
  technik: 'Technikdienst je Gottesdienst.',
}
const vorlagenText = key => VORLAGEN_TEXTE[key] || 'Mitgeliefertes Muster.'
const bekannteKennungen = computed(() => new Set(typen.value.map((t) => t.schluessel)))

const frageOffen = ref(false)
const frageMuster = ref('')
/** Ein Muster, das es schon gibt, fragt zuerst; alle anderen legen direkt an. */
function musterGewaehlt(muster) {
  if (!bekannteKennungen.value.has(muster)) { anlegen(muster); return }
  frageMuster.value = muster
  frageOffen.value = true
}
/** Kein Link: der Dialog fängt Verweise ab — die Adresse wird gesetzt. */
function bestehendeOeffnen() {
  frageOffen.value = false
  window.location.hash = editorRoute(frageMuster.value)
}
function anlegen(muster = '', eigenerName = false) {
  frageOffen.value = false
  vorlage.value = muster
  if (eigenerName) sessionStorage.setItem('pr-editor-vorlage-eigener-name', '1')
  else sessionStorage.removeItem('pr-editor-vorlage-eigener-name')
  sessionStorage.setItem('pr-editor-vorlage', vorlage.value)
  window.location.hash = editorRoute('neu')
}
async function neuLaden() {
  const n = ++request
  laden.value = true
  fehler.value = []
  try {
    const [liste, erlaubnis, vorlagen] = await Promise.all([plantypenListe(), einrichtenRechte(), kochbuchListe()])
    if (!aktiv || n !== request) return
    typen.value = liste || []
    rechte.value = erlaubnis
    kochbuch.value = vorlagen
    versionen.value = {}
  } catch (e) {
    if (aktiv && n === request) fehler.value = fehlerMeldungen(e)
  } finally {
    if (aktiv && n === request) laden.value = false
  }
}
async function versionenOeffnen(typ, offen) {
  if (!offen || versionen.value[typ.id] || versionLaedt.value[typ.id]) return
  versionLaedt.value[typ.id] = true
  versionFehler.value[typ.id] = []
  try {
    const liste = await plantypVersionenListe(typ.schluessel)
    if (aktiv) versionen.value[typ.id] = liste.slice().reverse()
  } catch (e) {
    if (aktiv) versionFehler.value[typ.id] = fehlerMeldungen(e)
  } finally {
    if (aktiv) versionLaedt.value[typ.id] = false
  }
}
onMounted(neuLaden)
onUnmounted(() => { aktiv = false; request++ })
</script>

<style scoped>
.pr-ein-neu { display: grid; gap: var(--sp-3); margin-bottom: var(--sp-5); }
.pr-ein-muster { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--sp-3); grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); }
.pr-ein-muster li { display: flex; min-width: 0; }
.pr-ein-muster .pr-ein-karte { width: 100%; height: auto; min-height: 0; padding: var(--sp-4); justify-content: flex-start; text-align: left; white-space: normal; border-radius: var(--radius-lg); }
.pr-ein-muster .pr-ein-karte--leer { border: var(--rahmen-breite) dashed var(--rahmen-farbe); }
.pr-ein-frage { display: flex; flex-direction: column; gap: var(--sp-3); }
.pr-ein-frage .pr-ein-karte { width: 100%; height: auto; min-height: 0; padding: var(--sp-4); justify-content: flex-start; border-radius: var(--radius-lg); }
.pr-ein-frage .pr-ein-karte :deep(.dk-ui-btn-label) { display: block; width: 100%; min-width: 0; white-space: normal; text-align: left; }
.pr-ein-karte-inhalt { display: flex; flex-direction: column; gap: var(--sp-1); min-width: 0; width: 100%; white-space: normal; text-align: left; }
/* Der Knopf-Baustein hält seine Beschriftung einzeilig — eine Karte bricht um. */
.pr-ein-muster .pr-ein-karte :deep(.dk-ui-btn-label) { display: block; width: 100%; min-width: 0; white-space: normal; text-align: left; }
.pr-ein-karte-titel { font-size: var(--fs-16); color: var(--dk-text); }
.pr-ein-karte-text, .pr-ein-karte-notiz { font-size: var(--fs-12); font-weight: var(--fw-normal); color: var(--dk-text-muted); }
.pr-ein-karte-notiz { color: var(--dk-text-subtle); }
.pr-ein-neu h2,.pr-ein-typ h2,.pr-ein-kopf p { margin: 0; }
.pr-ein-neu h2,.pr-ein-typ h2 { font-size: var(--fs-16); }
.pr-ein-typ { padding: var(--sp-4); border: 1px solid var(--dk-border); border-radius: 12px; margin-top: var(--sp-3); min-width: 0; }
.pr-ein-kopf { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: var(--sp-3); }
.pr-ein-kopf p,.pr-ein-versionen small { color: var(--dk-text-muted); }
.pr-ein-typ details { margin-top: var(--sp-4); }
.pr-ein-typ summary { cursor: pointer; }
.pr-ein-versionen { padding-left: var(--sp-5); }
.pr-ein-versionen li { margin-top: var(--sp-3); overflow-wrap: anywhere; }
.pr-ein-versionen span,.pr-ein-versionen small { display: block; margin-top: var(--sp-1); }
</style>
