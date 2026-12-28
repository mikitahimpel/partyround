<script lang="ts">
  import type { Snippet } from "svelte";
  import { stageColors } from "@partyround/display-model";

  // Every stage is laid out on the tvOS canvas, one CSS pixel per point, and scaled to fit.
  const CANVAS_WIDTH = 1920;
  const CANVAS_HEIGHT = 1080;

  let { children }: { children: Snippet } = $props();

  // The box the canvas fits into: the window, less whatever the page around it keeps for itself.
  let viewportWidth = $state(CANVAS_WIDTH);
  let viewportHeight = $state(CANVAS_HEIGHT);
  const scale = $derived(
    Math.min(viewportWidth / CANVAS_WIDTH, viewportHeight / CANVAS_HEIGHT),
  );
</script>

<!-- A screen that is not 16:9 shows the canvas letterboxed on the same warm ground. -->
<div
  class="viewport"
  style="background: {stageColors.ground}"
  bind:clientWidth={viewportWidth}
  bind:clientHeight={viewportHeight}
>
  <div
    class="canvas"
    style="width: {CANVAS_WIDTH}px; height: {CANVAS_HEIGHT}px;
      transform: translate(-50%, -50%) scale({scale}); background: {stageColors.ground}; color: {stageColors.text}"
  >
    {@render children()}
  </div>
</div>

<style>
  .viewport {
    position: absolute;
    inset: 0;
    overflow: hidden;
  }

  /* Centred by its own box, so a canvas wider than the viewport is not pushed off to one side. */
  .canvas {
    position: absolute;
    top: 50%;
    left: 50%;
    overflow: hidden;
    font-family:
      -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter Variable", Inter, system-ui,
      sans-serif;
    -webkit-font-smoothing: antialiased;
  }
</style>
