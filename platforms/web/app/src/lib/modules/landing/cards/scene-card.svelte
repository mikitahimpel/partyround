<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    src: string;
    webpSrc?: string;
    alt?: string;
    class?: string;
    width?: number | string;
    height?: number | string;
    loading?: "eager" | "lazy";
    fetchpriority?: "high" | "low" | "auto";
    /** Keep the art above the overlay chip, for a flat drawing whose details would hide under it. */
    clearOverlay?: boolean;
    children?: Snippet;
  };

  let {
    src,
    webpSrc,
    alt = "",
    class: className = "",
    width = 1024,
    height = 1024,
    loading = "lazy",
    fetchpriority,
    clearOverlay = false,
    children,
  }: Props = $props();
</script>

<div
  class={["scene-card", clearOverlay && "scene-card--clear-overlay", className]}
  aria-hidden={alt ? undefined : true}>
  <picture class="scene-card__picture">
    {#if webpSrc}
      <source srcset={webpSrc} type="image/webp" />
    {/if}
    <img
      class="scene-card__img"
      {src}
      {alt}
      {width}
      {height}
      {loading}
      {fetchpriority}
      decoding="async"
    />
  </picture>
  {#if children}
    {@render children()}
  {/if}
</div>

<style>
  /* The illustrations are rendered on a dark set, so the stage stays dark in both themes:
     it reads as a screen showing the game, not as page chrome. */
  .scene-card {
    position: relative;
    --scene-card-ratio: 1.07;
    --scene-card-radius: var(--card-radius-hero);
    width: 100%;
    aspect-ratio: var(--scene-card-ratio);
    overflow: hidden;
    background: var(--color-stage);
    border-radius: var(--scene-card-radius);
    box-shadow: var(--card-elevation-hero);
  }

  .scene-card__picture {
    position: absolute;
    inset: 4% 4% 2%;
    display: grid;
    place-items: center;
  }

  /* The overlay chip is about 6.5rem tall and sits a spacing step above the bottom edge. */
  .scene-card--clear-overlay .scene-card__picture {
    inset: 4% 4% 7.5rem;
  }

  .scene-card__img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .scene-card :global(> *:not(.scene-card__picture)) {
    z-index: 1;
  }
</style>
