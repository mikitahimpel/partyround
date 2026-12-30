<script lang="ts">
  import type { StageScreen } from "@partyround/game-sdk/screen";
  import {
    boardRows,
    rankedRows,
    resultNoteColor,    stageColors,
    standingsBoard,
    type Seats,
  } from "@partyround/display-model";
  import Prop from "../kit/prop.svelte";
  import StageText from "../kit/stage-text.svelte";
  import StandingPill from "../kit/standing-pill.svelte";
  import { materialCss } from "../kit/material";

  const PROP_BOX = { width: 240, height: 240 };
  const STANDING_ROWS = 5;
  const STANDING_HEIGHT = 84;

  type Results = Extract<StageScreen, { readonly _tag: "Results" }>;
  let { screen, seats }: { screen: Results; seats: Seats } = $props();

  const standings = $derived(
    rankedRows(boardRows(standingsBoard(screen.standings, seats))).slice(0, STANDING_ROWS),
  );
</script>

<!-- Numbered results beside the standings, under a prop, a title and an unnumbered lead. -->
<div class="results">
  <div class="summary">
    <div class="summary-head">
      <Prop name={screen.prop} box={PROP_BOX} />
      <StageText role="headline" style="flex: 1">{screen.title}</StageText>
    </div>
    <div class="rows">
      {#if screen.lead !== undefined}
        <div class="lead">
          <StageText role="body" lines={2} style="flex: 1">{screen.lead.text}</StageText>
          <StageText role="body" color={stageColors.live}>{screen.lead.note}</StageText>
        </div>
      {/if}
      {#each screen.rows as row (row.number)}
        <div
          class="row"
          style="box-shadow: {materialCss('surface')}; background: {stageColors.card}"
        >
          <StageText role="label" color={stageColors.gold} style="width: 40px; font-weight: 900">
            {row.number}
          </StageText>
          <StageText role="body" lines={1} style="flex: 1">{row.text}</StageText>
          <StageText role="body" color={resultNoteColor(row.tone)}>{row.note}</StageText>
        </div>
      {/each}
    </div>
  </div>
  <div class="standings">
    {#each standings as row (row.id)}
      <StandingPill {row} height={STANDING_HEIGHT} />
    {/each}
  </div>
</div>

<style>
  .results {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 64px;
    height: 100%;
  }

  .summary {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 40px;
    min-width: 0;
  }

  .summary-head {
    display: flex;
    align-items: center;
    gap: 32px;
  }

  .rows {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .lead {
    display: flex;
    align-items: center;
    gap: 24px;
    padding: 0 32px 8px;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 24px;
    padding: 24px 32px;
    border-radius: 28px;
  }

  .standings {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 16px;
    width: 520px;
  }
</style>
