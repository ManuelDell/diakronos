<template>
  <div class="pr-fb">
    <div v-for="(f, i) in felder" :key="i" class="pr-fb-feld" :class="{ 'pr-fb-feld--tief': tiefe > 0 }">
      <div class="pr-fb-kopf">
        <button
          type="button" class="pr-fb-auf" :aria-expanded="auf === i ? 'true' : 'false'"
          :aria-label="'Feld ' + (f.id || i + 1) + (auf === i ? ' zuklappen' : ' aufklappen')"
          @click="auf = auf === i ? null : i"
        >{{ auf === i ? '▾' : '▸' }}</button>
        <PrNameKennung
          v-model:name="f.name" v-model:kennung="f.id"
          platzhalter="Name des Feldes" name-label="Name des Feldes" kennung-label="Feld-Kennung"
        />
        <select v-model="f.art" class="dk-form-select pr-fb-art" aria-label="Feldart" @change="artGewechselt(f)">
          <option v-for="a in FELD_ARTEN" :key="a.wert" :value="a.wert">{{ a.name }}</option>
        </select>
        <span v-if="stufenFuer(i)" class="dk-badge" :class="stufenFuer(i) === 'fehler' ? 'dk-badge-danger' : stufenFuer(i) === 'warnung' ? 'dk-badge-warning' : 'dk-badge'">
          {{ stufenFuer(i) === 'fehler' ? 'Fehler' : stufenFuer(i) === 'warnung' ? 'Warnung' : 'Hinweis' }}
        </span>
        <span class="pr-fb-aktionen">
          <DkButton
            variant="ghost"
            size="md"
            aria-label="Nach oben" :disabled="i === 0" @click="verschieben(i, -1)"
          >↑</DkButton>
          <DkButton
            variant="ghost"
            size="md"
            aria-label="Nach unten" :disabled="i === felder.length - 1" @click="verschieben(i, 1)"
          >↓</DkButton>
          <DkButton
            v-if="i > 0 && ['gruppe', 'eintrag'].includes(felder[i - 1]?.art)"
            variant="ghost"
            size="md"
            title="In das vorherige Feld einrücken"
            @click="einruecken(i)"
          >→ einrücken</DkButton>
          <DkButton
            variant="ghost"
            size="md"
            v-if="gruppenModus" title="Eine Ebene heraus"
            @click="$emit('ausruecken', { index: i, feld: f })"
          >← ausrücken</DkButton>
          <DkButton
            variant="ghost"
            size="md"
            aria-label="Feld entfernen" @click="felder.splice(i, 1)"
          >✕</DkButton>
        </span>
      </div>
      <!-- VORL-UX2: zugeklappt sagt EIN Satz, was das Feld tut. -->
      <p v-if="auf !== i" class="pr-fb-klartext" data-feld-klartext>
        {{ feldKlartext(f, kontext) }}
        <!-- VORL-S4: woher die Personen kommen — ein Klick führt zu „Wer?“. -->
        <DkButton v-if="schrittZeigen && (f.art === 'person' || f.art === 'personen')" variant="ghost" size="sm" class="pr-fb-herkunft" data-herkunft="wer" @click="schrittZeigen('wer')">Personen ansehen</DkButton>
      </p>
      <!-- VORL-S4: ein zugeklappter Block zeigt, was in ihm geplant wird —
           sonst bliebe verborgen, woher z. B. das Thema kommt. -->
      <ul v-if="auf !== i && f.art === 'gruppe' && (f.inhalt || []).length" class="pr-fb-unterzeilen" data-unterzeilen>
        <li v-for="(u, ui) in f.inhalt" :key="ui" class="pr-fb-unterzeile">
          <span><strong class="pr-fb-untername">{{ u.name || lesbarerName(u.id) }}:</strong> {{ feldKlartext(u, kontext) }}
            <DkButton v-if="schrittZeigen && (u.art === 'person' || u.art === 'personen')" variant="ghost" size="sm" class="pr-fb-herkunft" data-herkunft="wer" @click="schrittZeigen('wer')">Personen ansehen</DkButton>
          </span>
          <PrListenPflege v-if="eigeneListe(u)" :sammlung="u.sammlung" :name="listenName(u.sammlung)" />
        </li>
      </ul>
      <!-- VORL-S3c: woher der Eintrag kommt — die Liste direkt hier pflegen. -->
      <PrListenPflege v-if="eigeneListe(f)" :sammlung="f.sammlung" :name="listenName(f.sammlung)" />
      <PrMeldungen :meldungen="meldungenFuer(i)" kompakt />

      <div v-if="auf === i" class="pr-fb-koerper">
        <div class="pr-fb-zeile">
          <label class="pr-fb-label">Anzahl je Termin
            <span class="pr-fb-hilfe">feste Zahl oder Bereich</span>
            <span class="pr-fb-anzahl">
              <input type="number" min="0" class="dk-form-input pr-fb-zahl" :value="anzahlVon(i)" aria-label="Mindestanzahl" @change="anzahlSetzen(f, { min: $event.target.value }, 'min')" />
              <span class="pr-fb-bis">bis</span>
              <input type="number" min="0" class="dk-form-input pr-fb-zahl" :value="anzahlBis(i)" :disabled="anzahlOffen(i)" aria-label="Höchstanzahl" @change="anzahlSetzen(f, { max: $event.target.value }, 'max')" />
              <label class="pr-fb-schalter"><input type="checkbox" :checked="anzahlOffen(i)" @change="anzahlSetzen(f, { offen: $event.target.checked }, 'offen')" /> offen</label>
            </span>
          </label>
          <label class="pr-fb-schalter pr-fb-schalter--gross"><input v-model="f.pflicht" type="checkbox" /> Pflichtfeld</label>
          <label class="pr-fb-label">Zeitfenster
            <input v-model="f.zeit" type="text" class="dk-form-input pr-fb-zeit" placeholder="10:30-12:00" aria-label="Zeitfenster" />
          </label>
        </div>

        <!-- VORL-S5: woher kommt der Inhalt? Liste (der Reihe nach), Fortsetzung
             (ein Thema am Stück) oder frei. Die Wahl stellt Feldart und
             Angaben passend ein. -->
        <div v-if="f.art === 'eintrag' || f.art === 'text'" class="pr-fb-zeile" data-herkunft-wahl>
          <label class="pr-fb-label">Woher kommt der Inhalt?
            <select class="dk-form-select" :value="herkunftVon(f)" aria-label="Woher kommt der Inhalt?" @change="herkunftSetzen(f, $event.target.value)">
              <option value="liste">Aus einer Liste — der Reihe nach oder nach Regeln</option>
              <option value="fortsetzung">Fortsetzung — ein Buch oder Thema am Stück</option>
              <option value="frei">Frei — jeder trägt es selbst ein</option>
            </select>
          </label>
          <label v-if="herkunftVon(f) === 'fortsetzung'" class="pr-fb-label">Woran wird fortgesetzt?
            <input v-model="f.fortsetzung" type="text" class="dk-form-input" placeholder="Markus-Evangelium" />
            <span class="pr-fb-hilfe">Nach jedem Termin wird eingetragen, bis wohin man kam. Der nächste Termin zeigt „weiter ab …“.</span>
          </label>
        </div>

        <!-- Art-spezifisch -->
        <div v-if="f.art === 'person' || f.art === 'personen'" class="pr-fb-zeile">
          <label class="pr-fb-label"><span class="pr-fb-label-zeile">Wer kommt in Frage?<PrHilfe id="kriterien" /></span>
            <select :value="rollenModus(i)" class="dk-form-select" @change="rollenModusSetzen(f, $event.target.value)">
              <option value="inline">Eigener Filter</option>
              <option v-for="r in kontext.rollen || []" :key="r.id" :value="'@' + r.id">Benannte Rolle: {{ r.name || r.id }}</option>
            </select>
          </label>
        </div>
        <template v-if="(f.art === 'person' || f.art === 'personen') && rollenModus(i) === 'inline'">
          <PrKnotenEditor v-if="istKnoten(f.rolle)" :knoten="f.rolle" modus="rolle" :kontext="kontext" />
          <div v-else class="pr-fb-zeile">
            <DkButton
              variant="ghost"
              size="md"
              @click="f.rolle = { merkmal: '' }"
            >+ Personenauswahl einschränken (Rollenfilter)</DkButton>
          </div>
        </template>

        <div v-if="f.art === 'eintrag'" class="pr-fb-zeile">
          <label class="pr-fb-label">Liste, aus der gewählt wird
            <!-- UX-C3b: Listennamen sind Kennungen — Auswahl statt Freitext.
                 „{parameter.x}“ bleibt als Altwert sichtbar (Sonderform). -->
            <PrAuswahl
              :model-value="f.sammlung" :optionen="sammlungAuswahl"
              platzhalter="— Liste wählen —" aria-label="Liste" info="sammlung"
              :unbekannt-name="'keine bekannte Liste'" anderer-wert
              @update:model-value="f.sammlung = $event || undefined"
            />
            <span class="pr-fb-hilfe">Eingebaute Liste „lieder“, eine eigene Sammlung oder {'{parameter.x}'}</span>
          </label>
        </div>

        <div v-if="f.art === 'auswahl'" class="pr-fb-zeile">
          <label class="pr-fb-label">Werte (mit Komma getrennt)
            <input type="text" class="dk-form-input" :value="(f.werte || []).join(', ')" placeholder="Chor, Solo" @change="listeSetzen(f, 'werte', $event.target.value)" />
          </label>
          <label class="pr-fb-schalter pr-fb-schalter--gross"><input v-model="f.mehrfach" type="checkbox" /> mehrere Werte gleichzeitig</label>
        </div>

        <div v-if="f.art === 'team'" class="pr-fb-zeile">
          <label class="pr-fb-label">Welche Teams?
            <select :value="teamsModus(i)" class="dk-form-select" @change="teamsModusSetzen(f, $event.target.value)">
              <option value="gruppe_unter">Alle Gruppen unter einer Obergruppe</option>
              <option value="liste">Bestimmte Teams auflisten</option>
            </select>
          </label>
        <label v-if="f.art === 'team' && teamsModus(i) === 'gruppe_unter'" class="pr-fb-label">Obergruppe
            <!-- UX-C3b: Gruppenkennung — Auswahl aus den Gruppen der Gemeinde. -->
            <PrAuswahl
              :model-value="f.teams?.gruppe_unter || ''" :optionen="gruppenAuswahl"
              platzhalter="— Gruppe wählen —" aria-label="Obergruppe"
              :unbekannt-name="'keine bekannte Gruppe'" anderer-wert
              @update:model-value="teamsSetzen(f, { gruppe_unter: $event })"
            />
          </label>
          <label v-if="f.art === 'team' && teamsModus(i) === 'liste'" class="pr-fb-label">Teams (mit Komma getrennt)
            <input type="text" class="dk-form-input" :value="Array.isArray(f.teams) ? f.teams.join(', ') : ''" @change="listeSetzen(f, 'teams', $event.target.value)" />
          </label>
        </div>
        <template v-if="f.art === 'team'">
          <p class="pr-fb-hilfe">Optional: nur eine Teilmenge der Teammitglieder auswählen — z. B. nur die Sänger.</p>
          <PrKnotenEditor v-if="istKnoten(f.mitglieder)" :knoten="f.mitglieder" modus="rolle" :kontext="kontext" />
          <div class="pr-fb-zeile">
            <DkButton
              variant="ghost"
              size="md"
              v-if="!istKnoten(f.mitglieder)" @click="f.mitglieder = { merkmal: '' }"
            >+ Nur bestimmte Mitglieder auswählen</DkButton>
            <DkButton
              variant="ghost"
              size="md"
              v-else @click="delete f.mitglieder"
            >Alle Teammitglieder (Filter entfernen)</DkButton>
          </div>
        </template>

        <!-- Füllstrategie -->
        <div class="pr-fb-zeile">
          <label class="pr-fb-label"><span class="pr-fb-label-zeile">Wie wird das Feld gefüllt?<PrHilfe id="fuellen" /></span>
            <!-- BEF-1207a: „Automatisch“ heißt: KEINE Angabe. Ein leerer Wert
                 in der Vorlage ist für die Prüfung ein unbekannter Wert. -->
            <select class="dk-form-select" :value="f.fuellen || ''"
                    @change="fuellenSetzen(f, $event.target.value)">
              <option v-for="s in FUELLSTRATEGIEN" :key="s.wert" :value="s.wert">{{ s.name }}</option>
            </select>
          </label>
          <label v-if="f.fuellen === 'vorbelegen'" class="pr-fb-label">Wert kommt aus
            <!-- UX-C3b: Bezugsfeld ist ein Feldpfad — Auswahl statt Freitext.
                 „eintrag.x“ / „bezug.team“ bleiben als Altwert wählbar. -->
            <PrAuswahl
              :model-value="f.aus" :optionen="bezugAuswahl"
              platzhalter="— Feld wählen —" aria-label="Bezugsfeld" info="bezugsfeld"
              :unbekannt-name="'unbekannter Feldpfad'"
              :warnung="ausWarnung(f)" anderer-wert
              @update:model-value="f.aus = $event || undefined"
            />
            <span class="pr-fb-hilfe">Eigenschaft des Listeneintrags (eintrag.x), Feldpfad oder bezug.team</span>
          </label>
        </div>

        <!-- Bedingung: nur vorhandene Knoten rendern, Anlegen/Löschen per Knopf -->
        <PrKnotenEditor v-if="istKnoten(f.bedingung)" :knoten="f.bedingung" modus="bedingung" :kontext="kontext" />
        <div class="pr-fb-zeile">
          <DkButton
            variant="ghost"
            size="md"
            v-if="!istKnoten(f.bedingung)" @click="f.bedingung = { anlass: '' }"
          >+ Nur unter Bedingung erscheinen</DkButton>
          <DkButton
            variant="ghost"
            size="md"
            v-else @click="delete f.bedingung"
          >Bedingung entfernen (immer erscheinen)</DkButton>
        </div>

        <!-- Unterfelder: Gruppe und Eintrag -->
        <div v-if="f.art === 'gruppe' || f.art === 'eintrag'" class="pr-fb-unter">
          <h5 class="pr-fb-unter-titel">Unterfelder</h5>
          <PrFelderEditor
            v-if="Array.isArray(f.inhalt)"
            :felder="f.inhalt" :kontext="kontext" :tiefe="tiefe + 1" :gruppen-modus="true"
            :meldungen="meldungen" :basis-pfad="feldPfad(i) + '/inhalt'"
            @ausruecken="ausrueckenAus(f, $event)"
          />
          <div class="pr-fb-zeile">
            <DkButton
              variant="ghost"
              size="md"
              v-if="!Array.isArray(f.inhalt)" @click="f.inhalt = []"
            >+ Unterfelder hinzufügen</DkButton>
            <DkButton
              variant="ghost"
              size="md"
              v-else @click="delete f.inhalt"
            >Unterfelder entfernen</DkButton>
          </div>
        </div>

        <!-- Varianten und Teile: nur Gruppe -->
        <div v-if="f.art === 'gruppe'" class="pr-fb-unter">
          <h5 class="pr-fb-unter-titel">Varianten — es gilt je Termin EINE</h5>
          <div v-for="(v, vi) in (f.varianten || [])" :key="'v' + vi" class="pr-fb-zweig">
            <div class="pr-fb-zeile">
              <PrNameKennung
                v-model:name="v.name" v-model:kennung="v.id"
                platzhalter="Name" name-label="Variante: Name" kennung-label="Variante: Kennung"
              />
              <label class="pr-fb-schalter"><input type="checkbox" :checked="Array.isArray(v.inhalt)" @change="zweigInhaltToggle(v, $event.target.checked)" /> eigene Felder</label>
              <DkButton
                variant="ghost"
                size="md"
                aria-label="Variante entfernen" @click="f.varianten.splice(vi, 1)"
              >✕</DkButton>
            </div>
            <PrKnotenEditor v-if="istKnoten(v.bedingung)" :knoten="v.bedingung" modus="bedingung" :kontext="kontext" />
            <div class="pr-fb-zeile">
              <DkButton
                variant="ghost"
                size="md"
                v-if="!istKnoten(v.bedingung)" @click="v.bedingung = { anlass: '' }"
              >+ Bedingung</DkButton>
              <DkButton
                variant="ghost"
                size="md"
                v-else @click="delete v.bedingung"
              >Bedingung entfernen</DkButton>
            </div>
            <PrFelderEditor
              v-if="Array.isArray(v.inhalt)"
              :felder="v.inhalt" :kontext="kontext" :tiefe="tiefe + 1" :gruppen-modus="true"
              :meldungen="meldungen" :basis-pfad="feldPfad(i) + '/varianten/' + vi + '/inhalt'"
              @ausruecken="zweigAusruecken(v, $event)"
            />
          </div>
          <DkButton
            variant="ghost"
            size="md"
            v-if="!Array.isArray(f.varianten)" @click="f.varianten = []"
          >+ Varianten hinzufügen (z. B. Sonne/Regen)</DkButton>
          <DkButton
            variant="ghost"
            size="md"
            v-else @click="f.varianten.push({ id: '' })"
          >+ Variante hinzufügen</DkButton>

          <h5 class="pr-fb-unter-titel">Teile — laufen nacheinander ab</h5>
          <div v-for="(t, ti) in (f.teile || [])" :key="'t' + ti" class="pr-fb-zweig">
            <div class="pr-fb-zeile">
              <PrNameKennung
                v-model:name="t.name" v-model:kennung="t.id"
                platzhalter="Name" name-label="Teil: Name" kennung-label="Teil: Kennung"
              />
              <label class="pr-fb-schalter"><input type="checkbox" :checked="Array.isArray(t.inhalt)" @change="zweigInhaltToggle(t, $event.target.checked)" /> eigene Felder</label>
              <DkButton
                variant="ghost"
                size="md"
                aria-label="Teil entfernen" @click="f.teile.splice(ti, 1)"
              >✕</DkButton>
            </div>
            <PrFelderEditor
              v-if="Array.isArray(t.inhalt)"
              :felder="t.inhalt" :kontext="kontext" :tiefe="tiefe + 1" :gruppen-modus="true"
              :meldungen="meldungen" :basis-pfad="feldPfad(i) + '/teile/' + ti + '/inhalt'"
              @ausruecken="zweigAusruecken(t, $event)"
            />
          </div>
          <DkButton
            variant="ghost"
            size="md"
            v-if="!Array.isArray(f.teile)" @click="f.teile = []"
          >+ Teile hinzufügen (nacheinander)</DkButton>
          <DkButton
            variant="ghost"
            size="md"
            v-else @click="f.teile.push({ id: '' })"
          >+ Teil hinzufügen</DkButton>
        </div>

        <!-- Elementtypen: nur Ablauf -->
        <div v-if="f.art === 'ablauf'" class="pr-fb-unter">
          <h5 class="pr-fb-unter-titel">Arten der Ablauf-Einträge (in Reihenfolge)</h5>
          <div v-for="(e, ei) in (f.elemente || [])" :key="'e' + ei" class="pr-fb-zweig">
            <div class="pr-fb-zeile">
              <PrNameKennung
                v-model:name="e.name" v-model:kennung="e.typ"
                platzhalter="Lied" kennung-platzhalter="lied" name-label="Art des Eintrags: Name" kennung-label="Art des Eintrags: Kennung"
              />
              <label class="pr-fb-schalter"><input v-model="e.nummeriert" type="checkbox" /> laufende Nummer</label>
              <DkButton
                variant="ghost"
                size="md"
                aria-label="Elementtyp entfernen" @click="f.elemente.splice(ei, 1)"
              >✕</DkButton>
            </div>
            <PrFelderEditor
              v-if="Array.isArray(e.inhalt)"
              :felder="e.inhalt" :kontext="kontext" :tiefe="tiefe + 1" :gruppen-modus="true"
              :meldungen="meldungen" :basis-pfad="feldPfad(i) + '/elemente/' + ei + '/inhalt'"
              @ausruecken="zweigAusruecken(e, $event)"
            />
            <div class="pr-fb-zeile">
              <DkButton
                variant="ghost"
                size="md"
                v-if="!Array.isArray(e.inhalt)" @click="e.inhalt = []"
              >+ Felder des Eintrags anlegen</DkButton>
              <DkButton
                variant="ghost"
                size="md"
                v-else @click="delete e.inhalt"
              >Felder entfernen</DkButton>
            </div>
          </div>
          <DkButton
            variant="ghost"
            size="md"
            @click="f.elemente.push({ typ: '', inhalt: [] })"
          >+ Art des Eintrags anlegen</DkButton>
        </div>
      </div>
    </div>

    <div class="pr-fb-neu">
      <select v-model="neueArt" class="dk-form-select pr-fb-neu-wahl" aria-label="Art des neuen Felds">
        <option v-for="a in FELD_ARTEN" :key="a.wert" :value="a.wert">{{ a.name }}</option>
      </select>
      <DkButton
        variant="secondary"
        size="md"
        @click="feldHinzufuegen"
      >+ Feld hinzufügen</DkButton>
    </div>
  </div>
