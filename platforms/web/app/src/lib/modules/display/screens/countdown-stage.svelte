<script lang="ts">
  import {
    countdownLabel,
    secondsUntil,
    stageColors,
    stageMarkSize,
    type MarkName,
  } from "@partyround/display-model";
  import { Mark } from "$lib/components/mark";
  import Prop from "../kit/prop.svelte";
  import StageText from "../kit/stage-text.svelte";
  import { getLocale } from "$lib/paraglide/runtime";
  import * as m from "$lib/paraglide/messages";

  const PUCK_BOX = { width: 620, height: 540 };
  const COUNT_FONT_SIZE = 240;
  // The count overlaps the puck's base, as the round timer's seconds do.
  const COUNT_OVERLAP = -96;

  type Props = { gameTitle: string; mode: MarkName; startsAt: number; now: number };
  let { gameTitle, mode, startsAt, now }: Props = $props();
</script>

<div class="stage">
  <div class="title">
    <Mark name={mode} size="{stageMarkSize.countdown}px" />
    <StageText role="title" color={stageColors.textMuted}>
      {m.display_countdown_starts_in({ game: gameTitle })}
    </StageText>
  </div>
  <div class="puck">
    <Prop name="timer-puck" box={PUCK_BOX} />
    <StageText
      role="hero"
      style="font-size: {COUNT_FONT_SIZE}px; line-height: {COUNT_FONT_SIZE}px;
        font-weight: 900; margin-top: {COUNT_OVERLAP}px; position: relative"
    >
      {countdownLabel(secondsUntil(startsAt, now), getLocale())}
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

  .title {
    display: flex;
    align-items: center;
    gap: 20px;
  }

  .puck {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
</style>
