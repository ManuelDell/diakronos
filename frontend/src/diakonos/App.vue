<template>
  <!-- DEP-1: Der Anbieter von frappe-ui war eine reine Hülle — Socket und
       Ressourcen waren im Plugin ohnehin abgeschaltet (main.js), und keine
       Komponente hat ihn benutzt. Ersatzlos entfernt; jede der bisherigen
       Wurzeln (Seitenleiste, Sprunglink, Kopfleiste, Hauptbereich, Dialoge)
       steht weiterhin unmittelbar hier, deshalb bleibt die Vorlage mehrteilig. -->
    <!-- DES-R18: Sprunglink. Am Dashboard lagen 24 Tab-Stopps vor dem Inhalt
         (Seitenleiste, Kopfleiste). Er ist das erste fokussierbare Element,
         bleibt ausserhalb des Fokus unsichtbar und springt zum Hauptbereich.
         P3-4 (Restpunkt 5): als <button> statt <a href="#dk-inhalt"> — der
         Fragment-Link haette im Hash-Router eine zweite Adresse (#dk-inhalt)
         erzeugt; Mittelklick/„In neuem Tab öffnen" landete auf einer
         kaputten Seite. Ein Knopf kann das nicht. -->
    <button type="button" class="dk-sprunglink" @click="zumInhalt">Zum Inhalt springen</button>
    <!-- Impersonation Banner -->
    <div v-if=impersonation.isActive.value class="impersonation-banner">
      <span>👁️ Du siehst als <strong>{{ impersonation.fullName.value }}</strong></span>
      <span class="impersonation-timer">{{ remainingTime }}</span>
      <button class="impersonation-stop" @click="stopImpersonation">✕ Beenden</button>
    </div>
    <div class="dk-app" :class="{ 'is-collapsed': sidebarCollapsed, 'has-impersonation-banner': impersonation.isActive.value, 'dk-app--vollbild': vollbildRahmenLos, 'dk-app--dev': devStartZeigen, [HANDY_KLASSE]: istHandyLage }" :data-theme="theme">
      <!-- OP-UI-11: Das Hauptmenü bleibt in JEDER Ansicht dasselbe. Vorher
           tauschte der Kalender (und die Moderation) die Hauptnavigation
           gegen eine eigene Leiste; „Zur Hauptnavigation“ warf den Nutzer
           zwei Klicks zurück aufs Dashboard. Jetzt steht überall dieselbe
           Seitenleiste aus menue.js. Die Kalenderliste des Kalenders liegt
           als einklappbares Feld IN der Seite (Kalender.vue). -->
      <AppSidebar v-if="!vollbildRahmenLos" :glocke="isVollbildMode" :collapsed="sidebarCollapsed" :theme="theme" @toggle-collapse="sidebarCollapsed = !sidebarCollapsed" @toggle-theme="toggleTheme" />
      <div class="dk-main-wrap">
        <!-- UX3f (@suche) und UX3e (@open-menu) stehen NEBENeinander: das
             Suchfeld oeffnet die Befehlspalette, der Menue-Knopf (nur
             Mobil-Lage) die Schublade. -->
        <AppTopbar
          v-if="!isVollbildMode"
          :collapsed="sidebarCollapsed"
          :menue-offen="menueOffen"
          :rollen-marke="rollenMarke"
          :dev-knopf="devStartZeigen && istHandyLage"
          @toggle-collapse="sidebarCollapsed = !sidebarCollapsed"
          @open-menu="menueOeffnen"
          @suche="befehlspalette?.oeffnen()"
        >
          <!-- DEVBADGE-1: der Dev-Einschaltknopf als EINTRAG DER KOPFZEILE in
               der Handy-Lage (kein schwebendes Element, kein Verdecken).
               `istHandyLage` ist dieselbe Quelle, an der die Gerüst-Klasse
               `.dk-app--handy` hängt (DEV-B6) — der Knopf steht hier genau
               dann, wenn auch die Handy-Regeln greifen. -->
          <template #dev-knopf>
            <DevStart :im-kopf="true" />
          </template>
        </AppTopbar>
        <!-- OP-HANDY-24: Fortschrittsbalken während des Seitenwechsels. Bei
             langsamem Netz blieb sonst die alte Seite ohne jede Rückmeldung
             stehen; erst der fertig geladene Chunk wechselte das Bild. -->
        <div class="dk-seitenbalken" :class="{ 'is-ladend': seitenLadend }" role="progressbar"
             aria-label="Seite wird geladen" :aria-hidden="!seitenLadend"></div>
        <div
          id="dk-inhalt"
          class="dk-content"
          tabindex="-1"
          :class="{ 'dk-content--kronos': isKronosMode, 'dk-content--moderation': isModerationMode, 'dk-content--vollbild': isVollbildMode, 'dk-content--vollbild-rahmenlos': vollbildRahmenLos, 'dk-content--fuellt': istFuellModus }"
        >
          <!-- UXD-R7: `:key` erzwingt einen Neubau der Seitenkomponente beim
               Wechsel zwischen zwei Detailrouten derselben Seite
               (#/gruppe/A -> #/gruppe/B). Ohne den Schluessel blieb die alte
               Instanz gemountet und zeigte weiter das vorige Objekt.

               P3-1b (W2/UXD-R20): Seiten, die ihre Adresse IM BETRIEB nur zum
               Teilen nachführen (Wiki-Artikel), schreiben sie mit
               `history.replaceState` und loesen damit keinen Routenwechsel und
               keinen Neuaufbau aus — der Schluessel bleibt hier der Hash.

               LEISTE-1: `@open-menu` geht an JEDE Seite, aber nur die
               Vollbild-Seiten (Nachrichten) tragen einen Knopf, der es
               auslöst — ihre eigene Kopfzeile ersetzt die App-Kopfzeile.
               Seiten ohne `open-menu` im `defineEmits` ignorieren das
               Ereignis still. -->
          <component :is="currentComponent" :key="currentHash" v-if="currentComponent" @open-menu="menueOeffnen" />
          <!-- Nachladen fehlgeschlagen: verstaendliche Meldung statt ewiger
               Spinner (Dev-Befund #/planrahmen/meine-dienste, 16.10.). -->
          <div v-else-if="pageLadefehler" class="dk-screen dk-screen-enter" style="padding:40px 24px;">
            <div style="max-width:520px;margin:0 auto;text-align:center;">
              <p style="font-size:var(--fs-16);font-weight:var(--fw-fett);color:var(--dk-text);margin:0 0 6px;">{{ pageLadefehler.meldung }}</p>
              <p style="font-size:var(--fs-14);color:var(--dk-text-muted);margin:0 0 16px;">{{ pageLadefehler.hinweis }}</p>
              <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
                <DkButton
                  variant="primary"
                  size="md"
                  @click="routeNeuLaden"
                >Erneut versuchen</DkButton>
                <DkButton
                  variant="secondary"
                  size="md"
                  as="a"
                  href="#/"
                >Zur Übersicht</DkButton>
              </div>
            </div>
          </div>
          <!-- ON-3b (N4): Der Assistent bringt seinen EIGENEN Ladehinweis mit
               (`assistent-hinweis`). Der App-Rahmen zeigt beim Chunk-Laden
               sonst den Standard-Spinner — im Vollbild stünde er allein auf
               einer leeren Fläche, obwohl die Seite gleich ihre eigene Karte
               samt Kopfzeile aufbaut. -->
          <div v-else-if="!isVollbildMode" class="dk-screen dk-screen-enter" style="display:flex;align-items:center;justify-content:center;min-height:300px;">
            <!-- UX2d3a: gemeinsamer Platzhalter statt Spinner mit „Wird
                 geladen…“. Der Text bleibt als Vorlesehilfe am Baustein. -->
            <DkSpinner text="Seite wird geladen" />
          </div>
        </div>
        <AuditConfirmModal v-if="!isKronosMode && !isModerationMode" />
      </div>
    </div>
    <!-- DM1: Dev-Modus-Rahmen. Der Overlay-Code wird NUR geladen, wenn der
         Nutzer den Dev-Modus eingeschaltet hat (defineAsyncComponent). Ohne
         Dev-Modus existiert hier nichts und es wird auch nichts nachgeladen. -->
    <DevRahmen v-if="devmodusAn" />
    <!-- DM1: Einschalt-Knopf — nur wenn der Server den Dev-Modus erlaubt und
         der Nutzer berechtigt ist, aber noch keine Dev-Sitzung laeuft
         (`devStartZeigen`; main hatte das als `v-else-if` zum Dev-Rahmen).
         DEVBADGE-1: In der Handy-Lage MIT Kopfzeile gibt es KEIN schwebendes
         Element — der Knopf steht dann als Eintrag in der Kopfzeile (Slot
         `dev-knopf` an `AppTopbar`), wie die Karte es als zweite Form erlaubt.
         Desktop bleibt unten rechts. DEVBADGE-1b: In der Einrichtung
         (`#/einrichtung`, Vollbild ohne Kopfzeile) gibt es keinen Slot — dort
         bleibt der Knopf die schwebende Form wie auf main, sonst waere er am
         Handy gar nicht erreichbar. Dieselbe Bedingung (`devStartZeigen`)
         schaltet die Geruest-Klasse `dk-app--dev` an der Wurzel. -->
    <DevStart v-if="devStartZeigen && (!istHandyLage || isVollbildMode)" />
    <AppBottomNav
      v-if="!vollbildRahmenLos && !ohneFussleiste(currentHash)"
      :seite="currentPageName"
      :menue-offen="menueOffen"
      :ungelesen="nachrichtenUngelesen"
      @open-menu="menueOeffnen"
    />
    <!-- UX3e (Entwurf A9): Menü-Schublade — nur wenn es einen Menü-Knopf gibt,
         der sie öffnet: in der LEISTEN-Lage (`istHandyLage`). MT-1 (Manuel
         11.11., „nur EIN Seitenmenü“): am Laptop/Desktop gibt es sie NICHT
         mehr. Vorher stand sie bei eingeklappter Seitenleiste im DOM, geöffnet
         von einem zweiten Hamburger der Kopfzeile — daneben lag der
         Ausklapp-Knopf der Leiste selbst, zwei Einstiege für dasselbe Panel.
         Eingeklappt ist der Einstieg jetzt allein `.dk-sb-collapse` in der
         Leiste (index.css blendet den Kopfzeilen-Knopf dort aus). Damit es
         keinen Navigationsweg ohne sichtbaren Einstieg im Tab-Ring gibt,
         hängt das `v-if` an GENAU der Bedingung des Knopfes — seit LEISTE-1
         auch auf Vollbild-Seiten: dort führt das ☰ der Seite (Nachrichten)
         die Schublade, und im Assistenten gibt es keinen Menü-Knopf, also
         öffnet ihn auch niemand. -->
    <AppMenueSchublade
      v-if="!vollbildRahmenLos && istHandyLage"
      :offen="menueOffen"
      :theme="theme"
      :seite="currentPageName"
      :hash="currentHash"
      :anfragen-zahl="anfragenZahl"
      @schliessen="menueOffen = false"
      @toggle-theme="toggleTheme"
    />
    <!-- FIX-7: Die Detailansicht des eigenen abgelehnten Termins haengt seit
         OP-UI-11 (`4927b9e2`) an der Kalenderliste in `pages/Kalender.vue` —
         dort stehen `showAbgelehntView` und `abgelehnterTermin`. Hier stand
         nur noch das Gerippe, und im Template fehlten BEIDE Bindungen: Vue
         brach beim Rendern mit „Property "showAbgelehntView" was accessed
         during render but is not defined" ab, sobald die App neu aufgebaut
         wurde. Ebenso `KronosEventView`, das hier nicht mehr importiert ist.
         Waechter: frontend/tests/fix7-vorlagen-bezeichner.test.mjs. -->
    <Befehlspalette ref="befehlspalette" />
    <SitzungsHinweis />
    <DkBestaetigung />
    <!-- UI-R9: die eine Person, die eine Aufgabe übernimmt (Zuweisung). -->
    <PersonenWahlDialog />
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import AppSidebar from './components/AppSidebar.vue'
import SitzungsHinweis from './components/SitzungsHinweis.vue'
import DkBestaetigung from './components/ui/DkBestaetigung.vue'
import PersonenWahlDialog from './components/PersonenWahlDialog.vue'
import DkSpinner from './components/ui/DkSpinner.vue'
import AppTopbar from './components/AppTopbar.vue'
import AuditConfirmModal from './components/AuditConfirmModal.vue'
import AppBottomNav from './components/AppBottomNav.vue'
// UX3f: Befehlspalette (Strg+K), UX3e: Menü-Schublade am Handy (Entwurf A9).
import Befehlspalette from './components/Befehlspalette.vue'
import AppMenueSchublade from './components/AppMenueSchublade.vue'
import { currentComponent, currentHash, currentPageName, navigate, pageLadefehler, routeNeuLaden, seitenLadend, vollbildModus } from './router.js'
// LEISTE-1: EINE Liste, welche Adresse Vollbild läuft und wo die Seitenleiste
// trotzdem stehen bleibt (router.js) — App.vue rechnet das nicht nach.
import { darfSeitenleiste, ohneFussleiste } from './router.js'
import { useImpersonation } from './composables/useImpersonation.js'
import { devmodusAn, devmodusAutostart, devmodusPruefen } from './composables/useDevmodus.js'
import { useSession } from './composables/useSession.js'
// CHAT-R2a-2 (Punkt d): der gemeinsame Stand offener Anfragen für den
// Fuß-Eintrag „Einstellungen“ (Seitenleiste UND Handy-Schublade).
import { anfragenZaehler, anfragenZaehlerBeobachten } from './composables/useVerwaltung.js'
// CHAT-3a: der Ungelesen-Zähler am Platz „Nachrichten“ (Handy-Leiste) — EINE
// Abfrage (`chat.meine_gespraeche`), derselbe Takt (±10 s, nur bei sichtbarem
// Tab, Timer beim Verlassen aufgeräumt).
import { useChatZaehler } from './composables/useChatZaehler.js'
// A10: Abzeichen der Seite an der App-Kopfzeile (am Handy neben dem Titel).
import { rollenMarke } from './composables/useBereichskopf.js'
// UX3e/DEV-B6: EINE Quelle der Handy-Lage (grob + schmal bzw. grobes
// Querformat) — dieselbe, die das CSS-Gerüst über die Klasse `.dk-app--handy`
// steuert. Vorher stand hier eine eigene Kopie der Zeichenkette.
import {
  HANDY_KLASSE, SEITENLEISTE_SCHMAL_ABFRAGE, useHandyLage,
} from './composables/handyLage.mjs'
// FIX-7: `useKronosSidebar`, `showToast` und `getMeinTermin` standen hier
// ohne jeden Nutzen — die Kalender-Seitenleiste und die Detailansicht des
// abgelehnten Termins liegen seit OP-UI-11 in `pages/Kalender.vue`.
import { startTheme, naechstesTheme, umschalterText } from './composables/theme.mjs'

// DM1: Der Dev-Rahmen wird NUR geladen, wenn der Dev-Modus aktiv ist —
// defineAsyncComponent sorgt dafuer, dass der Overlay-Code (inkl. der
// Screenshot-Bibliothek) bei normalen Nutzern nie im Bundle landet.
import { defineAsyncComponent } from 'vue'
import DkButton from './components/ui/DkButton.vue'
const DevRahmen = defineAsyncComponent(() => import('./components/devmodus/Rahmen.vue'))
const DevStart = defineAsyncComponent(() => import('./components/devmodus/DevStart.vue'))

const { istTester: istTesterRef, devmodeAn: serverDevmodeRef } = useSession()
const devmodusVerfuegbar = computed(() => Boolean(istTesterRef?.value && serverDevmodeRef?.value))
/**
 * DEVBADGE-1 (Review 11.11., Punkt 1): EINE Bedingung für BEIDE Orte des
 * Einschaltknopfs (fester Rahmen unten rechts am Desktop, Eintrag der
 * Kopfzeile am Handy). Ohne `!devmodusAn` stand der Knopf neben einem
 * LAUFENDEN Dev-Rahmen und ein zweiter Klick rief `sitzungStarten` erneut auf.
 * main hatte die Bedingung am `v-else-if` des Rahmens — hier ist sie ein
 * computed, weil der Knopf zwei Stellen hat.
 */
const devStartZeigen = computed(() => devmodusVerfuegbar.value && !devmodusAn.value)
/**
 * DEVBADGE-1b (Review Opus, Punkt 2): Die Geruest-Klasse `dk-app--dev` haengt
 * NUR am SICHTBAREN Dev-Eintrag — also am Einschaltknopf (`devStartZeigen`).
 * index.css koppelt daran die Kopfzeilen- und FAB-Anpassungen, die es
 * ausschliesslich fuer diesen Eintrag braucht; ohne Knopf bleibt die
 * Oberflaeche exakt der main-Stand (Kartenziel: „Dev-Abzeichen verdeckt
 * nichts“ gilt nur fuer Tester/Admins).
 * Der LAUFENDE Dev-Rahmen (`devmodusAn`) setzt die Klasse ausdruecklich NICHT:
 * dann gibt es weder einen Knopf in der Kopfzeile noch ein Abzeichen unten
 * rechts, also auch nichts, dem der Kopf Platz machen muesste (Review-Messung:
 * mit laufender Sitzung waren Handy-Rand 12 px, Plakette weg, Desktop-FAB
 * 60 px — alles ohne sichtbaren Eintrag). Ebenso wenig `devmodusVerfuegbar`:
 * das bleibt bei laufender Sitzung wahr, obwohl der Knopf unsichtbar ist.
 */

async function devmodusBeimStart() {
  await devmodusAutostart()
}

const sidebarCollapsed = ref(false)

/**
 * UX3e: Zustand der Menü-Schublade (nur Mobil-Lage). EIN offener Zustand in
 * App.vue, weil sowohl der Menü-Knopf der Kopfzeile als auch die Schublade
 * daran hängen — zwei Kopien liefen auseinander, sobald Esc oder Zurück
 * schließt.
 */
const menueOffen = ref(false)
function menueOeffnen() { menueOffen.value = true }

/**
 * CHAT-R2a-2 (Punkt d): die Kennzahl „offene Registrierungsanfragen“ an
 * „Einstellungen“. Seitenleiste UND Handy-Schublade zeigen sie am selben
 * Fuß-Eintrag; beide lesen DENSELBEN Stand (`anfragenZaehler`, UX-A2a) und
 * brauchen deshalb nur EINEN Beobachter (`anfragenZaehlerBeobachten`, UX-A2a2).
 * Dieser hier gehört der App-Wurzel: die Schublade wird am Handy erst mit dem
 * Menü-Knopf aufgebaut — ohne diesen Takt bliebe ihr Zähler leer, bis jemand
 * die (am Handy verborgene) Seitenleiste geöffnet hat.
 * Ohne Mitgliederadministrator-Recht fragt `anfragenZaehlerBeobachten` gar
 * nicht erst an (die Zahl bleibt `null`, es wird nichts angezeigt).
 */
const anfragenZahl = anfragenZaehler
let anfragenAbmelden = null

/**
 * CHAT-3a: Ungelesen-Zähler am Platz „Nachrichten“ der Handy-Leiste.
 *
 * Review R1 (MUSS 4): Es gibt je Takt GENAU EINE Abfrage von
 * `meine_gespraeche`. Solange die Seite „Nachrichten“ offen ist, fragt SIE und
 * schickt die fertige Summe im Ereignis `dk-chat-ungelesen`
 * (`detail.ungelesen`) — dieser Zähler übernimmt sie, ohne selbst zu holen.
 * Ausserhalb der Seite fragt der App-Zähler selbst: NUR in der Handy-Lage (wo
 * die Leiste sichtbar ist) und nur alle `TAKT_LANG_MS` (60 s), nie im
 * Hintergrund-Tab. Ohne Chat-Modul fragt er gar nicht (`modulChatErlaubt`) —
 * sonst stünde auf jeder Seite ein 403 im Netz-Protokoll.
 *
 * CHAT-3a-3/A (Review Runde 2, App startete nicht): Die Reihenfolge ist
 * BINDEND. `useChatZaehler` liest `handyLage()` sofort beim Aufbau (erster
 * Abruf und `planen()`) — `istHandyLage` muss deshalb SCHON deklariert sein.
 * Vorher stand `useHandyLage()` erst weiter unten, und `App.setup` warf für
 * JEDEN Nutzer mit Chat-Modul (bzw. Admin) eine TDZ-`ReferenceError`; die
 * ganze App blieb weiss. `istHandyLage` steht aus demselben Grund nicht mehr
 * in der Sammel-Destrukturierung unter der Layout-Erklärung.
 */
const { istHandyLage } = useHandyLage()
const nachrichtenUngelesen = computed(() => chatZaehler.ungelesen.value)
const chatZaehler = useChatZaehler({
  seiteOffen: () => currentPageName.value === 'Nachrichten',
  handyLage: () => istHandyLage.value,
})
/**
 * Neue Nachricht aus der Seite „Nachrichten“ (nach dem Lesen oder einem Poll):
 * das Ereignis TRÄGT die Summe (`detail.ungelesen`) — der App-Zähler setzt sie,
 * statt `meine_gespraeche` ein zweites Mal zu holen.
 */
function zaehlerNachziehen(ereignis) {
  chatZaehler.uebernehmen(ereignis?.detail?.ungelesen)
}
/**
 * MUSS 4: Die Seite meldet, ob SIE den Zähler führt (`dk-chat-seite`). Solange
 * sie es tut, pausiert der App-Takt — auch im kurzen Fenster zwischen Aufbau
 * der Seite und dem Wechsel des Seitennamens. Gibt sie ihn zurück, fragt der
 * App-Takt EINMAL nach (Handy-Lage vorausgesetzt).
 */
function seitenMeldung(ereignis) {
  chatZaehler.seiteMeldet(ereignis?.detail?.offen)
}
onMounted(() => {
  window.addEventListener('dk-chat-ungelesen', zaehlerNachziehen)
  window.addEventListener('dk-chat-seite', seitenMeldung)
})
onUnmounted(() => {
  window.removeEventListener('dk-chat-ungelesen', zaehlerNachziehen)
  window.removeEventListener('dk-chat-seite', seitenMeldung)
})

/**
 * Ist die App in der LEISTEN-Lage (untere Handy-Navigation, Kopfzeilen-Knopf,
 * Schublade im DOM)?
 *
 * DEV-B6 (Manuel 09.11., Befund DMB-3a7d335074cc; Review-Nacharbeit 10.11.):
 * „Auf einem Laptop darf nie die Handyleiste kommen.“ EINE Quelle —
 * `composables/handyLage.mjs`:
 *
 *   (pointer: coarse) and (max-width: 720px),
 *   (pointer: coarse) and (max-height: 480px) and (orientation: landscape)
 *
 * Dieselbe Zeichenkette steht als Token `--layout-mobil` in `tokens.css`;
 * das CSS-Gerüst hängt an der hieraus gesetzten Klasse `.dk-app--handy`
 * (`HANDY_KLASSE` im Template), NICHT an einer zweiten Media-Regel.
 * Ausdrücklich ändert das die Layout-Hälfte von FIX-6 („Zeiger ist nie
 * Layout-Kriterium“) — Begründung im Kartenkommentar DEV-B6.
 *
 * Beim Verlassen der Lage wird die Schublade geschlossen: sonst bliebe sie
 * „offen“ gemerkt, während es sie nicht mehr gibt.
 *
 * CHAT-3a-3/A: `useHandyLage()` steht seit dem TDZ-Fehler der Review-Runde 2
 * WEITER OBEN (vor `useChatZaehler`, der `istHandyLage` sofort liest) — hier
 * steht nur noch, was aus der Lage folgt.
 */
watch(istHandyLage, (an) => { if (!an) menueOffen.value = false })
/**
 * CHAT-3a-3/A: Wechsel Desktop → Handy. `useChatZaehler` plant beim Aufbau
 * nichts ein, solange die Leiste nicht sichtbar ist (`handyLage()`); ohne
 * diesen Beobachter bliebe der Zähler nach dem Wechsel stumm, bis irgendetwas
 * anderes ihn weckt. `planen()` startet nur, wenn wirklich etwas zu tun ist
 * (keine Leiste / Seite offen → no-op), und tut bei laufendem Termin nichts.
 */
watch(istHandyLage, () => { chatZaehler.planen() })
/**
 * Schmale Fenster: Seitenleiste einklappen. Am Laptop (702 px, Befund) fraß
 * die offene Leiste 256 von 702 px — die Inhaltsfläche war schmaler als am
 * Handy. Eingeklappt bleibt die Navigation über den Ausklapp-Knopf der Leiste
 * selbst erreichbar (`.dk-sb-collapse` in AppSidebar.vue).
 *
 * MT-1 (Manuel 11.11.): Der frühere zweite Weg — ein Hamburger in der
 * Kopfzeile, der bei eingeklappter Leiste eine Schublade öffnete — ist
 * entfallen. Er stand neben der Überschrift und öffnete dasselbe Panel ein
 * zweites Mal; die Regel „nur EIN Seitenmenü“ gilt auf allen Oberflächen.
 *
 * DEV-B6/Review-Punkt 6: Das Einklappen ist die VORGABE je Breitenlage
 * (≤ 1100 px) und wird beim Wechsel der Lage nachgezogen — eine bewusste
 * Wahl des Nutzers überlebt, solange die Lage dieselbe bleibt.
 * `watch(isKronosMode)` klappt die Leiste NICHT mehr auf (das lief gegen
 * diese Vorgabe und öffnete beim Wechsel in den Kalender 256 px).
 */
let flachAbfrage = null
function breiteNachziehen() {
  if (!flachAbfrage) return
  sidebarCollapsed.value = flachAbfrage.matches
}
/**
 * UX3f: Griff auf die Befehlspalette. Der Klick auf das Suchfeld der Kopfzeile
 * ruft `oeffnen()`; das Tastenkürzel (Strg+K / ⌘+K) hört die Palette selbst.
 */
const befehlspalette = ref(null)
/**
 * DES-R22: Startwert aus composables/theme.mjs — erst die bewusste Wahl
 * (localStorage), sonst die Systemeinstellung, sonst hell.
 */
function systemTheme() {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return null
}
const theme = ref(startTheme({ speicher: window.localStorage, system: systemTheme() }))

// DES-R1: Das Theme muss am Wurzelelement stehen, nicht nur am App-Container.
// Dialoge, die Menü-Schublade der Handy-Navigation und die Toast-Meldungen
// werden an <body> teleportiert und lagen damit AUSSERHALB von .dk-app — sie
// behielten die hellen :root-Werte und standen als grellweisse Fenster in der
// dunklen Ansicht. `document.documentElement` ist Vorfahre beider Bereiche.
watch(theme, (wert) => {
  document.documentElement.setAttribute('data-theme', wert)
}, { immediate: true })

/**
 * DEV-B6 (Review-Nacharbeit 10.11.): Die Handy-Lage zusätzlich an den
 * <body> — Leiste, Schublade, Befehlspalette und Meldungen werden NEBEN
 * `.dk-app` gerendert (Geschwister im Wurzelknoten), nicht darin. Im
 * Wegwerf-Stack gemessen: `nav.dk-bottom-nav` hing direkt an <body>, ein
 * Nachfahren-Wähler `.dk-app--handy …` konnte es nie erreichen — die Leiste
 * blieb auch am Touchgerät aus. Die Klasse steht deshalb an BEIDEN Stellen;
 * die Regeln bleiben unverändert (`.dk-app--handy …`).
 */
watch(istHandyLage, (an) => {
  if (typeof document === 'undefined' || !document.body) return
  document.body.classList.toggle(HANDY_KLASSE, an === true)
}, { immediate: true })
// UX3a: „Zu prüfen“ ist der vierte Reiter des Kalenders — beide Adressen
// zählen zum Kalender-Layout; die alte Adresse bleibt gültig (Weiterleitung).
const isKronosMode = computed(() => currentHash.value.startsWith('#/kalender'))
const isModerationMode = computed(() => ['#/moderation', '#/kalender/pruefen'].includes(currentHash.value))
/**
 * ON-3b (N4) / LEISTE-1: Einrichtungs-Assistent und Nachrichten laufen im
 * VOLLBILD (Entwurf 04/09 bzw. Variante A vom 23.11.).
 *
 * Der Assistent hat seine eigene Kopfzeile (Marke, „Einrichtung“, „Speichern
 * und später fortsetzen“) und seine eigene Fußleiste. Mit der App-Seitenleiste
 * und der App-Kopfzeile daneben standen zwei Leisten und zwei Kopfzeilen
 * übereinander — im Entwurf gibt es genau eine. Deshalb: keine Seitenleiste,
 * keine App-Kopfzeile, keine untere Navigation, solange `#/einrichtung` offen
 * ist. Die Rolle bleibt geprüft (Router-Guard + Server), nur das Gerüst
 * entfällt.
 *
 * LEISTE-1 (Manuel 23.11., DMB-4971): Welche Adresse Vollbild verlangt, steht
 * seit dieser Karte an EINER Stelle (`vollbildRoute` in router.js) — hier
 * steht nur noch das Ergebnis. Nachrichten nimmt die gewonnene Fläche für
 * Liste und Verlauf; die Seitenleiste bleibt stehen (`darfSeitenleiste`) und
 * trägt dort die Glocke, weil die App-Kopfzeile fehlt.
 */
const isVollbildMode = vollbildModus
/** Vollbild ohne App-Seitenleiste (nur der Assistent). */
const vollbildRahmenLos = computed(() => isVollbildMode.value
  && !darfSeitenleiste(currentHash.value))
/**
 * CHAT-3a-4 (MUSS 1): Seiten, die den Inhaltskasten auf die Kastenhöhe spannen.
 *
 * „Nachrichten“ (und seine Unterpfade wie `#/nachrichten/suche`) braucht einen
 * INNEN scrollenden Verlauf mit fest stehender Eingabe. Die Seite allein kann
 * das nicht leisten: `.dk-content` ist selbst der Scroll-Kasten des Gerüsts.
 * Deshalb bekommt der Kasten hier die Marke `dk-content--fuellt`; die Regeln
 * in `index.css` machen ihn zur Flex-Spalte. Bewusst eine Regel in App.vue
 * (wie `isVollbildMode`) statt `:has()` in CSS — so hängt die Anordnung an
 * der Adresse, die die Seite auch meint.
 */
const CHAT_PFAD = '#/nachrichten'
const istFuellModus = computed(() => currentHash.value === CHAT_PFAD
  || currentHash.value.startsWith(`${CHAT_PFAD}/`))
const impersonation = useImpersonation()
const now = ref(Date.now())

const remainingTime = computed(() => {
  if (!impersonation.expiresAt.value) return ''
  const ms = impersonation.expiresAt.value - now.value
  if (ms <= 0) return '00:00'
  const min = Math.floor(ms / 60000)
  const sec = Math.floor((ms % 60000) / 1000)
  return `${String(min).padStart(2,'0')}:${String(sec).padStart(2,'0')}`
})

let timer
onMounted(() => {
  timer = setInterval(() => {
    now.value = Date.now()
    impersonation.checkExpiry()
  }, 1000)
  // DM1: Dev-Modus-Zustand vom Server holen (bei Bedarf automatisch starten).
  devmodusBeimStart()
  window.addEventListener('dk-devmodus-start', devmodusPruefen)
  // CHAT-R2a-2 (Punkt d): die Kennzahl offener Anfragen auch dann führen, wenn
  // am Handy NUR die Schublade sie zeigt (die Seitenleiste ist dort
  // ausgeblendet und baut ihren eigenen Beobachter nicht auf).
  anfragenAbmelden = anfragenZaehlerBeobachten()
  // UX3e/DEV-B6: Schmale Fenster klappen die Seitenleiste ein. Die
  // LEISTEN-Lage beobachtet `useHandyLage()` selbst (matchMedia + resize).
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    flachAbfrage = window.matchMedia(SEITENLEISTE_SCHMAL_ABFRAGE)
    breiteNachziehen()
    if (typeof flachAbfrage.addEventListener === 'function') {
      flachAbfrage.addEventListener('change', breiteNachziehen)
    } else if (typeof flachAbfrage.addListener === 'function') {
      // Safari < 14 kennt nur addListener — sonst bliebe die Lage stehen.
      flachAbfrage.addListener(breiteNachziehen)
    }
  }
})
onUnmounted(() => {
  clearInterval(timer)
  window.removeEventListener('dk-devmodus-start', devmodusPruefen)
  // CHAT-R2a-2: eigener Beobachter der Kennzahl abmelden (das Intervall endet
  // mit dem letzten Beobachter — die Seitenleiste darf es weiterführen).
  if (anfragenAbmelden) anfragenAbmelden()
  anfragenAbmelden = null
  if (!flachAbfrage) return
  if (typeof flachAbfrage.removeEventListener === 'function') {
    flachAbfrage.removeEventListener('change', breiteNachziehen)
  } else if (typeof flachAbfrage.removeListener === 'function') {
    flachAbfrage.removeListener(breiteNachziehen)
  }
})

function stopImpersonation() {
  impersonation.stop()
  navigate('#/')
}

// UX3e: Die untere Leiste meldet kein `open-admin-dialog` mehr (der „Mehr“-
// Knopf ist entfallen) — der Admin-Dialog hängt am Rollenwechsel der Sitzung
// (`AuditConfirmModal`), nicht an einer Navigation.

/**
 * DES-R18: Fokus auf den Hauptbereich setzen. `scrollIntoView` waere hier
 * wirkungslos, weil der Hauptbereich selbst scrollt; der Fokus auf den
 * Container stellt zugleich den Anfang der Tab-Reihenfolge her.
 */
function zumInhalt() {
  const ziel = document.getElementById('dk-inhalt')
  if (!ziel) return
  ziel.focus({ preventScroll: true })
  ziel.scrollTop = 0
}

function toggleTheme() {
  theme.value = naechstesTheme(theme.value)
  try { localStorage.setItem('dk-theme', theme.value) } catch { /* gesperrt */ }
}
</script>

<style>
@keyframes spin { to { transform: rotate(360deg); } }
.impersonation-banner {
  position: fixed;
  top: 0; left: 0; right: 0;
  z-index: var(--z-toast);
  background: var(--err);
  color: var(--surface);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--sp-2) var(--sp-5);
  font-size: var(--fs-14);
  font-weight: var(--fw-mittel);
  box-shadow: var(--shadow-md);
}
.impersonation-timer {
  font-family: var(--font-mono);
  font-size: var(--fs-14);
  opacity: 0.9;
}
.impersonation-stop {
  background: color-mix(in oklch, var(--surface) 22%, transparent);
  border: 1px solid color-mix(in oklch, var(--surface) 45%, transparent);
  color: var(--surface);
  padding: var(--sp-1) var(--sp-3);
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-size: var(--fs-14);
  font-weight: var(--fw-fett);
  transition: background var(--fast);
}
.impersonation-stop:hover { background: color-mix(in oklch, var(--surface) 38%, transparent); }
.has-impersonation-banner { margin-top: var(--sp-6); }
</style>