</template>

<script setup>
/**
 * Rekursiver Felderbaum des Plantyp-Editor: hinzufügen, sortieren (↑/↓),
 * einrücken/ausrücken, alle Feldarten mit ihren bausteinspezifischen
 * Einstellungen (Rolle, Sammlung, Teams, Füllstrategie, Bedingung,
 * Unterfelder, Varianten, Teile, Elementtypen). Der Baum wird IN PLACE
 * verwaltet — die Referenz zur Definition bleibt erhalten.
 */
import { ref, computed, inject } from 'vue'
import PrKnotenEditor from './PrKnotenEditor.vue'
import PrAuswahl from './PrAuswahl.vue'
import PrMeldungen from './PrMeldungen.vue'
import PrHilfe from './PrHilfe.vue'
import PrNameKennung from './PrNameKennung.vue'
import { feldKlartext } from './feldklartext.mjs'
import PrListenPflege from './PrListenPflege.vue'
import { lesbarerName } from './klartext.mjs'
import { SCHRITT_ZEIGEN } from './abschnitte.mjs'
import { FELD_ARTEN, FUELLSTRATEGIEN, leeresFeld, anzahlLesen, anzahlAus, feldVerschieben, feldEinruecken, feldPruefPfad, meldungenAmFeld } from './editor.mjs'
import {
  bezugOptionen, gruppenOptionen, sammlungOptionen,
} from './auswahl.mjs'
import DkButton from '../../components/ui/DkButton.vue'

