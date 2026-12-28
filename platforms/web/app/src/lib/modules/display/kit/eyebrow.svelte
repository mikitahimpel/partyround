<script lang="ts">
  import { stageColors } from "@partyround/display-model";
  import StageText from "./stage-text.svelte";

  type Props = {
    label: string;
    /** Coral marks the game, green a live room, amber and red a connection in trouble. */
    dot?: string;
  };
  let { label, dot = stageColors.coral }: Props = $props();
</script>

<!-- A small-caps label led by a coloured dot, as on the website's section labels. -->
<div class="eyebrow">
  <span class="dot" style="background: {dot}"></span>
  <StageText role="eyebrow" color={stageColors.textMuted} lines={1}>
    {label.toUpperCase()}
  </StageText>
</div>

<style>
  .eyebrow {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .dot {
    flex: none;
    width: 12px;
    height: 12px;
    border-radius: 50%;
  }
</style>
