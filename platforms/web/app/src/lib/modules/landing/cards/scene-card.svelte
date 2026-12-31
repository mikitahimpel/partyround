<script lang="ts" module>
  /** A lamp in the picture, in percent of the picture's width and height. */
  export type SceneLamp = {
    readonly x: number;
    readonly y: number;
    /** Half the lamp's width, in percent of the picture's width. */
    readonly radius: number;
    /** Lamps on one beat brighten together; the beats run at different paces. */
    readonly beat: 0 | 1 | 2;
  };
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import { sceneDepth } from "./scene-depth";

  type Props = {
    src: string;
    webpSrc?: string;
    alt?: string;
    class?: string;
    width?: number;
    height?: number;
    loading?: "eager" | "lazy";
    fetchpriority?: "high" | "low" | "auto";
    /** Keep the art above the overlay chip, for a flat drawing whose details would hide under it. */
    clearOverlay?: boolean;
    /** One cut-out object rather than a full scene: it stands in the middle of the stage with
        room on every side, above the overlay chip. */
    object?: boolean;
    /** Stand the scene in depth: the overlay floats in front of the picture, both shift with
        scroll, and with a mouse the card tilts toward the pointer. */
    depth?: boolean;
    /** Lamps in the picture that flicker softly. */
    lamps?: readonly SceneLamp[];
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
    object = false,
    depth = false,
    lamps = [],
    children,
  }: Props = $props();

  const BEATS = [0, 1, 2] as const;

  // A lamp brightens its own pixels: a copy of the picture shows through a soft-edged hole the
  // lamp's size, so nothing is drawn that the picture does not already have.
  const lampHole = (lamp: SceneLamp) => {
    const radiusY = (lamp.radius * width) / height;
    return `radial-gradient(${lamp.radius}% ${radiusY}% at ${lamp.x}% ${lamp.y}%, #000 45%, transparent)`;
  };
  const beatMasks = $derived(
    BEATS.map((beat) => lamps.filter((lamp) => lamp.beat === beat).map(lampHole).join(", ")),
  );
  const art = $derived(
    webpSrc
      ? `image-set(url("${webpSrc}") type("image/webp"), url("${src}") type("image/png"))`
      : `url("${src}")`,
  );
</script>

<div
  class={[
    "scene-card",
    clearOverlay && "scene-card--clear-overlay",
    object && "scene-card--object",
    object && children && "scene-card--object-over-chip",
    depth && "scene-card--depth",
    className,
  ]}
  aria-hidden={alt ? undefined : true}
  {@attach depth && sceneDepth}>
  <div class="scene-card__picture">
    <div class="scene-card__art" style:--scene-art-ratio={width / height}>
      <picture>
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
      {#each beatMasks as mask, beat (beat)}
        {#if mask}
          <span
            class="scene-card__lamps"
            style:--scene-lamp-beat={beat}
            style:background-image={art}
            style:mask-image={mask}></span>
        {/if}
      {/each}
    </div>
  </div>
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
    /* Clip, not hidden: hidden makes the card a scroll container, and the layers' scroll drift
       (view()) would then follow the card, which never scrolls, instead of the page. */
    overflow: clip;
    background: var(--color-stage);
    border-radius: var(--scene-card-radius);
    box-shadow: var(--card-elevation-hero);
  }

  .scene-card__picture {
    position: absolute;
    inset: 4% 4% 2%;
    display: grid;
    place-items: center;
    container-type: size;
  }

  /* The overlay chip is about 6.5rem tall and sits a spacing step above the bottom edge. */
  .scene-card--clear-overlay .scene-card__picture {
    inset: 4% 4% 7.5rem;
  }

  /* A trimmed object fills its box to the edge, so the box itself keeps the margins: the same
     breathing room on every side, and over a chip, the chip's height plus that room below. */
  .scene-card--object .scene-card__picture {
    inset: 12% 14%;
  }

  .scene-card--object-over-chip .scene-card__picture {
    bottom: calc(7.5rem + 4%);
  }

  /* The picture at its own proportions, as large as fits, so a lamp's place in percent of this
     box is its place in the picture. */
  .scene-card__art {
    position: relative;
    width: min(100cqw, 100cqh * var(--scene-art-ratio));
    aspect-ratio: var(--scene-art-ratio);
  }

  .scene-card__img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .scene-card__lamps {
    position: absolute;
    inset: 0;
    background-size: 100% 100%;
    opacity: 0;
    filter: brightness(1.3);
    pointer-events: none;
  }

  .scene-card :global(> *:not(.scene-card__picture)) {
    z-index: 1;
  }

  /* Depth: the stage is the back layer and moves only with the card's tilt; the picture shifts a
     little with the pointer and drifts down as the page scrolls up, slower than the page; the
     overlay is the nearest layer, so it shifts further and rises a little faster than the page. */
  .scene-card--depth {
    --scene-picture-shift: 6px;
    --scene-overlay-shift: 14px;
    --scene-picture-drift: 6px;
    --scene-overlay-drift: -24px;
    transition: rotate var(--duration-spring-default) var(--ease-spring-default);
  }

  .scene-card--depth .scene-card__picture,
  .scene-card--depth :global(> *:not(.scene-card__picture)) {
    translate: calc(var(--scene-pointer-x, 0) * var(--scene-layer-shift))
      calc(var(--scene-pointer-y, 0) * var(--scene-layer-shift));
    transition: translate var(--duration-spring-default) var(--ease-spring-default);
  }

  .scene-card--depth .scene-card__picture {
    --scene-layer-shift: var(--scene-picture-shift);
    --scene-layer-drift: var(--scene-picture-drift);
  }

  .scene-card--depth :global(> *:not(.scene-card__picture)) {
    --scene-layer-shift: var(--scene-overlay-shift);
    --scene-layer-drift: var(--scene-overlay-drift);
  }

  @media (prefers-reduced-motion: no-preference) {
    /* The lamps breathe on three beats of different lengths, so they never pulse in step. */
    .scene-card__lamps {
      --scene-lamp-pace: calc(3.4s + var(--scene-lamp-beat) * 1.1s);
      animation: scene-lamp var(--scene-lamp-pace) ease-in-out infinite alternate;
      animation-delay: calc(var(--scene-lamp-beat) * -1.3s);
    }

    /* The drift starts once the card is centred on the screen and runs while it leaves, so a
       card that first shows low on a phone opens with every layer in its place. */
    @supports (animation-timeline: view()) {
      .scene-card--depth .scene-card__picture,
      .scene-card--depth :global(> *:not(.scene-card__picture)) {
        animation: scene-drift linear both;
        animation-timeline: view();
        animation-range: cover 50% cover 100%;
      }
    }
  }

  @keyframes scene-lamp {
    0% {
      opacity: 0;
    }
    35% {
      opacity: 0.55;
    }
    55% {
      opacity: 0.35;
    }
    100% {
      opacity: 0.8;
    }
  }

  @keyframes scene-drift {
    to {
      transform: translateY(var(--scene-layer-drift));
    }
  }
</style>
