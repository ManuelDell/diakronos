<template>
  <div class="dk-screen dk-screen-enter">
    <!-- EINST-ORDNUNG: am Handy hat die Seite ZWEI Ebenen — die Übersicht
         (`#/einstellungen`) und den geöffneten Bereich mit dem Rückweg. -->
    <DkPageHeader v-if="!handyBereich" title="Einstellungen" />
    <a v-else class="ei-zurueck" href="#/einstellungen">
      <DkSymbol name="zurueck" :groesse="20" />
      <span>Einstellungen</span>
    </a>

    <!-- UX3h: Einstellungen = Kategorien + Suche (Entwurf A6, Prinzip N8).
         Die Suche steht ÜBER der Liste und filtert BEIDES: die Bereiche
         (Stichworte je Abschnitt) und die Feldnamen. Ein Treffer in einem
         Feld führt nicht nur zum Bereich, sondern zum FELD — die Auswahl
         bleibt stehen, bis der Nutzer sie aufhebt („Alle Bereiche“). -->
    <div class="ei-bereich" :class="{ 'ei-bereich--handy': istHandyLage }">
      <div v-if="!handyBereich" class="ei-navi">
        <div class="ei-suche">
          <label class="ei-suche-feld" for="ei-suche-eingabe">
            <span class="ei-suche-sr">Einstellungen durchsuchen</span>
            <svg class="ei-suche-symbol" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8" />
              <path d="M15.5 15.5 L20 20" fill="none" stroke="currentColor" stroke-width="1.8"
                stroke-linecap="round" />
            </svg>
            <input
              id="ei-suche-eingabe"
              v-model="begriff"
              class="ei-suche-eingabe"
              type="text"
              autocomplete="off"
              role="searchbox"
              placeholder="Einstellungen durchsuchen"
              @keydown.escape="sucheLeeren"
            />
            <button
              v-if="begriff"
              type="button"
              class="ei-suche-loeschen"
              aria-label="Suche leeren"
              @click="sucheLeeren"
            >×</button>
          </label>
        </div>

        <!-- Ergebnis der Suche: erst die Bereiche, je Bereich die Felder.
             Kein Karte-in-Karte (Prinzip Ä2): die Liste ist eine Navigation
             auf dem Grund, getrennt durch Abstand. -->
        <nav class="ei-liste" :aria-label="begriff ? 'Suchtreffer' : 'Abschnitte'">
          <p v-if="begriff" class="ei-suche-stand" role="status">
            {{ anzahlTreffer === 1 ? '1 Bereich passt.' : anzahlTreffer + ' Bereiche passen.' }}
          </p>

          <p v-if="begriff && anzahlTreffer === 0" class="ei-suche-leer">
            Kein Bereich und kein Feld enthält „{{ begriff }}“.
            <button type="button" class="ei-suche-alle" @click="sucheLeeren">Alle Bereiche zeigen</button>
          </p>

          <div v-for="g in sichtbareGruppen" :key="g.id" class="ei-gruppe">
            <h2 class="ei-gruppe-titel">
              <DkSymbol class="ei-gruppe-symbol" :name="g.symbol" :groesse="istHandyLage ? 18 : 16" />
              <span>{{ g.titel }}</span>
            </h2>
            <div class="ei-gruppe-eintraege">
            <div v-for="a in g.eintraege" :key="a.id" class="ei-eintrag-block">
              <a
                class="ei-eintrag"
                :class="{ 'is-active': a.id === markierterAbschnitt }"
                :href="a.href"
                :aria-current="a.id === markierterAbschnitt ? 'page' : undefined"
                @click="a.verweis ? undefined : trefferMerken(a.id)"
              >
                <span class="ei-eintrag-text">{{ a.label }}</span>
                <DkSymbol class="ei-eintrag-weiter" name="weiter" :groesse="18" />
              </a>
              <ul v-if="feldTreffer(a.id).length" class="ei-felder">
                <li v-for="f in feldTreffer(a.id)" :key="f.id">
                  <a class="ei-feld" :href="feldZiel(a, f)">{{ f.label }}</a>
                </li>
              </ul>
            </div>
            </div>
          </div>


        </nav>
      </div>

      <div v-if="!handyUebersicht" class="ei-inhalt">
        <p v-if="aktiveGruppe" class="ei-ort">{{ aktiveGruppe }}</p>
        <!-- UI-R10b: sieht diese Sitzung keinen Abschnitt, steht hier ein
             Leerzustand — kein fremder Abschnitt (früher „Gemeinde“). -->
        <DkEmpty v-if="keineAbschnitte" data-test="ei-keine-einstellungen"
          title="Für dich gibt es hier keine Einstellungen."
          text="Diese Seite führt nur Bereiche, für die dein Konto zuständig ist. Wende dich an die Gemeindeleitung, wenn du Zugang brauchst." />
        <component :is="inhalt" v-else embedded />
      </div>
    </div>
  </div>
</template>