const props = defineProps({
  felder: { type: Array, required: true },
  kontext: { type: Object, default: () => ({}) },
  tiefe: { type: Number, default: 0 },
  gruppenModus: { type: Boolean, default: false },
  meldungen: { type: Array, default: () => [] },   // Prüfmeldungen (für Abzeichen)
  basisPfad: { type: String, default: '' },        // JSON-Pointer-Basis für Abzeichen
})
defineEmits(['ausruecken'])

const auf = ref(null)
const neueArt = ref('text')

/**
 * UX-C3b: Wahlwerte der Kennungsfelder. Alles kommt aus der Definition bzw.
 * aus `einrichten_rechte` des Servers — kein Freitext, wo eine Kennung exakt
 * passen muss. Ein gespeicherter Altwert bleibt in `PrAuswahl` sichtbar.
 */
const sammlungAuswahl = computed(() => sammlungOptionen(definitionsQuelle()))
const gruppenAuswahl = computed(() => gruppenOptionen(props.kontext?.gruppen))
/** Bezugsfeld (`aus`): Feldpfade der Definition — dieselbe Quelle wie die Prüfung. */
const bezugAuswahl = computed(() => bezugOptionen(definitionsQuelle()))

/** Die Definition kommt seit UX-C3b über den Kontext (`kontext.definition`). */
function definitionsQuelle() {
  const k = props.kontext || {}
  if (k.definition) return k.definition
  // Rückfall (ältere Aufrufer): Sammlungen direkt am Kontext.
  return { sammlungen: Array.isArray(k.sammlungen) ? k.sammlungen : [] }
}

