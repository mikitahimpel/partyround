<script lang="ts">
  import { secondsUntil, stageColors } from "@partyround/display-model";
  import Prop from "./prop.svelte";
  import StageText from "./stage-text.svelte";

  // The last seconds turn coral so the room notices time running out.
  const HURRY_SECONDS = 5;
  const SECONDS_FONT_SIZE = 72;
  // The seconds sit on the puck's front rim, overlapping its shadow, as in the mockup.
  const SECONDS_OVERLAP = 0.18;

  type Props = { endsAt: number; now: number; size: number };
  let { endsAt, now, size }: Props = $props();

  const seconds = $derived(secondsUntil(endsAt, now));
  const color = $derived(seconds <= HURRY_SECONDS ? stageColors.coral : stageColors.text);
</script>

<!-- The round's clock: the timer puck prop with the seconds left printed under it. -->
<div class="puck">
  <Prop name="timer-puck" box={{ width: size, height: size }} />
  <StageText
    role="hero"
    {color}
    style="font-size: {SECONDS_FONT_SIZE}px; line-height: {SECONDS_FONT_SIZE}px;
      font-weight: 900; letter-spacing: 0; margin-top: {-size * SECONDS_OVERLAP}px;
      position: relative"
  >
    {seconds}
  </StageText>
</div>

<style>
  .puck {
    display: flex;
    flex: none;
    flex-direction: column;
    align-items: center;
  }
</style>