<script setup>
/**
 * Einstellungen — ein Ort für Gemeinde und Technik (Neuordnung N8/N9).
 * Links die Bereiche in fünf Gruppen, rechts der Inhalt; am Handy werden die
 * Gruppen gestapelt. Jeder Bereich hat eine eigene Adresse
 * (#/einstellungen/...).
 *
 * UX3h — Gruppen + Suche (Entwurf A6):
 *   * Fünf Gruppen nach dem Entwurf: Gemeinde · Zugang · Kommunikation ·
 *     Datenschutz · Erweitert. Die frühere Sammelgruppe „Einstellungen“ ist
 *     weg (ein Wort für elf Bereiche sagt nichts — Prinzip N1/N3).
 *   * Suchfeld oben. Es filtert Bereiche UND Feldnamen; bei einem Feldtreffer
 *     steht der Feldname unter dem Bereich und springt direkt hin (Prinzip
 *     N7: Treffer zeigen ihren Ort). Die Ordnung und die Stichworte stehen in
 *     `./suche.mjs` — ohne Vue prüfbar.
 *   * Ein Suchbegriff, der nichts trifft, sagt das und bietet den Weg zurück
 *     (Zustand „leer“ ist gestaltet, Prinzip I5).
 *
 * Ein Feldtreffer führt auf `#/einstellungen/<bereich>/<feld>`: der Abschnitt
 * springt beim Anzeigen zu der Kennung `dk-sprung-<feld>` (siehe `sprung.mjs`
 * und die Abschnitte, die ihre Felder damit auszeichnen). Fehlt die Kennung,
 * landet man im Bereich selbst — kein Fehler, nur die gröbere Antwort.
 */
import { computed, defineAsyncComponent, nextTick, onMounted, ref, watch } from 'vue'
import { currentPageName, getRouteParam } from '../router.js'
import { useSession } from '../composables/useSession.js'
// UI-R10: EINE Verwaltungsregel (`verwaltung: 'admin' | 'personen'`).
import { verwaltungZutreffend } from '../menue.js'
import DkPageHeader from '../components/ui/DkPageHeader.vue'
// UI-R10b: Leerzustand, wenn diese Sitzung keinen Abschnitt sieht.
import DkEmpty from '../components/ui/DkEmpty.vue'
import DkSymbol from '../components/ui/DkSymbol.vue'
import { useHandyLage } from '../composables/handyLage.mjs'
// EINST-ORDNUNG: die Prüfseite der gemeldeten Nachrichten ist hier verlinkt
// (am Kalender steht der Reiter „Chat“ nicht mehr — Manuel 30.11.).
import { MELDUNGEN_ADRESSE } from '../components/chat/meldung.mjs'
import { GRUPPEN, STICHWORTE, gruppiere, trefferBereiche, trefferFelder } from './einstellungen/suche.mjs'
import { feldAusAdresse, SPRUNG_WARTE_MS, sprungZiel, springeZu } from './sprung.mjs'

const GEMEINDE = defineAsyncComponent(() => import('./einstellungen/Gemeinde.vue'))
const ANMELDUNG = defineAsyncComponent(() => import('./einstellungen/Anmeldung.vue'))
const ROLLEN = defineAsyncComponent(() => import('./einstellungen/RollenRechte.vue'))
const DEVMODUS = defineAsyncComponent(() => import('./einstellungen/DevModus.vue'))
const REGISTRIERUNG = defineAsyncComponent(() => import('./einstellungen/Registrierung.vue'))
const DATENSCHUTZ = defineAsyncComponent(() => import('./einstellungen/DatenschutzTexte.vue'))
// BACKUP-1: die eigene Datensicherung. Der Server laesst nur System Manager
// hinein; sichtbar ist der Bereich fuer Administratoren (Komfort).
const DATENSICHERUNG = defineAsyncComponent(() => import('./einstellungen/Datensicherung.vue'))
// UX2b: Papierkorb — geloeschte Eintraege der letzten 7 Tage zurueckholen.
// Der Server laesst nur Administration hinein.
const PAPIERKORB = defineAsyncComponent(() => import('./einstellungen/Papierkorb.vue'))
// CHAT-8-UI: Aufbewahrungsfristen des Chats (Konzept 4.2, F8). Lesen darf
// jedes Konto — geaendert wird unter Administration; der Server entscheidet
// (`chat.fristen_speichern`, sonst 403).
const FRISTEN = defineAsyncComponent(() => import('./einstellungen/Fristen.vue'))
// MAIL-1: Mailversand (SMTP-Postfach). Der Server laesst nur System Manager
// hinein; sichtbar ist der Bereich fuer Administratoren (Komfort).
const MAILVERSAND = defineAsyncComponent(() => import('./einstellungen/Mailversand.vue'))
// WEB-3: Zustand der optionalen Anbindung des Website-Baukastens + Kurzanleitung.
// Nur Anzeige — eingeschaltet wird sie über settings/.env (der Betrieb).
const WEBSITE = defineAsyncComponent(() => import('./einstellungen/Website.vue'))
// CHAT-7b-UI-b: die EIGENEN Kontaktsperren („Nicht mehr anschreiben lassen“,
// Chat-Konzept S3). Sichtbar für JEDE angemeldete Person — es sind ihre
// eigenen Daten (der Server grenzt `meine_sperren` auf die eigene Kennung ein).
const SPERREN = defineAsyncComponent(() => import('./einstellungen/Sperren.vue'))
// CHAT-10b: Benachrichtigungen aufs Gerät (Web-Push). Sichtbar für JEDE
// angemeldete Person — es geht um IHR Gerät. Der Server entscheidet
// (`push.*` prüft `_benutzer`), und ob Push eingerichtet ist, sagt
// `push.schluessel`.
const BENACHRICHTIGUNGEN = defineAsyncComponent(
  () => import('./einstellungen/Benachrichtigungen.vue'),
)
// ABN-3: „Über Diakronos“ — die laufende Version. Nur Anzeige, kein eigenes
// Recht: die zwei Werte liefert ohnehin jede Antwort im Boot-Objekt.
const UEBER = defineAsyncComponent(() => import('./einstellungen/UeberDiakronos.vue'))
// UX1k: Abstände, Rahmen und Rundungen (nur System Manager — Server prüft).
const GESTALTUNG = defineAsyncComponent(() => import('./einstellungen/Gestaltung.vue'))
// CHAT-R2a (Chat-Konzept 10.1 Punkt 5, 10.2): „Personenverwaltung“ — der
// UMGEZOGENE Personenbereich. Eingebunden wird die BESTEHENDE Personen-Seite
// (`./Personen.vue`) mit ihrer bestehenden Reiterzeile Liste · Anfragen ·
// Datenschutz · Import; sie ist nicht neu gebaut und nicht kopiert. Sie läuft
// hier eingebettet (ohne eigenen Seitenkopf), genau wie die übrigen
// Abschnitte in dieser Spalte.
const PERSONENVERWALTUNG = defineAsyncComponent(() => import('./Personen.vue'))

