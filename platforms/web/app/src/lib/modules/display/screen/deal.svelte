<script lang="ts">
  import type { DealCard } from "@partyround/game-sdk/screen";
  import { stageColors } from "@partyround/display-model";
  import StageText from "../kit/stage-text.svelte";
  import { materialCss } from "../kit/material";

  const CARD_HEIGHT = 170;
  const FACE_DOWN = "···";

  let { cards }: { cards: ReadonlyArray<DealCard> } = $props();
</script>

<!-- Cards dealt one by one into a row on the word grid's columns; those still to come lie
     face down. -->
<div class="row">
  {#each cards as card, slot (slot)}
    {const dealt = $derived(card.value !== undefined)}
    <div
      class="card"
      style="height: {CARD_HEIGHT}px;
        background: {dealt ? stageColors.cream : stageColors.card};
        box-shadow: {dealt ? materialCss('face') : materialCss('surface')}"
    >
      <div class="top">
        <StageText role="body" color={dealt ? stageColors.inkMuted : stageColors.textFaint}>
          {card.caption}
        </StageText>
        <span class="badge" style="background: {dealt ? stageColors.coral : stageColors.pillDark}">
          <StageText role="body" color={dealt ? stageColors.text : stageColors.textMuted}>
            {card.badge}
          </StageText>
        </span>
      </div>
      <StageText role="title" color={dealt ? stageColors.ink : stageColors.textFaint} lines={1}>
        {card.value ?? FACE_DOWN}
      </StageText>
    </div>
  {/each}
</div>

<style>
  /* The same three columns and gutter as the word pills underneath (choice-pills.svelte). */
  /* The extra space below keeps the clues reading as their own row, not a third row of words. */
  .row {
    display: flex;
    gap: 20px;
    margin-bottom: 12px;
  }

  .card {
    flex: 1 1 31%;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    box-sizing: border-box;
    padding: 20px 28px;
    border-radius: 36px;
  }

  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .badge {
    display: flex;
    align-items: center;
    height: 46px;
    padding: 0 18px;
    border-radius: 23px;
  }
</style>
