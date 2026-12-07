<template>
  <div class="dk-screen dk-screen-wide dk-screen-enter">

    <DkPageHeader :title="titel" :krumen="[{ text: 'Dienstpläne', href: '#/dienste/dienstplaene' }, { text: 'Vorlagen', href: '#/dienste/vorlagen' }]">
      <template #actions>
      <div class="dk-screen-actions">
        <DkButton
          variant="secondary"
          size="md"
          as="a"
          href="#/dienste/vorlagen"
        >Zur Liste</DkButton>
        <DkButton
          variant="primary"
          size="md"
          v-if="darfVorlageBearbeiten && !laden" :disabled="speichert || !!jsonFehler" @click="speichernOffen = true"
          data-test="pr-pe-speichern"
        >{{ speichernText }} …</DkButton>
      </div>
      </template>
    </DkPageHeader>
      <!-- VORL-S1 (Manuel 07.12.): der Kopf sagt IMMER, was Speichern tut —
           neu anlegen oder eine weitere Version der bestehenden Vorlage. -->
      <p class="dk-screen-sub pr-pe-zustandszeile" :data-zustand="zustand" data-test="pr-pe-zustand">
        <template v-if="zustand === 'neu'">
          <span class="dk-badge dk-badge-success">Neue Vorlage</span>
          <span class="pr-pe-meta">{{ definition.name ? `wird als „${definition.name}“ neu angelegt` : 'gib ihr unter „Name“ einen Namen' }}</span>
        </template>
        <template v-else-if="zustand === 'kollision'">
          <span class="dk-badge dk-badge-warning">Name vergeben</span>
          <span class="pr-pe-meta">„{{ vorhandeneKennungName }}“ gibt es schon — siehe unten</span>
        </template>
        <template v-else>
          <span class="dk-badge">Bestehende Vorlage</span>
          <span class="pr-pe-meta">
            Speichern legt Version {{ naechsteVersion }} an<template v-if="aktuelleVersion">; Version {{ aktuelleVersion.versionsnummer }} (gültig ab {{ datumText(aktuelleVersion.gueltig_ab, false) }}) bleibt für vergangene Termine</template>
          </span>
        </template>
        <span v-if="dirty" class="dk-badge dk-badge-warning">ungesicherte Änderungen</span>
      </p>

    <DkSkelett v-if="skelettSichtbar" form="zeilen" :anzahl="8" text="Planvorlage wird geladen …" />

    <div v-else-if="seitenFehler.length" class="pr-pe-zustand pr-pe-zustand--fehler">
      <PrMeldungen :meldungen="seitenFehler" />
      <DkButton
        variant="secondary"
        size="md"
        as="a"
        href="#/dienste/vorlagen"
      >Zurück zur Liste</DkButton>
    </div>

    <template v-else>
      <!-- PLAN-M1: Hinweis am Handy (nur schmal + Bearbeitungsrecht + nicht
           geschlossen). Sperrt nichts — Ansehen bleibt vollständig möglich. -->
      <PrHandyHinweis
        :sichtbar="handyHinweisZeigen"
        :darf-bearbeiten="darfVorlageBearbeiten"
        @geschlossen="handyHinweisSchliessen"
      />

      <!-- ST1: gemerkter Entwurf — wiederherstellen oder verwerfen. -->
      <div v-if="entwurfFrage" class="pr-pe-entwurf dk-card" data-test="pr-pe-entwurf-frage">
        <p class="pr-pe-entwurf-text">Es gibt einen gemerkten Entwurf dieser Planvorlage (lokale, ungespeicherte Änderungen). Entwurf wiederherstellen?</p>
        <div class="pr-pe-entwurf-aktionen">
          <DkButton
            variant="primary"
            size="md"
            data-test="pr-pe-entwurf-wiederherstellen" @click="entwurfFortsetzen"
          >Entwurf wiederherstellen</DkButton>
          <DkButton
            variant="ghost"
            size="md"
            data-test="pr-pe-entwurf-verwerfen" @click="entwurfVerwerfen"
          >Verwerfen</DkButton>
        </div>
      </div>

      <!-- Reiter: Formular · JSON · Probelauf -->
      <div class="dk-tab-list pr-pe-tabs" role="tablist" aria-label="Bearbeitungsweise">
        <button
          v-for="r in REITER" :key="r.wert" type="button" role="tab"
          class="dk-tab" :class="{ 'is-active': reiter === r.wert }"
          :aria-selected="reiter === r.wert ? 'true' : 'false'"
          @click="reiterWechseln(r.wert)"
        >{{ r.name }}</button>
      </div>

      <!-- Prüfstand immer sichtbar -->
      <!-- UX2d3b (Review UX2d3a/B): Prüfung zeigt den Umriss, keinen Satz. -->
      <DkSkelett v-if="prueftLaeuft" kurz form="zeilen" :anzahl="2" text="Eingaben werden geprüft" />
      <PrMeldungen v-else-if="pruefMeldungen.length" :meldungen="pruefMeldungen" zusammenfassung />
      <div v-else-if="pruefStand === 'ok'" class="pr-pe-pruefstatus pr-pe-pruefstatus--ok" role="status">Keine Beanstandungen — die Definition ist gültig.</div>

      <!-- UX-C3a: Sprungleiste (links) · Formular (Mitte) · Erklärspalte
           (rechts, erst ab 1200 px). Unter 900 px wird die Sprungliste zur
           waagerechten Leiste.
           Das Raster gilt NUR für den Formular-Reiter: JSON und Probelauf
           sind eigene Flächen über die volle Breite (im Review landeten sie
           in der 190-px-Spalte, weil das Raster sie mit umschloss). -->
      <div
        v-if="reiter === 'formular'"
        class="pr-pe-raster" :class="{ 'pr-pe-raster--mit-vorschau': vorschauDaneben }"
        data-test="pr-pe-raster"
      >
        <PrSprungleiste
          :aktiv="aktiverAbschnittId"
          :definition="definition"
          @springen="springen"
        />

        <div class="pr-pe-form">
        <!-- UXP-R5: Kennung gehört schon einer Vorlage -> nicht still überschreiben. -->
        <div v-if="zustand === 'kollision'" class="pr-pe-kollision dk-card" data-test="pr-pe-kennung-kollision">
          <p class="pr-pe-kollision-text">
            <strong>„{{ vorhandeneKennungName }}“ gibt es schon.</strong>
            Was möchtest du tun?
          </p>
          <div class="pr-pe-kollision-wahl">
            <DkButton variant="secondary" size="md" as="a" :href="bestehendeRoute" data-test="pr-pe-kollision-bestehende">Bestehende Vorlage bearbeiten</DkButton>
            <span class="pr-pe-meta">oder oben unter „Name“ einen eigenen Namen vergeben — dann entsteht eine neue Vorlage.</span>
          </div>
          <label class="pr-pe-checkbox">
            <input type="checkbox" v-model="kollisionBestaetigt" />
            Diesen Entwurf als neue Version von „{{ vorhandeneKennungName }}“ speichern.
          </label>
        </div>
        <!-- VORL-S2: der Steckbrief sagt in vier Sätzen, was die Vorlage tut. -->
        <PrSteckbrief :definition="definition" :gruppen="gruppenAuswahl" :aktiv="aktiverAbschnittId" @aendern="springen" />

        <section :id="zielId('grunddaten')" class="pr-pe-abschnitt" :data-abschnitt="zielId('grunddaten')">
          <h2 class="pr-pe-titel">Name<PrHilfe id="grunddaten" /></h2>
          <div class="pr-pe-zeile">
            <!-- VORL-UX2: eingegeben wird der Name; die Kennung folgt ihm bis
                 zum ersten Speichern und steht klein daneben. -->
            <label class="pr-pe-label pr-pe-label--nk">Name
              <PrNameKennung
                v-model:name="definition.name" v-model:kennung="definition.id"
                platzhalter="Chorplan" kennung-platzhalter="chorplan"
                name-label="Name der Planvorlage" kennung-label="Kennung der Planvorlage"
              />
              <PrPfadMeldungen :meldungen="pruefMeldungen" pfad="name" />
              <PrPfadMeldungen :meldungen="pruefMeldungen" pfad="id" />
            </label>
            <label class="pr-pe-label">Dienstbereich
              <!-- UXP-R9: Auswahlliste statt Freitext; findet die Kochbuch-Bereiche
                   keine Entsprechung, bleibt der eingetragene Wert wählbar.
                   UX-C3b: das ⓘ erklärt den Begriff (Text aus dem Glossar). -->
              <span class="pr-pe-mit-info">
                <select v-if="bereichOptionen.length" v-model="definition.bereich" class="dk-form-select">
                  <option value="">— keinen Bereich —</option>
                  <option v-for="b in bereichOptionen" :key="b.kennung" :value="b.kennung">{{ b.name }}</option>
                  <option v-if="unbekannterBereich" :value="definition.bereich">{{ definition.bereich }} (nicht vorhanden)</option>
                </select>
                <input v-else v-model="definition.bereich" type="text" class="dk-form-input" placeholder="Chor" />
                <PrInfo id="dienstbereich" />
              </span>
              <span v-if="definition.bereich && !bereichBekannt" class="pr-pe-hilfe pr-pe-hilfe--warnung">
                Diesen Dienstbereich gibt es in der Gemeinde nicht. Wähle einen vorhandenen Bereich.
              </span>
              <PrPfadMeldungen :meldungen="pruefMeldungen" pfad="bereich" />
            </label>
          </div>
          <label class="pr-pe-label">Beschreibung
            <textarea v-model="definition.beschreibung" rows="2" class="dk-form-textarea" placeholder="Was regelt dieser Planvorlage?"></textarea>
            <PrPfadMeldungen :meldungen="pruefMeldungen" pfad="beschreibung" />
          </label>
        </section>

        <!-- VORL-S2: ab hier EIN Schritt zur Zeit (Wann? → Wer? → Was? → Wie
             einteilen? → Wie sieht es aus?). Termine und Felder wohnen im
             selben Baustein; `teil` zeigt den Teil des Schritts. -->
        <section v-show="schritt === 'termine' || schritt === 'felder'" :id="zielId('termine')" class="pr-pe-abschnitt" :data-abschnitt="zielId('termine')">
          <h2 v-show="schritt === 'termine'" class="pr-pe-titel">Wann?<PrHilfe id="termine" /></h2>
          <!-- UX-C3a: das Sprungziel „Felder“ sitzt am Feld-Teil INNERHALB des
               Bausteins (Zwischenüberschrift „Felder pro Termin“) — nicht
               hinter dem ganzen Block, sonst landete man bei „Anlässe“. -->
          <PrReihenEditor
            :definition="definition" :kontext="kontext" :meldungen="pruefMeldungen"
            :felder-anker="zielId('felder')" :teil="schritt === 'felder' ? 'felder' : 'termine'"
          />
        </section>

        <section v-show="schritt === 'wer'" :id="zielId('wer')" class="pr-pe-abschnitt" :data-abschnitt="zielId('wer')">
          <h2 class="pr-pe-titel">Wer?<PrHilfe id="personenpool" /></h2>
          <!-- ST3: Gruppenbindung (Personenpool) — nur Admin/Bereichsverantwortung
               aendert die Vorlage; die Liste liefert einrichten_rechte. -->
          <div class="pr-pe-abschnitt-teil">
            <h3 class="pr-pe-unter-titel">Personen aus Gruppen</h3>
            <p v-if="!gruppenAuswahl.length" class="pr-pe-leer">Keine Gruppen vorhanden.</p>
            <div v-else class="pr-pe-chips">
              <label v-for="g in gruppenAuswahl" :key="g.kennung" class="pr-pe-chip">
                <input type="checkbox" :checked="gewaehlteGruppen.includes(g.kennung)"
                       @change="gruppeToggle(g.kennung, $event.target.checked)" />
                {{ g.name }}
              </label>
            </div>
            <!-- UXP-R10: veraltete Gruppenbindungen sichtbar machen und entfernen. -->
            <div v-if="unbekannteGruppen.length" class="pr-pe-hinweis pr-pe-hinweis--warnung" data-test="pr-pe-unbekannte-gruppen">
              <p class="pr-pe-hinweis-text">
                Diese Gruppenbindungen existieren in der Gemeinde nicht mehr und
                wirken als leerer Personenpool:
              </p>
              <ul class="pr-pe-unbekannte-liste">
                <li v-for="k in unbekannteGruppen" :key="k">
                  <span class="pr-pe-unbekannte-kennung">{{ gruppenName(k) }}</span>
                  <DkButton
                    variant="ghost"
                    size="md"
                    @click="gruppeToggle(k, false)"
                  >entfernen</DkButton>
                </li>
              </ul>
            </div>
            <label v-if="gewaehlteGruppen.length" class="pr-pe-checkbox">
              <input type="checkbox" :checked="definition.inkl_untergruppen === true"
                     @change="inklUntergruppenSetzen($event.target.checked)" />
              Auch Mitglieder der Untergruppen einbeziehen
            </label>
            <PrPfadMeldungen :meldungen="pruefMeldungen" pfad="gruppen" />
            <PrPfadMeldungen :meldungen="pruefMeldungen" pfad="inkl_untergruppen" />
          </div>
          <!-- VORL-S3: wer welche Eigenschaft hat — hier anlegen und zuweisen. -->
          <PrPersonenTabelle :definition="definition" :plantyp="gespeicherterPlantyp" :stand="grundstand" />
        </section>

        <section v-show="schritt === 'termine'" :id="zielId('anlaesse')" class="pr-pe-abschnitt" :data-abschnitt="zielId('anlaesse')">
          <h2 class="pr-pe-titel">Besondere Termine<PrHilfe id="anlaesse" /></h2>
          <p v-if="!anlaesse.length" class="pr-pe-leer">Keine Anlässe — jeder Termin hat dieselbe Struktur.</p>
          <div v-for="(a, ai) in anlaesse" :key="ai" class="pr-pe-anlass">
            <div class="pr-pe-zeile">
              <label class="pr-pe-label pr-pe-label--nk">Name
                <PrNameKennung
                  v-model:name="a.name" v-model:kennung="a.id"
                  platzhalter="Abendmahl" kennung-platzhalter="abendmahl"
                  name-label="Name des Anlasses" kennung-label="Kennung des Anlasses"
                />
                <PrPfadMeldungen :meldungen="pruefMeldungen" :pfad="'anlaesse/' + ai + '/name'" />
                <PrPfadMeldungen :meldungen="pruefMeldungen" :pfad="'anlaesse/' + ai + '/id'" />
              </label>
              <DkButton
                variant="ghost"
                size="md"
                aria-label="Anlass entfernen" @click="anlaesse.splice(ai, 1)"
              >✕</DkButton>
            </div>

            <h5 class="pr-pe-unter-titel">Welche Felder entfallen bei diesem Anlass? (ohne)</h5>
            <div class="pr-pe-chips">
              <label v-for="fid in topFeldIds" :key="fid" class="pr-pe-chip">
                <input type="checkbox" :checked="wirkungOhne(a).includes(fid)" @change="ohneToggle(a, fid, $event.target.checked)" />
                {{ fid }}
              </label>
            </div>

            <PrPfadMeldungen :meldungen="pruefMeldungen" :pfad="'anlaesse/' + ai + '/wirkung/ohne'" />
            <h5 class="pr-pe-unter-titel">Zusätzliche Felder, die nur bei diesem Anlass erscheinen (mit)</h5>
            <PrFelderEditor
              v-if="Array.isArray(a.wirkung?.mit)"
              :felder="a.wirkung.mit" :kontext="kontext" :gruppen-modus="true"
              :meldungen="pruefMeldungen" :basis-pfad="'anlaesse/' + ai + '/wirkung/mit/'"
            />
            <div class="pr-pe-zeile">
              <DkButton
                variant="ghost"
                size="md"
                v-if="!Array.isArray(a.wirkung?.mit)" @click="wirkungAnlegen(a); a.wirkung.mit = []"
              >+ Zusatzfelder anlegen</DkButton>
              <DkButton
                variant="ghost"
                size="md"
                v-else @click="a.wirkung.mit = undefined"
              >Zusatzfelder entfernen</DkButton>
            </div>

            <h5 class="pr-pe-unter-titel">Eigene Regeln nur bei diesem Anlass</h5>
            <PrRegelnEditor
              v-if="Array.isArray(a.wirkung?.regeln)"
              :regeln="a.wirkung.regeln" :bausteine="regelBausteine" :kontext="kontext"
              :meldungen="pruefMeldungen" :basis-pfad="'anlaesse/' + ai + '/wirkung/regeln'"
            />
            <div class="pr-pe-zeile">
              <DkButton
                variant="ghost"
                size="md"
                v-if="!Array.isArray(a.wirkung?.regeln)" @click="wirkungAnlegen(a); a.wirkung.regeln = []"
              >+ Anlassregeln anlegen</DkButton>
              <DkButton
                variant="ghost"
                size="md"
                v-else @click="a.wirkung.regeln = undefined"
              >Anlassregeln entfernen</DkButton>
            </div>

            <h5 class="pr-pe-unter-titel">Wirkung nur unter Bedingung</h5>
            <PrKnotenEditor v-if="istKnoten(a.wirkung?.bedingung)" :knoten="a.wirkung.bedingung" modus="bedingung" :kontext="kontext" />
            <PrPfadMeldungen :meldungen="pruefMeldungen" :pfad="'anlaesse/' + ai + '/wirkung/bedingung'" />
            <div class="pr-pe-zeile">
              <DkButton
                variant="ghost"
                size="md"
                v-if="!istKnoten(a.wirkung?.bedingung)" @click="wirkungAnlegen(a); a.wirkung.bedingung = { anlass: '' }"
              >+ Bedingung anlegen</DkButton>
              <DkButton
                variant="ghost"
                size="md"
                v-else @click="a.wirkung.bedingung = undefined"
              >Bedingung entfernen</DkButton>
            </div>
          </div>
          <DkButton
            variant="secondary"
            size="md"
            @click="anlaesse.push({ id: '', name: '' })"
          >+ Anlass anlegen</DkButton>
        </section>

        <section v-show="schritt === 'regeln'" :id="zielId('regeln')" class="pr-pe-abschnitt" :data-abschnitt="zielId('regeln')">
          <h2 class="pr-pe-titel">Wie einteilen?<PrHilfe id="regeln" /></h2>
          <PrRegelnEditor :regeln="regeln" :bausteine="regelBausteine" :kontext="kontext" :meldungen="pruefMeldungen" />
          <p v-if="!Object.keys(regelBausteine).length" class="pr-pe-hinweis">
            Die Baustein-Registry wird noch nachgeladen — die Formularfelder der
            Regeln erscheinen, sobald die Definition der Bausteine da ist.
          </p>
        </section>

        <section v-show="schritt === 'ansichten'" :id="zielId('ansichten')" class="pr-pe-abschnitt" :data-abschnitt="zielId('ansichten')">
          <h2 class="pr-pe-titel">Wie sieht es aus?<PrHilfe id="ansichten" /></h2>
          <PrAnsichtenEditor :ansichten="ansichten" :definition="definition" :meldungen="pruefMeldungen" :vorschau-darunter="!vorschauDaneben" />
        </section>

        <div class="pr-pe-schritte" data-test="pr-pe-schritte">
          <DkButton v-if="nachbarSchritt(schritt, -1)" variant="secondary" size="md" data-schritt="zurueck" @click="springen(nachbarSchritt(schritt, -1))">Zurück</DkButton>
          <DkButton v-if="nachbarSchritt(schritt, 1)" variant="secondary" size="md" data-schritt="weiter" @click="springen(nachbarSchritt(schritt, 1))">Weiter: {{ schrittName(nachbarSchritt(schritt, 1)) }}</DkButton>
        </div>

        <!-- VORL-UX3: Fachteile stehen eingeklappt am Ende. Meldet die
             Prüfung dort etwas, klappt der Block von selbst auf. -->
        <details class="pr-pe-erweitert" :open="erweitertOffen" @toggle="erweitertOffen = $event.target.open">
          <summary class="pr-pe-erweitert-kopf">Erweitert: Parameter, Angaben, Listen, Rollen, Versionen</summary>
          <section id="pr-pe-deklarationen" class="pr-pe-abschnitt">
            <PrDeklarationenEditor :definition="definition" :kontext="kontext" :meldungen="pruefMeldungen" />
          </section>
          <section class="pr-pe-abschnitt">
            <h2 class="pr-pe-titel">Versionen<PrHilfe id="versionen" /></h2>
            <p v-if="!versionen.length" class="pr-pe-leer">Diese Definition wurde noch nie gespeichert.</p>
            <ul v-else class="pr-pe-versionen">
              <li v-for="v in versionen.slice().reverse()" :key="v.id" class="pr-pe-version">
                <span class="pr-pe-version-haupt">Version {{ v.versionsnummer }} · gültig ab {{ datumText(v.gueltig_ab, false) }}</span>
                <span class="pr-pe-version-neben">
                  <span v-if="v.erstellt_von" class="dk-badge">{{ v.erstellt_von }}</span>
                  <span v-if="v.kommentar" class="pr-pe-version-kommentar">{{ v.kommentar }}</span>
                </span>
              </li>
            </ul>
          </section>
        </details>
        </div>

        <!-- VORL-UX4: bei genug Breite wächst der Plan neben dem Formular
             mit; sonst steht die Vorschau unter jeder Ansicht. -->
        <aside v-if="vorschauDaneben" class="pr-pe-vorschau" data-test="pr-pe-vorschau" aria-label="Vorschau des Plans">
          <label v-if="ansichten.length > 1" class="pr-pe-vorschau-wahl">Ansicht
            <select v-model.number="vorschauAnsicht" class="dk-form-select">
              <option v-for="(a, i) in ansichten" :key="i" :value="i">{{ a.name || ansichtArtName(a.art) }}</option>
            </select>
          </label>
          <PrVorschau :ansicht="ansichten[vorschauAnsicht] || ansichten[0] || null" :fehler-in-vorlage="pruefFehler.length > 0" />
        </aside>
      </div>

      <!-- JSON: synchron und verlustfrei (eigene Fläche, volle Breite) -->
      <div v-else-if="reiter === 'json'" class="pr-pe-json">
        <p class="pr-pe-json-kopf">JSON<PrHilfe id="json" /></p>
        <PrMeldungen v-if="jsonFehler" :meldungen="[{ stufe: 'fehler', meldung: jsonFehler, hinweis: 'Der Text bleibt erhalten — bitte korrigieren.' }]" />
        <textarea
          v-model="jsonTextRoh" rows="26" class="dk-form-textarea pr-pe-jsonfeld" id="pr-pe-json"
          spellcheck="false" aria-label="Definition als JSON"
          @input="jsonUebernehmen"
        ></textarea>
      </div>

      <!-- Probelauf (Parent-Komponente, API trockenlauf; volle Breite) -->
      <div v-else-if="reiter === 'probelauf'" class="pr-pe-probe" id="pr-pe-probelauf">
        <Probelauf :definition="definition" />
      </div>
    </template>

    <BedarfDialog v-model="bedarfOffen" :bedarf="bedarfListe" @einrichten="stammdatenOeffnen" />

    <!-- ST1: Stammdaten im Seitenpanel (Entwurf des Editors bleibt erhalten). -->
    <PrStammdatenPanel
      v-model="stammdatenPanelOffen"
      :plantyp="definition.id"
      titel="Stammdaten pflegen"
      untertitel="Personen und Listen ergänzen — dann zurück zur Planvorlage."
      @geschlossen="stammdatenPanelGeschlossen"
    />
    <!-- Speichern: neue Version mit Pflichtangaben -->
    <DkModal variant="planrahmen" v-model="speichernOffen" :title="speichernText">
      <!-- OP-UI-23: <form @submit.prevent> — Enter im Feld speichert. -->
      <form class="pr-pe-speichern" @submit.prevent="speichern">
        <button type="submit" class="pr-pe-sr-submit" tabindex="-1" aria-hidden="true"></button>

        <!-- UXP-R12: ehrlicher Dialogtext + Zahl der betroffenen Termine. -->
        <p class="pr-pe-hinweis">
          Vergangene Termine behalten ihre alte Struktur. Bereits angelegte Termine
          <strong>ab dem Stichtag</strong> werden auf die neue Version umgebunden —
          das betrifft die unten genannte Zahl.
        </p>
        <p v-if="auswirkung" class="pr-pe-hinweis" data-test="pr-pe-auswirkung">
          Ab {{ datumText(gueltigAb, false) }} sind
          <strong>{{ auswirkung.termine }}</strong> Termine in
          <strong>{{ auswirkung.plaene }}</strong> Plänen betroffen.
        </p>
        <PrMeldungen v-if="speichernFehler.length" :meldungen="speichernFehler" />
        <PrMeldungen v-if="pruefFehler.length" :meldungen="pruefFehler" />
        <label class="pr-pe-label">Ab welchem Tag gilt diese Version? (Pflicht)
          <input v-model="gueltigAb" type="date" class="dk-form-input" :aria-invalid="!!speichernFeldFehler.gueltigAb" @change="auswirkungLaden" />
          <span v-if="speichernFeldFehler.gueltigAb" role="alert" class="dk-form-error">{{ speichernFeldFehler.gueltigAb }}</span>
        </label>
        <label class="pr-pe-label">Was hat sich geändert? (Pflicht)
          <textarea v-model="kommentar" rows="3" class="dk-form-textarea" :aria-invalid="!!speichernFeldFehler.kommentar" placeholder="z. B. Drittes Lied optional gemacht"></textarea>
          <span v-if="speichernFeldFehler.kommentar" role="alert" class="dk-form-error">{{ speichernFeldFehler.kommentar }}</span>
        </label>
      </form>
      <template #footer>
        <DkButton
          variant="secondary"
          @click="speichernOffen = false"
        >Abbrechen</DkButton>
        <DkButton
          variant="primary"
          :disabled="speichert"
          @click="speichern"
        >{{ speichert ? 'Wird gespeichert …' : 'Version speichern' }}</DkButton>
      </template>
    </DkModal>
  </div>