/**
 * Die Bereiche mit ihrer GRUPPE (UX3h, Entwurf A6).
 *
 * Zuordnung nach dem Entwurf: „Gemeinde“ (Gemeinde, Website) · „Zugang“
 * (Anmeldung, Registrierung, Rollen & Rechte) · „Kommunikation“ (Mailversand)
 * · „Datenschutz“ (Texte, Datensicherung) · „Erweitert“ (Gestaltung,
 * Entwicklermodus). Papierkorb steht bei Datenschutz — er ist die Frist-Seite
 * der Datensicherung, keine eigene Kategorie.
 *
 * `verwaltung` (UI-R10, R-11a): `'personen'` = die Mitgliederverwaltung sieht
 * den Abschnitt (Anmeldung — der Server lässt sie dort zu);
 * `'admin'` = nur der Administrator. Maßgeblich ist NUR, was der Server
 * erlaubt: jeder Abschnitt fragt seinen Endpunkt, und ein 403 würde hier einen
 * Bereich zeigen, den niemand öffnen kann.
 */
const abschnitte = [
  // EINST-ORDNUNG (Manuel 30.11.): Die Reihenfolge HIER ist die Reihenfolge in
  // der Liste — sechs Gruppen nach Zuständigkeit (`./einstellungen/suche.mjs`):
  // Mein Konto · Gemeinde · Personen & Zugang · Nachrichten & E-Mail ·
  // Daten & Sicherheit · System. Ältere Kommentare unten nennen teils noch die
  // früheren Gruppen; maßgeblich ist das Feld `gruppe`.
  { id: 'gemeinde', label: 'Gemeindedaten', href: '#/einstellungen/gemeinde',
    seite: 'EinstellungenGemeinde', inhalt: GEMEINDE, gruppe: 'gemeinde', verwaltung: 'admin' },
  // UX1k: Gestaltung steht unter „Erweitert“ — sie ändert die Maße für ALLE
  // Nutzer und ist deshalb seltenes Handwerkszeug, keine Alltagseinstellung
  // (Prinzip K2/N3). Nur System Manager sehen sie; der Server verweigert
  // zusätzlich mit 403.
  { id: 'gestaltung', label: 'Gestaltung', href: '#/einstellungen/gestaltung',
    seite: 'EinstellungenGestaltung', inhalt: GESTALTUNG,
    gruppe: 'gemeinde', nurSystemManager: true, verwaltung: 'admin' },
  // ON-4 (Nachtrag Orchestrator 2026-11-03): KEIN eigener Bereich
  // „Einrichtung“. Nach der Ersteinrichtung werden alle Angaben AUSSCHLIESSLICH
  // in den Einstellungen gepflegt (Gemeinde, Mailversand, Module …); die
  // „Einrichten“-Knöpfe führen genau dorthin (Ziel aus `einrichtung.status`).
  //
  // WEB-3/UX3a: der Website-Baukasten beschreibt eine Anbindung, steht aber
  // nach Entwurf A6 bei „Gemeinde“ — er zeigt, unter welcher Adresse die
  // Gemeinde im Netz erscheint.
  { id: 'website', label: 'Website-Baukasten', href: '#/einstellungen/website',
    seite: 'EinstellungenWebsite', inhalt: WEBSITE, gruppe: 'gemeinde', verwaltung: 'admin' },
  // CHAT-10b (Chat-Konzept 3.2): „Benachrichtigungen aufs Gerät“ — ebenfalls
  // OHNE `verwaltung`-Stufe. Es geht um das Gerät der angemeldeten Person;
  // ob der Server Meldungen verschicken kann, sagt der Abschnitt selbst
  // (`push.schluessel`), und jeder Aufruf prüft das eigene Konto.
  { id: 'benachrichtigungen', label: 'Benachrichtigungen',
    href: '#/einstellungen/benachrichtigungen',
    seite: 'EinstellungenBenachrichtigungen', inhalt: BENACHRICHTIGUNGEN,
    gruppe: 'konto' },
  // CHAT-7b-UI-b (Chat-Konzept S3): „Gesperrte Personen“ — die EIGENEN
  // Kontaktsperren. OHNE `verwaltung`-Stufe: der Abschnitt gehört jedem
  // angemeldeten Konto, es sind dessen eigene Daten (`chat.meine_sperren`
  // grenzt auf die eigene Kennung ein, `chat.kontakt_entsperren` prüft die
  // eigene Sperre). Eine Stufe „personen“/„admin“ schlösse genau die Menschen
  // aus, um deren Sperren es geht. Er steht in der Gruppe „Datenschutz“: dort
  // entscheidet die Person über den Umgang mit ihren Daten.
  { id: 'sperren', label: 'Gesperrte Personen', href: '#/einstellungen/sperren',
    seite: 'EinstellungenSperren', inhalt: SPERREN, gruppe: 'konto' },
  // CHAT-R2a (Chat-Konzept 10.1 Punkt 5, 10.2): „Personenverwaltung“ steht in
  // der Gruppe „Datenschutz“ — dieselbe Zuständigkeit wie Datenschutz-Texte,
  // Datensicherung und Papierkorb (dort wird über Personendaten entschieden).
  // Der Abschnitt hängt an `verwaltung: 'personen'`: Mitgliederverwaltung UND
  // Administration (R-11a) — genau die Rechte, die der Personenbereich heute
  // hat. Eingebunden ist die bestehende Personen-Seite mit ihrer bestehenden
  // Reiterzeile; der Rechte-Guard der Route steht in `router.js`
  // (`PERSONEN_VERWALTUNG_PAGES`).
  { id: 'personenverwaltung', label: 'Personenverwaltung', href: '#/einstellungen/personenverwaltung',
    seite: 'EinstellungenPersonenverwaltung', inhalt: PERSONENVERWALTUNG,
    gruppe: 'personen', verwaltung: 'personen' },
  { id: 'rollen', label: 'Rollen & Rechte', href: '#/einstellungen/rollen',
    seite: 'EinstellungenRollen', inhalt: ROLLEN, gruppe: 'personen', verwaltung: 'admin' },
  // R10-Review (Punkt 1, LIVE-Befund). Anmeldeeinstellungen gehören der
  // Mitgliederverwaltung (R-11a, `anmeldung/einstellungen_api._require_admin`
  // → `ist_mitgliederverwaltung`). Der Abschnitt „Registrierung“ dagegen
  // liest `gemeinde_get_einstellungen` und speichert über
  // `gemeinde_setze_linkvorgaben` — beide prüfen
  // `gemeinde._angemeldeter_admin` (Kern-Admin) und antworten ihr mit 403.
  // Er bleibt deshalb Administration. „Rollen & Rechte“ bleibt ebenfalls
  // Administration (Rollen in Gruppen vergibt nur der Administrator).
  { id: 'anmeldung', label: 'Anmeldung', href: '#/einstellungen/anmeldung',
    seite: 'EinstellungenAnmeldung', inhalt: ANMELDUNG, gruppe: 'personen', verwaltung: 'personen' },
  { id: 'registrierung', label: 'Registrierung', href: '#/einstellungen/registrierung',
    seite: 'EinstellungenRegistrierung', inhalt: REGISTRIERUNG, gruppe: 'personen', verwaltung: 'admin' },
  // MAIL-1: „Mailversand“ ist die einzige Stelle, an der die App selbst
  // schreibt — eigene Gruppe „Kommunikation“ (Entwurf A6).
  { id: 'mailversand', label: 'Mailversand', href: '#/einstellungen/mailversand',
    seite: 'EinstellungenMailversand', inhalt: MAILVERSAND, gruppe: 'nachrichten', verwaltung: 'admin' },
  // CHAT-8-UI (Chat-Konzept 4.2, F8): „Nachrichten aufbewahren“ steht neben
  // Papierkorb und Datensicherung — beides sind Fristen für vorhandene Daten.
  // Gelesen wird die Frist von jedem angemeldeten Konto (`chat.fristen_lesen`);
  // GEÄNDERT wird sie nur von der Administration (`chat.fristen_speichern`,
  // 403 sonst) — deshalb `verwaltung: 'admin'`, dieselbe Stufe wie die
  // Nachbarn und keine eigene Rollenprüfung im Abschnitt.
  { id: 'fristen', label: 'Nachrichten aufbewahren', href: '#/einstellungen/fristen',
    seite: 'EinstellungenFristen', inhalt: FRISTEN, gruppe: 'nachrichten', verwaltung: 'admin' },
  // EINST-ORDNUNG: VERWEIS auf die Prüfseite „Meldungen aus dem Chat“ — kein
  // eigener Abschnitt. Sichtbar nur, wenn der Server `chat_moderieren` im
  // Boot-Objekt meldet; die Prüfseite fragt ihr Recht ohnehin selbst.
  { id: 'meldungen', label: 'Gemeldete Nachrichten', href: MELDUNGEN_ADRESSE,
    gruppe: 'nachrichten', verweis: true, nurChatPruefer: true },
  // R10-Review (Operator, Punkt 1): die Datenschutz-TEXTE bleiben
  // Administration. Der Server prüft `datenschutz_get_texte` /
  // `datenschutz_speichern` über `gemeinde._angemeldeter_admin`
  // (`permissions.is_admin` = Kern-Admin) und verweigert der
  // Mitgliederverwaltung mit 403. R-11a meint mit „Datenschutz“ die
  // Auskunft/Löschung der Person (Personen-Reiter), nicht diese Redaktionstexte.
  { id: 'datenschutz', label: 'Datenschutz-Texte', href: '#/einstellungen/datenschutz',
    seite: 'EinstellungenDatenschutz', inhalt: DATENSCHUTZ, gruppe: 'daten', verwaltung: 'admin' },
  // BACKUP-1: „Datensicherung“ steht neben den Datenschutz-Texten — beides
  // betrifft die Aufbewahrung von Personendaten.
  { id: 'datensicherung', label: 'Datensicherung', href: '#/einstellungen/datensicherung',
    seite: 'EinstellungenDatensicherung', inhalt: DATENSICHERUNG, gruppe: 'daten', verwaltung: 'admin' },
  // UX2b: „Papierkorb“ steht neben der Datensicherung — beides betrifft
  // geloeschte Daten und ihre Frist.
  { id: 'papierkorb', label: 'Papierkorb', href: '#/einstellungen/papierkorb',
    seite: 'EinstellungenPapierkorb', inhalt: PAPIERKORB, gruppe: 'daten', verwaltung: 'admin' },
  // ABN-3: „Über Diakronos“ — der laufende Stand (Version + Git-Kurz-Hash).
  // OHNE `verwaltung`-Stufe: die Werte stehen bereits im Boot-Objekt jeder
  // angemeldeten Sitzung, und wer beim Support anruft, muss sie ablesen
  // können. Es ist reine Anzeige; geändert wird daran nichts.
  { id: 'ueber-diakronos', label: 'Über Diakronos',
    href: '#/einstellungen/ueber-diakronos',
    seite: 'EinstellungenUeberDiakronos', inhalt: UEBER, gruppe: 'system' },
  // Entscheidung 10: Dev-Modus ist der letzte Abschnitt. Er ist nur sichtbar,
  // wenn die Instanz ihn zulaesst (Konzept §7) — der Server entscheidet.
  { id: 'dev-modus', label: 'Entwicklermodus', href: '#/einstellungen/dev-modus',
    seite: 'EinstellungenDevModus', inhalt: DEVMODUS, gruppe: 'system', nurDevmodus: true, verwaltung: 'admin' },
]

