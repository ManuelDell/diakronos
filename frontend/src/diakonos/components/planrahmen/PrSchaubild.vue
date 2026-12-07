<template>
  <!-- VORL-UX1: kleine Schaubilder für die Erklärblöcke am „i“. Reines SVG,
       Farben aus den Tokens der Seite; der Satz im Block trägt die Aussage,
       das Bild zeigt den Zusammenhang. -->
  <svg
    v-if="art === 'ablauf'" class="pr-sb" viewBox="0 0 380 118" role="img"
    aria-label="Vorlage und Stammdaten ergeben über die Automatik einen Plan-Entwurf, der veröffentlicht wird."
  >
    <rect class="pr-sb-gold" x="2" y="6" width="92" height="40" rx="6" /><text class="pr-sb-fett" x="48" y="24" text-anchor="middle">Vorlage</text><text class="pr-sb-leise" x="48" y="38" text-anchor="middle">Aufbau, Regeln</text>
    <rect class="pr-sb-kasten" x="2" y="70" width="92" height="40" rx="6" /><text class="pr-sb-fett" x="48" y="88" text-anchor="middle">Stammdaten</text><text class="pr-sb-leise" x="48" y="102" text-anchor="middle">Personen, Listen</text>
    <rect class="pr-sb-marke" x="130" y="38" width="80" height="40" rx="6" /><text class="pr-sb-hell" x="170" y="62" text-anchor="middle">Automatik</text>
    <rect class="pr-sb-kasten" x="240" y="38" width="64" height="40" rx="6" /><text class="pr-sb-fett" x="272" y="56" text-anchor="middle">Entwurf</text><text class="pr-sb-leise" x="272" y="70" text-anchor="middle">Zeitraum</text>
    <rect class="pr-sb-kasten" x="326" y="38" width="52" height="40" rx="6" /><text class="pr-sb-fett" x="352" y="62" text-anchor="middle">Plan</text>
    <path class="pr-sb-linie" d="M94 26 H112 V50 H128 M94 90 H112 V66 H128 M210 58 H238 M304 58 H324" />
    <path class="pr-sb-pfeil" d="M128 50 l-6 -3 v6 z M128 66 l-6 -3 v6 z M238 58 l-6 -3 v6 z M324 58 l-6 -3 v6 z" />
  </svg>

  <svg
    v-else-if="art === 'plan'" class="pr-sb" viewBox="0 0 380 112" role="img"
    aria-label="Im Plan ist jeder Termin eine Zeile und jedes Feld eine Spalte."
  >
    <rect class="pr-sb-kasten" x="70" y="22" width="308" height="20" rx="3" />
    <text class="pr-sb-fett" x="78" y="36">Datum</text><text class="pr-sb-fett" x="140" y="36">Thema</text><text class="pr-sb-fett" x="240" y="36">Leitung</text><text class="pr-sb-fett" x="316" y="36">Musik</text>
    <text class="pr-sb-text" x="78" y="58">Fr 11.12.</text><text class="pr-sb-text" x="140" y="58">Warten lernen</text><text class="pr-sb-text" x="240" y="58">Jonas B.</text><text class="pr-sb-text" x="316" y="58">Band</text>
    <text class="pr-sb-text" x="78" y="80">Fr 18.12.</text><text class="pr-sb-text" x="140" y="80">Weihnachtsfeier</text><text class="pr-sb-text" x="240" y="80">Miriam K.</text><text class="pr-sb-leise" x="316" y="80">entfällt</text>
    <path class="pr-sb-trenner" d="M70 66 H378 M70 88 H378" />
    <text class="pr-sb-goldtext" x="2" y="58">Termin</text><text class="pr-sb-leise" x="2" y="70">= Zeile</text>
    <text class="pr-sb-goldtext" x="240" y="12">Feld = Spalte</text>
    <text class="pr-sb-goldtext" x="378" y="104" text-anchor="end">Anlass ändert den Termin</text>
  </svg>

  <svg
    v-else-if="art === 'trichter'" class="pr-sb" viewBox="0 0 380 62" role="img"
    aria-label="Kriterien verengen den Personenpool schrittweise auf die Kandidaten eines Feldes."
  >
    <rect class="pr-sb-kasten" x="2" y="8" width="84" height="44" rx="6" /><text class="pr-sb-fett" x="44" y="27" text-anchor="middle">Personenpool</text><text class="pr-sb-leise" x="44" y="42" text-anchor="middle">44 Personen</text>
    <rect class="pr-sb-kasten" x="100" y="8" width="84" height="44" rx="6" /><text class="pr-sb-fett" x="142" y="27" text-anchor="middle">in der Gruppe</text><text class="pr-sb-leise" x="142" y="42" text-anchor="middle">18 Personen</text>
    <rect class="pr-sb-kasten" x="198" y="8" width="84" height="44" rx="6" /><text class="pr-sb-fett" x="240" y="27" text-anchor="middle">mit Angabe</text><text class="pr-sb-leise" x="240" y="42" text-anchor="middle">5 Personen</text>
    <rect class="pr-sb-gold" x="296" y="8" width="82" height="44" rx="6" /><text class="pr-sb-fett" x="337" y="27" text-anchor="middle">Kandidaten</text><text class="pr-sb-goldtext" x="337" y="42" text-anchor="middle">für das Feld</text>
    <path class="pr-sb-linie" d="M86 30 H98 M184 30 H196 M282 30 H294" />
    <path class="pr-sb-pfeil" d="M98 30 l-5 -3 v6 z M196 30 l-5 -3 v6 z M294 30 l-5 -3 v6 z" />
  </svg>

  <svg
    v-else-if="art === 'automatik'" class="pr-sb" viewBox="0 0 380 84" role="img"
    aria-label="Muss-Regeln streichen Kandidaten, Sollte-Regeln sortieren die übrigen, der beste wird eingetragen; bleibt niemand übrig, bleibt das Feld leer."
  >
    <rect class="pr-sb-kasten" x="2" y="6" width="82" height="40" rx="6" /><text class="pr-sb-fett" x="43" y="30" text-anchor="middle">Kandidaten</text>
    <rect class="pr-sb-kasten" x="100" y="6" width="84" height="40" rx="6" /><text class="pr-sb-fett" x="142" y="24" text-anchor="middle">muss</text><text class="pr-sb-leise" x="142" y="38" text-anchor="middle">streicht</text>
    <rect class="pr-sb-kasten" x="200" y="6" width="84" height="40" rx="6" /><text class="pr-sb-fett" x="242" y="24" text-anchor="middle">sollte</text><text class="pr-sb-leise" x="242" y="38" text-anchor="middle">sortiert</text>
    <rect class="pr-sb-gold" x="300" y="6" width="78" height="40" rx="6" /><text class="pr-sb-fett" x="339" y="30" text-anchor="middle">Vorschlag</text>
    <path class="pr-sb-linie" d="M84 26 H98 M184 26 H198 M284 26 H298" />
    <path class="pr-sb-pfeil" d="M98 26 l-5 -3 v6 z M198 26 l-5 -3 v6 z M298 26 l-5 -3 v6 z" />
    <path class="pr-sb-strich" d="M142 46 V68 H196" /><path class="pr-sb-pfeil" d="M198 68 l-5 -3 v6 z" />
    <text class="pr-sb-goldtext" x="204" y="72">niemand übrig: Feld bleibt leer</text>
  </svg>