/** Warum ein gespeicherter Bezug kein Feldpfad der Definition ist. */
function ausWarnung(feld) {
  const wert = String(feld?.aus || '')
  if (!wert) return ''
  if (/^(eintrag|bezug)\./.test(wert)) return ''
  return `„${wert}“ ist kein Feldpfad dieser Vorlage — der Wert bleibt erhalten, `
    + 'die Prüfung meldet ihn als unbekanntes Bezugsfeld.'
}

/** VORL-S4: springt in einen Schritt des Editors (fehlt außerhalb des Editors). */
const schrittZeigen = inject(SCHRITT_ZEIGEN, null)

/** VORL-S5: 'liste' | 'fortsetzung' | 'frei' — abgelesen an Feldart und Angaben. */
function herkunftVon(feld) {
  if (feld?.art === 'eintrag') return 'liste'
  return typeof feld?.fortsetzung === 'string' ? 'fortsetzung' : 'frei'
}
function herkunftSetzen(feld, wahl) {
  if (wahl === 'liste') {
    feld.art = 'eintrag'
    delete feld.fortsetzung
    return
  }
  feld.art = 'text'
  delete feld.sammlung
  delete feld.aus
  // Text füllt die Automatik nicht — eine Füllart aus der Listen-Zeit entfällt.
  delete feld.fuellen
  if (wahl === 'fortsetzung') feld.fortsetzung = typeof feld.fortsetzung === 'string' ? feld.fortsetzung : ''
  else delete feld.fortsetzung
}