// Der Dev-Modus-Eintrag erscheint nur, wenn die Instanz ihn eingeschaltet hat.
const devmodeAn = computed(() => Boolean(window.__DIakonosBOOT?.devmode))

// UX1k: „Gestaltung“ sieht nur ein System Manager (die Rollenliste der
// Sitzung; dieselbe Entscheidung trifft der Server). Nur Komfort — kein
// zweiter Weg an der Serverprüfung vorbei.
const istSystemManager = computed(() => {
  const rollen = window.__DIakonosBOOT?.roles
  return Array.isArray(rollen) && rollen.includes('System Manager')
})

// UI-R10: WELCHE Bereiche diese Sitzung sieht, entscheidet die Stufe am
// Abschnitt (`verwaltung: 'admin' | 'personen'`) gegen die zwei Flags der
// Sitzung — dieselbe Regel wie Menü und Routen-Wächter (`menue.js`). Die
// Mitgliederverwaltung pflegt NUR die Anmeldung; Gemeinde, Registrierung,
// Rollen, Mailversand, Datenschutz-Texte, Datensicherung, Papierkorb,
// Gestaltung und Entwicklermodus bleiben dem Administrator vorbehalten. Nur
// Komfort — jeder Abschnitt fragt den Server, und der verweigert mit 403.
const { isAdmin: istAdminRef, istMitgliederverwaltung: istVerwaltungRef } = useSession()
const verwaltungsRechte = computed(() => ({
  istAdmin: istAdminRef.value === true,
  istMitgliederverwaltung: istVerwaltungRef.value === true,
}))

