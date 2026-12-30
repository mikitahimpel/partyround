<script lang="ts">
  import { stageColors } from "@partyround/display-model";
  import StageText from "./stage-text.svelte";
  import { materialCss } from "./material";

  type Props = {
    label: string;
    /** The player's colour; a free seat leaves it out and is drawn quieter. */
    color?: string;
    away?: boolean;
  };
  let { label, color, away = false }: Props = $props();

  const open = $derived(color === undefined);
</script>

<!-- A seat in the lobby: a taken one is a piece on the surface material with the player's
     colour and name; a free one is a quiet hollow in the row. -->
<div
  class={["chip", { away }]}
  style="background: {open ? stageColors.openSeat : stageColors.cardRaised};
    box-shadow: {open ? 'none' : materialCss('surface')}"
>
  <span class="dot" style="background: {color ?? stageColors.textFaint}"></span>
  <StageText role="chip" color={open ? stageColors.textFaint : stageColors.text} lines={1}>
    {label}
  </StageText>
</div>

<style>
  .chip {
    display: flex;
    align-items: center;
    gap: 16px;
    box-sizing: border-box;
    height: 84px;
    padding: 0 32px 0 24px;
    border-radius: 42px;
  }

  .away {
    opacity: 0.45;
  }

  .dot {
    flex: none;
    width: 36px;
    height: 36px;
    border-radius: 50%;
  }
</style>
