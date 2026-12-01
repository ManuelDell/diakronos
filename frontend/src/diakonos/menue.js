/**
 * Zentrale Menüdefinition (Standard S12).
 *
 * EINE Quelle für Seitenleiste (Desktop), Menü-Schublade (Handy, UX3e) und
 * Kopfleiste. Wer einen Menüpunkt ändert, ändert ihn hier — nirgends sonst.
 *
 * Felder eines Eintrags:
 *   id       stabile Kennung (für Tests und Markierung)
 *   label    sichtbare Beschriftung
 *   href     Zieladresse (#/…)
 *   icon     Name aus dem Symbolvorrat (siehe ICON_PFADE)
 *   seiten   Seitennamen, bei denen der Eintrag als „aktiv“ gilt
 *   rolle    'alle' | 'admin'  — nur Komfort: der Server prüft weiter
 *   rollen   Liste von Rollen, von denen EINE genügen muss (Alternative zu
 *            `rolle`; WEB-3: „Website“ für System Manager, Administrator und
 *            Website-Moderator). Nur Komfort — der Server prüft weiter.
 *   tester   true = nur mit Tester-Rolle sichtbar (Dev-Befunde)
 *   modul    Modul des Rechtesystems (R-3): der Eintrag erscheint nur, wenn
 *            das Modul in `window.__DIakonosBOOT.module_sichtbar` steht
 *            (der Server rechnet es aus — ohne Recht kein Menüpunkt).
 *   badge    optionale Kennzahl-Quelle (siehe AppSidebar)
 *   suche    true = Ziel erscheint in der Befehlspalette (UX3f, noch nicht
 *            gebaut). Seiten ohne Menüeintrag (z. B. Profil) tragen es am
 *            Seitennamen.
 *
 * Gruppen folgen dem Entwurf A1 (UX3a, siehe unten).
 */

/**
 * Gruppen folgen dem **Entwurf A1** (UX3a, Manuel 2026-11-03/04): Übersicht
 * steht allein oben, darunter die drei Gruppen „Gemeinde“ (Nachrichten, Gruppen),
 * „Planen“ (Kalender, Dienste, Ressourcen) und „Inhalte“ (Beiträge, Wiki,
 * Lieder, Website). CHAT-R2a (Manuel 17.11.): die Gruppe „Gemeinde“ beginnt mit
 * „Nachrichten“ statt „Personen“ (Chat-Konzept 10.1 Punkt 1, 10.2).
 * „Einstellungen“ liegt NICHT in der Liste, sondern unten im
 * Fußbereich der Seitenleiste (siehe FUSS_EINTRAEGE); „Profil“ und „Abmelden“
 * stehen dort ohnehin. Kopfleiste (AppTopbar) und Brotkrumen lesen dieselbe
 * Definition.
 *
 * Die früheren Einzelpunkte „Adressbuch“, „Dienstplan“, „Pläne“, „Meine
 * Dienste“, „Liedgruppen“, „Moderation“, „Datenschutz“ und „Einrichtung“ sind
 * KEINE eigenen Menüeinträge mehr; ihre Bereiche sind Reiter bzw. Ansichten
 * (Adressbuch → Personen, Dienstplan/Meine Dienste → Dienste, Moderation →
 * Kalender „Zu prüfen“, Liedgruppen → Lieder, Datenschutz → Personen). Die
 * alten Adressen leiten im Router dauerhaft weiter (Lesezeichen).
 */
import { WEBSITE_ROLLEN } from './composables/website.mjs'

export const MENUE = [
    {
        // Gruppe ohne Überschrift (Entwurf A1): „Übersicht“ steht allein oben.
        gruppe: '',
        eintraege: [
            { id: 'dashboard', label: 'Übersicht', href: '#/', icon: 'home', seiten: ['Home'], suche: true },
        ],
    },
    {
        gruppe: 'Gemeinde',
        eintraege: [
            {
                // CHAT-R2a (Konzept CHAT-KONZEPT Abschnitt 10.1 Punkt 1 und 5,
                // Entscheidung Manuel 17.11.): „Personen“ ist KEIN Menüpunkt
                // mehr. An SEINER Stelle steht „Nachrichten“ — alle Personen
                // findet man dort (Suche in „Nachrichten“, CHAT-3), die
                // Verwaltung zieht nach „Einstellungen → Personenverwaltung“
                // (siehe FUSS_EINTRAEGE und pages/Einstellungen.vue). Die
                // Reihenfolge der Gruppe bleibt damit „Nachrichten · Gruppen“;
                // sie folgt AUS DIESER LISTE, nicht aus dem Zeichner.
                //
                // Die alten Personen-Seitennamen und -Adressen bleiben
                // erreichbar (Router, KEINE Weiterleitung) — sie markieren
                // aber KEINEN Menüpunkt mehr: der Bereich ist umgezogen,
                // nicht verschwunden. `modul: 'chat'` blendet den Eintrag
                // ohne Chat-Leserecht aus (R-3, Boot `module_sichtbar`).
                id: 'nachrichten', label: 'Nachrichten', href: '#/nachrichten', icon: 'nachricht',
                seiten: ['Nachrichten'],
                rolle: 'alle', modul: 'chat', suche: true,
            },
            {
                id: 'gruppen', label: 'Gruppen', href: '#/gruppen', icon: 'layout-grid',
                seiten: ['GruppenBereich', 'GruppeDetail'], suche: true,
            },
        ],
    },
    {
        gruppe: 'Planen',
        eintraege: [
            { id: 'kalender', label: 'Kalender', href: '#/kalender', icon: 'calendar', seiten: ['Kalender', 'KalenderImport', 'KalenderVerwaltung', 'Pruefen', 'Moderation'], suche: true },
            { id: 'dienste', label: 'Dienste', href: '#/dienste', icon: 'clock', seiten: ['Dienste', 'Dienstplan', 'DiensteDienstplaene', 'DiensteVorlagen', 'PlanrahmenUebersicht', 'PlanrahmenPlan', 'PlanrahmenEinrichten', 'PlanrahmenPlantypEditor', 'PlanrahmenStammdaten', 'PlanrahmenDienste'], suche: true },
            { id: 'ressourcen', label: 'Ressourcen', href: '#/ressourcen', icon: 'box', seiten: ['Ressourcen', 'RessourcenVerwaltung'], suche: true },
        ],
    },
    {
        gruppe: 'Inhalte',
        eintraege: [
            // MT-7: Die Leseseite eines Beitrags gehört zum Menüpunkt „Beiträge“ —
            // der Eintrag bleibt aktiv, die Seitenleiste zeigt den Ort (N4).
            // `modul`: Rechte-/Modulschranke je Menüpunkt (bleibt erhalten).
            { id: 'beitraege', label: 'Beiträge', href: '#/beitraege', icon: 'file-text', seiten: ['Beitraege', 'BeitragDetail'], modul: 'beitraege', suche: true },
            // MT-7: dito für einen Wiki-Eintrag (eigene Unterseite seit dieser Karte).
            { id: 'wiki', label: 'Wiki', href: '#/wiki', icon: 'help-circle', seiten: ['Wiki', 'WikiArtikel'], modul: 'wiki', suche: true },
            { id: 'lieder', label: 'Lieder', href: '#/lieder', icon: 'music', seiten: ['Lieder', 'LiedDetail', 'LiedNeu', 'LiedImport', 'Liedgruppen', 'LiedgruppeDetail'], modul: 'lieder', suche: true },
            // WEB-3: „Website“ steht bei den Inhalten — die Redaktion der
            // Gemeinde-Seiten ist eine Inhaltsaufgabe (Entwurf A1). Sichtbar für
            // die WEBSITE_ROLLEN (System Manager, Administrator,
            // Website-Moderator); der Server prüft nach.
            {
                id: 'website', label: 'Website', href: '#/website', icon: 'globe',
                seiten: ['Website'], rollen: WEBSITE_ROLLEN, suche: true,
            },
        ],
    },
]