const sichtbareAbschnitte = computed(() =>
  abschnitte.filter(a => (!a.nurDevmodus || devmodeAn.value)
    && (!a.nurSystemManager || istSystemManager.value)
    && (!a.nurChatPruefer || window.__DIakonosBOOT?.chat_moderieren === true)
    && (!a.verwaltung || verwaltungZutreffend(a.verwaltung, verwaltungsRechte.value))))

// EINST-ORDNUNG: Abschnitte mit eigenem Inhalt (Verweise führen woanders hin).
const eigeneAbschnitte = computed(() => sichtbareAbschnitte.value.filter(a => !a.verweis))

// EINST-ORDNUNG — Handy: zwei Ebenen. `#/einstellungen` ist die Übersicht
// (nur die Liste), jede Bereichsadresse zeigt nur den Bereich mit Rückweg.
// Am Desktop stehen Liste und Inhalt nebeneinander wie bisher.
const { istHandyLage } = useHandyLage()
const istUebersichtsAdresse = computed(() => currentPageName.value === 'Einstellungen'
  && !getRouteParam('bereich', 'Einstellungen'))
const handyUebersicht = computed(() => istHandyLage.value && istUebersichtsAdresse.value)
const handyBereich = computed(() => istHandyLage.value && !istUebersichtsAdresse.value)

// ── Suche ────────────────────────────────────────────────────────────────
/**
 * Der Suchbegriff. Er liegt ZUSÄTZLICH in `sessionStorage`: App.vue zeichnet
 * die Seite bei jedem Adresswechsel neu (`:key="currentHash"`), und genau das
 * passiert beim Klick auf einen Treffer. Ein Begriff nur im `ref` wäre danach
 * weg — und mit ihm die Trefferliste, aus der man gerade gekommen ist
 * (Zurück-Navigation landete in der vollen Liste). gelesen wird beim Aufbau,
 * geschrieben bei jeder Änderung; `sessionStorage` kann fehlen (Privatmodus,
 * jsdom) → try/catch, dann gilt nur der Speicher dieser Seite.
 *
 * Kein Tastenkürzel: Strg+K gehört der Befehlspalette (Karte UX3f). Escape im
 * Feld leert die Suche — das erledigt das Feld selbst.
 */
const BEGRIFF_SCHLUESSEL = 'dk-einstellungen-suche'

function gespeicherterBegriff() {
  try {
    return window.sessionStorage?.getItem(BEGRIFF_SCHLUESSEL) || ''
  } catch {
    return ''
  }
}

const begriff = ref(gespeicherterBegriff())

watch(begriff, (wert) => {
  try {
    if (wert) window.sessionStorage?.setItem(BEGRIFF_SCHLUESSEL, wert)
    else window.sessionStorage?.removeItem(BEGRIFF_SCHLUESSEL)
  } catch {
    // Kein Speicher (Privatmodus/jsdom): der Begriff gilt nur auf dieser Seite.
  }
})