/** VORL-S3c: ein Eintrag-Feld mit EIGENER Liste (die Liedliste hat ihre eigene Pflege). */
function eigeneListe(feld) {
  return feld?.art === 'eintrag' && typeof feld.sammlung === 'string' && feld.sammlung !== '' && feld.sammlung !== 'lieder'
}
function listenName(schluessel) {
  return (props.kontext?.sammlungen || []).find((s) => s?.id === schluessel)?.name || schluessel
}

/** BEF-1207a: „Automatisch (Vorgabe)“ entfernt die Angabe, statt '' zu schreiben. */
function fuellenSetzen(feld, wert) {
  if (wert) feld.fuellen = wert
  else {
    delete feld.fuellen
    delete feld.aus
  }
}
function verschieben(i, delta) { feldVerschieben(props.felder, i, delta) }
function einruecken(i) { feldEinruecken(props.felder, i) }
function feldHinzufuegen() {
  props.felder.push(leeresFeld(neueArt.value))
  auf.value = props.felder.length - 1
}

/** 'ausruecken'-Event aus einem Unterbaum: Feld eine Ebene nach oben. */
function ausrueckenAus(besitzer, ereignis) {
  const liste = Array.isArray(besitzer.inhalt) ? besitzer.inhalt : []
  if (ereignis.index < 0 || ereignis.index >= liste.length) return
  const [feld] = liste.splice(ereignis.index, 1)
  const pos = props.felder.indexOf(besitzer)
  props.felder.splice(pos + 1, 0, feld)
}