/**
 * Fußbereich der Seitenleiste (Entwurf A1): „Einstellungen“ steht dort, nicht
 * in der Gruppenliste. Nur Administration — der Server prüft jede Seite erneut.
 * ON-3b: „Einrichtung“ bleibt KEIN Menüpunkt (Ersteinrichtung des Containers).
 */
export const FUSS_EINTRAEGE = [
    // UI-R10: `verwaltung: 'personen'` statt `rolle: 'admin'` — wer verwalten
    // darf, ist seit R-11a NICHT mehr nur der Administrator. Die Rolle steht
    // als Kennung am Eintrag; ob sie zutrifft, entscheiden `sichtbareEintraege`
    // und `sichtbarerFuss` aus den Flags der Sitzung (Boot: `is_admin`,
    // `ist_mitgliederverwaltung`). Nur Komfort — der Server prüft jede Seite.
    //
    // CHAT-R2a-2 (Punkt d): Der Anfragen-Zähler hängt HIER. Vorher saß er am
    // Menüpunkt „Personen“; der ist mit CHAT-R2a entfallen, und ohne diesen
    // Umzug wären offene Registrierungsanfragen in der Navigation unsichtbar
    // geworden. Die Seitenleiste liest `badge: 'anfragen'` (AppSidebar,
    // `badgeFuer`), die Handy-Leiste/Schublade zeigt dieselbe Zahl am selben
    // Eintrag — eine Quelle, eine Abfrage (`useVerwaltung.js`).
    { id: 'einstellungen', label: 'Einstellungen', href: '#/einstellungen', icon: 'settings', seiten: ['Einstellungen', 'EinstellungenGemeinde', 'EinstellungenAnmeldung', 'EinstellungenRollen', 'EinstellungenRegistrierung', 'EinstellungenDatenschutz', 'EinstellungenDatensicherung', 'EinstellungenMailversand', 'EinstellungenDevModus', 'EinstellungenPapierkorb', 'EinstellungenFristen',
        // CHAT-7b-UI-b: „Gesperrte Personen“ (eigene Kontaktsperren) ist ein
        // Abschnitt dieses Eintrags — kein zweiter Menüpunkt.
        'EinstellungenSperren',
        'EinstellungenWebsite', 'EinstellungenGestaltung',
        // CHAT-R2a: der umgezogene Personenbereich ist ein Abschnitt der
        // Einstellungen (Gruppe „Datenschutz“, eigene Adresse
        // `#/einstellungen/personenverwaltung`) — die Seitenleiste markiert
        // dort weiter „Einstellungen“, kein zweiter Eintrag.
        'EinstellungenPersonenverwaltung',
        // CHAT-R2a-2 (Punkt f): Auch die ALTEN Personen-Seiten markieren den
        // Einstellungen-Eintrag. Sie bleiben erreichbar (eigene Adressen,
        // Router ohne Weiterleitung), gehören aber zum umgezogenen Bereich —
        // ohne sie stünde die Seitenleiste dort ohne Markierung da.
        'Personen', 'MitgliederListe', 'MitgliederUebersicht', 'MitgliederAnfragen',
        'MitgliederDatenschutz', 'MitgliederImport', 'MitgliederLoeschantraege',
        'Einrichtung'],
        // CHAT-7b-UI-b (Review R1, Punkt 2): KEINE `verwaltung`-Stufe mehr.
        // „Einstellungen“ enthält seit dieser Karte den Abschnitt „Gesperrte
        // Personen“ — eigene Daten, gedacht für JEDE angemeldete Person. Die
        // Verwaltungs-Unterseiten schützt weiter der Router
        // (`ADMIN_ONLY_PAGES`/`PERSONEN_VERWALTUNG_PAGES` je Unterseite), und
        // `pages/Einstellungen.vue` filtert seine Abschnitte selbst.
        // Das Abzeichen `anfragen` hängt am Eintrag, wird aber NUR gezeichnet,
        // wenn die Sitzung es sehen darf (`badgeFuer` → `darfAnfragenZaehlerSehen`,
        // sonst ist die Zahl ohnehin `null`).
        badge: 'anfragen', suche: true },
]

