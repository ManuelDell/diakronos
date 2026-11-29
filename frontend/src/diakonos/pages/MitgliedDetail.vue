<template>
    <div class="dk-screen dk-screen-enter">
        <!-- Seitenkopf -->
        <DkPageHeader
            :title="fullName"
            :krumen="[{ text: 'Personen', href: '#/personen' }, { text: fullName }]"
            :badges="[{ text: mitglied?.status || 'Unbekannt', variant: statusVariante }]"
        >
            <template #actions>
                <!-- OP-ADMIN-12: Der frühere Vorschau-Knopf ist hier ENTFERNT.
                     Er tat in Wahrheit, was er versprach, NICHT:
                     das Frontend schickt `__impersonated_as` mit, das Backend
                     ignoriert es überall (das Modul `impersonation` ist im
                     Standalone-Backend nicht portiert, siehe
                     `permissions._get_effective_user`, das bewusst
                     `session.user` zurückgibt). Die Vorschau zeigte damit die
                     ADMINISTRATOR-Sicht (Kachel „Zu moderierende Termine“,
                     8 Kalender mit Verwalten-Knopf, „30 von 30+ Personen“) —
                     wer damit Rechte prüfte, schloss falsch. Ein Ausblenden
                     ist ehrlicher als ein Banner: der Knopf kommt zurück,
                     sobald die Impersonation im Backend existiert. -->
                <DkButton v-if="canEdit && !isEditing" variant="secondary" @click="startEdit">
                    Bearbeiten
                </DkButton>
                <!-- AUSTRITT A1/A4: Austritt und Reaktivieren sitzen hier bei
                     „Bearbeiten“ — dieselbe Stelle wie bisher „Ausschließen“.
                     Welcher der beiden Knoepfe erscheint, entscheidet der
                     Zustand der Person; beide Wege sind umkehrbar. Das
                     endgültige Löschen auf Antrag (DSGVO) ist eine eigene
                     Karte und steht bewusst NICHT hier. -->
                <DkButton
                    v-if="canEdit && !isEditing && austrittLage.art === 'austritt'"
                    variant="primary"
                    @click="austrittDialog = true"
                >Reaktivieren</DkButton>
                <DkButton
                    v-else-if="canEdit && !isEditing && austrittLage.art === ''"
                    variant="danger"
                    @click="austrittDialog = true"
                >Austritt / Deaktivieren</DkButton>
                <template v-else-if="isEditing">
                    <DkButton variant="secondary" @click="cancelEdit">Abbrechen</DkButton>
                    <DkButton variant="primary" :loading="isSaving" @click="saveEdit">Speichern</DkButton>
                </template>
            </template>
        </DkPageHeader>

        <!-- Reiter -->
        <div class="md-tabs">
            <DkTabs v-model="activeTab" :options="tabs.map(t => ({ value: t.key, label: t.label }))" aria-label="Bereiche" />
        </div>

        <!-- Laden: Umriss statt Satz, erst nach 300 ms (kein Flackern). -->
        <DkSkelett
            v-if="skelettSichtbar"
            form="zeilen"
            :anzahl="6"
            text="Mitglied wird geladen …"
        />

        <!-- Fehler -->
        <DkEmpty
            v-else-if="error"
            class="md-zustand"
            icon="!"
            title="Mitglied nicht geladen"
            :text="error"
            :erneut-versuchen="loadMitglied"
        />

        <!-- AUSTRITT A3/A4: „ausgetreten seit …“ — nur für Administratoren,
             die den Grund auch sehen dürfen. Der Server liefert beides nur an
             Berechtigte; hier wird nichts erfunden.
             Die Kette unten (`v-else-if` der Reiter-Karten) haengt an diesem
             `v-if`/`v-else-if` — die Hinweise stehen deshalb in einem
             eigenen Block, nicht dazwischen. -->
        <template v-if="!loading && !error && austrittLage.art === 'austritt'">
            <DkHint variant="info" class="md-austritt">
                Ausgetreten seit {{ datumDeutsch(austrittLage.seit) }}<template v-if="austrittLage.grund"> — {{ austrittLage.grund }}</template>.
                Die Person erscheint in Plänen nur noch gekürzt; das Konto ist deaktiviert.
            </DkHint>
        </template>
        <!-- AUSTRITT-d (NB3): Der Ausschluss-Hinweis UND der Aufhebe-Weg sind
             eine Verwaltungssache — Nicht-Admins sehen ihn nicht (sie bekommen
             vom Server ohnehin keine Begruendung und koennen nichts aendern). -->
        <template v-else-if="!loading && !error && canEdit && austrittLage.art === 'ausschluss'">
            <DkHint variant="warn" class="md-austritt">
                Ausgeschlossen seit {{ datumDeutsch(austrittLage.seit) }}. Zum Aufheben bitte den Status im Profil ändern.
            </DkHint>
        </template>

        <!-- Reiter: Details (BEZH-UI: die Beziehungen stehen als EIGENE Karte
             direkt unter „Persönliche Daten“ — kein eigener Reiter, kein
             Aufklappen, im Bearbeiten-Modus beides gleichzeitig sichtbar.) -->
        <DkCard
            v-if="!loading && !error && activeTab === 'details'"
            title="Persönliche Daten"
        >
            <!-- Ansicht -->
            <div v-if="!isEditing">
                <div v-for="z in detailZeilen" :key="z.label" class="md-zeile">
                    <span class="md-label">{{ z.label }}</span>
                    <span class="md-wert">
                        <template v-if="z.mehrzeilig">
                            {{ z.adresse1 }}<br v-if="z.adresse1" />{{ z.adresse2 }}
                        </template>
                        <template v-else>{{ z.wert }}</template>
                    </span>
                </div>
            </div>

            <!-- Bearbeiten -->
            <div v-else class="edit-form">
                <div class="edit-grid">
                    <DkField
                        label="Vorname"
                        required
                        :error="formFehler.vorname"
                        :regel="regelVorname"
                        :wert="editForm.vorname"
                        pflicht-name="einen Vornamen"
                        maxlength="140"
                        @update:wert="editForm.vorname = $event"
                        v-slot="feld"
                    >
                        <input v-bind="feld.feldProps" type="text" autocomplete="given-name" />
                    </DkField>
                    <DkField
                        label="Nachname"
                        required
                        :error="formFehler.nachname"
                        :regel="regelNachname"
                        :wert="editForm.nachname"
                        pflicht-name="einen Nachnamen"
                        maxlength="140"
                        @update:wert="editForm.nachname = $event"
                        v-slot="feld"
                    >
                        <input v-bind="feld.feldProps" type="text" autocomplete="family-name" />
                    </DkField>
                    <DkField
                        label="E-Mail"
                        :error="formFehler.email"
                        :regel="regelEmail"
                        :wert="editForm.email"
                        maxlength="140"
                        help="Ohne E-Mail-Adresse erreicht die Gemeinde die Person nicht per Mail."
                        @update:wert="editForm.email = $event"
                        v-slot="feld"
                    >
                        <input v-bind="feld.feldProps" type="email" autocomplete="email" />
                    </DkField>
                    <DkField label="Telefon">
                        <input v-model="editForm.telefon" type="tel" class="dk-ui-eingabe" maxlength="140" />
                    </DkField>
                    <DkField label="Geburtstag">
                        <input v-model="editForm.geburtstag" type="date" class="dk-ui-eingabe" />
                    </DkField>
                    <DkField label="Status">
                        <DkSelect v-model="editForm.status" :options="statusOptionen" />
                    </DkField>
                    <DkField label="Geschlecht">
                        <DkSelect v-model="editForm.geschlecht" :options="geschlechtOptionen" />
                    </DkField>
                    <DkField label="Familienstand">
                        <DkSelect v-model="editForm.familienstand" :options="familienstandOptionen" />
                    </DkField>
                    <DkField label="Straße &amp; Hausnummer" class="edit-field-full">
                        <div class="md-strasse">
                            <input v-model="editForm.strasse" type="text" class="dk-ui-eingabe" placeholder="Straße" maxlength="140" />
                            <input v-model="editForm.hausnummer" type="text" class="dk-ui-eingabe md-nr" placeholder="Nr." maxlength="140" />
                        </div>
                    </DkField>
                    <DkField
                        label="PLZ"
                        :regel="regelPlz"
                        :wert="editForm.plz"
                        maxlength="140"
                        @update:wert="editForm.plz = $event"
                        v-slot="feld"
                    >
                        <input v-bind="feld.feldProps" type="text" inputmode="numeric" autocomplete="postal-code" />
                    </DkField>
                    <DkField label="Ort">
                        <input v-model="editForm.ort" type="text" class="dk-ui-eingabe" maxlength="140" />
                    </DkField>
                </div>
                <p class="md-muted md-ausschluss-hinweis">
                    Eine Person wird nie gelöscht. „Austritt / Deaktivieren“
                    ist umkehrbar: das Konto ruht, alte Pläne zeigen die
                    Person gekürzt („Vorname N.“), und „Reaktivieren“ gibt den
                    vorherigen Status zurück und stellt den Kontozustand von
                    vor dem Austritt wieder her — war das Konto vorher
                    gesperrt, bleibt es gesperrt (eine Sperre hebst du unter
                    „Zugang“ auf). „Ausschließen“ ist der harte Fall
                    (Fehlverhalten): es setzt den Status <em>Passiver Gast</em>
                    mit Vermerk und Datum, die Person bleibt in den Listen
                    voll sichtbar, und aufgehoben wird es über den Status im
                    Profil. „Endgültig löschen“ entfernt Person und Konto
                    ganz — nur solange die Person noch keine Spuren
                    hinterlassen hat (z.&nbsp;B. vertippte Adresse, nie
                    benutzt). Sonst bitte „Austritt / Deaktivieren“.
                </p>
                <DkButton
                    v-if="canEdit"
                    variant="danger"
                    size="sm"
                    :loading="loeschtLaeuft"
                    @click="endgueltigLoeschenFragen"
                >Endgültig löschen</DkButton>
            </div>
        </DkCard>

        <!-- CHAT-7a (Karte Punkt 1, Konzept 10.1 Punkt 4): „Nachricht
             schreiben“ am Personenprofil. Ob der Knopf erscheint und ob er
             geht, entscheidet AUSSCHLIESSLICH der Server: `chat.personen_suchen`
             trägt je Treffer `darf_schreiben`, `hat_konto` und `gespraech`.
             Hier steht KEINE Rechtelogik — nur `profilZustand` aus
             `composables/nachrichtenDirekt.mjs`.
             Die Karte steht nur, wenn der Chat für die Sitzung eingeschaltet
             ist; sonst gäbe es einen Knopf in ein abgeschaltetes Modul. -->
        <DkCard
            v-if="!loading && !error && !isEditing && chatModulAn && profilKnopf.sichtbar && activeTab === 'details'"
            title="Nachricht"
        >
            <div class="md-chat">
                <!-- `secondary`: die Personenseite hat ihren EINEN gefüllten
                     Knopf schon (Bearbeiten / Austritt). „Nachricht schreiben“
                     ist ein Weg, keine Hauptaktion (UX1h).
                     Karte UI-2 Punkt 3: nach einem 403 BLEIBT der Knopf
                     stehen (ausgegraut) und der Hinweis darunter erklärt es —
                     sonst verschwände mit dem Knopf auch die Erklärung, und
                     die Person hätte einen stummen Weg ohne Antwort. -->
                <DkButton
                    variant="secondary"
                    :loading="chatOeffnet"
                    :disabled="profilKnopf.deaktiviert"
                    :aria-disabled="profilKnopf.deaktiviert ? 'true' : undefined"
                    @click="zumGespraech"
                >{{ profilKnopf.text }}</DkButton>
                <!-- Review R1 (SOLL 4): role="status" — der Hinweis ersetzt den
                     Knopfweg und wird auch ohne Fokuswechsel angesagt. -->
                <p v-if="profilKnopf.hinweis" class="md-chat-hinweis" role="status">{{ profilKnopf.hinweis }}</p>
                <p v-else-if="chatFehler" class="md-chat-fehler" role="alert">{{ chatFehler }}</p>
                <!-- CHAT-7b-UI-b (Karte Punkt 1): „Nicht mehr anschreiben
                     lassen“ — hier, wo auch „Nachricht schreiben“ steht.
                     Zweite Aktion der Karte, deshalb `ghost` (der gefüllte
                     Knopf dieser Seite bleibt Bearbeiten/Austritt, UX1h). -->
                <DkButton
                    v-if="sperrAktionSichtbar"
                    variant="ghost"
                    size="sm"
                    :loading="sperrtLaeuft"
                    :disabled="sperrtLaeuft"
                    @click="sperren"
                >{{ SPERR_AKTION }}</DkButton>
                <p v-if="sperrErfolgText" class="md-chat-hinweis" role="status">{{ sperrErfolgText }}</p>
                <p v-if="sperrFehler" class="md-chat-fehler" role="alert">{{ sperrFehler }}</p>
                <!-- Die Person steht schon auf der EIGENEN Sperrliste: dann gibt
                     es kein zweites „sperren“, sondern den Weg zum Aufheben. -->
                <p v-if="eigeneSperre" class="md-chat-hinweis">
                    <a :href="eigeneSperre.href">{{ eigeneSperre.linkText }}</a>
                </p>
            </div>
        </DkCard>

        <!-- BEZH-UI (Befund Manuel, 17.11.2026 / Review waveton): Beziehungen
             hatten einen eigenen Reiter — der ist weg. Der vorhandene Baustein
             (Liste, Eintragen, Entfernen, Zurücknehmen; DEV-B4a/UX2c) steht
             jetzt IMMER als eigene Karte direkt unter „Persönliche Daten“ im
             Hauptreiter „Details“ — kein Aufklappen, keine Zusammenfassung,
             und im Bearbeiten-Modus bleibt das Formular daneben sichtbar.
             Sichtbar für alle, die das Profil sehen (der Server kürzt
             ausgetretene Personen in der Liste).
             Bearbeitet wird nach dem Server-Flag `permissions.beziehungen_pflegen`;
             die Haushalts-Regel (gleiche Anschrift) prüft der Server.
             `v-if` (nicht `v-else-if`): die Reiter-Kette darunter bleibt an
             „Details“/„Gruppen“ gebunden und darf keinen Zwischenschritt haben. -->
        <MitgliedBeziehungen
            v-if="activeTab === 'details' && !loading && !error"
            :mitglied-id="mitgliedId"
            :beziehungen="beziehungenListe"
            :bearbeitbar="beziehungenPflegen"
            :alle="beziehungenAlle"
            :laeuft="beziehungLaeuft"
            :api="beziehungenApi"
            :melden="showToast"
            :fehlertext="aktionsfehler"
            @entfernen="beziehungEntfernen"
            @geaendert="loadMitglied"
        />

        <!-- UXD-R26: Der frühere Reiter „Dienste“ ist ENTFERNT. Er zeigte nur
             einen Platzhaltertext — einen Hinweis, der eine Funktion
             behauptete, die es nicht gibt. Wer Dienst-Übersichten
             sucht, findet sie unter „Dienste“ im Plan-Bereich
             (#/planrahmen/meine-dienste bzw. im Dienstplan). -->

        <!-- Reiter: Gruppen (UXD-R26) — echte Daten statt Platzhaltertext.
             Die Zuordnung kommt aus `get_gruppen_for_mitglied` (derselbe
             Endpunkt, den auch die Gruppenseite benutzt). -->
        <DkCard v-else-if="activeTab === 'gruppen' && !loading && !error" title="Gruppen">
            <DkSkelett v-if="gruppenLaedt" kurz form="zeilen" :anzahl="2" text="Gruppen werden geladen" />
            <DkHint v-else-if="gruppenFehler" variant="err">{{ gruppenFehler }}</DkHint>
            <p v-else-if="gruppen.length === 0" class="md-muted">
                Diese Person ist in keiner Gruppe eingetragen.
            </p>
            <div v-else class="md-liste">
                <div v-for="g in gruppen" :key="g.gruppe" class="md-beziehung">
                    <a v-if="g.gruppe" class="md-beziehung-name" :href="'#/gruppe/' + encodeURIComponent(g.gruppe)">
                        {{ g.gruppenname || g.gruppe }}
                    </a>
                    <span v-else class="md-beziehung-name">{{ g.gruppenname || '—' }}</span>
                    <DkBadge :variant="g.quelle === 'gruppe' ? 'neutral' : 'info'">
                        {{ g.quelle === 'gruppe' ? (g.rolle || 'Mitglied') : 'über Obergruppe' }}
                    </DkBadge>
                </div>
            </div>
        </DkCard>

        <!-- BEZH-UI: Beziehungen haben KEINEN eigenen Reiter mehr (Befund
             Manuel, 17.11.2026) — der Baustein steht als eigene Karte im
             Hauptreiter „Details“, direkt unter „Persönliche Daten“. -->

        <!-- Reiter: DSGVO -->
        <DkCard v-else-if="activeTab === 'dsgvo' && !loading && !error" title="DSGVO & Einwilligungen">
            <div class="md-liste">
                <div v-for="e in einwilligungen" :key="e.label" class="md-beziehung">
                    <div>
                        <p class="md-einwilligung-titel">{{ e.label }}</p>
                        <p class="md-muted">{{ e.wert ? formatDate(e.datum) : e.leerText }}</p>
                        <!-- DEV-B4b: die Verwaltung sieht, wenn SIE den Schalter
                             gesetzt hat — „vom Admin gesetzt am … durch …“. -->
                        <p
                            v-if="e.vonAdmin && e.wert"
                            class="md-muted md-herkunft"
                        >vom Admin gesetzt am {{ formatZeitpunkt(e.vonAdmin.am) }} durch {{ e.vonAdmin.durch }}</p>
                    </div>
                    <DkBadge :variant="e.wert ? 'ok' : 'err'">{{ e.wert ? 'Ja' : 'Nein' }}</DkBadge>
                </div>

                <!-- DEV-B4b: im Bearbeitungsmodus setzt die Verwaltung die zwei
                     INTERNEN Einwilligungen. Die Website-Einwilligung bleibt
                     ausschliesslich bei der Person (Server lehnt sie ab) und
                     steht deshalb hier gar nicht zur Wahl. -->
                <div v-if="isEditing && canEdit" class="md-einwilligung-setzen">
                    <p class="md-einwilligung-titel">Einwilligungen setzen (Verwaltung)</p>
                    <p class="md-muted">
                        Jede Änderung wird im Datenschutz-Protokoll vermerkt
                        (Zeitpunkt und bearbeitende Person). Die Einwilligung zur
                        Veröffentlichung auf der Website kann nur die Person selbst
                        erteilen.
                    </p>
                    <label
                        v-for="s in adminSchalter"
                        :key="s.typ"
                        class="md-schalter"
                    >
                        <input
                            type="checkbox"
                            :checked="!!s.wert"
                            :disabled="einwilligungLaeuft"
                            @change="einwilligungSetzen(s.typ, $event.target.checked)"
                        />
                        <span>{{ s.label }}</span>
                    </label>
                    <DkHint v-if="einwilligungFehler" variant="err">{{ einwilligungFehler }}</DkHint>
                </div>

                <DkButton
                    v-if="dsgvo.datenschutz || dsgvo.foto || dsgvo.werbung"
                    variant="danger"
                    @click="widerrufEinwilligung"
                >Einwilligungen widerrufen</DkButton>
            </div>
        </DkCard>

        <!-- Reiter: Zugang (P1-8, OP-ADMIN-2) — nur für Administratoren.
             DEV-B3 (DMB-2b8262b82c08): Rollen und Kontozustand werden nur im
             Bearbeiten-Modus geändert; die Karte weiß den Zustand über
             `bearbeitbar`. Der Passwort-Link bleibt bewusst IMMER erlaubt —
             er erzeugt nur einen Link (Einladung/Erneut-senden) und ändert
             am Mitglied nichts. -->
        <ZugangKarte
            v-else-if="activeTab === 'zugang' && canEdit && !loading && !error"
            :mitglied-id="mitgliedId"
            :email="mitglied?.email || ''"
            :oidc-aktiv="oidcAktiv"
            :bearbeitbar="isEditing"
        />

        <!-- AUSTRITT (A1/A4): ein Dialog fuer beide Richtungen.
             Keine native Rueckfrage des Browsers — Begruendung und Datum
             werden im Dialog erfasst. -->
        <AustrittDialog
            v-model="austrittDialog"
            :art="austrittLage.art === 'austritt' ? 'reaktivieren' : 'austritt'"
            :name="fullName"
            :zurueck-status="austrittLage.vorherigerStatus || 'Mitglied'"
            :laeuft="austrittLaeuft"
            @austritt="austrittBestaetigen"
            @reaktivieren="reaktivierenBestaetigen"
        />

        <!-- UXD-R26: Der Reiter „Historie“ ist ENTFERNT. Er versprach ein
             Audit-Log, das es an dieser Stelle nicht gibt („Audit-Log wird
             hier angezeigt“). Das Audit-Log der Anwendung ist eine eigene
             Verwaltungsansicht; ein Reiter, der nichts zeigt, ist ein
             Versprechen ohne Deckung. -->
    </div>
</template>

<script setup>
/**
 * MitgliedDetail — Einzelansicht im Design-System „A · Ruhig & Klar“.
 * Reiner Darstellungsumbau: Kopf, Reiter, Karten, Kennzeichen und Felder
 * kommen aus components/ui; Farben nur aus tokens.css.
 */
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useSession } from '../composables/useSession.js'
import { getRouteParam } from '../router.js'
import { apiCall, apiGet, AuditConfirmationRequired } from '../composables/useApi.js'
import { useAuditConfirm } from '../composables/useAuditConfirm.js'
import { showToast } from '../composables/useToast.js'
// UX2d3b (Review UX2d3a/A): Katalogtext statt rohem `e.message` („HTTP 500“).
import { aktionsfehler } from '../../shared/fehlertexte.js'
import { serverZeitText } from '../../shared/zeit.mjs'
import { useFormularSchutz } from '../composables/useFormularSchutz.js'
import { useVerlassenSchutz } from '../composables/useVerlassenSchutz.js'
import { bestaetigen } from '../composables/useBestaetigen.js'
import { lage as austrittLageAus, datumDeutsch, austrittErfassen, reaktivieren, endgueltigLoeschen } from '../composables/useAustritt.js'
import AustrittDialog from '../components/austritt/AustrittDialog.vue'
import DkPageHeader from '../components/ui/DkPageHeader.vue'
import DkButton from '../components/ui/DkButton.vue'
import DkBadge from '../components/ui/DkBadge.vue'
import DkCard from '../components/ui/DkCard.vue'
import DkTabs from '../components/ui/DkTabs.vue'
import DkField from '../components/ui/DkField.vue'
// UX2f: Feld mit Prüfung — Regeln aus EINER Quelle (duenner Wrapper unten).
import { pflicht, email as emailRegel, plz as plzRegel } from '../composables/feldPruefung.mjs'
import { useLadeSkelett } from '../composables/useLadeSkelett.js'
import DkSelect from '../components/ui/DkSelect.vue'
import DkHint from '../components/ui/DkHint.vue'
import DkEmpty from '../components/ui/DkEmpty.vue'
import DkSkelett from '../components/ui/DkSkelett.vue'
import ZugangKarte from '../components/ZugangKarte.vue'
// DEV-B4a: Reiter „Beziehungen" als eigener Baustein (Liste + Nachtrag).
import MitgliedBeziehungen from '../components/mitglieder/MitgliedBeziehungen.vue'
// UX2c: Entfernen ist sofort wirksam — die Meldung bietet die Rücknahme an.
import { useRueckgaengigAktion } from '../composables/useRueckgaengigAktion.js'
// CHAT-7a: „Nachricht schreiben“ — Anzeigeregeln aus EINER Quelle
// (`profilZustand`, `chatAdresse`), ohne DOM prüfbar.
import { PROFIL_NICHT_MOEGLICH, SPERR_AKTION, chatAdresse, istGesperrt, profilZustand,
    sperrBestaetigung, sperrErfolg, sperrHinweis, sperrListe, sperrName } from '../composables/nachrichtenDirekt.mjs'
