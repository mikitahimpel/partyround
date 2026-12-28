<script lang="ts">
  import type { DealCard } from "@partyround/game-sdk/screen";
  import { stageColors } from "@partyround/display-model";
  import StageText from "../kit/stage-text.svelte";

  const CARD_WIDTH = 360;
  const CARD_HEIGHT = 170;
  // Dealt cards fan out a little, like the website's clue illustration.
  const TILT_DEGREES = [-4, 0, 4];
  const FACE_DOWN = "···";

  let { cards }: { cards: ReadonlyArray<DealCard> } = $props();
</script>

<!-- Cards dealt one by one into a row; those still to come lie face down. -->
<div class="row">
  {#each cards as card, slot (slot)}
    {const dealt = $derived(card.value !== undefined)}
    <div
      class="card"
      style="width: {CARD_WIDTH}px; height: {CARD_HEIGHT}px;
        transform: rotate({TILT_DEGREES[slot] ?? 0}deg);
        background: {dealt ? stageColors.cream : stageColors.card};
        border-color: {dealt ? 'transparent' : stageColors.cardBorder}"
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
  .row {
    display: flex;
    justify-content: center;
    gap: 40px;
  }

  .card {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    box-sizing: border-box;
    padding: 20px 28px;
    border: 2px solid;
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