/** Zuletzt angesprungener Bereich — bleibt markiert, bis die Suche endet. */
// Wie der Begriff in sessionStorage: die Seite wird je Klick neu aufgebaut.
const TREFFER_SCHLUESSEL = BEGRIFF_SCHLUESSEL + ':treffer'
const gemerkterTreffer = ref((() => {
  try { return begriff.value ? (window.sessionStorage?.getItem(TREFFER_SCHLUESSEL) || '') : '' } catch { return '' }
})())
watch(gemerkterTreffer, (wert) => {
  try {
    if (wert) window.sessionStorage?.setItem(TREFFER_SCHLUESSEL, wert)
    else window.sessionStorage?.removeItem(TREFFER_SCHLUESSEL)
  } catch {
    // Kein Speicher: die Markierung gilt nur auf dieser Seite.
  }
})

function sucheLeeren() {
  begriff.value = ''
  gemerkterTreffer.value = ''
}

const treffer = computed(() => trefferBereiche(sichtbareAbschnitte.value, begriff.value))
const anzahlTreffer = computed(() => treffer.value.size)

function feldTreffer(id) {
  return begriff.value ? (treffer.value.get(id)?.felder || []) : []
}

/**
 * Ziel eines Feldtreffers: der Bereich MIT Sprungmarke. Der Abschnitt setzt
 * die Kennung selbst an sein Feld (`dk-sprung-<id>`); der Sprung wird nach dem
 * Wechsel nachgeholt (`sprungNachholen`) — ein reiner Fragment-Link würde im
 * Hash-Router die Adresse verfälschen.
 */
function feldZiel(a, f) {
  return sprungZiel(a.href, f.id)
}

/**
 * Aktiver Bereich. Drei Wege führen hierher, in dieser Reihenfolge:
 *   1. eine gemerkte Auswahl in der Suche (`gemerkterTreffer`) — sie gewinnt,
 *      solange die Suche läuft, auch wenn schon ein FELD angesprungen ist;
 *   2. die Bereichsadresse (`#/einstellungen/gemeinde`) → Seite = Bereich,
 *   3. ein Feldtreffer (`#/einstellungen/<bereich>/<feld>`) → Router nennt die
 *      Seite „Einstellungen“ und reicht den Bereich als `bereich` mit (UX3h).
 *      Ohne diesen dritten Weg blieb bei einem Feldtreffer der ERSTE Bereich
 *      stehen — der Sprung ins Feld lief dann ins Leere (im Stack gemessen).
 * Geprüft wird gegen `sichtbareAbschnitte`: ein Bereich, den diese Sitzung
 * nicht sehen darf (Entwicklermodus aus, kein System Manager), wird nicht
 * aktiv — sonst stünde ein unsichtbarer Eintrag als „aktiv“ in der Liste.
 */
const aktiverAbschnitt = computed(() => {
  if (gemerkterTreffer.value
    && sichtbareAbschnitte.value.some(a => a.id === gemerkterTreffer.value)) {
    return gemerkterTreffer.value
  }
  const trefferAbschnitt = abschnitte.find(a => a.seite === currentPageName.value)
  // R10-Review (Punkt 1, LIVE-Befund): nur ein SICHTBARER Abschnitt darf aktiv
  // werden. Vorher gewann die Adresse: die Mitgliederverwaltung rief
  // `#/einstellungen/registrierung` auf — der Rahmen markierte nichts, lud
  // aber `Registrierung.vue` und bekam 403 von `gemeinde_get_einstellungen`.
  // Der Router fängt den Direktaufruf jetzt vorher ab; diese Prüfung ist der
  // zweite Boden (Wechsel INNERHALB der Seite, alte Links, Suchtreffer).
  if (trefferAbschnitt && sichtbareAbschnitte.value.some(a => a.id === trefferAbschnitt.id)) {
    return trefferAbschnitt.id
  }
  const ausAdresse = getRouteParam('bereich', 'Einstellungen')
  if (ausAdresse && sichtbareAbschnitte.value.some(a => a.id === ausAdresse)) return ausAdresse
  // UI-R10b: sieht diese Sitzung KEINEN Abschnitt, ist hier auch keiner aktiv.
  // Vorher fiel der Rahmen auf `abschnitte[0]` (= „Gemeinde“) zurück und lud
  // damit einen Abschnitt, den die Sitzung gar nicht sehen darf.
  if (!eigeneAbschnitte.value.length) return null
  return eigeneAbschnitte.value[0].id
})

/** In der Handy-Übersicht ist kein Bereich offen — also auch keiner markiert. */
const markierterAbschnitt = computed(() => (handyUebersicht.value ? null : aktiverAbschnitt.value))

/** Gruppentitel des offenen Bereichs — steht klein über dem Inhalt. */
const aktiveGruppe = computed(() => {
  const a = abschnitte.find(x => x.id === aktiverAbschnitt.value)
  return a ? titelDerGruppe(a.gruppe) : ''
})

/** UI-R10b: kein sichtbarer Abschnitt → Leerzustand statt fremdem Inhalt. */
const keineAbschnitte = computed(() => eigeneAbschnitte.value.length === 0)

/**
 * Gruppen der Liste. Ohne Suchbegriff: alle Gruppen in der Reihenfolge des
 * Entwurfs. MIT Suchbegriff: nur Gruppen mit Treffern — die Gruppe fällt weg,
 * wenn sie nichts trifft (kein leerer Gruppenkopf).
 */
const sichtbareGruppen = computed(() => {
  const quelle = begriff.value
    ? sichtbareAbschnitte.value.filter(a => treffer.value.has(a.id))
    : sichtbareAbschnitte.value
  return gruppiere(quelle)
})

