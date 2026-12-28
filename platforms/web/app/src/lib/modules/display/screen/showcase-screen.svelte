<script lang="ts">
  import type { StageScreen } from "@partyround/game-sdk/screen";
  import { stageColors, type Seats } from "@partyround/display-model";
  import Prop from "../kit/prop.svelte";
  import StageCard from "../kit/stage-card.svelte";
  import StageText from "../kit/stage-text.svelte";
  import FooterRow from "./footer-row.svelte";
  import People from "./people.svelte";

  const CARD_WIDTH = 640;
  const PROP_BOX = { width: 560, height: 520 };

  type Showcase = Extract<StageScreen, { readonly _tag: "Showcase" }>;
  let { screen, seats }: { screen: Showcase; seats: Seats } = $props();
</script>

<!-- A prop on its card beside a title, a line and the players' pills; a footer under both. -->
<div class="stage">
  <div class="top">
    <StageCard style="width: {CARD_WIDTH}px; flex: none">
      <Prop name={screen.prop} box={PROP_BOX} />
    </StageCard>
    <div class="copy">
      <StageText role="headline">{screen.title}</StageText>
      <StageText role="lead" color={stageColors.textMuted}>{screen.detail}</StageText>
      <People look="pills" entries={screen.people} {seats} />
    </div>
  </div>
  {#if screen.footer !== undefined}
    <FooterRow footer={screen.footer} {seats} />
  {/if}
</div>

<style>
  .stage {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 32px;
    height: 100%;
  }

  .top {
    display: flex;
    flex: 1;
    gap: 48px;
    min-height: 0;
  }

  .copy {
    display: flex;
    flex: 1;
    flex-direction: column;
    justify-content: center;
    gap: 24px;
    min-width: 0;
  }
</style>
