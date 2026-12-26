<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    src: string;
    webpSrc?: string;
    alt?: string;
    compact?: boolean;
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
    compact = false,
    class: className = "",
    width,
    height,
    loading = "lazy",
    fetchpriority,
    children,
  }: Props = $props();
</script>

<div class="scene-card {compact ? 'scene-card--compact' : ''} {className}" aria-hidden={alt ? undefined : true}>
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
  .scene-card {
    position: relative;
    justify-self: end;
    width: 100%;
    aspect-ratio: 1.07 / 1;
    overflow: hidden;
    background:
      radial-gradient(ellipse at 22% 38%, rgba(150, 95, 70, 0.55), transparent 55%),
      radial-gradient(ellipse at 85% 65%, rgba(70, 70, 80, 0.3), transparent 60%),
      linear-gradient(135deg, #1c1612 0%, #0c0a0c 65%);
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: 1.35rem;
    box-shadow: 0 30px 80px rgba(16, 16, 20, 0.2);
  }

  .scene-card--compact {
    aspect-ratio: auto;
    height: clamp(6rem, 22dvh, 10rem);
  }

  @media (max-width: 640px) {
    .scene-card--compact {
      aspect-ratio: 1 / 0.95;
      height: auto;
    }
  }

  .scene-card__picture {
    position: absolute;
    top: 4%;
    right: 2%;
    bottom: 2%;
    left: 6%;
  }

  .scene-card__img {
    display: block;
    width: 92%;
    height: auto;
    filter: saturate(0.82) brightness(0.96) contrast(1.05);
  }

  .scene-card--compact .scene-card__picture {
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
  }

  .scene-card--compact .scene-card__img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 52%;
  }

  @media (max-width: 640px) {
    .scene-card--compact .scene-card__img {
      object-fit: cover;
      object-position: center 52%;
    }
  }

  .scene-card::before {
    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
    content: "";
    background: radial-gradient(ellipse at 65% 55%, rgba(70, 120, 190, 0.18), transparent 55%);
    mix-blend-mode: soft-light;
  }

  .scene-card::after {
    position: absolute;
    inset: 0;
    z-index: 2;
    pointer-events: none;
    content: "";
    background: radial-gradient(ellipse at 30% 50%, transparent 40%, rgba(8, 6, 8, 0.55) 100%);
  }

  .scene-card :global(> *:not(.scene-card__picture)) {
    z-index: 3;
  }
</style>