</template>

<script setup>
import DkPageHeader from '../../components/ui/DkPageHeader.vue'
/**
 * Plantyp-Editor (UI2): vollständiges Formular statt JSON-only.
 *
 * - Formular-Reiter: Grunddaten, Termine/Felder (Kurzform oder mehrere,
 *   ggf. abgeleitete Reihen), Anlässe mit Wirkung, Deklarationen
 *   (Parameter/Merkmale/Sammlungen/Rollen), Regeln aus der
 *   Baustein-Registry, Ansichten mit Formatvorschau.
 * - JSON-Reiter: synchron und verlustfrei in beide Richtungen.
 * - Probelauf-Reiter: trockener Lauf ohne Speichern.
 *
 * Route: '#/planrahmen/einrichten/neu' (neu, ggf. mit sessionStorage-Vorlage
 * 'pr-editor-vorlage' = Kochbuchkennung) oder '#/planrahmen/einrichten/<id>'.
 * Emits: 'gespeichert' mit { plantyp, version }. Exposed: gespeicherteTypId.
 */
import { ref, computed, watch, onMounted, onUnmounted, provide } from 'vue'
import { getRouteParam, onBeforeEach } from '../../router.js'
import { usePlanrahmen, fehlerMeldungen, datumText, anzeigeUebernehmen } from '../../composables/usePlanrahmen.js'
import { useEntwurf } from '../../composables/useEntwurf.js'
import { showToast } from '../../composables/useToast.js'
import { bestaetigen } from '../../composables/useBestaetigen.js'
import { useHandyHinweis, hinweisZeigen, istHandyHinweisLage, handyHinweisLage } from '../../composables/handyHinweis.mjs'
// DEV-B6: EINE Quelle der Handy-Lage (identisch mit dem Token und App.vue).
import { HANDY_LAGE_ABFRAGE } from '../../composables/handyLageAbfrage.mjs'
import DkModal from '../../components/DkModal.vue'
import DkSkelett from '../../components/ui/DkSkelett.vue'
import { useLadeSkelett } from '../../composables/useLadeSkelett.js'
import PrMeldungen from '../../components/planrahmen/PrMeldungen.vue'
import PrPfadMeldungen from '../../components/planrahmen/PrPfadMeldungen.vue'
import PrReihenEditor from '../../components/planrahmen/PrReihenEditor.vue'
import PrFelderEditor from '../../components/planrahmen/PrFelderEditor.vue'
import PrKnotenEditor from '../../components/planrahmen/PrKnotenEditor.vue'
import PrDeklarationenEditor from '../../components/planrahmen/PrDeklarationenEditor.vue'
import PrRegelnEditor from '../../components/planrahmen/PrRegelnEditor.vue'
import PrAnsichtenEditor from '../../components/planrahmen/PrAnsichtenEditor.vue'
import Probelauf from '../../components/planrahmen/Probelauf.vue'
import PrHilfe from '../../components/planrahmen/PrHilfe.vue'
import PrNameKennung from '../../components/planrahmen/PrNameKennung.vue'
import { GESPEICHERTE_KENNUNGEN, kennungenAus } from '../../components/planrahmen/namekennung.mjs'
import { VORLAGE_ORT } from '../../components/planrahmen/listenpflege.mjs'
import PrHandyHinweis from '../../components/planrahmen/PrHandyHinweis.vue'
import BedarfDialog from '../../components/planrahmen/BedarfDialog.vue'
import PrStammdatenPanel from '../../components/planrahmen/PrStammdatenPanel.vue'
import PrSprungleiste from '../../components/planrahmen/PrSprungleiste.vue'
import PrVorschau from '../../components/planrahmen/PrVorschau.vue'
import PrSteckbrief from '../../components/planrahmen/PrSteckbrief.vue'
import PrPersonenTabelle from '../../components/planrahmen/PrPersonenTabelle.vue'
import { usePlanVorschau, VORSCHAU } from '../../composables/usePlanVorschau.js'
import PrInfo from '../../components/planrahmen/PrInfo.vue'
import { ABSCHNITTE, ERSTER_ABSCHNITT, aktiverAbschnitt, istMessbar, lesekanteFuer, nachbarSchritt, zielId, SCHRITT_ZEIGEN } from '../../components/planrahmen/abschnitte.mjs'
import { leereDefinition, jsonText, jsonUebernehmen as jsonPruefen, feldPfadListe, feldKennungen } from '../../components/planrahmen/editor.mjs'
import { plantypOptionen } from '../../components/planrahmen/auswahl.mjs'
import DkButton from '../../components/ui/DkButton.vue'

