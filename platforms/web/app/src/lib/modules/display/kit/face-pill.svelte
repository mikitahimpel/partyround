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
  import { nativeTokens } from "@partyround/tokens";
  import { materialCss } from "./material";

  const DEFAULT_RADIUS = nativeTokens.radius.hero;

  type Props = {
    face?: PillFace;
    radius?: number;
    style?: string;
    children: Snippet;
  };
  let { face = "cream", radius = DEFAULT_RADIUS, style = "", children }: Props = $props();

  const shadow = $derived(materialCss(face === "cream" ? "face" : "surface"));
</script>

<!-- A cream (or dark) piece on the shared material: answers, standings, roles and words. It
     has no coloured edge; an answer's colour rides on its key, a player's on an AccentDot. -->
<div
  class="pill"
  style="background: {faceColors[face]}; box-shadow: {shadow}; border-radius: {radius}px; {style}"
>
  {@render children()}
</div>

<style>
  .pill {
    overflow: hidden;
    box-sizing: border-box;
  }
</style>
