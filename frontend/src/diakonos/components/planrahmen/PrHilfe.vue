<template>
  <!-- VORL-UX1 (Manuel 07.12.): das „i“ neben einer Block-Überschrift. Die
       Erklärung des Blocks — Text, Schaubild, Tabelle — erscheint beim
       Überfahren, bei Tastaturfokus und auf Tippen (am Handy gibt es kein
       Überfahren). Im Editor selbst steht kein ausgeschriebener Erklärtext. -->
  <span v-if="block" class="pr-hilfe" :class="{ 'is-offen': offen }" @mouseleave="offen = false">
    <DkButton
      class="pr-hilfe-knopf"
      variant="ghost"
      size="sm"
      :aria-label="'Erklärung: ' + block.titel"
      :aria-describedby="hilfeId"
      :aria-expanded="offen ? 'true' : 'false'"
      @click="umschalten"
      @keydown.escape="offen = false"
    >i</DkButton>
    <span :id="hilfeId" class="pr-hilfe-block" role="tooltip">
      <strong class="pr-hilfe-titel">{{ block.titel }}</strong>
      <span class="pr-hilfe-text">{{ block.text }}</span>
      <PrSchaubild v-if="block.schaubild" class="pr-hilfe-bild" :art="block.schaubild" />
      <table v-if="block.tabelle" class="pr-hilfe-tabelle">
        <thead><tr><th v-for="k in block.tabelle.kopf" :key="k" scope="col">{{ k }}</th></tr></thead>
        <tbody>
          <tr v-for="(z, i) in block.tabelle.zeilen" :key="i">
            <td v-for="(zelle, j) in z" :key="j">{{ zelle }}</td>
          </tr>
        </tbody>
      </table>
      <span v-if="block.zusatz" class="pr-hilfe-text">{{ block.zusatz }}</span>
    </span>
  </span>
</template>

<script setup>
import { computed, ref } from 'vue'
import DkButton from '../ui/DkButton.vue'
import PrSchaubild from './PrSchaubild.vue'
import { hilfeblock } from './hilfebloecke.mjs'

const props = defineProps({
  /** Kennung des Blocks in `hilfebloecke.mjs`, z. B. 'felder'. */
  id: { type: String, required: true },
})
/** Auf Klick/Tippen offen gehalten — das Überfahren erledigt das CSS. */
const offen = ref(false)
let zaehler = 0
const hilfeId = computed(() => `pr-hilfe-${props.id}-${(zaehler += 1)}`)
const block = computed(() => hilfeblock(props.id))

/** Das „i“ sitzt oft in einer Beschriftung: der Klick darf das Feld nicht auslösen. */
function umschalten(ereignis) {
  ereignis?.stopPropagation?.()
  ereignis?.preventDefault?.()
  offen.value = !offen.value
}
</script>

<style scoped>
.pr-hilfe { position: relative; display: inline-flex; align-items: center; vertical-align: middle; margin-left: var(--sp-2); }
.pr-hilfe .pr-hilfe-knopf {
  flex: none; width: var(--sp-5); min-width: 0; height: var(--sp-5); min-height: 0; max-height: var(--sp-5);
  padding: 0; line-height: 1;
  font-size: var(--fs-12); font-weight: var(--fw-fett); font-style: italic; text-transform: none;
  color: var(--dk-text-muted); background: var(--dk-surface);
  border: var(--rahmen-breite) solid var(--rahmen-farbe); border-radius: 50%; cursor: help;
}
.pr-hilfe .pr-hilfe-knopf:hover, .pr-hilfe .pr-hilfe-knopf:focus-visible, .pr-hilfe.is-offen .pr-hilfe-knopf {
  color: var(--dk-text); border-color: var(--accent); background: var(--accent-soft);
}
.pr-hilfe-block {
  position: absolute; left: 0; top: calc(100% + var(--sp-1)); z-index: 30;
  width: min(420px, calc(100vw - var(--sp-8)));
  padding: var(--sp-4); border-radius: var(--radius-lg, 12px);
  background: var(--dk-surface); color: var(--dk-text);
  border: var(--rahmen-breite) solid var(--rahmen-farbe);
  box-shadow: var(--shadow-lg);
  font-size: var(--fs-12); font-weight: var(--fw-normal); line-height: 1.5;
  text-transform: none; letter-spacing: normal; text-align: left; white-space: normal;
  display: none; flex-direction: column; gap: var(--sp-3);
}
.pr-hilfe:hover .pr-hilfe-block,
.pr-hilfe:focus-within .pr-hilfe-block,
.pr-hilfe.is-offen .pr-hilfe-block { display: flex; }
.pr-hilfe-titel { font-size: var(--fs-14); font-weight: var(--fw-fett); }
.pr-hilfe-text { color: var(--dk-text-muted); }
.pr-hilfe-tabelle { border-collapse: collapse; width: 100%; }
.pr-hilfe-tabelle th, .pr-hilfe-tabelle td {
  text-align: left; vertical-align: top; padding: var(--sp-1) var(--sp-2);
  border-bottom: var(--rahmen-breite) solid var(--rahmen-farbe);
}
.pr-hilfe-tabelle th { color: var(--dk-text-muted); font-weight: var(--fw-fett); background: var(--dk-surface-2); }
.pr-hilfe-tabelle td:first-child { font-weight: var(--fw-fett); white-space: nowrap; }
.pr-hilfe-tabelle tr:last-child td { border-bottom: none; }
/* Am Finger gilt die große Trefferfläche des Knopf-Bausteins — dann ist das
   „i“ ein Kreis in dieser Größe statt eines Ovals. */
@media (pointer: coarse) {
  .pr-hilfe .pr-hilfe-knopf { width: auto; max-height: none; aspect-ratio: 1; }
}
/* Inhaltsumbruch, kein Layout: am Handy schwebt nichts — der Block steht auf
   Tippen unter der Überschrift. */
@media (max-width: 640px) {
  /* `contents`: das „i“ bleibt in der Überschrift, der Block bricht darunter
     auf die volle Breite um (statt sich neben das „i“ zu quetschen). */
  .pr-hilfe { position: static; display: contents; }
  .pr-hilfe .pr-hilfe-knopf { margin-left: var(--sp-2); vertical-align: middle; }
  .pr-hilfe-block { position: static; width: 100%; box-shadow: none; margin-top: var(--sp-2); }
  .pr-hilfe:hover .pr-hilfe-block, .pr-hilfe:focus-within .pr-hilfe-block { display: none; }
  .pr-hilfe.is-offen .pr-hilfe-block { display: flex; }
  .pr-hilfe-tabelle td:first-child { white-space: normal; }
}
</style>
