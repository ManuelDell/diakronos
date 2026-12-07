/**
 * VORL-S3 (Manuel 07.12.) — die Personentabelle im Schritt „Wer?“:
 * „Ich habe eine Liste von Menschen, die haben bestimmte Eigenschaften, und
 * ich kann sie im Plan neu definieren und zuweisen.“
 *
 * Zeilen sind die Personen des Personenpools, Spalten die Eigenschaften der
 * Vorlage (Angaben der Art „Haken“). Eine Eigenschaft ist erst ZUWEISBAR,
 * wenn sie in einer gespeicherten Version der Vorlage steht — der Server
 * nimmt nur solche an.
 */

/** Eigenschaften (Art „tag“) des Entwurfs, mit dem Urteil „zuweisbar“. */
export function eigenschaften(definition, stammdaten) {
  const entwurf = Array.isArray(definition?.merkmale?.person) ? definition.merkmale.person : []
  const gespeichert = new Set((stammdaten?.merkmale?.person || []).map((m) => m?.id).filter(Boolean))
  return entwurf
    .filter((m) => m && typeof m === 'object' && (m.art || 'tag') === 'tag')
    .map((m) => ({
      id: String(m.id || ''),
      name: String(m.name || m.id || ''),
      zuweisbar: Boolean(m.id) && gespeichert.has(m.id),
      quelle: m,
    }))
}

/** Personen als Zeilen; `werte[eigenschaft]` ist true/false. */
export function personenZeilen(stammdaten, spalten) {
  const personen = Array.isArray(stammdaten?.personen) ? stammdaten.personen : []
  return personen
    .filter((p) => p && p.kennung)
    .map((p) => ({
      kennung: String(p.kennung),
      anzeige: String(p.anzeige || p.name || p.kennung),
      werte: Object.fromEntries((spalten || []).map((s) => [s.id, p.merkmale?.[s.id] === true])),
    }))
    .sort((a, b) => a.anzeige.localeCompare(b.anzeige, 'de'))
}

/** „4 predigt regelmäßig · 3 predigt als Gast · 1 Person ohne Eigenschaft“. */
export function zusammenfassung(zeilen, spalten) {
  const teile = (spalten || []).filter((s) => s.zuweisbar)
    .map((s) => `${(zeilen || []).filter((z) => z.werte[s.id]).length} ${s.name}`)
  const ohne = (zeilen || []).filter((z) => !(spalten || []).some((s) => z.werte[s.id])).length
  if ((spalten || []).length && ohne) teile.push(`${ohne} ${ohne === 1 ? 'Person' : 'Personen'} ohne Eigenschaft`)
  return teile.join(' · ')
}

/** Die Schreibanfrage für EINEN Haken (Form von `merkmale_pflegen`). */
export function hakenAnfrage(person, eigenschaft, an) {
  return [{ ziel: 'person', schluessel: eigenschaft, ziel_id: person, wert: Boolean(an) }]
}