</template>

<script setup>
defineProps({
  /** 'ablauf' | 'plan' | 'trichter' | 'automatik' */
  art: { type: String, required: true },
})
</script>

<style scoped>
/* Die Schrift ist Teil der Zeichnung (viewBox 380 breit) und skaliert mit ihr:
   deshalb ein Bruchteil der kleinsten Schriftstufe statt einer eigenen Größe. */
.pr-sb { display: block; width: 100%; height: auto; }
.pr-sb-kasten { fill: var(--dk-surface-2); stroke: var(--dk-border); }
.pr-sb-gold { fill: var(--accent-soft); stroke: var(--accent); }
.pr-sb-marke { fill: var(--primary); }
.pr-sb-text { fill: var(--dk-text); font-size: calc(var(--fs-12) * 0.92); }
.pr-sb-fett { fill: var(--dk-text); font-size: calc(var(--fs-12) * 0.92); font-weight: var(--fw-fett); }
.pr-sb-leise { fill: var(--dk-text-muted); font-size: calc(var(--fs-12) * 0.84); }
.pr-sb-hell { fill: var(--primary-ink); font-size: calc(var(--fs-12) * 0.92); font-weight: var(--fw-fett); }
.pr-sb-goldtext { fill: var(--accent-ink, var(--dk-text-muted)); font-size: calc(var(--fs-12) * 0.84); font-weight: var(--fw-fett); }
.pr-sb-linie { stroke: var(--dk-text-muted); stroke-width: 1.2; fill: none; }
.pr-sb-strich { stroke: var(--dk-text-muted); stroke-width: 1.2; fill: none; stroke-dasharray: 3 3; }
.pr-sb-trenner { stroke: var(--dk-border); stroke-width: 1; fill: none; }
.pr-sb-pfeil { fill: var(--dk-text-muted); }
</style>
