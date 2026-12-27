<script lang="ts">
  import { stageColors } from "@partyround/display-model";
  import StageText from "./stage-text.svelte";

  type Props = {
    label: string;
    /** The player's colour; a free seat leaves it out and is drawn quieter. */
    color?: string;
    away?: boolean;
  };
  let { label, color, away = false }: Props = $props();

  const open = $derived(color === undefined);
</script>

<!-- A seat in the lobby: a taken one shows the player's colour and name. -->
<div
  class={["chip", { away }]}
  style="background: {stageColors.card};
    border-color: {open ? stageColors.openSeat : stageColors.cardBorder}"
>
  <span class="dot" style="background: {color ?? stageColors.cardBorder}"></span>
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
    border: 2px solid;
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
