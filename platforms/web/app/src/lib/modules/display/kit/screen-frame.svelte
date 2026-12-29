<script lang="ts">
  import type { Snippet } from "svelte";
  import { tvSafeArea } from "@partyround/display-model";

  // Room between the header row and the stage under it, from the mockups.
  const HEADER_GAP = 36;

  type Props = {
    header?: Snippet;
    /** A row under the stage, such as the host's controls. */
    footer?: Snippet;
    children: Snippet;
  };
  let { header, footer, children }: Props = $props();
</script>

<!-- The 1920×1080 canvas inset by the tvOS safe area, which TV browsers overscan too. -->
<div
  class="frame"
  style="gap: {HEADER_GAP}px; padding: {tvSafeArea.top}px {tvSafeArea.horizontal}px
    {tvSafeArea.bottom}px"
>
  {@render header?.()}
  <div class="body">{@render children()}</div>
  {@render footer?.()}
</div>

<style>
  .frame {
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    width: 100%;
    height: 100%;
  }

  .body {
    position: relative;
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }
</style>