const emit = defineEmits(['gespeichert'])

const { schemaHolen, kochbuchListe, kochbuchHolen, plantypPruefen, plantypSpeichern, plantypVersionenListe, plantypAuswirkung, plantypenListe, bedarf, einrichtenRechte, trockenlauf } = usePlanrahmen()

// UXP-R5: Kennungen, die bereits eine Vorlage belegen (Anlege-Weg warnt dann).
const bekannteKennungen = ref(new Map())
// UXP-R5: ausdrückliche Bestätigung „neue Version der bestehenden Vorlage“.
const kollisionBestaetigt = ref(false)

const REITER = [
  { wert: 'formular', name: 'Formular' },
  { wert: 'json', name: 'JSON (für Fortgeschrittene)' },
  { wert: 'probelauf', name: 'Probelauf' },
]

const laden = ref(true)
// UX2d3a: Platzhalter erst, wenn das Laden merklich dauert (300 ms).
const { skelettSichtbar } = useLadeSkelett(laden)
const darfVorlageBearbeiten = ref(false)
// PLAN-M1: Hinweis am Handy — nur schmal + Bearbeitungsrecht + nicht
// geschlossen (Kern in composables/handyHinweis.mjs). Sperrt nichts.
const handyHinweis = useHandyHinweis()
// DEV-B6: Breite UND primärer Zeiger — der Hinweis ist für die Handy-Lage
// gedacht; ein Maus-Laptop mit 702 px bekam ihn fälschlich (Befund
// DMB-3a7d335074cc). Kein `from` in diesen Zeilen: der Import-Filter
// der Seiten-Tests (planrahmen-stammdaten, pr-g1-massenauswahl) sucht
// das Wort und schnitte sonst bis zum nächsten Import.
const breiteAmFenster = ref(typeof window !== 'undefined' ? window.innerWidth : 0)
const lageAmFenster = ref(handyHinweisLage())
// DEV-B6: dieselbe Handy-Lage-Abfrage wie App/CSS, auch für den Zeigerwechsel.
let lageAbfrage = null
const handyHinweisGeschlossen = ref(false)
const handyHinweisZeigen = computed(() => !handyHinweisGeschlossen.value
  && hinweisZeigen({
    schmal: istHandyHinweisLage(breiteAmFenster.value, lageAmFenster.value),
    darfBearbeiten: darfVorlageBearbeiten.value,
    geschlossen: false,
  }))
