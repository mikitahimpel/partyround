<script lang="ts">
  import type { Snippet } from "svelte";
  import { stageColors } from "@partyround/display-model";
  import { nativeTokens } from "@partyround/tokens";
  import { materialCss } from "./material";

  let { style = "", children }: { style?: string; children: Snippet } = $props();
</script>

<!-- The warm card a hero prop stands in, on the raised material, as the TV's. -->
<div
  class="stage-card"
  style="background: {stageColors.card}; box-shadow: {materialCss('raised')};
    border-radius: {nativeTokens.radius.hero}px; {style}"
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
  }
</style>