function zweigAusruecken(zweig, ereignis) {
  const liste = Array.isArray(zweig.inhalt) ? zweig.inhalt : []
  if (ereignis.index < 0 || ereignis.index >= liste.length) return
  const [feld] = liste.splice(ereignis.index, 1)
  // Zwei Ebenen heraus: aus der Variante/Teil-Liste in die aktuelle Feldliste.
  props.felder.push(feld)
}

function zweigInhaltToggle(zweig, an) {
  if (an) { if (!Array.isArray(zweig.inhalt)) zweig.inhalt = [] }
  else delete zweig.inhalt
}

function artGewechselt(f) {
  if (f.art === 'gruppe' && !Array.isArray(f.inhalt)) f.inhalt = []
  if (f.art === 'ablauf' && !Array.isArray(f.elemente)) f.elemente = []
  if (f.art !== 'ablauf') delete f.elemente
}

// ── kleine Helfer für in-place-strukturierte Werte ────────────────────────

/** Ein vorhandener, nicht-leerer Knoten? Rendern nur bei wahr — nie anlegen. */
function istKnoten(wert) {
  return !!wert && typeof wert === 'object' && !Array.isArray(wert)
}

function listeSetzen(obj, schluessel, roh) {
  const werte = String(roh || '').split(',').map((s) => s.trim()).filter(Boolean)
  if (werte.length) obj[schluessel] = werte
  else delete obj[schluessel]
}