function beiGroessenAenderung() {
  breiteAmFenster.value = typeof window !== 'undefined' ? window.innerWidth : 0
  lageAmFenster.value = handyHinweisLage()
  aktivenAbschnittMessen()
}

// Beim ersten Aufbau sind die Positionen der Abschnitte (Bilder, Raster)
// noch nicht belastbar — deshalb wird nach dem Laden einmal nachgemessen.
watch(laden, (laeuft) => { if (!laeuft && !beendet) aktivenAbschnittMessen() }, { flush: 'post' })

function handyHinweisSchliessen() {
  handyHinweis.schliessen()
  handyHinweisGeschlossen.value = true
}

// ── UX-C3a: Sprungleiste und Erklärspalte ──────────────────────────────────
// Der aktive Abschnitt folgt dem Scrollen: es gilt die letzte Überschrift,
// die die Lesekante (LESEKANTE unter dem oberen Rand) erreicht hat. Gemessen
// wird gegen den scrollenden Behälter (.dk-content), nicht gegen das Fenster.
// Die Regel selbst steht ohne DOM in abschnitte.mjs (dort geprüft).
const aktiverAbschnittId = ref(ERSTER_ABSCHNITT)
// VORL-S2: der sichtbare Schritt IST der aktive Abschnitt — gewählt in der
// Schrittleiste, im Steckbrief oder mit „Zurück/Weiter“ (kein Mitlaufen beim
// Scrollen mehr: es steht nur ein Schritt im Bild).
const schritt = computed(() => (ABSCHNITTE.some((a) => a.id === aktiverAbschnittId.value) ? aktiverAbschnittId.value : ERSTER_ABSCHNITT))
const schrittName = (id) => ABSCHNITTE.find((a) => a.id === id)?.name || ''
// VORL-UX4: ab dieser Breite steht die Vorschau NEBEN dem Formular (Manuel:
// „wenn genug Platz: neben dem Formular, wenn zu eng: unter jeder Ansicht“).
const VORSCHAU_DANEBEN_AB_PX = 1400
const vorschauDaneben = computed(() => breiteAmFenster.value >= VORSCHAU_DANEBEN_AB_PX)
const vorschauAnsicht = ref(0)
const ANSICHT_ARTEN_NAMEN = { tabelle: 'Tabelle', kalender: 'Kalender', raster: 'Raster', druck: 'Druck', programm: 'Programm', ablauf: 'Ablauf' }
const ansichtArtName = (art) => ANSICHT_ARTEN_NAMEN[art] || art || 'Ansicht'

/** Der scrollende Behälter der App — sonst das Dokument. */
function scrollBehaelter() {
  if (typeof document === 'undefined') return null
  return document.querySelector('.dk-content') || document.scrollingElement || null
}

// Der Behälter wird beim Aufbau EINMAL gemerkt: beim Abbau ist das Markup
// schon abgeräumt, dann fände `querySelector` ihn nicht mehr und das
// Scroll-Ereignis bliebe angemeldet (Fehler nach dem Verlassen der Seite).
let gemerkterBehaelter = null

/** Positionen der Abschnitte im Sichtfenster dieses Behälters. */
function abschnittPositionen() {
  if (typeof document === 'undefined') return []
  const behaelter = gemerkterBehaelter || scrollBehaelter()
  const oben = behaelter && behaelter !== document.scrollingElement
    ? behaelter.getBoundingClientRect().top
    : 0
  return ABSCHNITTE.map((a) => {
    const el = document.getElementById(zielId(a.id))
    const kasten = el ? el.getBoundingClientRect() : null
    // `Anlässe` liegt z. B. in einem ausgeblendeten Reiter: dann keine
    // Position statt einer falschen (0).
    return { id: a.id, top: istMessbar(kasten) ? kasten.top - oben : Number.POSITIVE_INFINITY }
  })
}

function aktivenAbschnittMessen() {
  // VORL-S2: mit EINEM sichtbaren Schritt gibt es nichts zu messen.
  if (SCHRITTWEISE) return
  if (beendet || typeof document === 'undefined' || reiter.value !== 'formular') return
  // Nach einem Sprung gilt das Ziel, bis der Nutzer selbst weiterscrollt
  // (sprungZiel wird von beiScroll gelöscht) oder die Zeit abläuft.
  if (sprungZiel) {
    aktiverAbschnittId.value = sprungZiel
    return
  }
  const behaelter = gemerkterBehaelter || scrollBehaelter()
  // Am unteren Ende gibt es keinen Abschnitt mehr unter der Lesekante: ohne
  // diese Regel bliebe die Markierung auf dem vorletzten Eintrag stehen,
  // obwohl der letzte vollständig sichtbar ist.
  if (behaelter && behaelter !== document.scrollingElement
    && behaelter.scrollTop + behaelter.clientHeight >= behaelter.scrollHeight - 8) {
    aktiverAbschnittId.value = ABSCHNITTE[ABSCHNITTE.length - 1].id
    return
  }
  aktiverAbschnittId.value = aktiverAbschnitt(abschnittPositionen(), lesekanteFuer(breiteAmFenster.value))
}
// Zählt die Scroll-Meldungen seit dem Sprung (das erste gehört zum Sprung).
let sprungMessungen = 0

const SCHRITTWEISE = true
/** Besondere Termine gehören zum Schritt „Wann?“. */
const SCHRITT_ZU = { anlaesse: 'termine', grunddaten: '' }

/** Schritt wechseln: anzeigen und an den Anfang des Formulars rollen. */
function schrittZeigen(id) {
  const ziel = Object.prototype.hasOwnProperty.call(SCHRITT_ZU, id) ? SCHRITT_ZU[id] : id
  if (ziel) aktiverAbschnittId.value = ziel
  if (typeof document === 'undefined') return
  const el = document.querySelector('[data-test="pr-pe-raster"]')
  el?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
}

