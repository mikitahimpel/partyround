<script lang="ts">
  import { countdownLabel, secondsUntil, stageColors } from "@partyround/display-model";
  import Prop from "../kit/prop.svelte";
  import StageText from "../kit/stage-text.svelte";

  const PUCK_BOX = { width: 620, height: 540 };
  const COUNT_FONT_SIZE = 240;
  // The count overlaps the puck's base, as the round timer's seconds do.
  const COUNT_OVERLAP = -96;

  type Props = { gameTitle: string; startsAt: number; now: number };
  let { gameTitle, startsAt, now }: Props = $props();
</script>

<div class="stage">
  <StageText role="title" color={stageColors.textMuted}>{gameTitle} starts in</StageText>
  <div class="puck">
    <Prop name="timer-puck" box={PUCK_BOX} />
    <StageText
      role="hero"
      style="font-size: {COUNT_FONT_SIZE}px; line-height: {COUNT_FONT_SIZE}px;
        font-weight: 900; margin-top: {COUNT_OVERLAP}px; position: relative"
    >
      {countdownLabel(secondsUntil(startsAt, now))}
    </StageText>
  </div>
</div>

<style>
  .stage {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 24px;
    height: 100%;
  }

  .puck {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
</style>
