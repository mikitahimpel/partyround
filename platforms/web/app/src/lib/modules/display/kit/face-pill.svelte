<script lang="ts" module>
  import { stageColors } from "@partyround/display-model";

  export type PillFace = "cream" | "dark" | "open";

  const faceColors: Readonly<Record<PillFace, string>> = {
    cream: stageColors.cream,
    dark: stageColors.pillDark,
    open: stageColors.card,
  };

  /** Ink for text laid on a pill face of this kind. */
  export const inkOn = (face: PillFace): string =>
    face === "cream" ? stageColors.ink : stageColors.text;
</script>

<script lang="ts">
  import type { Snippet } from "svelte";

  const DEFAULT_EDGE_WIDTH = 10;
  const DEFAULT_RADIUS = 48;

  type Props = {
    /** The thick bottom edge, in the answer's or player's colour, like a game piece's base. */
    edge: string;
    face?: PillFace;
    edgeWidth?: number;
    radius?: number;
    style?: string;
    children: Snippet;
  };
  let {
    edge,
    face = "cream",
    edgeWidth = DEFAULT_EDGE_WIDTH,
    radius = DEFAULT_RADIUS,
    style = "",
    children,
  }: Props = $props();
</script>

<!-- A cream (or dark) face with a coloured base: answers, standings, roles and words. -->
<div
  class="pill"
  style="background: {faceColors[face]}; border-bottom: {edgeWidth}px solid {edge};
    border-radius: {radius}px; {style}"
>
  {@render children()}
</div>

<style>
  .pill {
    overflow: hidden;
    box-sizing: border-box;
  }
</style>
