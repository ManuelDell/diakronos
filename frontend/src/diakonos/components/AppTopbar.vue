<template>
  <header class="dk-topbar" :class="{ 'is-suche-offen': sucheOffen && seitenSuche }">
    <div class="dk-topbar-left">
      <!-- MENUE-WEG (Manuel 29.11.): Hier stand das ☰ der Handy-Lage. Die
           untere Leiste führt mit „Mehr“ in dieselbe Schublade — ein
           Einstieg, nicht zwei. -->
      <!-- Zurück (UX1f): ein Weg der Kopfzeile, kein Alt-Knopf — dieselbe
           Gestaltung wie die übrigen ghost-Knöpfe (Symbol + Wort, N8), aber in
           der Höhe der Kopfzeilenknöpfe (md statt sm). -->
      <!-- SEITENKOPF-1 (Manuel 01.12.): EIN Kopf je Seite. Links steht der
           Zurück-Pfeil (nur auf Unterseiten) und FETT der Titel der Seite —
           der Name des Gegenstands („Jugend“) oder der Ansicht („Meine
           Dienste“). Keine Brotkrumen, kein „Gruppen · Detail“: wo man ist,
           zeigt die Seitenleiste. Die Seite meldet Titel, Zurück-Weg und
           Kennzeichen über `composables/seitenkopf.mjs`. -->
      <DkButton
        v-if="zurueckZiel"
        variant="ghost"
        class="dk-zurueck"
        aria-label="Zurück"
        title="Zurück"
        @click="navigateBack"
      >
        <template #icon>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </template>
      </DkButton>

      <h1 class="dk-topbar-titel" data-test="seitentitel">{{ titel }}</h1>
      <span v-if="seitenkopf.info" class="dk-topbar-info">{{ seitenkopf.info }}</span>
      <span v-for="(m, i) in seitenkopf.marken" :key="i" class="dk-topbar-marke">
        <DkBadge :variant="m.variant">{{ m.text }}</DkBadge>
      </span>
      <!-- A10: Abzeichen „Moderator“ neben dem Titel — die SEITE setzt es,
           wenn sie das Recht hat (`can_moderate`); sonst kein Platz. -->
      <span v-if="rollenMarke" class="dk-topbar-rolle">
        <DkBadge variant="info">{{ rollenMarke }}</DkBadge>
      </span>
    </div>

    <div class="dk-topbar-right">
      <!-- SEITENKOPF-1: hierhin setzt `DkPageHeader` am Desktop die Aktionen
           der Seite (Teleport). Leer = kein Platz. -->
      <div id="dk-topbar-aktionen" class="dk-topbar-aktionen"></div>
      <!-- UX3f (Entwurf A5): Die Kopfzeile trägt wieder eine Suche — diesmal
           MIT Funktion: der Klick öffnet die Befehlspalette (Strg+K / ⌘+K).
           Der frühere tote „Suchen ⌘K“-Knopf (UXD-R19) war reines Markup ohne
           Ziel; dieser hier ruft `oeffnen()` der Palette auf. Das Kürzel steht
           als Text „Strg K“ daneben (nicht als Tastatur-Element), damit die
           Anzeige nicht wie eine zweite Bedienfläche wirkt. -->
      <!-- SEITENKOPF: hat die Seite eine Suche gemeldet, durchsucht das Feld
           ZUERST die Seite; „Überall“ öffnet die Palette. Sonst der Knopf. -->
      <KopfSuche
        v-if="seitenSuche"
        :suche="seitenSuche"
        @ueberall="$emit('suche')"
        @offen="sucheOffen = $event"
      />
      <button
        v-else
        type="button"
        class="dk-topbar-suche"
        title="Suchen (Strg K)"
        aria-label="Suchen — Befehlspalette öffnen (Strg K)"
        @click="$emit('suche')"
      >
        <DkSymbol name="suchen" :groesse="16" />
        <span>Suchen …</span>
        <span class="dk-topbar-suche-kuerzel" aria-hidden="true">Strg K</span>
      </button>

      <!-- Notifications (OP-HANDY-6): Klick OEFFNET die Liste. Markiert wird
           erst danach — vorher setzte der Klick ungesehen alles auf gelesen.
           LEISTE-1: Denselben Baustein tragen jetzt auch die Seitenleiste
           (Eintrag „Benachrichtigungen“) und der Vollbild-Kopf der
           Nachrichten — eine Logik, drei Orte. -->
      <Glocke />

      <div class="dk-topbar-divider" />

      <!-- DEVBADGE-1: Platz für einen Eintrag der Kopfzeile — dort setzt
           `App.vue` den Dev-Einschaltknopf ein, solange die Handy-Lage gilt
           (die Karte erlaubt ausdrücklich „Eintrag im Kopf statt schwebendes
           Element“). Am Desktop trägt `App.vue` den Knopf gar nicht hier ein
           (`:dev-knopf="devStartZeigen && istHandyLage"` bleibt dort falsch),
           also wird dieser Platz dort auch nicht gerendert — kein leerer
           Rest, keine 44-px-Lücke.
           BEWUSST `v-if` MIT EIGENER EIGENSCHAFT (`devKnopf`, gesetzt in
           `App.vue`) statt eines Slots, der sich selbst ein-/ausblendet: der
           Platz in der Kopfzeile soll nur entstehen, wenn der Knopf wirklich
           da ist (sonst stünde am Handy eine leere 44-px-Lücke), und die
           Kopfzeile soll nicht am Dev-Zustand der App hängen. Die Bedingung
           steht damit an EINER Stelle (`devStartZeigen && istHandyLage` in
           App.vue) und ist im Quelltext nachprüfbar. -->
      <div v-if="devKnopf" class="dk-topbar-dev">
        <slot name="dev-knopf" />
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed, ref } from 'vue'
import { currentPageName, navigate } from '../router.js'
import { rollenMarke } from '../composables/useBereichskopf.js'
import { seitenkopf, aktiveSeitensuche } from '../composables/seitenkopf.mjs'
import KopfSuche from './KopfSuche.vue'
import DkButton from './ui/DkButton.vue'
import DkSymbol from './ui/DkSymbol.vue'
import DkBadge from './ui/DkBadge.vue'
// LEISTE-1: die Glocke ist ein eigener Baustein — sie steht außer hier auch in
// der Seitenleiste und im Vollbild-Kopf der Nachrichten (eine Logik, drei Orte).
import Glocke from './Glocke.vue'
import { krumenZuSeite, verwaltungZutreffend, PERSONENVERWALTUNG_BASIS } from '../menue.js'
// CHAT-R2d: der Zurück-Weg ohne Verwaltungsrecht führt in die Personensuche
// (dort kommen die Profile im Chat her) — dieselbe Hilfe, die auch das
// Personenprofil benutzt.
import { sucheAdresse } from '../composables/nachrichtenDirekt.mjs'
import { useSession } from '../composables/useSession.js'