/**
 * Adressen, die AUSSCHLIESSLICH Admin-Seiten öffnen (Rechte-Guard des Routers
 * und Sichtbarkeit im Menü ziehen aus DERSELBEN Liste — sonst liefen sie
 * auseinander). „Dev-Befunde“ und der Entwicklermodus liegen im Profilmenü.
 */
export const MENUE_EINTRAEGE = [...MENUE.flatMap(g => g.eintraege), ...FUSS_EINTRAEGE]

/** Reiter des Personen-Bereichs (Entwurf A3; Entscheidung 4: jede Adresse eigen).
 *  Nur Reiter, deren Inhalt es schon gibt — kein toter Knopf.
 *  UX3a: „Adressbuch“ und „Datenschutz“ sind Reiter dieses Bereichs geworden
 *  (vorher eigene Menüpunkte); die Adressen liegen unter `#/personen/…`. */
export const MITGLIEDER_REITER = [
    // UX3b (Entwurf A3, Entscheidung Manuel): VIER Reiter — Liste · Anfragen ·
    // Datenschutz · Import. „Liste“ ist für ALLE sichtbar und zeigt je Rolle
    // die passende Quelle (Mitgliederliste oder Adressbuch-Sicht); ein eigener
    // Reiter „Adressbuch“ entfällt, weil die Liste diese Sicht schon ist.
    // Reiter, die nur der Mitgliederbereich selbst kennt (Übersicht,
    // Löschanträge), stehen hier NICHT: sie haben weiter ihre Adresse, sind
    // aber kein Reiter des Bereichs mehr (Entwurf A3).
    { id: 'liste', label: 'Liste', href: '#/personen/liste', seite: 'MitgliederListe', rolle: 'alle' },
    // UI-R10: der Personenbereich gehört der Mitgliederverwaltung (R-11a) —
    // `verwaltung: 'personen'`, nicht mehr `rolle: 'admin'`.
    { id: 'anfragen', label: 'Anfragen', href: '#/personen/anfragen', seite: 'MitgliederAnfragen', verwaltung: 'personen' },
    { id: 'datenschutz', label: 'Datenschutz', href: '#/personen/datenschutz', seite: 'MitgliederDatenschutz', verwaltung: 'personen' },
    { id: 'import', label: 'Import', href: '#/personen/import', seite: 'MitgliederImport', verwaltung: 'personen' },
]

/**
 * Unterbereiche von „Anfragen“ (UX-A2a, UX3j).
 *
 * Bis UX-A2a waren sie eine zweite Reiterzeile IN der Anfragen-Seite, danach
 * eingerückte Einträge der Mitglieder-Bereichsliste. UX3j (Entwurf A3, Manuel
 * 08.11.) holt sie zurück in die Seite: sie stehen als ZWEITE, kleinere
 * Reiterzeile direkt unter der Reiterzeile — kein Seitenbaum mehr.
 *
 * Entwurf A2 (Operator-Review, Punkt 3): „Anfragen“ selbst IST der erste
 * Unterbereich — der Hauptpunkt mit der Zahl führt auf die Anfragenliste.
 *
 * Jeder Unterbereich hat eine EIGENE ADRESSE als PFADTEIL
 * (`#/personen/anfragen/links`, Vorgabe der Karte UX3j: `#/personen/<reiter>[/<unter>]`;
 * eingebettet `#/einstellungen/personenverwaltung/anfragen/links`, CHAT-R2a-2).
 * Lesezeichen funktionieren damit unverändert; die alten `?bereich=`-Adressen
 * leiten im Router dauerhaft um (router.js, WEITERLEITUNGEN).
 *
 * `seite` gilt für alle drei Ansichten — die Seitenleiste markiert weiter
 * „Personen“, der Rechte-Guard (`ADMIN_ONLY_PAGES`) prüft weiter
 * `MitgliederAnfragen`.
 */
export const ANFRAGEN_UNTERBEREICHE = [
    // UI-R10: Registrierungslinks und -formulare sind Personenbereich.
    { id: 'anfragen', label: 'Anfragen', seite: 'MitgliederAnfragen', verwaltung: 'personen' },
    { id: 'links', label: 'Links & QR-Codes', seite: 'MitgliederAnfragen', verwaltung: 'personen' },
    { id: 'formulare', label: 'Formulare', seite: 'MitgliederAnfragen', verwaltung: 'personen' },
]

/** Der Unterbereich, auf den der Hauptpunkt „Anfragen“ führt (die Liste). */
export const ANFRAGEN_HAUPTBEREICH = 'anfragen'

/**
 * CHAT-R2a-2 (Punkt a): Die Personenverwaltung ist ein Abschnitt der
 * Einstellungen. Eingebettet (`#/einstellungen/personenverwaltung/<reiter>`)
 * dürfen die Reiter NICHT über `#/personen/…` aus dem Rahmen springen — sie
 * bleiben unter der Adresse des Abschnitts.
 *
 * Deshalb bekommt jede Adresse hier EINE Basis: die eingebettete
 * (`#/einstellungen/personenverwaltung`) oder die alte Bereichsadresse
 * (`#/personen`). Beide Formen bleiben gültig; die eingebettete ist die, die
 * der Rahmen benutzt.
 */
