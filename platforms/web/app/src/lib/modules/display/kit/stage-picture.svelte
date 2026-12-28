<script lang="ts">
  import type { ImageRef } from "@partyround/schema";
  import { stageColors } from "@partyround/display-model";
  import { usePictureUrls } from "./pictures";

  type Props = {
    image: ImageRef;
    /** A fixed box in canvas pixels; without one the picture fills what its parent gives it. */
    size?: { width: number; height: number };
    radius: number;
    style?: string;
  };
  let { image, size, radius, style = "" }: Props = $props();

  const box = $derived(size === undefined ? "" : `width: ${size.width}px; height: ${size.height}px`);

  const urlOf = usePictureUrls();
  const src = $derived(urlOf(image.imageId));
  let failed = $state<string | undefined>(undefined);
  // A picture that cannot load draws nothing, so the stage falls back to the text beside it.
  const visible = $derived(src !== undefined && failed !== src);
</script>

{#snippet picture()}
  <img
    class={{ fill: size === undefined }}
    {src}
    alt={image.alt ?? ""}
    decoding="async"
    draggable="false"
    style="{box}; border-radius: {radius}px;
      background: {stageColors.cardSunken}; {style}"
    onerror={() => (failed = src)}
  />
{/snippet}

{#if visible && size === undefined}
  <!-- Filling a card, the picture takes the card's spare height and never adds its own. -->
  <div class="fill-box">{@render picture()}</div>
{:else if visible}
  {@render picture()}
{/if}

<style>
  img {
    display: block;
    flex: none;
    object-fit: cover;
  }

  .fill-box {
    position: relative;
    flex: 1;
    min-height: 0;
  }

  .fill {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
</style>