/** Sprung: zum Abschnitt scrollen und ihn als aktiv setzen. */
async function springen(id) {
  if (SCHRITTWEISE) { schrittZeigen(id); return }
  if (typeof document === 'undefined') return
  aktiverAbschnittId.value = id
  const el = document.getElementById(zielId(id))
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  // Nach dem Scrollen nachmessen — sonst springt die Markierung zurück,
  // wenn die Lesekante den Abschnitt noch nicht erreicht hat. Wer den Sprung
  // selbst auslöst, will DIESEN Abschnitt sehen: sprungZiel hält die
  // Markierung dort, bis eigenes Scrollen oder Zeitablauf es aufhebt.
  sprungZiel = id
  sprungMessungen = 0
  clearTimeout(sprungTimer)
  sprungTimer = setTimeout(aktivenAbschnittMessen, 700)
  clearTimeout(sprungZielTimer)
  sprungZielTimer = setTimeout(() => { sprungZiel = '' }, 2500)
}
let sprungTimer = null
let sprungZiel = ''
let sprungZielTimer = null

/** Rückmeldung des Behälters drosseln (ein Maß je Bild). */
let messBild = 0
let beendet = false
function beiScroll() {
  if (messBild) return
  messBild = requestAnimationFrame(() => {
    messBild = 0
    // Eigenes Scrollen hebt den gemerkten Sprung auf — das erste Maß nach dem
    // Sprung gehört noch zum Sprung selbst.
    if (sprungZiel && ++sprungMessungen > 1) { sprungZiel = ''; clearTimeout(sprungZielTimer) }
    // Nach dem Verlassen der Seite darf kein Zeitgeber mehr messen (die
    // Bausteine sind dann abgebaut — sonst „Unhandled error“ im Watcher).
    if (beendet) return
    aktivenAbschnittMessen()
  })
}
const seitenFehler = ref([])
const definition = ref(leereDefinition())
const reiter = ref('formular')
const versionen = ref([])
const aktuelleVersion = ref(null)
const regelBausteine = ref({})

// ── Prüfung (debounced, gegen den Server) ──────────────────────────────────
const pruefMeldungen = ref([])
const prueftLaeuft = ref(false)
const pruefStand = ref('')
let pruefNummer = 0
let pruefTimer = null

const signatur = computed(() => JSON.stringify(definition.value))
watch(signatur, () => pruefenGeplant())

function pruefenGeplant() {
  clearTimeout(pruefTimer)
  pruefTimer = setTimeout(pruefen, 700)
}

async function pruefen() {
  const n = ++pruefNummer
  prueftLaeuft.value = true
  try {
    const roh = JSON.parse(JSON.stringify(definition.value))
    const erg = await plantypPruefen(roh)
    if (n !== pruefNummer) return
    pruefMeldungen.value = Array.isArray(erg?.meldungen) ? erg.meldungen : []
    pruefStand.value = erg?.gueltig ? 'ok' : 'fehler'
  } catch (err) {
    if (n !== pruefNummer) return
    pruefMeldungen.value = fehlerMeldungen(err)
    pruefStand.value = 'fehler'
  } finally {
    if (n === pruefNummer) prueftLaeuft.value = false
  }
}

const pruefFehler = computed(() => pruefMeldungen.value.filter((m) => m.stufe === 'fehler'))

// ── Kontext für die Baukästen ─────────────────────────────────────────────

// ST3: waehlbare Gruppen fuer die Gruppenbindung (aus einrichten_rechte).
const gruppenAuswahl = ref([])
// BEF-1207a: Untergruppen — nur fuer das Kriterium „Gruppe“ einer Rolle.
const untergruppenAuswahl = ref([])
// UXP-R9: waehlbare Dienstbereiche (Kennung + Anzeigename) aus einrichten_rechte.
const bereichOptionen = ref([])
// UX-C3b: Planvorlagen-Kennungen, mit Anzeigename (fuer fremde Verweise).
const plantypNamen = ref(new Map())
const gewaehlteGruppen = computed(() => Array.isArray(definition.value.gruppen) ? definition.value.gruppen : [])

/** UXP-R10: gebundene Gruppen, die es in der Gemeinde nicht (mehr) gibt. */
const unbekannteGruppen = computed(() => {
  const bekannt = new Set(gruppenAuswahl.value.map((g) => g.kennung))
  return gewaehlteGruppen.value.filter((k) => k && !bekannt.has(k))
})

/** UXP-R9/R13: den Anzeigenamen einer gebundenen Gruppe nennen. */
function gruppenName(kennung) {
  const treffer = gruppenAuswahl.value.find((g) => g.kennung === kennung)
  return treffer?.name || kennung
}

const bereichBekannt = computed(() =>
  !definition.value.bereich || bereichOptionen.value.some((b) => b.kennung === definition.value.bereich))
const unbekannterBereich = computed(() => !!definition.value.bereich && !bereichBekannt.value)

/**
 * UX-C3b: fremde Planvorlagen für planübergreifende Verweise („uebung“,
 * „auch_in“). Quelle ist `plantypen_liste` (schon für die Kennungs-Kollision
 * geladen); die eigene Vorlage bleibt außen vor.
 */
const plantypAuswahl = computed(() => plantypOptionen(
  [...plantypNamen.value].map(([id, name]) => ({ id, schluessel: id, name })),
  definition.value.id))

/** UXP-R5: die Kennung gehört bereits einer bestehenden Vorlage. */
const vorhandeneKennung = computed(() =>
  !!definition.value.id && bekannteKennungen.value.has(definition.value.id))
/** Name der bestehenden Vorlage zu dieser Kennung (oder die Kennung selbst). */
const vorhandeneKennungName = computed(() =>
  bekannteKennungen.value.get(definition.value.id) || definition.value.id)

// VORL-S1: was tut Speichern? `neu` = eine Vorlage entsteht, `kollision` = der
// Name gehört schon einer anderen Vorlage, `bestehend` = eine weitere Version.
const zustand = computed(() => {
  if (!istNeu.value || (gespeicherteTypId.value && gespeicherteTypId.value === definition.value.id)) return 'bestehend'
  return vorhandeneKennung.value ? 'kollision' : 'neu'
})
// VORL-S3: Kennung der Vorlage, sobald es sie auf dem Server gibt (sonst leer).
const gespeicherterPlantyp = computed(() => (zustand.value === 'bestehend' ? String(definition.value.id || '') : ''))
const naechsteVersion = computed(() => (Number(aktuelleVersion.value?.versionsnummer) || 0) + 1)
const speichernText = computed(() => {
  if (zustand.value === 'neu') return 'Vorlage anlegen'
  if (zustand.value === 'kollision' && !kollisionBestaetigt.value) return 'Vorlage anlegen'
  return `Als Version ${zustand.value === 'kollision' ? 'der bestehenden Vorlage' : naechsteVersion.value} speichern`
})
const bestehendeRoute = computed(() => '#/dienste/vorlagen/' + encodeURIComponent(definition.value.id || ''))

function gruppeToggle(kennung, an) {
  const liste = gewaehlteGruppen.value.slice()
  const i = liste.indexOf(kennung)
  if (an && i === -1) liste.push(kennung)
  if (!an && i !== -1) liste.splice(i, 1)
  if (liste.length) definition.value.gruppen = liste
  else {
    definition.value.gruppen = undefined
    definition.value.inkl_untergruppen = undefined
  }
}
function inklUntergruppenSetzen(an) {
  definition.value.inkl_untergruppen = an ? true : undefined
}

const anlaesse = computed(() => (Array.isArray(definition.value.anlaesse) ? definition.value.anlaesse : []))
const regeln = computed(() => (Array.isArray(definition.value.regeln) ? definition.value.regeln : []))
const ansichten = computed(() => (Array.isArray(definition.value.ansichten) ? definition.value.ansichten : []))

/** Top-Level-Felder für die Anlass-Wirkung 'ohne' (Kurzform oder Reihen). */
const topFeldIds = computed(() => feldKennungen(definition.value))

/**
 * Kontext der Bausteine. UX-C3b: `definition` (für Auswahllisten von Feldern,
 * Sammlungen, Anlässen …), `gruppen` (aus einrichten_rechte) und `plantypen`
 * (fremde Planvorlagen) kommen mit — so muss kein Baustein eigene Quellen
 * erfinden.
 */
const kontext = computed(() => ({
  parameter: definition.value.parameter || [],
  anlaesse: anlaesse.value,
  rollen: definition.value.rollen || [],
  sammlungen: definition.value.sammlungen || [],
  feldPfade: feldPfadListeGesamt(),
  definition: definition.value,
  gruppen: gruppenAuswahl.value,
  untergruppen: untergruppenAuswahl.value,
  // VORL-S4: Eigenschaften der Personen mit Namen — Sätze nennen den Namen, nicht die Kennung.
  merkmale: Array.isArray(definition.value.merkmale?.person) ? definition.value.merkmale.person : [],
  plantypen: plantypAuswahl.value,
  eigenerPlantyp: definition.value.id || '',
}))

function feldPfadListeGesamt() {
  const liste = []
  if (Array.isArray(definition.value.felder)) liste.push(...feldPfadListe(definition.value.felder))
  for (const r of definition.value.terminreihen || []) liste.push(...feldPfadListe(r.felder || []))
  return liste
}

function wirkungAnlegen(anlass) {
  if (!anlass.wirkung || typeof anlass.wirkung !== 'object') anlass.wirkung = {}
}
function wirkungOhne(anlass) {
  return Array.isArray(anlass.wirkung?.ohne) ? anlass.wirkung.ohne : []
}
function ohneToggle(anlass, fid, an) {
  wirkungAnlegen(anlass)
  const liste = wirkungOhne(anlass).slice()
  const i = liste.indexOf(fid)
  if (an && i === -1) liste.push(fid)
  if (!an && i !== -1) liste.splice(i, 1)
  if (liste.length) anlass.wirkung.ohne = liste
  else anlass.wirkung.ohne = undefined
}
function istKnoten(wert) {
  return !!wert && typeof wert === 'object' && !Array.isArray(wert)
}