const props = defineProps({
  collapsed: Boolean,
  // A10: Abzeichen neben dem Titel am Handy („Moderator“) — LEER, wenn die
  // Seite kein Recht gemeldet hat (dann gibt es kein Abzeichen und keinen
  // Platz dafür, Karte A10).
  rollenMarke: { type: String, default: '' },
  // DEVBADGE-1: In der Handy-Lage trägt die Kopfzeile den Dev-Einschaltknopf
  // (statt eines schwebenden Abzeichens). Der Platz entsteht nur, wenn der
  // Knopf wirklich da ist — sonst stünde am Handy eine leere Lücke.
  devKnopf: { type: Boolean, default: false },
})
// UX3f: `suche` öffnet die Befehlspalette (der Klick auf das Suchfeld).
defineEmits(['toggle-collapse', 'suche'])

const page = currentPageName

// Die EINE Suche: was die Seite gemeldet hat (oder nichts).
const seitenSuche = computed(() => aktiveSeitensuche())
const sucheOffen = ref(false)

// CHAT-R2d: die zwei Verwaltungsstufen der Sitzung für den Zurück-Weg aus dem
// Personenprofil — dieselbe Quelle wie Menü, Reiterzeile und Routen-Wächter.
// `useSession()` liefert die Refs als Eigenschaften; sie werden erst im
// `navigateBack()` gelesen (dort stehen die beiden Stufen).
const sitzung = useSession()