export const PERSONENVERWALTUNG_BASIS = '#/einstellungen/personenverwaltung'

/** Basis der Personen-Adressen: eingebettet oder der alte Bereich. */
export function personenBasis(eingebettet = false) {
    return eingebettet ? PERSONENVERWALTUNG_BASIS : '#/personen'
}

/**
 * Adresse eines Personen-Reiters in der gewählten Basis.
 * Eingebettet: `#/einstellungen/personenverwaltung/<reiter>` — die Liste ist
 * der Abschnitt selbst (kein `/liste`-Anhängsel, sonst führte der Reiter
 * „Liste“ auf eine Adresse, die es nicht gibt).
 */
export function personenReiterHref(id, eingebettet = false) {
    return eingebettet ? `${PERSONENVERWALTUNG_BASIS}/${id}` : `#/personen/${id}`
}

/** Adresse eines Anfragen-Unterbereichs (Pfadteil, UX3j). */
export function anfragenUnterbereichHref(bereich, eingebettet = false) {
    const id = bereich || ANFRAGEN_HAUPTBEREICH
    if (id === ANFRAGEN_HAUPTBEREICH) return personenReiterHref('anfragen', eingebettet)
    return `${personenReiterHref('anfragen', eingebettet)}/${id}`
}

/**
 * Unterbereich aus einer Adresse lesen (`#/personen/anfragen[/<unter>]`).
 * Unbekannte Werte fallen auf den Hauptbereich zurück — keine leere Seite
 * über einer getippten Adresse. (Die alte Form `?bereich=…` wird im Router
 * vorher umgeschrieben; hier steht nur die neue Adresse.)
 *
 * CHAT-R2a-2 (Punkt a): auch die eingebettete Adresse
 * (`#/einstellungen/personenverwaltung/anfragen[/<unter>]`) wird gelesen.
 */
export function anfragenUnterbereichAusHash(hash) {
    const roh = typeof hash === 'string' ? hash : ''
    const pfad = roh.split('?')[0].replace(/\/+$/, '')
    // Beide Basen (`#/personen` und `#/einstellungen/personenverwaltung`).
    const praefix = [`#/personen/anfragen`, `${PERSONENVERWALTUNG_BASIS}/anfragen`]
        .map(b => `${b}/`)
        .find(b => pfad.startsWith(b))
    const wert = praefix ? pfad.slice(praefix.length) : ANFRAGEN_HAUPTBEREICH
    return sichtbareAnfragenUnterbereiche({ istAdmin: true }).some(u => u.id === wert)
        ? wert
        : ANFRAGEN_HAUPTBEREICH
}

/**
 * Werte der Einträge: EINE Reiterzeile, ein Wert je Reiter (die Seitenkennung
 * — dieselbe Liste dient Reitern und Adressen). Ober- und Unterpunkt teilen
 * sich NICHT denselben Wert — die Unterbereiche tragen `anfragen:<bereich>`.
 */
export function bereichsWert(seite) {
    return seite || ''
}

/** Wert eines Unterbereichs: Seite plus Unterbereich. */
export function unterbereichsWert(seite, bereich) {
    return bereich ? `${seite}:${bereich}` : bereichsWert(seite)
}

/**
 * Die Reiterzeile von „Personen“ — EINE Quelle für Oberfläche, Tests und
 * Adressen (UX3j, Entwurf A3).
 *
 * Vorher trug `mitgliederBereichEintraege` die linke Seitenliste (UX-A2a);
 * die ist mit A3 entfallen. Die Reiterzeile steht jetzt oben in JEDEM Reiter,
 * gleich aussehend — die Einträge hier beschreiben sie.
 *
 * @param {{istAdmin?: boolean, istMitgliederverwaltung?: boolean,
 *          anfragenZahl?: number|null, eingebettet?: boolean}} optionen
 *          `eingebettet` (CHAT-R2a-2, Punkt a): innerhalb der Einstellungen
 *          tragen die Reiter die Adresse des Abschnitts
 *          (`#/einstellungen/personenverwaltung/<reiter>`), sonst die alte
 *          Bereichsadresse (`#/personen/<reiter>`).
 * @returns {Array<{id, label, href, value, seite, verwaltung, zahl}>}
 */
export function personenReiter({ istAdmin = false, istMitgliederverwaltung = false, anfragenZahl = null, eingebettet = false } = {}) {
    return sichtbareMitgliederReiter({ istAdmin, istMitgliederverwaltung }).map(r => ({
        id: r.id,
        label: r.label,
        href: personenReiterHref(r.id, eingebettet),
        value: r.id,
        seite: r.seite,
        verwaltung: r.verwaltung,
        // Kennzahl offener Anfragen: ohne Serverzahl bleibt sie null — dann
        // zeigt der Eintrag NICHTS an (nie eine erfundene 0).
        zahl: r.id === 'anfragen' ? (anfragenZahl ?? null) : null,
    }))
}

/**
 * Die zweite, kleinere Reiterzeile der Unterbereiche von „Anfragen“.
 * Null, wenn der Bereich „Anfragen“ nicht sichtbar ist (ohne Recht).
 * `eingebettet` wie bei `personenReiter` (Adresse des Einstellungen-Abschnitts).
 */
export function personenAnfragenReiter({ istAdmin = false, istMitgliederverwaltung = false, eingebettet = false } = {}) {
    const rechte = { istAdmin, istMitgliederverwaltung }
    if (!sichtbareMitgliederReiter(rechte).some(r => r.id === 'anfragen')) return []
    return sichtbareAnfragenUnterbereiche(rechte).map(u => ({
        id: u.id,
        label: u.label,
        href: anfragenUnterbereichHref(u.id, eingebettet),
        value: u.id,
        seite: u.seite,
        verwaltung: u.verwaltung,
        zahl: null,
    }))
}