import { modulChatErlaubt } from '../modulRechte.mjs'
import { direktKennung } from '../composables/useDirektOeffnen.js'

// UI-R10: Die Personenseite ist Personenbereich — seit R-11a darf die
// Mitgliederverwaltung bearbeiten (`ist_mitgliederverwaltung`), nicht mehr nur
// der Administrator. Der Server prüft jedes Feld/ jeden Schreibweg erneut.
const { istMitgliederverwaltung } = useSession()
const { openConfirm, isSubmitting } = useAuditConfirm()

// P1-8: die Mitglieds-ID aus der Adresse — auch fuer die Zugang-Karte.
const mitgliedId = computed(() => getRouteParam('id', 'MitgliedDetail') || '')

// ── CHAT-7a: „Nachricht schreiben“ ─────────────────────────────────────────
/**
 * Der Server hat den Treffer der Personensuche zu dieser Person geliefert
 * (`chat.personen_suchen`). Daraus kommt ALLES, was der Knopf braucht:
 * `darf_schreiben`, `hat_konto`, `gespraech`. `null` = noch keine Antwort
 * (dann erscheint kein Knopf — fail closed).
 */
const chatTreffer = ref(null)
const chatOeffnet = ref(false)
const chatFehler = ref('')
/** Ist das Modul `chat` für diese Sitzung eingeschaltet? (Boot, nicht geraten.) */
const chatModulAn = computed(() => modulChatErlaubt(window.__DIakonosBOOT || {}))
/**
 * Der Server hat das Öffnen mit 403 abgelehnt (Karte UI-2 Punkt 3).
 *
 * `darf_schreiben` aus der Suche wird dabei NICHT nachgezogen: `profilZustand`
 * bekommt die Verweigerung als eigene Lage und zeichnet daraus den bleibenden,
 * ausgegrauten Knopf samt Hinweis. Ein `darf_schreiben = false` hätte die
 * Karte mit dem `v-if` verschwinden lassen — samt der Erklärung.
 */
