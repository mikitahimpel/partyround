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
    children,
  }: Props = $props();
</script>

<div class="scene-card {className}" aria-hidden={alt ? undefined : true}>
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
    --scene-backdrop: oklch(0.19 0.006 60);
    --scene-glow: oklch(0.32 0.03 50);
    position: relative;
    width: 100%;
    aspect-ratio: 1.07 / 1;
    overflow: hidden;
    background: radial-gradient(ellipse at 40% 40%, var(--scene-glow), var(--scene-backdrop) 70%);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-2xl);
    box-shadow: var(--shadow-lg);
  }

  .scene-card__picture {
    position: absolute;
    inset: 4% 4% 2%;
    display: grid;
    place-items: center;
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