/** Sichtbare Unterbereiche von „Anfragen“ (ohne Recht: keine). */
export function sichtbareAnfragenUnterbereiche({ istAdmin = false, istMitgliederverwaltung = false } = {}) {
    const rechte = { istAdmin, istMitgliederverwaltung }
    return ANFRAGEN_UNTERBEREICHE.filter(u => !u.verwaltung || verwaltungZutreffend(u.verwaltung, rechte))
}

/**
 * Welcher Personen-Reiter gehört zu einer Adresse? (`#/personen/<reiter>`)
 * → `id` aus `MITGLIEDER_REITER` oder null, wenn die Adresse nicht dazugehört.
 * UX3j: Die Reiter stehen in der Adresse; die Zuordnung liegt hier, damit
 * Oberfläche und Tests dieselbe Regel lesen.
 *
 * CHAT-R2a-2 (Punkt a): Die Personenverwaltung ist ein Abschnitt der
 * Einstellungen. Deshalb gilt AUCH die eingebettete Form
 * `#/einstellungen/personenverwaltung/<reiter>` (die Liste ist der Abschnitt
 * selbst: ohne Anhängsel). Die alten `#/personen/*`-Adressen bleiben
 * unverändert gültig — beide Formen werden hier gelesen.
 */
export function personenReiterAusHash(hash, { istAdmin = false, istMitgliederverwaltung = false } = {}) {
    const roh = typeof hash === 'string' ? hash : ''
    const pfad = roh.split('?')[0].replace(/\/+$/, '')
    const rechte = { istAdmin, istMitgliederverwaltung }
    const sichtbar = sichtbareMitgliederReiter(rechte)
    // Die eingebettete Adresse des Abschnitts selbst ist der Reiter „Liste“.
    if (pfad === PERSONENVERWALTUNG_BASIS) {
        return sichtbar.some(r => r.id === LISTE_REITER_ID) ? LISTE_REITER_ID : null
    }
    // Beide Adressformen gelten: der alte Bereich UND der Einstellungen-Abschnitt.
    const adressen = sichtbar.flatMap(r => [
        { id: r.id, href: personenReiterHref(r.id, false) },
        { id: r.id, href: personenReiterHref(r.id, true) },
    ])
    const treffer = adressen.find(r => r.href === pfad)
        // Unteradresse des Reiters (`#/personen/anfragen/links`,
        // `#/einstellungen/personenverwaltung/anfragen/links`) gehört zum Reiter.
        || adressen
            .filter(r => pfad.startsWith(`${r.href}/`))
            .sort((a, b) => b.href.length - a.href.length)[0]
    return treffer ? treffer.id : null
}

/** Kennung des Einstiegs-Reiters (die Liste ist für alle da). */
const LISTE_REITER_ID = 'liste'

/** Symbolvorrat: Pfade im 24×24-Raster. */
export const ICON_PFADE = {
    home: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 22V12h6v10',
    users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
    // CHAT-R2a: „Nachrichten“ (der Chat-Bereich, vormals „Personen“) — Sprech-
    // blase mit zwei Strichen, aus derselben Strichfamilie (24er-Raster,
    // Strichstärke 2, runde Enden; dieselbe Form wie `nachricht` in
    // components/ui/symbole.mjs).
    nachricht: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M22 7l-10 6L2 7',
    'layout-grid': 'M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z',
    'book-open': 'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z',
    calendar: 'M3 4h18v16H3z M16 2v4 M8 2v4 M3 10h18',
    clock: 'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z M12 6v6l4 2',
    'user-plus': 'M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M12 7a4 4 0 1 1-4-4 M20 8v6 M23 11h-6',
    'git-branch': 'M6 3v12 M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M18 9a9 9 0 0 1-9 9',
    'bar-chart-2': 'M18 20V10 M12 20V4 M6 20v-6',
    shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
    box: 'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z M3.27 6.96L12 12.01l8.73-5.05 M12 22.08V12',
    folder: 'M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z',
    'file-text': 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M16 13H8 M16 17H8 M10 9H8',
    'clipboard-list': 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2 M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z M9 12l1 1 2-2 M9 16l1 1 2-2 M16 12l1 1 2-2 M16 16l1 1 2-2',
    'clipboard-check': 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2 M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1z M9 14l2 2 4-4',
    'help-circle': 'M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3 M12 17h.01 M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z',
    music: 'M9 18V5l12-2v13 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
    moderation: 'M4 5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1z M14 5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1z M4 15a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1z M14 17h6 M17 14v6',
    // WEB-3: Globus für „Website“.
    globe: 'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z M2 12h20 M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z',
    // CHAT-3a (Review R1): „Mehr“ der Handy-Leiste — drei Punkte, waagerecht,
    // als ECHTE Striche (Review: die erste Fassung `M6 12h.01` zeichnet bei
    // `stroke-linecap: butt` je nach Browser nichts). Länge 0,5 px, damit die
    // runden Enden einen Punkt von rund 2 px ergeben — 24er-Raster,
    // Strichstärke 2, dieselbe Strichfamilie wie die übrigen Symbole.
    mehr: 'M6 12h.5 M12 12h.5 M18 12h.5',
    settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
}

/**
 * Sichtbare Einträge einer Gruppe für den aktuellen Nutzer.
 * Das Ausblenden ist nur Komfort — der Server prüft jedes Recht erneut.
 *
 * `rollen` (WEB-3): der Eintrag erscheint, wenn EINE der genannten Rollen in
 * der Sitzung liegt. Die Rollenliste kommt aus dem Boot-Objekt
 * (`window.__DIakonosBOOT.roles`); ohne Angabe gilt sie als leer, also sieht
 * ein Nutzer ohne bekannte Rollen den Eintrag nicht (fail closed).
 */