// ── JSON-Reiter (synchron, verlustfrei) ────────────────────────────────────

const jsonTextRoh = ref('')
const jsonFehler = ref('')

async function reiterWechseln(neu) {
  if (neu === reiter.value) return
  if (reiter.value === 'json' && jsonFehler.value) {
    if (!await bestaetigen({ titel: 'Ungültigen Text verwerfen?', text: 'Der eingegebene Text kann nicht gelesen werden. Beim Wechsel wird der letzte lesbare Stand wiederhergestellt.', aktion: 'Text verwerfen', gefahr: true })) return
    jsonFehler.value = ''
  }
  if (neu === 'json') {
    jsonTextRoh.value = jsonText(definition.value)
    jsonFehler.value = ''
  }
  reiter.value = neu
}

function jsonUebernehmen() {
  const erg = jsonPruefen(jsonTextRoh.value)
  if (erg.ok) {
    jsonFehler.value = ''
    // Verlustfrei: nur der Text der Oberfläche bleibt eigens erhalten;
    // die Formularansicht folgt der gültigen Definition.
    definition.value = erg.definition
  } else {
    jsonFehler.value = erg.fehler
  }
}

// ── Laden, Speichern, Versionen ────────────────────────────────────────────

const titel = computed(() => definition.value.name || (istNeu.value ? 'Neue Planvorlage' : definition.value.id || 'Planvorlage'))
const istNeu = computed(() => (getRouteParam('id') || 'neu') === 'neu')

const gespeicherteTypId = ref('')

let ladeNummer = 0
watch(() => getRouteParam('id', 'PlanrahmenPlantypEditor'), ladenAlles, { immediate: true, flush: 'sync' })

async function ladenAlles() {
  const n = ++ladeNummer
  const id = getRouteParam('id', 'PlanrahmenPlantypEditor')
  ++pruefNummer
  clearTimeout(pruefTimer)
  if (!id) return
  laden.value = true
  seitenFehler.value = []
  darfVorlageBearbeiten.value = false
  try {
    // Keine bedienbare Vorlage zeigen, bevor der Server das Recht bestätigt.
    const rechte = await einrichtenRechte()
    let erlaubt = rechte?.darf_anlegen === true
    if (id !== 'neu') {
      const typen = await plantypenListe()
      erlaubt = (typen || []).some(t => (t.id === id || t.schluessel === id) && t.darf_plantyp_bearbeiten === true)
    }
    if (n !== ladeNummer) return
    if (!erlaubt) throw new Error('Du darfst diese Planvorlage nicht bearbeiten. Bitte wende dich an die Bereichsverantwortlichen.')
    darfVorlageBearbeiten.value = true
    // Vorlage aus der Einrichten-Liste (einmalig, danach verworfen).
    const vorlage = window.sessionStorage.getItem('pr-editor-vorlage') || ''
    window.sessionStorage.removeItem('pr-editor-vorlage')

    const [schema, kochbuch] = await Promise.all([
      schemaHolen().catch(() => null),
      kochbuchListe().catch(() => []),
    ])
    if (n !== ladeNummer) return
    regelBausteine.value = schema?.['x-regel-bausteine'] || {}
    // UXP-R5: bestehende Kennungen merken, damit der Anlege-Weg warnen kann.
    try {
      const typen = await plantypenListe()
      bekannteKennungen.value = new Map(
        (Array.isArray(typen) ? typen : [])
          .filter((t) => t.schluessel)
          .map((t) => [t.schluessel, t.name || t.schluessel]))
      // UX-C3b: dieselbe Liste mit Anzeigenamen für fremde Planvorlagen.
      plantypNamen.value = new Map(
        (Array.isArray(typen) ? typen : [])
          .filter((t) => t.schluessel || t.id)
          .map((t) => [t.schluessel || t.id, t.name || t.schluessel || t.id]))
    } catch {
      bekannteKennungen.value = new Map()
      plantypNamen.value = new Map()
    }
    // ST3: waehlbare Gruppen (nur berechtigte Planer erhalten eine Liste).
    try {
      const rechte = await einrichtenRechte()
      gruppenAuswahl.value = Array.isArray(rechte?.gruppen) ? rechte.gruppen : []
      untergruppenAuswahl.value = Array.isArray(rechte?.untergruppen) ? rechte.untergruppen : []
      // UXP-R9/R13: Bereiche mit Anzeigename (bereich_liste) — Fallback auf die
      // reine Kennungsliste, falls ein aelterer Server sie noch nicht liefert.
      bereichOptionen.value = Array.isArray(rechte?.bereich_liste) && rechte.bereich_liste.length
        ? rechte.bereich_liste
        : (Array.isArray(rechte?.bereiche) ? rechte.bereiche.map((k) => ({ kennung: k, name: k })) : [])
    } catch {
      gruppenAuswahl.value = []
      untergruppenAuswahl.value = []
      bereichOptionen.value = []
    }
    if (n !== ladeNummer) return

    if (id === 'neu') {
      if (vorlage) {
        const vorlagenDefinition = await kochbuchHolen(vorlage)
        if (n !== ladeNummer) return
        definition.value = vorlagenDefinition
        // VORL-S1: „Neue Vorlage aus dem Muster“ — der eigene Name ist Pflicht,
        // die Kennung folgt ihm; die bestehende Vorlage bleibt unberührt.
        if (window.sessionStorage.getItem('pr-editor-vorlage-eigener-name') === '1') {
          definition.value = { ...vorlagenDefinition, id: '', name: '' }
        }
      } else {
        definition.value = leereDefinition()
      }
      window.sessionStorage.removeItem('pr-editor-vorlage-eigener-name')
      versionen.value = []
      aktuelleVersion.value = null
    } else {
      const liste = await plantypVersionenListe(decodeURIComponent(id))
      if (n !== ladeNummer) return
      versionen.value = Array.isArray(liste) ? liste : []
      const letzte = versionen.value.slice().sort((a, b) => (b.versionsnummer || 0) - (a.versionsnummer || 0))[0] || null
      aktuelleVersion.value = letzte
      definition.value = letzte?.definition ? JSON.parse(JSON.stringify(letzte.definition)) : leereDefinition()
    }
    for (const key of ['anlaesse', 'regeln', 'ansichten']) {
      if (!Array.isArray(definition.value[key])) definition.value[key] = []
    }
    grundstand.value = signatur.value
    // ST1: lokalen Entwurf anbieten, wenn er sich vom Serverstand unterscheidet.
    entwurfFrage.value = false
    entwurfBereit = false
    const entwurfsStand = entwurfApi().laden()
    if (entwurfsStand && JSON.stringify(entwurfsStand) !== grundstand.value) {
      entwurfFrage.value = true
    } else {
      entwurfBereit = true
    }
    pruefen()
  } catch (err) {
    if (n === ladeNummer) seitenFehler.value = fehlerMeldungen(err)
  } finally {
    if (n === ladeNummer) laden.value = false
  }
}

// ── Schmutzschutz ──────────────────────────────────────────────────────────

const grundstand = ref('')

