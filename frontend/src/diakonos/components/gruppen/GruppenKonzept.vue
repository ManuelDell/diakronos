<template>
  <!-- GRUPPEN-LEER (Manuel 30.11.): Solange es nichts gibt, erklärt die Seite
       kurz die drei Ebenen — in der Liste UND im Organigramm derselbe
       Baustein. Keine Karte in der Karte: drei Zeilen auf dem Grund. -->
  <section class="gk" aria-labelledby="gk-titel" data-test="gruppen-konzept">
    <h2 id="gk-titel" class="gk-titel">{{ KONZEPT_TITEL }}</h2>
    <p class="gk-einleitung">{{ KONZEPT_EINLEITUNG }}</p>
    <ol class="gk-ebenen">
      <li v-for="(e, i) in KONZEPT_EBENEN" :key="e.id" class="gk-ebene" :class="'gk-ebene--' + (i + 1)">
        <span class="gk-symbol" aria-hidden="true"><DkSymbol :name="e.symbol" :groesse="20" /></span>
        <div class="gk-text">
          <h3 class="gk-name">{{ e.name }}</h3>
          <p class="gk-satz">{{ e.satz }}</p>
          <p class="gk-beispiel">{{ e.beispiel }}</p>
        </div>
      </li>
    </ol>
    <p class="gk-schluss">{{ schluss.text }}</p>
    <!-- Sekundär: der EINE gefüllte Knopf der Ansicht ist „Anlegen“ im Kopf. -->
    <DkButton v-if="schluss.typ" variant="secondary" @click="$emit('anlegen', schluss.typ)">
      {{ schluss.knopf }}
    </DkButton>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import DkButton from '../ui/DkButton.vue'
import DkSymbol from '../ui/DkSymbol.vue'
import {
  KONZEPT_TITEL, KONZEPT_EINLEITUNG, KONZEPT_EBENEN, konzeptSchluss,
} from '../../composables/gruppenAnlegen.mjs'

const props = defineProps({
  /** Die Menü-Einträge von `anlegeEintraege` — was diese Sitzung anlegen kann. */
  eintraege: { type: Array, default: () => [] },
})
defineEmits(['anlegen'])

const schluss = computed(() => konzeptSchluss(props.eintraege))
</script>

<style scoped>
.gk {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--sp-3);
  max-width: 62ch;
  padding: var(--sp-5) 0;
}
.gk-titel { margin: 0; font-size: var(--fs-h4); font-weight: var(--fw-h); color: var(--text); }
.gk-einleitung,
.gk-schluss { margin: 0; color: var(--muted); font-size: var(--fs); line-height: 1.55; }
.gk-ebenen {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
.gk-ebene { display: flex; align-items: flex-start; gap: var(--sp-3); }
/* Die Einrückung zeigt die Gliederung: Gruppe im Dienstbereich, Untergruppe
   in der Gruppe. */
.gk-ebene--2 { margin-left: var(--sp-5); }
.gk-ebene--3 { margin-left: calc(var(--sp-5) * 2); }
.gk-symbol {
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  width: var(--control-h);
  height: var(--control-h);
  border-radius: var(--radius);
  background: var(--accent-soft);
  color: var(--accent);
}
.gk-text { display: flex; flex-direction: column; gap: var(--sp-1); min-width: 0; }
.gk-name { margin: 0; font-size: var(--fs-md); font-weight: var(--fw-fett); color: var(--text); }
.gk-satz { margin: 0; color: var(--text); font-size: var(--fs); line-height: 1.5; }
.gk-beispiel { margin: 0; color: var(--muted); font-size: var(--fs-sm); line-height: 1.5; }
@media (max-width: 720px) {
  .gk-ebene--2 { margin-left: var(--sp-3); }
  .gk-ebene--3 { margin-left: var(--sp-5); }
}
</style>