// Titel für Seiten, die (noch) keinen eigenen melden und nicht im Menü stehen.
// Immer EIN Lesetext — nie ein Weg („Gruppen › Detail“), nie ein interner Name.
const TITEL = {
  Meldungen: 'Gemeldete Nachrichten',
  PlanrahmenPlan: 'Plan',
  PlanrahmenEinrichten: 'Vorlagen',
  PlanrahmenPlantypEditor: 'Planvorlage',
  PlanrahmenStammdaten: 'Stammdaten',
  MitgliedDetail: 'Profil',
  GruppeDetail: 'Gruppe',
  KalenderImport: 'Kalender importieren',
  LiedNeu: 'Neues Lied',
  LiedImport: 'Lieder importieren',
  LiedDetail: 'Lied',
  LiedgruppeDetail: 'Liedgruppe',
  Profile: 'Mein Profil',
  Registrierung: 'Anfragen',
  MitgliederAnfragen: 'Personenverwaltung',
  MitgliederDatenschutz: 'Personenverwaltung',
  MitgliederImport: 'Personenverwaltung',
  MitgliederLoeschantraege: 'Personenverwaltung',
  MitgliederUebersicht: 'Personenverwaltung',
  MitgliederListe: 'Personenverwaltung',
  EinstellungenPersonenverwaltung: 'Personenverwaltung',
  Personen: 'Personenverwaltung',
  Wiki: 'Wiki',
  NichtGefunden: 'Seite nicht gefunden',
}

/** Der EINE Titel: was die Seite meldet, sonst Tabelle, sonst der Menüname. */
const titel = computed(() => seitenkopf.titel
  || TITEL[page.value]
  || (krumenZuSeite(page.value) || []).slice(-1)[0]
  || 'Übersicht')

// Unterseiten, deren Zurück-Weg vom RECHT abhängt bzw. die keinen melden.
const FESTER_RUECKWEG = ['MitgliedDetail', 'GruppeDetail']
const zurueckZiel = computed(() => seitenkopf.zurueck || (FESTER_RUECKWEG.includes(page.value) ? 'fest' : ''))

function navigateBack() {
  // CHAT-R2d (Operator-Review R1): Der Zurück-Weg richtet sich nach dem RECHT
  // der Sitzung, nicht nach der Seite. Die Personenverwaltung lebt in den
  // Einstellungen (`#/einstellungen/personenverwaltung`) — dorthin gehört die
  // Verwaltung. Ein MITGLIED, das ein Profil aus dem Chat geöffnet hat, landete
  // dort auf dem Dashboard (der Wächter schließt den Abschnitt): es kommt
  // dorthin zurück, wo es herkam — in die Personensuche der Nachrichten.
  //
  // Das Recht kommt aus der VORHANDENEN Hilfe (`verwaltungZutreffend` über
  // `useSession`), nicht aus einer zweiten Rechnung. Während einer
  // Identitätsübernahme liefert `useSession` das Konto (fail closed).
  if (page.value === 'MitgliedDetail') {
    const recht = verwaltungZutreffend('personen', {
      istAdmin: sitzung.isAdmin.value === true,
      istMitgliederverwaltung: sitzung.istMitgliederverwaltung.value === true,
    })
    navigate(recht ? PERSONENVERWALTUNG_BASIS : sucheAdresse())
  } else if (seitenkopf.zurueck) navigate(seitenkopf.zurueck)
  else if (page.value === 'GruppeDetail') navigate('#/gruppen')
}
</script>
