<script lang="ts">
  import type { Snippet } from "svelte";
  import { stageColors, type StageTypeRole } from "@partyround/display-model";
  import { typeCss } from "./stage-type";

  type Props = {
    role: StageTypeRole;
    color?: string;
    mono?: boolean;
    /** Clamps the text to this many lines, ending in an ellipsis. */
    lines?: number;
    inline?: boolean;
    style?: string;
    children: Snippet;
  };
  let {
    role,
    color = stageColors.text,
    mono = false,
    lines,
    inline = false,
    style = "",
    children,
  }: Props = $props();

  const clamp = $derived(lines === undefined ? "" : `-webkit-line-clamp: ${lines};`);
</script>

<!-- Text on the stage, in one of the TV mockups' sizes; numbers always use tabular figures. -->
<span
  class={["stage-text", { mono, inline, clamped: lines !== undefined }]}
  style="{typeCss(role)}; color: {color}; {clamp} {style}">{@render children()}</span
>

<style>
  .stage-text {
    display: block;
    margin: 0;
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
  }

  .inline {
    display: inline;
  }

  /* SF Mono on Apple devices, as on the TV: it keeps code glyphs (0/O, 1/I) apart. */
  .mono {
    font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  }

  .clamped {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
</style>