/**
 * Module, die der Server für diese Sitzung freigibt (R-3, das EINE
 * Rechtesystem). `null` = Boot kennt die Liste nicht (alter Stand) → keine
 * Modul-Filterung.
 */
export function bootModule() {
    const liste = globalThis.__DIakonosBOOT?.module_sichtbar
    return Array.isArray(liste) ? liste : null
}

/**
 * Die EINE Regel „welche Verwaltungsrolle trifft auf diese Sitzung zu?“.
 *
 * UI-R10 (Manuel 11.11.: „Der Admin ist ja der einzige der alles darf“): Seit
 * R-11a gibt es ZWEI Verwaltungsstufen — den Administrator (`is_admin`, darf
 * alles) und die Mitgliederverwaltung (`ist_mitgliederverwaltung`, der
 * Personenbereich). Menüeinträge tragen deshalb NICHT mehr eine feste Rolle,
 * sondern `verwaltung: 'admin' | 'personen'`:
 *
 *   'admin'     — nur Administration. Gemeinde-Einstellungen, Einrichtung,
 *                 Papierkorb, Fehlerberichte, Gruppen anlegen, Rollen in
 *                 Gruppen, Dienstbereiche.
 *   'personen'  — Personenbereich. Mitglieder, Konten/Zugang, Registrierung,
 *                 Anmeldeeinstellungen, Datenschutz, Statistik — also alles,
 *                 was auch die Mitgliederverwaltung darf.
 *
 * Fail closed: nur ein echtes `true` zählt. `istMitgliederverwaltung` ist im
 * Boot-Objekt des Servers `is_admin || Systemrolle Mitgliederadministrator`;
 * fehlt das Feld (alter Server), gilt es als `false` — dann sieht nur der
 * Administrator die Einträge (der Server prüft ohnehin erneut).
 */
export function verwaltungZutreffend(stufe, { istAdmin = false, istMitgliederverwaltung = false } = {}) {
    if (istAdmin !== true) {
        if (istMitgliederverwaltung !== true) return false
    }
    return stufe !== 'admin' || istAdmin === true
}

/** Trifft eine Rollenkennung (`rolle: 'admin' | 'alle'`) auf diese Sitzung zu? */
function rollenKennungZutreffend(rolle, rechte) {
    if (rolle === 'admin') return rechte.istAdmin === true
    return true // 'alle' — und alles Unbekannte bleibt sichtbar (wie bisher)
}

export function sichtbareEintraege(gruppe, { istAdmin = false, istTester = false, istGast = false, rollen = [], module = bootModule(), istMitgliederverwaltung = false } = {}) {
    const meineRollen = new Set(
        (Array.isArray(rollen) ? rollen : []).map(r => String(r || '').trim()),
    )
    const meineModule = Array.isArray(module) ? new Set(module) : null
    const rechte = { istAdmin, istMitgliederverwaltung }
    return (gruppe.eintraege || []).filter(eintrag => {
        if (eintrag.verwaltung && !verwaltungZutreffend(eintrag.verwaltung, rechte)) return false
        if (!rollenKennungZutreffend(eintrag.rolle, rechte)) return false
        // R-3: ohne Leserecht im Modul kein Menüpunkt (Admin bekommt vom
        // Server alle Module). Durchgesetzt wird serverseitig.
        if (eintrag.modul && meineModule && !meineModule.has(eintrag.modul)) return false
        if (Array.isArray(eintrag.rollen) && eintrag.rollen.length
            && !eintrag.rollen.some(r => meineRollen.has(r))) return false
        if (eintrag.tester && !(istAdmin && istTester)) return false
        if (istGast) {
            // Gäste sehen nur Start, Kalender und Profil (wie bisher, N5).
            // UX3a2: „Dienste“ wieder entfernt — UX3a hatte den Punkt für
            // Gäste geöffnet, die Seite ist aber (wie vor UX3a) nicht für sie
            // gedacht; der Router sperrt sie ebenso.
            return eintrag.seiten.some(s => GAST_SEITEN.includes(s))
        }
        return true
    })
}

/** Menü-Einträge, deren Seiten ein Gast öffnen darf (N5, Entwurf A8). */
export const GAST_SEITEN = ['Home', 'Kalender']

/** Sichtbare Reiter des Mitglieder-Bereichs (ohne Rechte = nur Liste).
 *
 *  UI-R10: „Anfragen · Datenschutz · Import“ sind Personenbereich — sie
 *  erscheinen für die Mitgliederverwaltung UND für den Administrator, nicht
 *  mehr nur für Administratoren. Ohne `istMitgliederverwaltung` (alter Server)
 *  bleibt die alte Regel: nur der Administrator sieht sie.
 */
export function sichtbareMitgliederReiter({ istAdmin = false, istMitgliederverwaltung = false } = {}) {
    const rechte = { istAdmin, istMitgliederverwaltung }
    return MITGLIEDER_REITER.filter(r => !r.verwaltung || verwaltungZutreffend(r.verwaltung, rechte))
}

/** Sichtbare Reiter einer Bereichsliste (dieselbe Rollenregel wie das Menü).
 *
 *  `darfPlanen` (UX3c) ist das Planungsrecht des Servers
 *  (`plantypen_liste`/`einrichten_rechte` konnten gelesen werden = der Aufrufende
 *  ist Admin, Bereichs- oder Gruppenverantwortlicher). Reiter mit
 *  `rolle: 'planer'` erscheinen nur dann — ein reiner Admin ohne Planungsrecht
 *  sieht keinen leeren Reiter „Dienstpläne“, ein Planer ohne Admin sieht ihn
 *  (vorher war er für Nicht-Admins gesperrt). Fehlt der Wert (`undefined`),
 *  gilt die Administration: die Rechte werden geladen, der Reiter bleibt
 *  stehen (kein Aufblitzen beim ersten Anzeigen).
 */
