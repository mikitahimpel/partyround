<script lang="ts">
  import {
    rankedRows,
    stageColors,
    winnerDetail,
    winnerHeadline,
    type BoardRow,
    type RankedRow,
  } from "@partyround/display-model";
  import { splitStandings } from "@partyround/client-display";
  import { celebrateIn } from "../kit/motion";
  import Prop from "../kit/prop.svelte";
  import StageText from "../kit/stage-text.svelte";
  import StandingPill from "../kit/standing-pill.svelte";
  import type { UiLocale } from "@partyround/schema";

  const COLUMN_WIDTH = 380;
  const PODIUM_BOX = { width: 620, height: 620 };
  // Pills land one after another, the winners' side last, so the headline's names arrive on cue.
  const LAND_STAGGER_MS = 120;
  const WINNERS_DELAY_MS = 500;

  let { rows, locale }: { rows: ReadonlyArray<BoardRow>; locale: UiLocale } = $props();

  const ranked = $derived(rankedRows(rows));
  const split = $derived(splitStandings(ranked));
</script>

{#snippet column(pills: ReadonlyArray<RankedRow>, delayMs: number)}
  <div class="column" style="width: {COLUMN_WIDTH}px">
    {#each pills as row, index (row.id)}
      <div in:celebrateIn={delayMs + index * LAND_STAGGER_MS}>
        <StandingPill {row} />
      </div>
    {/each}
  </div>
{/snippet}

<!-- The final standings: winners left of the podium prop, the rest of the table right of it. -->
<div class="stage">
  <div class="heading">
    <StageText role="hero" lines={1} style="text-align: center">
      {winnerHeadline(ranked, locale)}
    </StageText>
    <StageText role="lead" color={stageColors.textMuted}>{winnerDetail(ranked, locale)}</StageText>
  </div>
  <div class="podium">
    {@render column(split.winners, WINNERS_DELAY_MS)}
    <Prop name="quiz-podium-stage-cutout" box={PODIUM_BOX} />
    {@render column(split.others, 0)}
  </div>
</div>

<style>
  .stage {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    height: 100%;
  }

  .heading {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    max-width: 100%;
    margin-top: -24px;
  }

  .podium {
    display: flex;
    flex: 1;
    align-self: stretch;
    align-items: center;
    justify-content: center;
    gap: 40px;
  }

  .column {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
</style>