const chatVerweigert = ref(false)
/** Anzeigezustand des Knopfes — reine Wiedergabe der Serverantwort. */
const profilKnopf = computed(() => profilZustand(chatTreffer.value, { verweigert: chatVerweigert.value }))

/**
 * Den Treffer zur Person holen. `personen_suchen` sucht nach NAME — gesucht
 * wird mit dem vollen Namen der Person, dann wird der Treffer mit DIESER
 * Kennung herausgefiltert. Kein zweiter Endpunkt, keine eigene Rechteprüfung:
 * was der Server nicht in die Liste legt (Ausgetretene, Gäste, Personen ohne
 * Sichtbarkeit), bekommt auch keinen Knopf.
 */
async function chatTrefferLaden() {
    chatFehler.value = ''
    chatVerweigert.value = false
    const id = mitgliedId.value
    const name = [mitglied.value?.vorname, mitglied.value?.nachname]
        .map((teil) => String(teil || '').trim()).filter(Boolean).join(' ')
    if (!id || name.length < 2) return
    try {
        const antwort = await apiGet('chat.personen_suchen', { q: name, limit: 50 })
        const treffer = Array.isArray(antwort?.treffer) ? antwort.treffer : []
        chatTreffer.value = treffer.find((t) => String(t?.mitglied || '') === id) || null
    } catch {
        // Die Suche antwortet fail closed — ein Fehler heißt hier „kein Knopf“.
        chatTreffer.value = null
    }
}

