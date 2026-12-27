<script lang="ts">
  import type { Snippet } from "svelte";
  import type { PropName } from "@partyround/display-model";
  import Prop from "./prop.svelte";
  import StageCard from "./stage-card.svelte";

  // The showcase card of the lobby mockup: 820 px wide, the prop filling most of it.
  const HERO_CARD_WIDTH = 820;
  const PROP_BOX = { width: 720, height: 680 };
  // The prop sits a little above centre, leaving the corner for a badge.
  const PROP_LIFT = -24;
  const BADGE_INSET = 28;

  type Props = { prop: PropName; face?: Snippet; badge?: Snippet };
  let { prop, face, badge }: Props = $props();
</script>

<StageCard style="width: {HERO_CARD_WIDTH}px; align-self: stretch; flex: none">
  <Prop name={prop} box={PROP_BOX} style="margin-top: {PROP_LIFT}px" {face} />
  {#if badge !== undefined}
    <div class="badge" style="right: {BADGE_INSET}px; bottom: {BADGE_INSET}px">
      {@render badge()}
    </div>
  {/if}
</StageCard>

<style>
  .badge {
    position: absolute;
  }
</style>
