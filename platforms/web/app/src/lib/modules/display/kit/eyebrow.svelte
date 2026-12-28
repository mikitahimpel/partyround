<script lang="ts">
  import { stageColors, stageMarkSize, type MarkName } from "@partyround/display-model";
  import { Mark } from "$lib/components/mark";
  import StageText from "./stage-text.svelte";

  type Props = {
    label: string;
    /** Coral for the screen itself, green a live room, amber and red a connection in trouble. */
    dot?: string;
    /** A game's token or the logo, in place of the dot. */
    mark?: MarkName;
  };
  let { label, dot = stageColors.coral, mark }: Props = $props();
</script>

<!-- A small-caps label led by a coloured dot or a mark, as on the website's section labels. -->
<div class="eyebrow">
  {#if mark === undefined}
    <span class="dot" style="background: {dot}"></span>
  {:else}
    <Mark name={mark} size="{stageMarkSize.eyebrow}px" />
  {/if}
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