// VORL-UX3: „Erweitert“ ist zu, solange dort nichts zu klären ist.
const erweitertOffen = ref(false)
const ERWEITERT_PFADE = ['parameter', 'merkmale', 'sammlungen', 'rollen']
watch(() => pruefMeldungen.value, (liste) => {
  if ((liste || []).some((m) => ERWEITERT_PFADE.some((p) => String(m.pfad || '').replace(/^\//, '').startsWith(p)))) erweitertOffen.value = true
})

// VORL-UX2: Kennungen des zuletzt geladenen/gespeicherten Standes bleiben
// fest — nur neue Einträge folgen ihrem Namen. Bei einer NEUEN Vorlage ist
// die Kennung der Vorlage selbst noch frei (auch wenn ein Muster sie mitbringt).
const gespeicherteKennungen = computed(() => {
  let stand = null
  try { stand = JSON.parse(grundstand.value || 'null') } catch { stand = null }
  if (stand && typeof stand === 'object' && istNeu.value) stand = { ...stand, id: '' }
  return kennungenAus(stand)
})
// VORL-UX4: EIN Probelauf für alle Vorschauen der Seite (neben dem Formular
// oder unter den Ansichten) — gerechnet nur im Formular-Reiter.
const planVorschau = usePlanVorschau(() => definition.value, trockenlauf, {
  // Eine Vorlage mit Fehlern lässt sich nicht rechnen — dann gar nicht erst fragen.
  aktiv: () => reiter.value === 'formular' && !pruefFehler.value.length,
  // Namen statt Kennungen: der Probelauf liefert die Anzeigenamen der
  // Personen und Listeneinträge mit (wie im Reiter „Probelauf“).
  anzeige: anzeigeUebernehmen,
})
provide(VORSCHAU, planVorschau.stand)
// VORL-S3c: Bausteine tief im Formular (Listenpflege am Feld) erfahren, ob
// es die Vorlage auf dem Server schon gibt.
// VORL-S4: „Personen ansehen“ am Feld führt in den Schritt „Wer?“.
provide(SCHRITT_ZEIGEN, (id) => springen(id))
provide(VORLAGE_ORT, { plantyp: gespeicherterPlantyp, stand: grundstand })
provide(GESPEICHERTE_KENNUNGEN, (kennung) => gespeicherteKennungen.value.has(kennung))
const dirty = computed(() => darfVorlageBearbeiten.value && !laden.value && !seitenFehler.value.length
  && (signatur.value !== grundstand.value || !!jsonFehler.value))

const abbrechenGuard = () => !dirty.value || bestaetigen({ titel: 'Änderungen verwerfen?', text: 'Deine Änderungen an dieser Planvorlage wurden noch nicht gespeichert.', aktion: 'Verwerfen', gefahr: true, abbrechen: 'Weiter bearbeiten' })
const guardEntfernen = onBeforeEach(abbrechenGuard)

// ── Entwurf (ST1): ungespeicherte Änderungen lokal sichern ─────────────────

// Ein Entwurf je Planvorlage (bzw. 'neu'). Der Schlüssel steht erst nach dem
// Laden der Route fest — deshalb wird der Entwurf pro Zugriff gebildet.
const entwurfFrage = ref(false)
let entwurfBereit = false
let entwurfTimer = null

function entwurfZweck() {
  const id = getRouteParam('id', 'PlanrahmenPlantypEditor') || 'neu'
  return 'plantyp-editor:' + decodeURIComponent(id)
}
function entwurfApi() { return useEntwurf(entwurfZweck()) }

function entwurfSichern() {
  if (!entwurfBereit || !dirty.value) return
  entwurfApi().speichern(definition.value, { titel: definition.value.name || definition.value.id || '' })
}
function entwurfSichernVerzoegert() {
  if (!entwurfBereit) return
  clearTimeout(entwurfTimer)
  entwurfTimer = setTimeout(entwurfSichern, 400)
}
function entwurfVerwerfen() {
  entwurfApi().entfernen()
  entwurfFrage.value = false
}
function entwurfFortsetzen() {
  const i = entwurfApi().laden()
  entwurfFrage.value = false
  if (!i) return
  definition.value = i
  for (const key of ['anlaesse', 'regeln', 'ansichten']) {
    if (!Array.isArray(definition.value[key])) definition.value[key] = []
  }
  jsonFehler.value = ''
  entwurfBereit = true
}

// Der Entwurf folgt jeder Definitionsänderung (auch JSON/Formularfelder).
watch(signatur, entwurfSichernVerzoegert)

function vorDemVerlassen(event) {
  if (!dirty.value) return
  event.preventDefault()
  event.returnValue = ''
}
onMounted(() => {
  beendet = false
  window.addEventListener('beforeunload', vorDemVerlassen)
  // PLAN-M1: Hinweis am Handy — der geschlossene Zustand kommt aus dem
  // Speicher (je Benutzer, 30 Tage), die Breite wird beim Aufbau gelesen und
  // bei jeder Größenänderung nachgezogen (Drehen des Geräts).
  handyHinweisGeschlossen.value = handyHinweis.geschlossen()
  beiGroessenAenderung()
  window.addEventListener('resize', beiGroessenAenderung)
  // DEV-B6 (Review-Nacharbeit 10.11., Punkt 3): Der ZEIGER kann sich
  // ohne `resize` ändern (Maus abgezogen/angeschlossen) — die Handy-Lage
  // wird deshalb auch am matchMedia-`change` neu gelesen.
  lageAbfrage = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(HANDY_LAGE_ABFRAGE) : null
  lageAbfrage?.addEventListener?.('change', beiGroessenAenderung)
  // UX-C3a: der scrollende Behälter der App meldet das Scrollen; zur Sicherheit
  // auch das Fenster (falls die Seite ohne .dk-content läuft). Der Behälter
  // wird gemerkt, damit der Abbau denselben Knoten abmeldet.
  gemerkterBehaelter = scrollBehaelter()
  gemerkterBehaelter?.addEventListener('scroll', beiScroll, { passive: true })
  window.addEventListener('scroll', beiScroll, { passive: true })
})
onUnmounted(() => {
  beendet = true
  guardEntfernen()
  ++ladeNummer
  ++pruefNummer
  clearTimeout(pruefTimer)
  clearTimeout(entwurfTimer)
  clearTimeout(sprungTimer)
  // UX-C3a: auch den Sprung-Zeitgeber löschen — sonst schreibt er nach dem
  // Verlassen in eine nicht mehr vorhandene Seite.
  clearTimeout(sprungZielTimer)
  sprungZiel = ''
  if (messBild) cancelAnimationFrame(messBild)
  window.removeEventListener('beforeunload', vorDemVerlassen)
  window.removeEventListener('resize', beiGroessenAenderung)
  lageAbfrage?.removeEventListener?.('change', beiGroessenAenderung)
  gemerkterBehaelter?.removeEventListener('scroll', beiScroll)
  gemerkterBehaelter = null
  window.removeEventListener('scroll', beiScroll)
})

// ── Speichern ──────────────────────────────────────────────────────────────

const speichernOffen = ref(false)
const speichert = ref(false)
const speichernFehler = ref([])
// OP-UI-5/UXD-R22: der Knopf bleibt aktiv; der Klick benennt das fehlende Feld.
const speichernFeldFehler = ref({ gueltigAb: '', kommentar: '' })
const gueltigAb = ref('')
const kommentar = ref('')
// UXP-R12: Zahl der Termine/Pläne, die eine neue Version ab dem Stichtag umbindet.
const auswirkung = ref(null)

const speichernPflichtenOk = computed(() => !jsonFehler.value && !!gueltigAb.value && !!kommentar.value.trim()
  // UXP-R5: kollidierende Kennung aus dem Anlege-Weg braucht die Bestätigung.
  && !(istNeu.value && vorhandeneKennung.value && !kollisionBestaetigt.value))

/** UXP-R12: Auswirkung der Version ab dem gewählten Stichtag vorab laden. */
async function auswirkungLaden() {
  auswirkung.value = null
  if (!gueltigAb.value || !definition.value.id) return
  try {
    auswirkung.value = await plantypAuswirkung(definition.value.id, gueltigAb.value)
  } catch { auswirkung.value = null }
}

watch(speichernOffen, (offen) => { if (offen) auswirkungLaden() })
watch(gueltigAb, () => { if (speichernOffen.value) auswirkungLaden() })

async function speichern() {
  if (speichert.value) return
  if (jsonFehler.value) {
    speichernFeldFehler.value = { gueltigAb: '', kommentar: '' }
    speichernFehler.value = [{ stufe: 'fehler', meldung: 'Das JSON ist ungültig. Bitte vor dem Speichern korrigieren.', hinweis: 'Der eingegebene Text bleibt erhalten; die letzte lesbare Definition wird nicht gespeichert.' }]
    return
  }
  // OP-UI-5/UXD-R22: Pflichtfelder am Feld benennen statt grauem Knopf.
  const feldFehler = { gueltigAb: '', kommentar: '' }
  if (!gueltigAb.value) feldFehler.gueltigAb = 'Bitte einen Stichtag angeben.'
  if (!kommentar.value.trim()) feldFehler.kommentar = 'Bitte kurz beschreiben, was sich geändert hat.'
  if (istNeu.value && vorhandeneKennung.value && !kollisionBestaetigt.value) {
    speichernFeldFehler.value = feldFehler
    speichernFehler.value = [{ stufe: 'warnung', meldung: `Die Kennung „${definition.value.id}“ gibt es schon.`, hinweis: 'Bitte die bestehende Kollision unten prüfen und die neue Version anhaken, dann erneut speichern.' }]
    return
  }
  speichernFeldFehler.value = feldFehler
  if (feldFehler.gueltigAb || feldFehler.kommentar) {
    requestAnimationFrame(() => document.querySelector('.pr-pe-speichern .dk-form-input, .pr-pe-speichern .dk-form-textarea')?.focus())
    return
  }
  if (speichert.value) return
  speichert.value = true
  speichernFehler.value = []
  try {
    const roh = JSON.parse(JSON.stringify(definition.value))
    // UXP-R5: Aus dem Anlege-Weg „neue Planvorlage“ darf eine vorhandene
    // Kennung nicht still überschreiben. Nur hier wird `false` gesendet; der
    // reguläre Weg über eine bestehende Vorlage bestätigt sie ausdrücklich.
    const erlauben = !(istNeu.value && vorhandeneKennung.value && !kollisionBestaetigt.value)
    const erg = await plantypSpeichern(roh, gueltigAb.value, kommentar.value.trim(), erlauben)
    grundstand.value = JSON.stringify(roh)
    // Die Kennung ist jetzt belegt — künftige Speichervorgänge sind Versionspflege.
    bekannteKennungen.value.set(definition.value.id, definition.value.name || definition.value.id)
    kollisionBestaetigt.value = false
    // Erfolgreich gespeichert → der Entwurf hat sich erledigt.
    entwurfApi().entfernen()
    entwurfFrage.value = false
    speichernOffen.value = false
    gueltigAb.value = ''
    kommentar.value = ''
    gespeicherteTypId.value = definition.value.id
    showToast('Neue Version gespeichert.')
    emit('gespeichert', { plantyp: definition.value.id, version: erg })
    // Versionenliste nachziehen (bleibt auf der Seite — weitere Folgeversionen sind möglich).
    if (definition.value.id) {
      try {
        const liste = await plantypVersionenListe(definition.value.id)
        versionen.value = Array.isArray(liste) ? liste : []
        aktuelleVersion.value = versionen.value.at(-1) || null
      } catch { /* Liste ist Beiwerk — Speichern ist bereits bestätigt */ }
    }
    try {
      // Das Speichern ist bereits bestätigt — ein nachgelagerter Bedarfsfehler
      // darf den Dialog nicht als Fehlschlag erscheinen lassen (wie die Liste).
      bedarfListe.value = await bedarf(roh.id)
      bedarfOffen.value = bedarfListe.value.some(e => e.einstufung !== 'ok')
    } catch { /* Bedarf ist Beiwerk — Speichern bleibt bestätigt */ }
  } catch (err) {
    speichernFehler.value = fehlerMeldungen(err)
  } finally {
    speichert.value = false
  }
}

defineExpose({ gespeicherteTypId, definition })
const bedarfOffen = ref(false)
const bedarfListe = ref([])
// ST1: Stammdaten im Seitenpanel statt Weg-Navigieren (Entwurf bleibt erhalten).
const stammdatenPanelOffen = ref(false)
function stammdatenOeffnen() {
  if (!definition.value.id) return
  stammdatenPanelOffen.value = true
}
async function stammdatenPanelGeschlossen() {
  // Bedarf nach dem Pflegen neu prüfen, damit die Anzeige nicht veraltet.
  try {
    if (definition.value.id) bedarfListe.value = await bedarf(definition.value.id)
  } catch { /* Bedarf ist Beiwerk */ }
}
</script>

<style scoped>
.pr-pe-zustand { display: flex; align-items: center; gap: var(--sp-3); flex-wrap: wrap; color: var(--dk-text-muted); font-size: var(--fs-14); }
.pr-pe-zustand--fehler { color: var(--dk-danger); }
.pr-pe-tabs { margin-bottom: var(--sp-3); }
.pr-pe-meta { font-size: var(--fs-12); color: var(--dk-text-muted); }
.pr-pe-pruefstatus { font-size: var(--fs-14); color: var(--dk-text-muted); padding: var(--sp-2) 0; }
.pr-pe-pruefstatus--ok { color: var(--ok); }
.pr-pe-form { display: flex; flex-direction: column; gap: var(--sp-5); }

/* UX-C3a: Sprungleiste · Formular · Erklärspalte (Entwurf C3).
   Das Raster umschließt NUR den Formular-Reiter; JSON und Probelauf stehen
   als eigene Flächen daneben und nutzen die volle Breite.
   Ab 1200 px drei Spalten, darunter zwei (Erklärspalte entfällt), unter
   900 px eine — dort wird die Sprungliste zur waagerechten Leiste. */
.pr-pe-raster { display: grid; grid-template-columns: 1fr; gap: var(--sp-alt-20); align-items: start; }
.pr-pe-raster--mit-vorschau { grid-template-columns: 190px minmax(0, 1fr) minmax(420px, 1fr); }
.pr-pe-vorschau {
  position: sticky; top: var(--sp-4); align-self: start; min-width: 0;
  max-height: calc(100vh - var(--sp-8)); overflow: auto;
  background: var(--bg-subtle, var(--dk-surface-2)); border: var(--rahmen-breite) solid var(--rahmen-farbe);
  border-radius: var(--radius-lg); padding: var(--sp-4); display: flex; flex-direction: column; gap: var(--sp-3);
}
.pr-pe-vorschau-wahl { display: flex; flex-direction: column; gap: var(--sp-1); font-size: var(--fs-12); font-weight: var(--fw-fett); color: var(--dk-text-muted); max-width: 260px; }
.pr-pe-raster > .pr-pe-form { grid-column: 2; }
@media (max-width: 1199px) {
  .pr-pe-raster { grid-template-columns: 170px minmax(0, 1fr); }
  .pr-pe-raster > .pr-pe-form { grid-column: 2; }
}
@media (max-width: 900px) {
  .pr-pe-raster { grid-template-columns: 1fr; gap: var(--sp-4); }
  .pr-pe-raster > .pr-pe-form { grid-column: 1; }
}

/* Sprungziele der Seite tragen denselben Abstand zur Lesekante wie die
   Abschnitte. Die Zwischenüberschrift „Felder pro Termin“ liegt in einem
   Kind-Baustein — ihr Abstand steht dort (scoped-CSS der Seite erreicht sie
   nicht, siehe PrReihenEditor.vue). */
.pr-pe-abschnitt { display: flex; flex-direction: column; gap: var(--sp-2); scroll-margin-top: 90px; }
.pr-pe-erweitert { display: flex; flex-direction: column; gap: var(--sp-4); }
.pr-pe-erweitert-kopf { cursor: pointer; font-size: var(--fs-14); font-weight: var(--fw-fett); color: var(--dk-text-muted); padding: var(--sp-2) 0; }
.pr-pe-erweitert[open] > .pr-pe-erweitert-kopf { margin-bottom: var(--sp-3); }
/* VORL-UX3: die Abschnitte heißen wie die Frage, die sie beantworten. */
.pr-pe-titel {
  font-size: var(--fs-20); font-weight: var(--fw-fett);
  color: var(--dk-text); margin: 0; border-bottom: 1px solid var(--dk-divider); padding-bottom: var(--sp-2);
}
.pr-pe-json-kopf { margin: 0; font-size: var(--fs-12); font-weight: var(--fw-fett); text-transform: uppercase; letter-spacing: 0.05em; color: var(--dk-text-muted); }
.pr-pe-schritte { display: flex; flex-wrap: wrap; gap: var(--sp-3); padding-top: var(--sp-2); }
.pr-pe-zustandszeile { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-2); }
.pr-pe-kollision-wahl { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-3); }
.pr-pe-hinweis { font-size: var(--fs-14); color: var(--dk-text-muted); margin: 0; line-height: 1.5; }
.pr-pe-hinweis--warnung {
  border: 1px solid color-mix(in oklch, var(--dk-warning) 45%, var(--dk-border));
  border-radius: 10px; padding: var(--sp-3) var(--sp-3);
  background: color-mix(in oklch, var(--dk-warning) 8%, var(--dk-surface));
}
.pr-pe-hinweis-text { margin: 0 0 var(--sp-1); font-size: var(--fs-14); color: var(--dk-text); }
.pr-pe-unbekannte-liste { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--sp-1); }
.pr-pe-unbekannte-liste li { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-2); }
.pr-pe-unbekannte-kennung { font-family: var(--font-mono); font-size: var(--fs-14); color: var(--dk-text); }
.pr-pe-hilfe--warnung { color: var(--dk-warning); }
/* UX-C3b: Auswahlfeld mit ⓘ daneben (Begriffserklärung aus dem Glossar). */
.pr-pe-mit-info { display: inline-flex; align-items: center; gap: var(--sp-2); min-width: 0; }
.pr-pe-kollision {
  display: flex; flex-direction: column; gap: var(--sp-2); padding: var(--sp-3);
  border: 1px solid color-mix(in oklch, var(--dk-warning) 45%, var(--dk-border));
  border-radius: 10px;
  background: color-mix(in oklch, var(--dk-warning) 8%, var(--dk-surface));
}
.pr-pe-kollision-text { margin: 0; font-size: var(--fs-14); color: var(--dk-text); }
.pr-pe-checkbox { display: inline-flex; align-items: center; gap: var(--sp-1); font-size: var(--fs-14); color: var(--dk-text); }
.pr-pe-leer { font-size: var(--fs-14); color: var(--dk-text-muted); margin: 0; }
.pr-pe-zeile { display: flex; align-items: flex-end; gap: var(--sp-3); flex-wrap: wrap; }
.pr-pe-label { display: flex; flex-direction: column; gap: var(--sp-1); font-size: var(--fs-12); font-weight: var(--fw-fett); color: var(--dk-text-muted); min-width: 0; }
.pr-pe-kurz { max-width: 220px; font-family: var(--font-mono); }
.pr-pe-unter-titel { font-size: var(--fs-12); font-weight: var(--fw-fett); text-transform: uppercase; letter-spacing: 0.05em; color: var(--dk-text-muted); margin: var(--sp-1) 0 0; }
.pr-pe-chips { display: flex; flex-wrap: wrap; gap: var(--sp-1) var(--sp-3); }
.pr-pe-chip { display: inline-flex; align-items: center; gap: var(--sp-1); font-size: var(--fs-14); color: var(--dk-text); cursor: pointer; font-family: var(--font-mono); }
.pr-pe-anlass { border: 1px solid var(--dk-border); border-radius: 12px; background: var(--dk-surface); padding: var(--sp-3); display: flex; flex-direction: column; gap: var(--sp-2); }
.pr-pe-versionen { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--sp-1); }
.pr-pe-version { display: flex; justify-content: space-between; gap: var(--sp-2); flex-wrap: wrap; padding: var(--sp-2) var(--sp-3); border: 1px solid var(--dk-border); border-radius: 10px; background: var(--dk-surface); }
.pr-pe-version-haupt { font-size: var(--fs-14); color: var(--dk-text); font-weight: var(--fw-mittel); }
.pr-pe-version-neben { display: inline-flex; gap: var(--sp-2); align-items: center; flex-wrap: wrap; }
.pr-pe-version-kommentar { font-size: var(--fs-12); color: var(--dk-text-muted); }
.pr-pe-json { display: flex; flex-direction: column; gap: var(--sp-2); }
.pr-pe-jsonfeld { font-family: var(--font-mono); font-size: var(--fs-12); line-height: 1.45; }
.pr-pe-speichern { display: flex; flex-direction: column; gap: var(--sp-3); }
/* OP-UI-23: unsichtbarer Absende-Knopf, damit Enter im Feld absendet. */
.pr-pe-sr-submit {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
}
.pr-pe-entwurf {
  display: flex; flex-direction: column; gap: var(--sp-2);
  padding: var(--sp-3); margin-bottom: var(--sp-3);
  border: 1px solid color-mix(in oklch, var(--dk-warning) 45%, var(--dk-border));
  border-radius: 10px;
  background: color-mix(in oklch, var(--dk-warning) 8%, var(--dk-surface));
}
.pr-pe-entwurf-text { margin: 0; font-size: var(--fs-14); color: var(--dk-text); }
.pr-pe-entwurf-aktionen { display: flex; gap: var(--sp-2); flex-wrap: wrap; }
/* Inhaltsumbruch, kein Layout: das Kurzfeld gibt seine 220-px-Breite auf und
   nimmt die Zeile. */
@media (max-width: 640px) {
  .pr-pe-kurz { max-width: none; width: 100%; }
}
</style>
