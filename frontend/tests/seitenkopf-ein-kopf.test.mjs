/**
 * SEITENKOPF (Manuel 01.12.) — EIN Kopf je Seite, EINE Suche.
 *
 * Der Titel steht einmal, fett in der Kopfleiste; im Seiteninhalt gibt es
 * keine zweite Überschrift, keine Brotkrumen, keine erklärende Unterzeile.
 * Die Aktionen der Seite stehen am Desktop in der Leiste, am Handy darunter.
 * Das Suchfeld der Leiste durchsucht die aktuelle Seite.
 * Lauf: node --test tests/seitenkopf-ein-kopf.test.mjs   (cwd = frontend/)
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const SRC = new URL('../src/diakonos/', import.meta.url).pathname
const lies = (p) => readFileSync(join(SRC, p), 'utf8')
const vorlage = (text) => text.slice(0, text.lastIndexOf('</template>'))
function vueDateien(ordner) {
  return readdirSync(join(SRC, ordner)).flatMap((n) => {
    const p = join(ordner, n)
    return statSync(join(SRC, p)).isDirectory() ? vueDateien(p) : (n.endsWith('.vue') ? [p] : [])
  })
}
const k = await import('../src/diakonos/composables/seitenkopf.mjs')

test('SEITENKOPF · 1 — melden, Zurück-Weg aus Krumen, Abräumen nur durch den Besitzer', () => {
  const a = k.neuerBesitzer(); const b = k.neuerBesitzer()
  k.meldeSeitenkopf(a, { titel: '  Jugend \n', krumen: [{ text: 'Gruppen', href: '#/gruppen' }, { text: 'Jugend' }],
    marken: [{ text: 'Inaktiv', variant: 'warn' }, { text: '' }], info: '12 von 40' })
  assert.equal(k.seitenkopf.titel, 'Jugend')
  assert.equal(k.seitenkopf.zurueck, '#/gruppen')
  assert.deepEqual(k.seitenkopf.marken, [{ text: 'Inaktiv', variant: 'warn' }])
  assert.equal(k.seitenkopf.info, '12 von 40')
  k.meldeSeitenkopf(b, { titel: 'Lieder' })
  k.raeumeSeitenkopf(a) // später Abbau der ALTEN Seite löscht den neuen Kopf nicht
  assert.equal(k.seitenkopf.titel, 'Lieder')
  assert.equal(k.seitenkopf.zurueck, '')
  k.raeumeSeitenkopf(b)
  assert.equal(k.seitenkopf.titel, '')
  assert.equal(k.zurueckAus([{ text: 'x', href: 'https://fremd.example' }]), '', 'nur Adressen der App')
})

test('SEITENKOPF · 2 — die Suche ist ein Stapel: der eingebettete Abschnitt gilt, danach wieder die Seite', () => {
  let seite = ''; let innen = ''
  const a = k.neuerBesitzer(); const b = k.neuerBesitzer()
  assert.equal(k.aktiveSeitensuche(), null)
  k.meldeSeitensuche(a, { platzhalter: 'Einstellungen', lesen: () => seite, schreiben: (w) => { seite = w } })
  k.meldeSeitensuche(b, { platzhalter: 'Personen', lesen: () => innen, schreiben: (w) => { innen = w } })
  k.aktiveSeitensuche().schreiben('anna')
  assert.deepEqual([seite, innen], ['', 'anna'])
  k.raeumeSeitensuche(b)
  assert.equal(k.aktiveSeitensuche().platzhalter, 'Einstellungen')
  k.meldeSeitensuche(a, { platzhalter: 'neu', lesen: () => seite, schreiben: () => {} })
  assert.equal(k.seitensuche.stapel.length, 1, 'erneutes Melden verdoppelt nicht')
  k.raeumeSeitensuche(a)
  k.meldeSeitensuche(a, { platzhalter: 'ohne Funktionen' })
  assert.equal(k.aktiveSeitensuche(), null, 'ohne lesen/schreiben keine Suche')
})

test('SEITENKOPF · 3 — die Kopfleiste trägt die EINE Überschrift, keine Brotkrumen', () => {
  const t = vorlage(lies('components/AppTopbar.vue'))
  assert.equal((t.match(/<h1\b/g) || []).length, 1)
  assert.match(t, /<h1 class="dk-topbar-titel"[^>]*>\{\{ titel \}\}<\/h1>/)
  assert.doesNotMatch(t, /dk-crumb/)
  assert.match(t, /id="dk-topbar-aktionen"/)
  assert.match(t, /<KopfSuche\s+v-if="seitenSuche"/)
  const quelle = lies('components/AppTopbar.vue')
  assert.doesNotMatch(quelle, /'Gruppen', 'Detail'/, 'kein Weg „Gruppen · Detail“ mehr')
})

test('SEITENKOPF · 4 — der Baustein meldet und zeigt nur Aktionen (Desktop: Leiste, Handy: Inhalt)', () => {
  const q = lies('components/ui/DkPageHeader.vue')
  const t = vorlage(q)
  assert.doesNotMatch(t, /<h1|dk-ui-brot|pageheader-sub|pageheader-titel/)
  assert.match(t, /<Teleport v-if="\$slots\.actions" to="#dk-topbar-aktionen" defer :disabled="!inLeiste">/)
  assert.match(q, /meldeSeitenkopf\(besitzer/)
  assert.match(q, /const inLeiste = computed\(\(\) => zielDa\.value && !istHandyLage\.value\)/)
  assert.doesNotMatch(q, /\bsub:\s*\{/, 'keine erklärende Unterzeile mehr')
})

test('SEITENKOPF · 5 — keine Seite führt eine zweite Überschrift oder eine Unterzeile am Baustein', () => {
  const verstoesse = []
  for (const p of vueDateien('pages')) {
    const t = vorlage(lies(p))
    if (/class="dk-screen-title"/.test(t)) verstoesse.push(`${p}: eigene Überschrift (.dk-screen-title)`)
    for (const m of t.matchAll(/<DkPageHeader\b[^>]*>/g)) {
      if (/(^|\s):?sub=/.test(m[0])) verstoesse.push(`${p}: Unterzeile am Seitenkopf`)
    }
  }
  assert.deepEqual(verstoesse, [])
})

test('SEITENKOPF · 6 — Listen-Seiten suchen über die Kopfleiste, ohne eigenes Suchfeld', () => {
  for (const [p, modell] of [['pages/Lieder.vue', 'searchQuery'], ['pages/Beitraege.vue', 'searchQuery'],
    ['pages/Ressourcen.vue', 'searchQuery'], ['pages/Wiki.vue', 'searchQuery'],
    ['pages/Mitglieder.vue', 'searchQuery'], ['pages/Personen.vue', 'suchbegriff'], ['pages/Adressbuch.vue', 'search']]) {
    const q = lies(p)
    assert.match(q, new RegExp(`useSeitensuche\\(${modell},`), `${p}: meldet ihre Suche nicht`)
    assert.doesNotMatch(vorlage(q), new RegExp(`v-model="${modell}"`), `${p}: eigenes Suchfeld steht noch`)
  }
  const ks = lies('components/KopfSuche.vue')
  assert.match(ks, /@input="suche\.schreiben\(\$event\.target\.value\)"/)
  assert.match(ks, /@click="\$emit\('ueberall'\)"/)
})

test('SEITENKOPF · 7 — Gruppe: „Aktiv“ nur als Abweichung oder für den Administrator; kein Kürzel im Kopf', () => {
  const q = lies('pages/GruppeDetail.vue')
  assert.match(q, /if \(status === 'Aktiv' && !isAdmin\.value\) return \[\]/)
  const kopf = q.slice(q.indexOf('<DkPageHeader'), q.indexOf('</DkPageHeader>'))
  assert.doesNotMatch(kopf, /grup-avatar|:sub=/)
})