/**
 * „Nachricht schreiben“ / „Zum Gespräch“: `chat.direkt_oeffnen` liefert das
 * 1:1-Gespräch (legt es an oder setzt das vorhandene fort — nie ein zweites).
 * Danach steht die Adresse auf dem Gespräch; geöffnet wird es in „Nachrichten“.
 */
async function zumGespraech() {
    if (chatOeffnet.value || profilKnopf.value.deaktiviert || !profilKnopf.value.sichtbar) return
    chatFehler.value = ''
    chatOeffnet.value = true
    try {
        // Vorhandenes Gespräch: kein Serverweg nötig (die Kennung kennt der
        // Server schon) — trotzdem `direkt_oeffnen`, damit die Teilnahme und
        // der Rechte-Stand im Server aktuell sind (idempotent, ein Aufruf).
        const kennung = (await direktKennung(mitgliedId.value)) || String(profilKnopf.value.gespraech || '').trim()
        if (!kennung) {
            chatFehler.value = 'Das Gespräch konnte nicht geöffnet werden. Bitte versuche es noch einmal.'
            return
        }
        window.location.hash = chatAdresse(kennung)
    } catch (fehler) {
        // 403: der Server erlaubt es nicht (kein Konto, ausgetreten, kein
        // Recht). Karte UI-2 Punkt 3: der Weg bleibt STEHEN und wird
        // ausgegraut, der Hinweis erklärt ihn. `darf_schreiben` wird NICHT
        // nachgezogen — sonst fiele die Karte samt Erklärung weg. Der Knopf
        // ist gesperrt, weitere Klicks schicken nichts mehr.
        if (Number(fehler?.status) === 403) {
            chatVerweigert.value = true
            chatFehler.value = PROFIL_NICHT_MOEGLICH
        } else {
            chatFehler.value = aktionsfehler(fehler)
        }
    } finally {
        chatOeffnet.value = false
    }
}
// Ob Authentik aktiv ist, kommt aus dem Boot-Kontext (der Server entscheidet).
const oidcAktiv = computed(() => !!window.__DIakonosBOOT?.oidc_aktiv)

// ── CHAT-7b-UI-b: Kontaktsperre (Konzept S3) ───────────────────────────────
/**
 * Die EIGENE Sperrliste (`chat.meine_sperren`) — die EINZIGE Quelle dafür, ob
 * die Person schon gesperrt ist. Eine Sperre ist den Chat-Endpunkten nach
 * aussen nicht anzusehen (Server: derselbe Text wie „nicht erreichbar“); das
 * Profil darf sie deshalb NICHT aus `darf_schreiben` oder einem 403 ableiten.
 */
const sperrStand = ref([])
const sperrtLaeuft = ref(false)
const sperrErfolgText = ref('')
const sperrFehler = ref('')

/**
 * Die Liste EINMAL holen — zwei Wege führen hierher (nach dem Laden der Person
 * und nach der Personensuche), der zweite darf den ersten nicht verdoppeln.
 */
let sperrListeLaeuft = false
async function sperrListeLaden() {
    if (sperrListeLaeuft) return
    sperrListeLaeuft = true
    try {
        const antwort = await apiGet('chat.meine_sperren', {})
        sperrStand.value = sperrListe(antwort)
    } catch {
        // Fail closed: ohne Liste keine Aussage über Sperren.
        sperrStand.value = []
    } finally {
        sperrListeLaeuft = false
    }
}

/**
 * Aktion „Nicht mehr anschreiben lassen“ am Profil: dort, wo auch „Nachricht
 * schreiben“ steht (Karte Punkt 1). Voraussetzung ist, dass der Server ein
 * KONTO der Person zugesagt hat (`hat_konto` aus der Personensuche) — ohne
 * Konto gibt es nichts zu sperren (`darf_kontakt_sperren` → „kein_konto“, 403).
 * NICHT an `profilKnopf.sichtbar` gebunden: der Profil-Rückfall der Kennung
 * (`weitereKennungen`) trägt keine Serverzusage, dort stünde der Knopf sonst
 * ohne Grund da.
 * Dazu: nicht, wenn die Person schon auf der eigenen Liste steht (dann steht
 * der Aufheben-Weg im Hinweis). Die EIGENE Person braucht keine Prüfung: der
 * Server lehnt eine Selbstsperre ab (`darf_kontakt_sperren` → „selbst“, 403).
 */
const sperrAktionSichtbar = computed(() => chatModulAn.value
    && !isEditing.value
    && activeTab.value === 'details'
    && chatTreffer.value?.hat_konto === true
    && Boolean(mitgliedId.value)
    && !istGesperrt(mitgliedId.value, sperrStand.value))

