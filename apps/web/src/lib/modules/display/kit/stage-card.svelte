<script lang="ts">
  import type { Snippet } from "svelte";
  import { stageColors } from "@partyround/display-model";

  let { style = "", children }: { style?: string; children: Snippet } = $props();
</script>

<!-- The warm card a hero prop stands in, as on the website's showcase panels. -->
<div
  class="stage-card"
  style="background: {stageColors.card}; border-color: {stageColors.cardBorder}; {style}"
>
  {@render children()}
</div>

<style>
  .stage-card {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    border: 2px solid;
    border-radius: 40px;
  }
</style>
