<script lang="ts">
  import type { Footer } from "@partyround/game-sdk/screen";
  import {
    playerColor,
    seatName,
    seatRow,
    signedPoints,
    stageColors,
    type Seats,
  } from "@partyround/display-model";
  import AccentDot from "../kit/accent-dot.svelte";
  import FacePill from "../kit/face-pill.svelte";
  import { itemIn } from "../kit/motion";
  import PlayerTokens from "../kit/player-tokens.svelte";
  import StageText from "../kit/stage-text.svelte";

  // Room for the tokens beside the note at the bottom of the frame.
  const TOKEN_ROW_WIDTH = 1300;
  const AWARD_HEIGHT = 84;
  const AWARD_STAGGER_MS = 80;

  let { footer, seats }: { footer: Footer; seats: Seats } = $props();
</script>

<!-- The row along the bottom of the frame: who has acted, or who scored. -->
{#if footer._tag === "Tokens"}
  <div class="tokens">
    <PlayerTokens
      entries={footer.tokens.map((token) => ({ ...seatRow(seats, token.playerId), lit: token.lit }))}
      rowWidth={TOKEN_ROW_WIDTH}
    />
    <StageText role="body" color={stageColors.textMuted}>{footer.note}</StageText>
  </div>
{:else if footer.awards.length === 0}
  <div class="awards">
    <StageText role="lead" color={stageColors.textMuted}>{footer.empty}</StageText>
  </div>
{:else}
  <div class="awards">
    {#each footer.awards as award, index (award.playerId)}
      <div in:itemIn={index * AWARD_STAGGER_MS}>
        <FacePill
          radius={AWARD_HEIGHT / 2}
          style="display: flex; align-items: center; gap: 14px; height: {AWARD_HEIGHT}px;
            padding: 0 30px"
        >
          <AccentDot color={playerColor(seats, award.playerId)} />
          <StageText role="chip" color={stageColors.ink}>
            {seatName(seats, award.playerId)}
          </StageText>
          <StageText role="chip" color={stageColors.gold} style="font-weight: 900">
            {signedPoints(award.points)}
          </StageText>
        </FacePill>
      </div>
    {/each}
  </div>
{/if}

<style>
  .tokens {
    display: flex;
    flex: none;
    align-items: flex-end;
    justify-content: space-between;
    margin-top: auto;
  }

  .awards {
    display: flex;
    gap: 18px;
    margin-top: auto;
  }
</style>