/** Der Zustandssatz für die sperrende Seite (sonst `null`). */
const eigeneSperre = computed(() => (istGesperrt(mitgliedId.value, sperrStand.value)
    ? sperrHinweis() : null))

/**
 * Sperren: erst die Rückfrage des Hauses, dann `chat.kontakt_sperren`. Der
 * Anzeigename der Rückfrage ist der der Person (der Server nennt ihn in der
 * Sperrliste gekürzt — hier steht der Name der Seite, weil es dieselbe Person
 * ist, die oben im Kopf steht).
 */
async function sperren() {
    const ziel = mitgliedId.value
    if (!ziel || sperrtLaeuft.value) return
    const anzeigename = [mitglied.value?.vorname, mitglied.value?.nachname]
        .map((teil) => String(teil || '').trim()).filter(Boolean).join(' ')
        || String(chatTreffer.value?.anzeigename || '').trim()
    if (!(await bestaetigen(sperrBestaetigung(anzeigename, ziel)))) return
    sperrtLaeuft.value = true
    sperrErfolgText.value = ''
    sperrFehler.value = ''
    try {
        await apiCall('chat.kontakt_sperren', { mitglied: ziel })
        sperrStand.value = [...sperrStand.value, { mitglied: ziel, name: sperrName(anzeigename, ziel) }]
        sperrErfolgText.value = sperrErfolg(anzeigename, ziel)
        // Review R1, Punkt 7: Die Sperre wirkt beidseitig, also kann auch DIESE
        // Seite nicht mehr schreiben. Ob der Knopf „Nachricht schreiben“ noch
        // gilt, sagt der Server (`hat_konto`) — deshalb den Chat-Treffer neu
        // holen, statt hier eine eigene Regel zu erfinden. Fehler dabei bleiben
        // still: die Sperre selbst ist gesetzt und der Hinweis steht schon.
        if (chatModulAn.value) chatTrefferLaden().catch(() => {})
    } catch (fehler) {
        sperrFehler.value = Number(fehler?.status) === 403
            ? 'Diese Person lässt sich nicht sperren.'
            : aktionsfehler(fehler)
    } finally {
        sperrtLaeuft.value = false
    }
}

const mitglied = ref(null)
const loading = ref(true)
// UX2d3a: Platzhalter erst, wenn das Laden merklich dauert (300 ms).
const { skelettSichtbar } = useLadeSkelett(loading)
const error = ref(null)
const isSaving = ref(false)
/** AUSTRITT: Dialog offen (Austritt ODER Reaktivieren — ein Dialog, zwei Faelle). */
const austrittDialog = ref(false)
const austrittLaeuft = ref(false)
/** Lage der Person: Austritt, Ausschluss oder nichts (kommt vom Server). */
const austrittLage = computed(() => austrittLageAus(mitglied.value?.austritt))
const canEdit = computed(() => !error.value && mitglied.value && istMitgliederverwaltung.value === true)
const isEditing = ref(false)
/** DEV-B4a: „Entfernen" einer Beziehung laeuft (Knopf gesperrt, I1). */
const beziehungLaeuft = ref(false)
const { mitRueckgaengig } = useRueckgaengigAktion()
// DEV-B4a: der Baustein bekommt die Server-Aufrufe herein (EINE Stelle je
// Endpunkt, hier), damit er selbst keine Bezugswege hat und der Mount-Test
// ihn allein laden kann.
const beziehungenApi = (methode, argumente) => {
    if (methode === 'get_beziehungen_auswahl') {
        return apiCall('diakronos.diakonos.api.beziehungen.get_beziehungen_auswahl', {
            mitglied_id: argumente?.mitglied_id,
            suche: argumente?.suche || '',
        })
    }
    if (methode === 'add_beziehung') {
        return apiCall('diakronos.diakonos.api.beziehungen.add_beziehung', {
            mitglied_id: argumente?.mitglied_id,
            person_id: argumente?.person_id,
            beziehungsart: argumente?.beziehungsart,
        })
    }
    return Promise.reject(new Error(`Unbekannter Beziehungs-Aufruf: ${methode}`))
}
const activeTab = ref('details')

/* BEZH-UI (Befund Manuel, 17.11.2026): Beziehungen sind kein Reiter mehr.
   Die Detailantwort nennt in `permissions` zwei Server-Flags (NICHT im
   Frontend raten, welche Rolle was darf):
     beziehungen_pflegen — Eintragen/Entfernen zeigen (Verwaltung oder eigenes
                           Profil; `rechte.darf_beziehung`)
     beziehungen_alle    — Verwaltung: alle Personen wählbar. Ohne dieses Flag
                           liefert der Server nur den eigenen Haushalt; dann
                           steht über der Auswahl der Haushalts-Hinweis.
   Die Karte steht immer; die Flags steuern nur Knöpfe und Hinweis und
   wandern mit der Serverantwort nach (`setzeBeziehungsRechte`). */
const beziehungenPflegen = ref(false)
const beziehungenAlle = ref(false)
/** Beziehungen der Person aus der Detailantwort (Server kürzt ausgetretene). */
const beziehungenListe = computed(() => mitglied.value?.beziehungen || [])

/** Flag aus der Detailantwort in die Anzeige-Lage bringen. */
function setzeBeziehungsRechte(perms) {
    beziehungenPflegen.value = perms?.beziehungen_pflegen === true
    beziehungenAlle.value = perms?.beziehungen_alle === true
}

/* UXD-R26: Beim Öffnen des Gruppen-Reiters die Zuordnung laden (einmalig).
   Ein `watch` statt „immer laden“: die Detailseite soll nicht bei jedem
   Aufruf eine zweite Anfrage stellen, die kaum jemand braucht. */
watch(activeTab, (neu) => {
    if (neu === 'gruppen') ladeGruppen()
})

const tabs = computed(() => {
    const liste = [
        { key: 'details', label: 'Details' },
        { key: 'gruppen', label: 'Gruppen' },
        // BEZH-UI (Befund Manuel, 17.11.2026): Kein Reiter „Beziehungen“ mehr
        // — die Beziehungen stehen als Abschnitt im Hauptreiter „Details“.
        { key: 'dsgvo', label: 'DSGVO' },
        // P1-8 (OP-ADMIN-2): Zugang nur fuer Administratoren sichtbar.
        ...(canEdit.value ? [{ key: 'zugang', label: 'Zugang' }] : []),
    ]
    return liste
})

const editForm = reactive({
    vorname: '',
    nachname: '',
    email: '',
    telefon: '',
    geburtstag: '',
    status: '',
    strasse: '',
    hausnummer: '',
    plz: '',
    ort: '',
    geschlecht: '',
    familienstand: '',
})

/** UXD-R15/R24: Feldfehler vor dem Senden; Status zur Auswahl. */
const formFehler = reactive({ vorname: '', nachname: '', email: '' })

// UX2f: Prüfregeln der Felder. Sie prüfen beim Verlassen und danach beim
// Tippen; die verbindliche Sammelprüfung beim Speichern bleibt
// `_pruefeFormular()` (sie nutzt dieselben Texte über die Regeln).
const regelVorname = pflicht('einen Vornamen')
const regelNachname = pflicht('einen Nachnamen')
// E-Mail ist hier freiwillig: die Regel prüft nur, was getippt wurde —
// ein leeres Feld bleibt in Ruhe (Pflicht wäre eine Fachertscheidung).
const regelEmailOhnePflicht = emailRegel()
const regelEmail = (wert, form) => (String(wert ?? '').trim() ? regelEmailOhnePflicht(wert, form) : '')
const regelPlz = (wert, form) => (String(wert ?? '').trim() ? plzRegel()(wert, form) : '')
const statusOptionen = [
    { value: 'Mitglied', label: 'Mitglied' },
    { value: 'Gast', label: 'Gast' },
    { value: 'Passives Mitglied', label: 'Passives Mitglied' },
    { value: 'Passiver Gast', label: 'Passiver Gast' },
]

const dsgvo = reactive({
    datenschutz: false,
    datenschutz_datum: null,
    foto: false,
    foto_datum: null,
    werbung: false,
    werbung_datum: null,
})