function rollenModus(i) {
  const r = props.felder[i].rolle
  return typeof r === 'string' && r.startsWith('@') ? r : 'inline'
}
function rollenModusSetzen(f, modus) {
  if (modus === 'inline') {
    // Bestehender Inline-Filter bleibt erhalten; nur Fremdwerte werden ersetzt.
    if (typeof f.rolle !== 'object' || f.rolle === null || Array.isArray(f.rolle)) f.rolle = { merkmal: '' }
  } else {
    f.rolle = modus   // '@kennung' — bleibt eine String-Referenz
  }
}

function teamsModus(i) {
  const t = props.felder[i].teams
  return Array.isArray(t) ? 'liste' : 'gruppe_unter'
}
function teamsModusSetzen(f, modus) {
  if (modus === 'liste') f.teams = []
  else f.teams = { gruppe_unter: '' }
}
function teamsSetzen(f, neu) { f.teams = neu }

// ── Anzahl ────────────────────────────────────────────────────────────────

function anzahlVon(i) { return anzahlLesen(props.felder[i].anzahl).min }
function anzahlBis(i) {
  const g = anzahlLesen(props.felder[i].anzahl)
  return g.offen ? '' : g.max
}
function anzahlOffen(i) { return anzahlLesen(props.felder[i].anzahl).offen }
function anzahlSetzen(f, ergaenzen, teil) {
  const g = { ...anzahlLesen(f.anzahl), ...ergaenzen }
  if (teil === 'min') g.min = Math.max(0, Math.floor(Number(ergaenzen.min) || 0))
  if (teil === 'max') g.max = Math.max(g.min, Math.floor(Number(ergaenzen.max) || g.min))
  if (teil === 'offen' && !ergaenzen.offen) g.max = g.max ?? g.min
  f.anzahl = anzahlAus(g)
}

// ── Meldungs-Abzeichen ────────────────────────────────────────────────────

function feldPfad(i) { return feldPruefPfad(props.basisPfad, i) }
function meldungenFuer(i) { return meldungenAmFeld(props.meldungen, feldPfad(i)) }