function titelDerGruppe(id) {
  return (GRUPPEN.find(g => g.id === id) || { titel: id }).titel
}

// Stichworte sind die Grundlage der Suche — hier nur, damit ein Tippfehler in
// der Zuordnung sofort auffällt (jeder sichtbare Bereich hat welche).
const ohneStichworte = computed(() => eigeneAbschnitte.value.filter(a => !STICHWORTE[a.id]))
if (import.meta.env?.DEV && ohneStichworte.value.length) {
  console.warn('Einstellungen: Bereich ohne Stichworte:', ohneStichworte.value.map(a => a.id))
}

// Nach einem Feldtreffer: der Inhalt ist asynchron geladen — die Sprungmarke
// gibt es erst danach. Deshalb einmal nach dem Wechsel danach suchen. Auch
// beim ERSTEN Anzeigen (Lesezeichen auf ein Feld), nicht nur beim Wechsel.
async function sprungPruefen() {
  const feld = feldAusAdresse(window.location.hash)
  if (!feld) return
  await nextTick()
  // Kurz warten: der Bereich selbst lädt seine Daten erst (Skelett → Formular).
  setTimeout(() => springeZu(feld), SPRUNG_WARTE_MS)
}
watch(() => currentPageName.value, sprungPruefen)
onMounted(sprungPruefen)

function trefferMerken(id) {
  gemerkterTreffer.value = id
}

const inhalt = computed(() => {
  // UI-R10b: ohne sichtbaren Abschnitt gibt es KEINEN Inhalt. `abschnitte[0]`
  // zeigte sonst „Gemeinde“ — einen Abschnitt, den diese Sitzung nicht sehen
  // darf (`keineAbschnitte` rendert stattdessen den Leerzustand).
  if (keineAbschnitte.value) return null
  return (abschnitte.find(a => a.id === aktiverAbschnitt.value) || abschnitte[0]).inhalt
})
</script>

<style scoped>
.ei-bereich {
  display: grid;
  /* 248 px nach Entwurf A6 (der Entwurf setzt das Suchfeld 248 px breit an).
     240 px reichten für „Einstellungen durchsuchen“ in 12 px NICHT: der
     Platzhalter wurde abgeschnitten (Review 06.11., Punkt 5). Die Spalte
     wächst, nicht der Text — A6 schreibt den Wortlaut vor. */
  grid-template-columns: 248px minmax(0, 1fr);
  gap: var(--gap);
  align-items: start;
}

/* Die Navigation (Suchfeld + Liste) ist KEINE Karte in einer Karte
   (Prinzip Ä2): getönte Fläche, sanfter Schatten, kein Rahmen. */
.ei-navi {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
  min-width: 0;
  padding: var(--pad);
  background: var(--surface-2);
  border-radius: var(--radius-lg);
  box-shadow: var(--schatten-karte);
}

/* ── Suchfeld ────────────────────────────────────────────────────────── */
/* A6/UX1d: Fläche + sanfter Schatten statt Rahmen (Ä2). Der Rahmen bleibt
   als durchsichtige Linie erhalten, damit der Fokus-Wechsel die Höhe nicht
   verschiebt; sichtbar wird er erst beim Fokus. */
.ei-suche-feld {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  height: var(--control-h-lg);
  padding: 0 var(--sp-3);
  background: var(--surface);
  border: var(--rahmen-breite) solid transparent;
  border-radius: var(--radius);
  box-shadow: var(--schatten-eingabe);
  transition: border-color var(--fast) var(--ease), box-shadow var(--fast) var(--ease);
}
.ei-suche-feld:focus-within {
  border-color: var(--focus-ring);
  box-shadow: 0 0 0 var(--ring-breite) var(--focus-ring);
}
/* Symbol mittig zur Textzeile (Auflage Manuel 2026-11-04): feste Größe je
   Schriftstufe, `align-items:center` der Zeile, keine Grundlinien-Tricks. */
.ei-suche-symbol {
  width: var(--icon-md);
  height: var(--icon-md);
  flex: 0 0 auto;
  color: var(--muted);
}
.ei-suche-eingabe {
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  border: 0;
  background: transparent;
  color: var(--text);
  font-family: inherit;
  /* 12 px wie im Entwurf A6: der Platzhalter „Einstellungen durchsuchen“
     (25 Zeichen) braucht damit ~151 px statt ~176 px. Die Eingabe selbst
     bleibt eine Ebene unter den Einträgen (14 px) — das Suchfeld ist Werkzeug,
     nicht Inhalt. */
  font-size: var(--fs-xs);
}
.ei-suche-eingabe::placeholder { color: var(--subtle); }
.ei-suche-eingabe:focus { outline: none; }
.ei-suche-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.ei-suche-loeschen {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--icon-lg);
  height: var(--icon-lg);
  padding: 0;
  border: 0;
  border-radius: var(--badge-r);
  background: transparent;
  color: var(--muted);
  font-size: var(--fs-md);
  line-height: 1;
  cursor: pointer;
}
.ei-suche-loeschen:hover { background: var(--surface-hover); color: var(--text); }

/* ── Liste ───────────────────────────────────────────────────────────── */
.ei-liste {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
  min-width: 0;
}
.ei-gruppe { display: flex; flex-direction: column; gap: var(--sp-1); }
/* EINST-ORDNUNG: Zwischen den Gruppen steht eine Linie; der Titel ist eine
   echte Überschrift (Symbol + fett in Textfarbe), nicht leiser als die
   Einträge darunter. */