const fullName = computed(() => {
    const m = mitglied.value
    if (!m) return 'Unbekannt'
    const v = (m.vorname ?? '').toString().trim()
    const n = (m.nachname ?? '').toString().trim()
    if (v || n) return `${v} ${n}`.trim()
    if (m.full_name) return m.full_name
    if (m.name) return m.name
    if (m.email) return m.email
    return 'Unbekannt'
})

const initials = computed(() => {
    const m = mitglied.value
    if (!m) return '?'
    const v = (m.vorname ?? '').toString().trim()[0] || ''
    const n = (m.nachname ?? '').toString().trim()[0] || ''
    return (v + n).toUpperCase() || '?'
})

function formatDate(date) {
    if (!date) return null
    try {
        return new Date(date).toLocaleDateString('de-DE')
    } catch {
        return date
    }
}

/* Bausteine beschicken */
// DEV-B3 (Entscheidung Manuel 2026-10-29, DMB-e2a7f41994d7): nur männlich
// oder weiblich; leer = nicht angegeben. Der Server nimmt nichts anderes an.
const geschlechtOptionen = [
    { value: '', label: '– keine Angabe –' },
    { value: 'Männlich', label: 'Männlich' },
    { value: 'Weiblich', label: 'Weiblich' },
]
const familienstandOptionen = [
    { value: '', label: '– keine Angabe –' },
    { value: 'Ledig', label: 'Ledig' },
    { value: 'Verheiratet', label: 'Verheiratet' },
    { value: 'Verwitwet', label: 'Verwitwet' },
    { value: 'Geschieden', label: 'Geschieden' },
]

/** Mitgliedsstatus → Kennzeichen-Variante. */
const statusVariante = computed(() => {
    const s = mitglied.value?.status
    if (s === 'Aktiv') return 'ok'
    if (s === 'Inaktiv') return 'err'
    if (s === 'Pausiert') return 'warn'
    return 'neutral'
})

/** Zeilen der Reiter „Details“ (Ansicht). */
const detailZeilen = computed(() => {
    const m = mitglied.value || {}
    const strasse = [m.straße, m.nummer].filter(Boolean).join(' ')
    const ort = [m.postleitzahl, m.wohnort].filter(Boolean).join(' ')
    return [
        { label: 'Vorname', wert: m.vorname || '–' },
        { label: 'Nachname', wert: m.nachname || '–' },
        { label: 'E-Mail', wert: m.email || '–' },
        { label: 'Telefon', wert: m.telefonnummer || '–' },
        { label: 'Geburtstag', wert: formatDate(m.geburtstag) || '–' },
        { label: 'Geschlecht', wert: m.geschlecht || '–' },
        { label: 'Familienstand', wert: m.familienstand || '–' },
        { label: 'Adresse', mehrzeilig: true, adresse1: strasse || (ort ? '' : '–'), adresse2: ort },
        { label: 'Eintrittsdatum', wert: formatDate(m.eintrittsdatum) || '–' },
        { label: 'Letzte Anmeldung', wert: formatDate(m.letzte_anmeldung) || '–' },
    ]
})

/** Zeilen der Reiter „DSGVO“. */
const einwilligungen = computed(() => [
    {
        label: 'Datenschutzerklärung akzeptiert',
        wert: dsgvo.datenschutz,
        datum: dsgvo.datenschutz_datum,
        leerText: 'Nicht akzeptiert',
        vonAdmin: dsgvo.datenschutz_von_admin || null,
    },
    {
        label: 'Foto-Einwilligung',
        wert: dsgvo.foto,
        datum: dsgvo.foto_datum,
        leerText: 'Nicht erteilt',
        vonAdmin: dsgvo.foto_von_admin || null,
    },
    {
        label: 'Werbeeinwilligung',
        wert: dsgvo.werbung,
        datum: dsgvo.werbung_datum,
        leerText: 'Nicht erteilt',
        vonAdmin: null,
    },
])

/* DEV-B4b: die zwei INTERNEN Einwilligungen, die die Verwaltung setzen darf
   (`mitglieder.admin_einwilligung_setzen`). Die Website-Einwilligung (BS-3a)
   fehlt hier ABSICHTLICH — der Server lehnt sie ab, sie gehoert der Person. */
const adminSchalter = computed(() => [
    { typ: 'datenschutz', label: 'Datenschutzerklärung akzeptiert', wert: dsgvo.datenschutz },
    { typ: 'foto', label: 'Foto-Einwilligung', wert: dsgvo.foto },
])

const einwilligungLaeuft = ref(false)
const einwilligungFehler = ref('')

/** ISO-Zeitpunkt → „09.11.2026, 14:05“; leer bleibt leer. */
function formatZeitpunkt(wert) {
    if (!wert) return ''
    // DSGVO-Protokoll liefert naive UTC-Zeitstempel (ZEIT-2) -> Ortszeit
    return serverZeitText(wert, {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
    }) || String(wert)
}

/** Setzt/widerruft eine interne Einwilligung (nur Verwaltung, nur POST). */
async function einwilligungSetzen(typ, erteilt) {
    if (einwilligungLaeuft.value) return
    einwilligungLaeuft.value = true
    einwilligungFehler.value = ''
    try {
        const antwort = await apiCall('diakronos.diakonos.api.mitglieder.admin_einwilligung_setzen', {
            mitglied_id: mitgliedId.value || getRouteParam('id'),
            typ,
            erteilt: !!erteilt,
        })
        const daten = antwort?.data ?? antwort
        if (daten && daten.success === false) throw new Error(daten.message || 'Nicht gespeichert')
        showToast(
            erteilt ? 'Einwilligung gesetzt — im Datenschutz-Protokoll vermerkt.' : 'Einwilligung widerrufen.',
            'success',
        )
        await loadMitglied()
    } catch (err) {
        console.error('[MitgliedDetail] Einwilligung setzen fehlgeschlagen:', err)
        einwilligungFehler.value = err?.message || 'Die Einwilligung konnte nicht geändert werden.'
        // Der Schalter zeigt wieder den gespeicherten Stand.
        await loadMitglied()
    } finally {
        einwilligungLaeuft.value = false
    }
}

/* UXD-R26: Gruppen erst laden, wenn der Reiter wirklich geöffnet wird — die
   Detailseite soll nicht bei jedem Aufruf eine zweite Anfrage stellen. Die
   Herkunft wird auf „gruppe“ oder „obergruppe“ abgebildet, damit die Anzeige
   den Unterschied macht, den der Server liefert (`source: ancestor_path`). */
const gruppen = ref([])
const gruppenLaedt = ref(false)
const gruppenFehler = ref('')
let gruppenGeladen = false

async function ladeGruppen() {
    if (gruppenGeladen || gruppenLaedt.value) return
    const id = mitgliedId.value
    if (!id) return
    gruppenLaedt.value = true
    gruppenFehler.value = ''
    try {
        const antwort = await apiCall('diakronos.diakonos.api.mitglieder.get_gruppen_for_mitglied', { mitglied_id: id })
        const daten = Array.isArray(antwort?.data) ? antwort.data : (Array.isArray(antwort) ? antwort : [])
        gruppen.value = daten.map(g => ({
            ...g,
            quelle: g.source === 'ancestor_path' ? 'obergruppe' : 'gruppe',
        }))
        gruppenGeladen = true
    } catch (e) {
        gruppenFehler.value = e?.message || 'Die Gruppen konnten nicht geladen werden.'
    } finally {
        gruppenLaedt.value = false
    }
}

function _fillEditForm(payload) {
    Object.assign(editForm, {
        vorname: payload.vorname || '',
        nachname: payload.nachname || '',
        email: payload.email || '',
        telefon: payload.telefonnummer || '',
        geburtstag: payload.geburtstag || '',
        status: payload.status || '',
        strasse: payload.straße || '',
        hausnummer: payload.nummer || '',
        plz: payload.postleitzahl || '',
        ort: payload.wohnort || '',
        geschlecht: payload.geschlecht || '',
        familienstand: payload.familienstand || '',
    })
    Object.assign(formFehler, { vorname: '', nachname: '', email: '' })
}

