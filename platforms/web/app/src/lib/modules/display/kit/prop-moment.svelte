<script lang="ts">
  import type { Snippet } from "svelte";
  import { stageColors, type MarkName, type PropName, type Size } from "@partyround/display-model";
  import BusyDots from "./busy-dots.svelte";
  import Eyebrow from "./eyebrow.svelte";
  import Prop from "./prop.svelte";
  import StageText from "./stage-text.svelte";

  // The prop fills the upper half of the frame, so a quiet moment never reads as a line on black.
  const DEFAULT_PROP_BOX = { width: 720, height: 500 };

  type Props = {
    prop: PropName;
    title: string;
    detail?: string;
    eyebrow?: { label: string; dot?: string; mark?: MarkName };
    busy?: boolean;
    faded?: boolean;
    propBox?: Size;
    face?: Snippet;
  };
  let {
    prop,
    title,
    detail,
    eyebrow,
    busy = false,
    faded = false,
    propBox = DEFAULT_PROP_BOX,
    face,
  }: Props = $props();
</script>

<!-- A moment with nothing to read but a sentence, composed around one prop in the centre. -->
<div class="moment">
  <Prop name={prop} box={propBox} dimmed={faded} {face} />
  <div class="copy">
    {#if eyebrow !== undefined}
      <Eyebrow {...eyebrow} />
    {/if}
    <StageText role="headline" style="text-align: center">{title}</StageText>
    {#if detail !== undefined}
      <div class="detail">
        {#if busy}
          <BusyDots />
        {/if}
        <StageText role="lead" color={stageColors.textMuted} style="text-align: center">
          {detail}
        </StageText>
      </div>
    {/if}
  </div>
</div>

<style>
  .moment {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 40px;
    height: 100%;
  }

  .copy {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;
  }

  .detail {
    display: flex;
    align-items: center;
    gap: 20px;
    max-width: 1100px;
  }
</style>