.ei-gruppe + .ei-gruppe {
  padding-top: var(--sp-4);
  border-top: var(--rahmen-breite) solid var(--line);
}
.ei-gruppe-titel {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  margin: 0;
  padding: 0 var(--sp-2);
  color: var(--text);
  font-size: var(--fs);
  font-weight: var(--fw-fett);
}
.ei-gruppe-symbol { flex: 0 0 auto; color: var(--accent); }
.ei-gruppe-eintraege { display: flex; flex-direction: column; gap: var(--sp-1); }
.ei-eintrag-block { display: flex; flex-direction: column; gap: var(--sp-1); }
.ei-eintrag,
.ei-feld {
  display: flex;
  align-items: center;
  min-height: var(--control-h-lg);
  /* Eingerückt unter den Titeltext (Abstand + Symbol 16 + Abstand = --sp-6). */
  padding: 0 var(--sp-2) 0 var(--sp-6);
  border-radius: var(--radius-sm);
  color: var(--muted);
  text-decoration: none;
  font-weight: var(--fw-mittel);
  font-size: var(--fs);
}
.ei-eintrag:hover,
.ei-feld:hover { color: var(--text); background: var(--surface-hover); }
/* A6 (Review 06.11.): Der aktive Eintrag ist NICHT die volle Primärfläche —
   sonst konkurriert er mit dem einen Primärknopf der Ansicht (Prinzip K1).
   Stattdessen: Primärfarbe als Text, leise getönte Fläche, ein schmaler
   Primärbalken links (Box-shadow, damit er keinen Platz verschiebt) und
   fette Schrift. Der Balken trägt die Markierung auch ohne Farbwahrnehmung
   (Prinzip Ä4) und die Fläche ist kein Knopf-Look. */
.ei-eintrag.is-active {
  color: var(--primary);
  background: var(--accent-soft);
  box-shadow: inset var(--ring-breite) 0 0 var(--primary);
  font-weight: var(--fw-fett);
}
.ei-eintrag:focus-visible,
.ei-feld:focus-visible,
.ei-suche-alle:focus-visible {
  outline: var(--rahmen-breite) solid var(--focus-ring);
  outline-offset: var(--ring-breite);
}

/* Feldtreffer: eine Ebene tiefer, kleiner, mit Einzug (Prinzip S3: Nähe). */
.ei-felder {
  list-style: none;
  margin: 0;
  padding: 0 0 0 var(--sp-3);
  display: flex;
  flex-direction: column;
}
.ei-feld {
  min-height: var(--control-h-lg);
  font-size: var(--fs-sm);
  font-weight: var(--fw-normal);
  color: var(--subtle);
}

.ei-suche-stand {
  margin: 0;
  padding: 0 var(--sp-2);
  color: var(--muted);
  font-size: var(--fs-sm);
}
.ei-suche-leer {
  margin: 0;
  padding: var(--sp-2);
  color: var(--muted);
  font-size: var(--fs-sm);
  line-height: 1.5;
}
.ei-suche-alle {
  display: inline-flex;
  align-items: center;
  min-height: var(--control-h-lg);
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--link);
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}
.ei-suche-alle:hover { color: var(--link-hover); }

.ei-eintrag-text { flex: 1 1 auto; min-width: 0; }
.ei-eintrag-weiter { display: none; flex: 0 0 auto; color: var(--subtle); }

/* Gruppe des offenen Bereichs, klein über dem Inhalt. */
.ei-ort {
  margin: 0 0 var(--sp-1);
  color: var(--accent);
  font-size: var(--fs-xs);
  font-weight: var(--fw-fett);
}

@media (max-width: 720px) {
  .ei-bereich { grid-template-columns: 1fr; }
  .ei-eintrag,
  .ei-feld,
  .ei-suche-alle { min-height: var(--control-h); }
}

/* ── Handy: zwei Ebenen (Übersicht → Bereich) ─────────────────────────── */
.ei-zurueck {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-2);
  min-height: var(--control-h);
  margin-bottom: var(--sp-2);
  color: var(--muted);
  font-size: var(--fs-md);
  text-decoration: none;
}
.ei-zurueck:focus-visible {
  outline: var(--rahmen-breite) solid var(--focus-ring);
  outline-offset: var(--ring-breite);
}
.ei-bereich--handy { grid-template-columns: 1fr; }
/* Die Übersicht ist die Seite selbst — keine Karte um die Liste, dafür je
   Gruppe EIN Block mit Zeilen (kein Karte-in-Karte, Prinzip Ä2). */
.ei-bereich--handy .ei-navi {
  padding: 0;
  background: transparent;
  box-shadow: none;
}
.ei-bereich--handy .ei-liste { gap: var(--sp-5); }
.ei-bereich--handy .ei-gruppe { gap: var(--sp-2); }
.ei-bereich--handy .ei-gruppe + .ei-gruppe { padding-top: 0; border-top: 0; }
.ei-bereich--handy .ei-gruppe-titel { padding: 0; font-size: var(--fs-md); }
.ei-bereich--handy .ei-gruppe-eintraege {
  gap: 0;
  background: var(--surface);
  border: var(--rahmen-breite) solid var(--line);
  border-radius: var(--radius-lg);
  overflow: hidden;
}
.ei-bereich--handy .ei-eintrag-block + .ei-eintrag-block {
  border-top: var(--rahmen-breite) solid var(--divider);
}
.ei-bereich--handy .ei-eintrag {
  min-height: var(--control-h-lg);
  padding: 0 var(--sp-3) 0 var(--sp-4);
  border-radius: 0;
  color: var(--text);
  font-size: var(--fs-md);
  font-weight: var(--fw-normal, 400);
}
.ei-bereich--handy .ei-eintrag-weiter { display: block; }
.ei-bereich--handy .ei-felder { padding-left: var(--sp-4); }
</style>