/** UXD-R24: Pflichtfelder + E-Mail-Format vor dem Senden pruefen. */
function _pruefeFormular() {
    let ok = true
    Object.assign(formFehler, { vorname: '', nachname: '', email: '' })
    // UX2f: dieselben Regeln und dieselben Texte wie am Feld (eine Quelle).
    formFehler.vorname = regelVorname(editForm.vorname)
    formFehler.nachname = regelNachname(editForm.nachname)
    formFehler.email = regelEmail(editForm.email)
    if (formFehler.vorname || formFehler.nachname || formFehler.email) ok = false
    return ok
}

/** UXD-R6: Das Geburtsdatum wird immer mitgesendet — ein leeres Feld loescht
 *  den Wert (der Server wandelt '' in NULL).
 *
 *  Befund 9 (P1-9b): Ein LEERER Status wurde als `''` mitgesendet. Beim
 *  Nicht-Admin löste das einen PermissionError aus, beim Admin setzte der
 *  Server still „Gast“ — eine stille Datenänderung. Ein leerer Status wird
 *  deshalb gar nicht erst gesendet. */
function _formDaten() {
    const daten = {
        vorname: (editForm.vorname || '').trim(),
        nachname: (editForm.nachname || '').trim(),
        email: (editForm.email || '').trim(),
        telefon: editForm.telefon,
        geburtstag: editForm.geburtstag || '',
        strasse: editForm.strasse,
        hausnummer: editForm.hausnummer,
        plz: editForm.plz,
        ort: editForm.ort,
        geschlecht: editForm.geschlecht,
        familienstand: editForm.familienstand,
    }
    const status = (editForm.status || '').trim()
    if (status) daten.status = status
    return daten
}

async function loadMitglied() {
    const id = mitgliedId.value
    // Die alte Lazy-Seite kann beim Wechsel kurz neu gemountet werden.
    // Ohne eigenen Routenscope gibt es hier nichts zu laden.
    if (!id) return
    loading.value = true
    error.value = null
    try {
        const response = await apiCall('diakronos.diakonos.api.mitglieder.get_mitglied_detail', { mitglied_id: id })
        const payload = response?.data ?? response

        if (!payload || typeof payload !== 'object') {
            throw new Error('Ungültige Daten vom Server')
        }

        mitglied.value = payload
        _fillEditForm(payload)
        // BEZH-UI: die Knopf-Flags kommen aus der Serverantwort.
        setzeBeziehungsRechte(response?.permissions)
        // CHAT-7a: den Chat-Treffer zur Person nachladen (Knopf „Nachricht
        // schreiben“) — erst mit dem Namen der Person, den nur die Detailantwort
        // kennt. Kein Blocker für die Seite: der Knopf erscheint, wenn er kommt.
        chatTreffer.value = null
        if (chatModulAn.value) chatTrefferLaden()
        // CHAT-7b-UI-b: die EIGENE Sperrliste — sie sagt, ob diese Person schon
        // gesperrt ist (der einzige Ort, an dem eine Sperre sichtbar ist).
        sperrErfolgText.value = ''
        sperrFehler.value = ''
        if (chatModulAn.value) sperrListeLaden()

        if (payload.dsgvo) {
            Object.assign(dsgvo, payload.dsgvo)
        }
    } catch (e) {
        console.error('[MitgliedDetail] load error:', e)
        error.value = aktionsfehler('laden', e)
    } finally {
        loading.value = false
    }
}

function startEdit() {
    _fillEditForm(mitglied.value || {})
    isEditing.value = true
    // UXD-R29: Grundstand erst jetzt merken — erst ab hier zaehlt „geaendert“.
    editSchutz.merken()
}

function cancelEdit() {
    isEditing.value = false
}

async function saveEdit() {
    if (isSaving.value) return
    // UXD-R24: Pflichtfelder/Format vor dem Senden pruefen; nichts senden,
    // wenn die Eingabe ungueltig ist.
    if (!_pruefeFormular()) {
        showToast('Bitte die markierten Felder prüfen', 'error')
        return
    }
    isSaving.value = true
    const idempotencyKey = generateIdempotencyKey()
    try {
        const id = getRouteParam('id')
        await apiCall('diakronos.diakonos.api.mitglieder.update_mitglied', {
            mitglied_id: id,
            data: JSON.stringify(_formDaten()),
        })
        showToast('Mitglied gespeichert', 'success')
        isEditing.value = false
        await loadMitglied()
    } catch (err) {
        if (err instanceof AuditConfirmationRequired) {
            const reason = await openConfirm(err.policy)
            if (!reason) {
                showToast('Abgebrochen', 'info')
                return
            }
            const id = getRouteParam('id')
            isSubmitting.value = true
            try {
                await apiCall('diakronos.diakonos.api.mitglieder.update_mitglied', {
                    mitglied_id: id,
                    data: JSON.stringify(_formDaten()),
                    __audit_confirmation: JSON.stringify({
                        policy_name: err.policy.policy_name,
                        reason: reason,
                        idempotency_key: idempotencyKey,
                    }),
                })
                showToast('Mitglied gespeichert', 'success')
                isEditing.value = false
                await loadMitglied()
            } finally {
                isSubmitting.value = false
            }
        } else {
            console.error('[MitgliedDetail] save error:', err)
            showToast(err.message || 'Speichern fehlgeschlagen', 'error')
        }
    } finally {
        isSaving.value = false
    }
}

function generateIdempotencyKey() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID()
    }
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)
}

/* ── AUSTRITT (A1/A4) ─────────────────────────────────────────────────────
   Zwei Wege, beide umkehrbar und beide nur fuer Administratoren. Der Server
   entscheidet ueber das Recht; hier wird nur gesendet und die Antwort
   angezeigt. Das endgueltige Loeschen (DSGVO) ist eine eigene Karte. */

// LOESCH-1: endgültig löschen (nur ohne Spuren; der Server entscheidet).
const loeschtLaeuft = ref(false)
async function endgueltigLoeschenFragen() {
    if (loeschtLaeuft.value) return
    const name = [mitglied.value?.vorname, mitglied.value?.nachname].filter(Boolean).join(' ') || 'diese Person'
    if (!await bestaetigen({
        titel: `${name} endgültig löschen?`,
        text: 'Person, Konto, Gruppenzugehörigkeiten und Rollen werden vollständig entfernt. Das lässt sich nicht rückgängig machen.',
        aktion: 'Endgültig löschen',
        gefahr: true,
    })) return
    loeschtLaeuft.value = true
    try {
        await endgueltigLoeschen(mitgliedId.value || getRouteParam('id'))
        isEditing.value = false
        showToast(`${name} wurde endgültig gelöscht.`, 'success')
        window.location.hash = '#/personen/liste'
    } catch (err) {
        console.error('[MitgliedDetail] Endgültig löschen fehlgeschlagen:', err)
        showToast(err?.message || 'Die Person konnte nicht gelöscht werden.', 'error')
    } finally {
        loeschtLaeuft.value = false
    }
}

async function austrittBestaetigen({ begruendung, datum }) {
    if (austrittLaeuft.value) return
    austrittLaeuft.value = true
    try {
        const antwort = await austrittErfassen(mitgliedId.value || getRouteParam('id'), begruendung, datum)
        austrittDialog.value = false
        showToast(
            antwort?.konto_deaktiviert
                ? 'Austritt erfasst: Das Konto ist deaktiviert und alle Sitzungen wurden beendet.'
                : 'Austritt erfasst.',
            'success',
        )
        await loadMitglied()
    } catch (err) {
        console.error('[MitgliedDetail] Austritt fehlgeschlagen:', err)
        showToast(err?.message || 'Der Austritt konnte nicht erfasst werden.', 'error')
    } finally {
        austrittLaeuft.value = false
    }
}

async function reaktivierenBestaetigen() {
    if (austrittLaeuft.value) return
    austrittLaeuft.value = true
    try {
        const antwort = await reaktivieren(mitgliedId.value || getRouteParam('id'))
        austrittDialog.value = false
        showToast(`Person ist wieder aktiv (Status „${antwort?.status || 'Mitglied'}“).`, 'success')
        await loadMitglied()
    } catch (err) {
        console.error('[MitgliedDetail] Reaktivieren fehlgeschlagen:', err)
        showToast(err?.message || 'Die Person konnte nicht reaktiviert werden.', 'error')
    } finally {
        austrittLaeuft.value = false
    }
}