export function sichtbareReiter(reiter, { istAdmin = false, darfPlanen, istMitgliederverwaltung = false } = {}) {
    const planen = typeof darfPlanen === 'boolean' ? darfPlanen : istAdmin
    const rechte = { istAdmin, istMitgliederverwaltung }
    return (reiter || []).filter(r => {
        // UI-R10: Reiter mit `verwaltung` tragen ihre Stufe selbst (z. B.
        // „Vorlagen“ = Administration, nicht Personenbereich).
        if (r.verwaltung) return verwaltungZutreffend(r.verwaltung, rechte)
        if (r.rolle === 'admin') return istAdmin
        if (r.rolle === 'planer') return istAdmin || planen
        return true
    })
}

/**
 * Seitenname einer Bereichs-Adresse (`#/dienste/vorlagen` → `DiensteVorlagen`).
 * Der Abfrageteil (`?bereich=…`) und ein Schluss-Schrägstrich werden ignoriert.
 * UX3c: Auch UNTERADRESSEN markieren ihren Reiter (`#/dienste/vorlagen/chorplan`
 * → `DiensteVorlagen`, `#/dienste/dienstplaene/plan/abc` → `DiensteDienstplaene`),
 * sonst stünde beim Bearbeiten einer Vorlage kein Reiter als „aktiv“.
 * → null, wenn die Adresse nicht zum Bereich gehört.
 */
export function reiterAusHash(reiter, hash) {
    const roh = String(hash || '').split('?')[0].replace(/\/+$/, '')
    const treffer = (reiter || []).find(r => r.href === roh)
    if (treffer) return treffer.seite
    // Unteradresse: längster passender Reiter gewinnt, damit
    // `#/dienste/meine-dienste/…` nicht den Reiter „Dienstpläne“ erbt.
    const unter = (reiter || [])
        .filter(r => roh.startsWith(`${r.href}/`))
        .sort((a, b) => b.href.length - a.href.length)[0]
    return unter ? unter.seite : null
}

/** Menüeintrag zu einem Seitennamen finden (für die Kopfleiste).
 *  Durchsucht die Gruppen UND den Fußbereich („Einstellungen“). */
export function eintragZuSeite(seitenName) {
    for (const gruppe of MENUE) {
        for (const eintrag of gruppe.eintraege) {
            if (eintrag.seiten.includes(seitenName)) return { gruppe: gruppe.gruppe, eintrag }
        }
    }
    for (const eintrag of FUSS_EINTRAEGE) {
        if (eintrag.seiten.includes(seitenName)) return { gruppe: '', eintrag }
    }
    return null
}

/** Brotkrumen zu einer Seite aus der Menüdefinition (S12). */
export function krumenZuSeite(seitenName) {
    const treffer = eintragZuSeite(seitenName)
    if (!treffer) return [seitenName]
    return [treffer.eintrag.label]
}

/**
 * Reiter des Bereichs „Dienste“ (UX3a, Entwurf A2 … UX3b/3c/3d bauen die
 * Inhalte). Die Reiter heißen genau wie im Entwurf:
 *   „Meine Dienste“ · „Dienstpläne“ · „Vorlagen“
 * Jeder Reiter hat eine EIGENE Adresse (Entscheidung 4: jeder Bereichsteil ist
 * teilbar). Der Einstieg `#/dienste` öffnet „Meine Dienste“.
 *
 * Nur Reiter, deren Inhalt es schon gibt — kein toter Knopf: „Meine Dienste“
 * ist die bisherige Seite `#/planrahmen/meine-dienste`, „Dienstpläne“ die
 * bisherige Planübersicht `#/planrahmen`, „Vorlagen“ die Einrichtung
 * (`#/planrahmen/einrichten`). Die Seitennamen `Dienste` /
 * `DiensteDienstplaene` / `DiensteVorlagen` gibt es nur, damit die
 * Seitenleiste den Bereich „Dienste“ markiert — dort entsteht kein zweiter
 * Eintrag. Unterbereiche (einzelner Plan, Vorlagen-Editor, Stammdaten)
 * markieren weiter „Dienstpläne“ über ihre Seitennamen.
 *
 * UX3c (Kartentext): Start ist „Meine Dienste“ — für ALLE Rollen.
 * „Dienstpläne“ ist Planungsarbeit und erscheint nur mit Planungsrecht
 * (`rolle: 'planer'`, Recht kommt vom Server). „Vorlagen“ bleibt
 * Verwaltungsarbeit (`rolle: 'admin'`).
 */
export const DIENSTE_REITER = [
    { id: 'meine-dienste', label: 'Meine Dienste', href: '#/dienste/meine-dienste', seite: 'PlanrahmenDienste', rolle: 'alle' },
    { id: 'dienstplaene', label: 'Dienstpläne', href: '#/dienste/dienstplaene', seite: 'DiensteDienstplaene', rolle: 'planer' },
    { id: 'vorlagen', label: 'Vorlagen', href: '#/dienste/vorlagen', seite: 'DiensteVorlagen', rolle: 'admin' },
]

/** Reiter des Bereiches „Lieder“ (UX3a): „Lieder“ und „Liedgruppen“.
 *  Liedgruppen war bis UX3a ein eigener Menüpunkt; jetzt ein Reiter. */
export const LIEDER_REITER = [
    { id: 'lieder', label: 'Lieder', href: '#/lieder', seite: 'Lieder', rolle: 'alle' },
    { id: 'liedgruppen', label: 'Liedgruppen', href: '#/lieder/gruppen', seite: 'Liedgruppen', rolle: 'alle' },
]