/** Prüfmeldungen, deren JSON-Pointer auf dieses Feld zeigen. */
function stufenFuer(i) {
  const treffer = meldungenFuer(i)
  if (treffer.some((m) => m.stufe === 'fehler')) return 'fehler'
  if (treffer.some((m) => m.stufe === 'warnung')) return 'warnung'
  return treffer.length ? 'hinweis' : ''
}
</script>

<style scoped>
.pr-fb { display: flex; flex-direction: column; gap: var(--sp-2); min-width: 0; }
.pr-fb-feld { border: 1px solid var(--dk-border); border-radius: 10px; background: var(--dk-surface); padding: var(--sp-2) var(--sp-3); }
.pr-fb-feld--tief { background: var(--dk-surface-2); }
.pr-fb-unterzeilen { list-style: none; margin: var(--sp-1) 0 0 var(--sp-6); padding: 0; display: flex; flex-direction: column; gap: var(--sp-1); font-size: var(--fs-12); color: var(--dk-text-muted); }
.pr-fb-unterzeile { display: flex; flex-direction: column; min-width: 0; }
.pr-fb-unterzeile :deep(.pr-lp) { margin-left: 0; }
.pr-fb-untername { color: var(--dk-text); font-weight: var(--fw-fett); }
.pr-fb-herkunft { font-size: var(--fs-12); }
.pr-fb-klartext { margin: var(--sp-1) 0 0 var(--sp-6); font-size: var(--fs-12); color: var(--dk-text-muted); overflow-wrap: anywhere; }
.pr-fb-kopf { display: flex; align-items: center; gap: var(--sp-1); flex-wrap: wrap; }
.pr-fb-auf { background: none; border: none; cursor: pointer; font-size: var(--fs-14); color: var(--dk-text-muted); padding: 2px var(--sp-2); }
.pr-fb-id { max-width: 170px; font-family: var(--font-mono); font-size: var(--fs-14); }
.pr-fb-name { max-width: 240px; }
.pr-fb-art { max-width: 250px; }
.pr-fb-aktionen { display: inline-flex; gap: 2px; margin-left: auto; }
.pr-fb-koerper { display: flex; flex-direction: column; gap: var(--sp-2); margin-top: var(--sp-2); }
.pr-fb-zeile { display: flex; align-items: flex-end; gap: var(--sp-3); flex-wrap: wrap; }
.pr-fb-label { display: flex; flex-direction: column; gap: var(--sp-1); font-size: var(--fs-12); font-weight: var(--fw-fett); color: var(--dk-text-muted); }
.pr-fb-hilfe { font-weight: var(--fw-normal); font-size: var(--fs-12); color: var(--dk-text-subtle); }
.pr-fb-anzahl { display: inline-flex; align-items: center; gap: var(--sp-1); }
.pr-fb-zahl { max-width: 80px; }
.pr-fb-bis { font-size: var(--fs-12); color: var(--dk-text-subtle); }
.pr-fb-zeit { max-width: 150px; }
.pr-fb-schalter { display: inline-flex; align-items: center; gap: var(--sp-1); font-size: var(--fs-14); color: var(--dk-text); cursor: pointer; }
.pr-fb-schalter--gross { padding-bottom: var(--sp-2); }
.pr-fb-details { font-size: var(--fs-14); }
.pr-fb-details summary { cursor: pointer; color: var(--dk-text-muted); font-size: var(--fs-12); font-weight: var(--fw-fett); }
.pr-fb-unter { padding-left: var(--sp-3); border-left: 3px solid color-mix(in oklch, var(--dk-brand-400) 35%, var(--dk-border)); display: flex; flex-direction: column; gap: var(--sp-2); }
.pr-fb-unter-titel { font-size: var(--fs-12); font-weight: var(--fw-fett); text-transform: uppercase; letter-spacing: 0.05em; color: var(--dk-text-muted); margin: var(--sp-1) 0 0; }
.pr-fb-zweig { border: 1px dashed var(--dk-border); border-radius: 8px; padding: var(--sp-2); display: flex; flex-direction: column; gap: var(--sp-1); }
.pr-fb-neu { display: flex; gap: var(--sp-2); align-items: center; flex-wrap: wrap; }
.pr-fb-neu-wahl { max-width: 260px; }
/* Inhaltsumbruch, kein Layout: die Felder einer Feldzeile stehen untereinander
   (Breitenbegrenzungen fallen weg), die Karte bleibt bestehen. */
@media (max-width: 640px) {
  .pr-fb-id, .pr-fb-name, .pr-fb-art { max-width: none; width: 100%; }
  .pr-fb-aktionen { margin-left: 0; }
}
</style>
