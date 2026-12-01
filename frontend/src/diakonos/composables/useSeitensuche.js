/**
 * useSeitensuche — die Seite gibt ihr Suchfeld an die Kopfleiste ab
 * (SEITENKOPF, Manuel 01.12.: „fast auf jeder Seite sind zwei Suchoptionen“).
 *
 *   const searchQuery = ref('')
 *   useSeitensuche(searchQuery, { platzhalter: 'Lieder durchsuchen …', beiEingabe: onSearchInput })
 *
 * `modell` ist das Ref, das die Seite ohnehin filtert; `beiEingabe` läuft nach
 * jeder Eingabe (z. B. verzögertes Nachladen). `aktiv` (Ref/Getter) schaltet
 * die Meldung ab, solange die Seite gar keine Suche zeigen soll.
 */
import { onBeforeUnmount, watchEffect, unref } from 'vue'
import { meldeSeitensuche, neuerBesitzer, raeumeSeitensuche } from './seitenkopf.mjs'

export function useSeitensuche(modell, { platzhalter = '', beiEingabe = null, aktiv = true } = {}) {
  const besitzer = neuerBesitzer()
  watchEffect(() => {
    const an = typeof aktiv === 'function' ? aktiv() : unref(aktiv)
    if (!an) { raeumeSeitensuche(besitzer); return }
    meldeSeitensuche(besitzer, {
      platzhalter: typeof platzhalter === 'function' ? platzhalter() : unref(platzhalter),
      lesen: () => modell.value,
      schreiben: (wert) => {
        modell.value = wert
        if (typeof beiEingabe === 'function') beiEingabe(wert)
      },
    })
  })
  onBeforeUnmount(() => raeumeSeitensuche(besitzer))
}