/** Reiter des Kalenders (UX3a, Entwurf A4): Monat · Woche · Liste · „Zu prüfen“.
 *  Die Reiter „Monat/Woche/Liste“ werden von KronosTopbar gezeichnet (eigener
 *  Umschalter); `seite` bleibt für beide „Kalender“. „Zu prüfen“ ist die
 *  frühere Moderationsseite und nur für Moderatoren sichtbar (Server prüft). */
export const KALENDER_PRUEF_REITER = {
    id: 'pruefen', label: 'Zu prüfen', seite: 'Pruefen', href: '#/kalender/pruefen',
}

/**
 * CHAT-6-UI: Der zweite Eintrag der „Zu prüfen“-Seite — der Reiter „Chat“ mit
 * den Meldungen aus dem Chat. Er steht am Kalender-Kopf, weil das der Ort ist,
 * an dem „Zu prüfen“ heute hängt (Konzept 2.5: „kein neuer Ort in der
 * Oberfläche“). Sichtbar NUR, wenn der Server die Meldungen ausliefert; die
 * Kennzahl sind die offenen Meldungen (`meldungen_liste` → `offen`).
 */
export const KALENDER_CHAT_REITER = {
    id: 'chat', label: 'Chat', seite: 'Pruefen', href: '#/kalender/pruefen?reiter=chat',
}

/**
 * Reiter, die der Kalender dem aktuellen Nutzer ANZEIGT (UX3d).
 *
 * Entwurf A4 zeigt am Kopf des Kalenders EINE Leiste
 * **Monat · Woche · Liste · Zu prüfen (n)**. Der letzte Eintrag erscheint nur
 * für Moderatoren — Entscheidung Manuel (UX3d): „nur für Moderatoren
 * sichtbar“. Das Recht kommt aus dem Boot-Objekt (`can_moderate`, dieselbe
 * Quelle wie `get_session_info` im Server); ohne Angabe gilt `false`
 * (fail closed — lieber kein Reiter als einer, der „Zugriff verweigert“
 * anzeigt).
 *
 * Die Zahl offener Prüfungen (`offeneZahl`) ist eine Kennzahl, kein Wert:
 * fehlt sie oder ist sie keine Zahl, bleibt die Beschriftung ohne Zahl — nie
 * eine erfundene 0.
 *
 * CHAT-6-UI: `chatZahl` (offene Meldungen) und `chatRecht` fügen den Reiter
 * „Chat“ hinzu — nur wenn der Server die Meldungen liefert (`chatRecht`),
 * nie geraten.
 *
 * @param {{can_moderate?: boolean, offeneZahl?: number|null,
 *          chatRecht?: boolean, chatZahl?: number|null}} optionen
 * @returns {Array<{id: string, label: string, href: string|null, seite: string,
 *                  zahl: number|null, aktiv: string}>}
 *          `aktiv` ist der Ansichtsname, den `KronosTopbar` als aktiv markiert
 *          (`dayGridMonth`/`timeGridWeek`/`listMonth`/`pruefen`).
 */
export function kalenderReiter({ can_moderate = false, offeneZahl = null,
    chatRecht = false, chatZahl = null } = {}) {
    const zahl = (offeneZahl === null || offeneZahl === undefined || offeneZahl === '')
        ? null
        : (Number.isFinite(Number(offeneZahl)) ? Number(offeneZahl) : null)
    const reiter = [
        // `ansicht: true` = Umschalter derselben Seite (Knopf im Bauteil),
        // ohne = eigene Seite (Link). Das Bauteil entscheidet NICHT anhand
        // von `href` — ein gesetzter `href` an einem Umschalter würde daraus
        // einen Seitenwechsel machen.
        { id: 'monat', label: 'Monat', href: '#/kalender', ansicht: true, seite: 'Kalender', zahl: null, aktiv: 'dayGridMonth' },
        { id: 'woche', label: 'Woche', href: null, ansicht: true, seite: 'Kalender', zahl: null, aktiv: 'timeGridWeek' },
        { id: 'liste', label: 'Liste', href: null, ansicht: true, seite: 'Kalender', zahl: null, aktiv: 'listMonth' },
    ]
    if (can_moderate === true) {
        reiter.push({
            id: KALENDER_PRUEF_REITER.id,
            label: KALENDER_PRUEF_REITER.label,
            href: KALENDER_PRUEF_REITER.href,
            ansicht: false,
            seite: KALENDER_PRUEF_REITER.seite,
            zahl: (zahl !== null && zahl > 0) ? zahl : null,
            aktiv: KALENDER_PRUEF_REITER.id,
        })
    }
    // CHAT-6-UI: zweiter Eintrag der Seite „Zu prüfen“. Er trägt seinen
    // eigenen Zustand (Meldungen aus dem Chat) — deshalb `aktiv: 'chat'`,
    // damit der Kopf den richtigen Eintrag markiert.
    //
    // Das Recht ist EIGENSTÄNDIG (Review CHAT-6 R1): „Meldungen prüfen“
    // (HV/MV/GL der Gruppe, Meldestelle im 1:1) hängt NICHT an
    // `can_moderate` (Kalender). Wer nur Meldungen prüfen darf, sieht diesen
    // Reiter — und die Seite führt ihn in den Chat-Zweig.
    if (chatRecht === true) {
        const chatN = Number(chatZahl)
        reiter.push({
            id: KALENDER_CHAT_REITER.id,
            label: KALENDER_CHAT_REITER.label,
            href: KALENDER_CHAT_REITER.href,
            ansicht: false,
            seite: KALENDER_CHAT_REITER.seite,
            zahl: (Number.isFinite(chatN) && chatN > 0) ? chatN : null,
            aktiv: KALENDER_CHAT_REITER.id,
        })
    }
    return reiter
}