/* ── BEZIEHUNGEN (DEV-B4a, Befund DMB-72325633c6b5) ──────────────────────
   Der Nachtrag (`Beziehung eintragen`) laeuft im Baustein `MitgliedBeziehungen` und
   meldet Erfolg ueber `geaendert` -> `loadMitglied`. Entfernen passiert hier,
   weil die Ruecknahme (UX2c) eine Seitenaufgabe ist: wegnehmen, Meldung mit
   „Rückgängig" zeigen — kein Bestaetigungsdialog (I2: umkehrbar). Die
   Ruecknahme traegt dieselbe Beziehung wieder ein; der Server legt die
   Gegenrichtung von selbst. Die Zeile nennt die Person mit Namen, damit
   niemand raten muss, was verschwindet. */
async function beziehungEntfernen(b) {
    if (beziehungLaeuft.value) return
    const id = mitgliedId.value || getRouteParam('id')
    const personName = b?.beziehung_zu_name || b?.beziehung_zu || 'die Person'
    const art = b?.beziehungstyp || 'Beziehung'
    beziehungLaeuft.value = true
    try {
        const antwort = await apiCall('diakronos.diakonos.api.beziehungen.remove_beziehung', {
            mitglied_id: id,
            beziehung_name: b?.name,
        })
        await loadMitglied()
        const rueck = antwort?.wiederherstellbar || {}
        await mitRueckgaengig({
            beschreibung: `„${art}“ zu ${personName} entfernt`,
            zurueck: () => apiCall('diakronos.diakonos.api.beziehungen.add_beziehung', {
                mitglied_id: id,
                person_id: rueck.beziehung_zu || b?.beziehung_zu,
                beziehungsart: rueck.beziehungsart || art,
            }),
            danach: loadMitglied,
            erfolg: `„${art}“ zu ${personName} wieder eingetragen.`,
        })
    } catch (err) {
        console.error('[MitgliedDetail] Beziehung entfernen fehlgeschlagen:', err)
        showToast(err?.message || 'Die Beziehung konnte nicht entfernt werden.', 'error')
        await loadMitglied()
    } finally {
        beziehungLaeuft.value = false
    }
}

async function widerrufEinwilligung() {
    if (!await bestaetigen({ titel: 'Alle Einwilligungen widerrufen?', text: 'Alle gespeicherten Einwilligungen dieser Person werden widerrufen. Das Mitglied wird nicht gelöscht.', aktion: 'Alle widerrufen', gefahr: true })) return
    const idempotencyKey = generateIdempotencyKey()
    try {
        const id = getRouteParam('id')
        await apiCall('diakronos.diakonos.api.mitglieder.widerruf_einwilligung', { mitglied_id: id })
        showToast('Einwilligungen widerrufen', 'success')
        await loadMitglied()
    } catch (err) {
        if (err instanceof AuditConfirmationRequired) {
            const reason = await openConfirm(err.policy)
            if (!reason) {
                showToast('Abgebrochen', 'info')
                return
            }
            const id = getRouteParam('id')
            isSubmitting.value = true
            try {
                await apiCall('diakronos.diakonos.api.mitglieder.widerruf_einwilligung', {
                    mitglied_id: id,
                    __audit_confirmation: JSON.stringify({
                        policy_name: err.policy.policy_name,
                        reason: reason,
                        idempotency_key: idempotencyKey,
                    }),
                })
                showToast('Einwilligungen widerrufen', 'success')
                await loadMitglied()
            } finally {
                isSubmitting.value = false
            }
        } else {
            console.error('[MitgliedDetail] widerruf error:', err)
            showToast(err.message || 'Widerruf fehlgeschlagen', 'error')
        }
    }
}

// UXD-R29: fragt beim Wegnavigieren (Zurück-Taste, Seitenleiste) nach, wenn
// das Bearbeiten-Formular offen ist und ungespeicherte Eingaben enthält.
// `isEditing` in `lesen()` ist Absicht: ohne offenes Formular gibt es nichts
// zu verlieren, also auch keine Rückfrage.
const editSchutz = useFormularSchutz(
    () => (isEditing.value ? editForm : null),
    () => isSaving.value || isSubmitting.value,
)
useVerlassenSchutz(editSchutz)

onMounted(loadMitglied)
</script>

<style scoped>
.md-tabs { margin-bottom: var(--sp-5); }
/* CHAT-7a: die Karte „Nachricht“ am Personenprofil — Knopf + eine ruhige
   Zeile. Keine eigene Farbe: es ist eine gewöhnliche Karte. */
.md-chat { display: flex; flex-direction: column; align-items: flex-start; gap: var(--sp-2); }
.md-chat-hinweis { margin: 0; font-size: var(--fs-12); color: var(--muted); }
.md-chat-fehler { margin: 0; font-size: var(--fs-12); color: var(--danger-ink, var(--text)); }
.md-zustand { padding: var(--sp-6); text-align: center; color: var(--muted); }
.md-muted { color: var(--muted); margin: 0; }

.md-zeile {
    display: flex;
    justify-content: space-between;
    gap: var(--sp-4);
    padding: var(--sp-3) 0;
    border-bottom: 1px solid var(--line);
}
.md-zeile:last-child { border-bottom: none; }
.md-label { font-weight: 500; color: var(--muted); }
.md-wert { color: var(--text); text-align: right; }

/* UXD-R9: Am Handy liefen die Bearbeiten-Formulare von Mitglied und Profil
   über den Rand; „Nr.“ war abgeschnitten. Ursache: `.md-strasse .dk-ui-eingabe
   {flex:1}` überstimmte `.md-nr{flex:0 0 70px}`, und ein Flex-Kind ohne
   `min-width:0` kann nicht unter seine Inhaltsbreite schrumpfen. Beides wird
   hier korrigiert; die spezifischere Regel gewinnt wieder gegen `flex:1`. */
.md-strasse { display: flex; gap: var(--sp-2); }
.md-strasse .md-nr,
.md-strasse .dk-ui-eingabe.md-nr { flex: 0 0 70px; }
.md-strasse .dk-ui-eingabe { min-width: 0; }

.edit-form { padding-top: var(--sp-1); }
.edit-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-4); }
.edit-field-full { grid-column: 1 / -1; }
/* UXD-R9: eine Spalte am Handy; `minmax(0,1fr)` laesst die Felder
   mitschrumpfen statt die Karte zu sprengen. */
@media (max-width: 600px) {
    .edit-grid { grid-template-columns: minmax(0, 1fr); }
}

.md-liste { display: flex; flex-direction: column; gap: var(--sp-3); }

.md-beziehung {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-3);
    padding: var(--sp-3);
    background: var(--surface-2);
    border-radius: var(--radius);
}
.md-beziehung-name { font-weight: 500; color: var(--text); }
.md-einwilligung-titel { margin: 0; font-weight: 500; color: var(--text); }
/* DEV-B4b: Herkunft + Schalter der Verwaltung — Fläche statt Rahmen. */
.md-herkunft { font-size: var(--fs-sm); }
.md-einwilligung-setzen {
    display: flex;
    flex-direction: column;
    gap: var(--sp-2);
    padding: var(--sp-4);
    background: var(--surface-2);
    border-radius: var(--radius);
}
.md-schalter {
    display: flex;
    align-items: center;
    gap: var(--sp-2);
    min-height: var(--control-h);
    cursor: pointer;
    font-size: var(--fs);
    color: var(--text);
}
/* Das Kästchen ist ein Symbol auf der Textlinie: es darf NICHT mitschrumpfen,
   und der Text bricht bei schmaler Breite um statt unter das Kästchen. */
.md-schalter input {
    flex: 0 0 auto;
    width: 16px;
    height: 16px;
    margin: 0;
    accent-color: var(--primary);
    cursor: inherit;
}
.md-ausschluss-hinweis { margin-top: var(--sp-3); font-size: var(--fs-sm); }
</style>
