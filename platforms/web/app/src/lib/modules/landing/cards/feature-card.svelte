<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    /** A prop cut out on a transparent ground, so it stands on the card itself. */
    image: string;
    webpImage?: string;
    title: string;
    /** `row` (the default) puts the picture beside the text on a phone, so a prop never takes a
     whole screen; `stack` keeps a detailed scene full width; `inline` keeps the picture beside
     the text at every width, for a short fact. */
    layout?: "stack" | "row" | "inline";
    children: Snippet;
  };

  let { image, webpImage, title, layout = "row", children }: Props = $props();
</script>

<article class={["feature-card", `feature-card--${layout}`]} data-reveal>
  <picture class="feature-card__art" aria-hidden="true">
    {#if webpImage}
      <source srcset={webpImage} type="image/webp" />
    {/if}
    <img src={image} alt="" loading="lazy" decoding="async" width="1024" height="1024" />
  </picture>
  <div class="feature-card__text">
    <h3>{title}</h3>
    <p>{@render children()}</p>
  </div>
</article>

<style>
  .feature-card {
    display: grid;
    grid-template-rows: auto 1fr;
    gap: var(--card-gap);
    padding: var(--card-padding);
    background: var(--color-surface);
    border-radius: var(--card-radius);
    box-shadow: var(--card-elevation);
  }

  /* The props are square renders with air around them; 16:10 crops that air, not the prop. */
  .feature-card__art {
    display: block;
    aspect-ratio: 16 / 10;
  }

  .feature-card__art img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .feature-card__text {
    display: grid;
    align-content: start;
    gap: var(--space-2);
  }

  /* A short card reads as a row: the prop at the start, the text beside it. */
  .feature-card--inline {
    grid-template-columns: var(--space-20) minmax(0, 1fr);
    grid-template-rows: none;
    align-items: center;
  }

  .feature-card--inline .feature-card__art {
    aspect-ratio: 1;
  }

  @media (max-width: 639px) {
    .feature-card--row {
      grid-template-columns: var(--space-24) minmax(0, 1fr);
      grid-template-rows: none;
      align-items: center;
    }

    .feature-card--row .feature-card__art {
      aspect-ratio: 1;
    }
  }

  h3 {
    margin: 0;
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    letter-spacing: var(--text-title-3--letter-spacing);
    line-height: var(--text-title-3--line-height);
    text-wrap: balance;
  }

  p {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--leading-relaxed);
    text-wrap: pretty;
  }

  p :global(a) {
    color: var(--color-foreground);
    font-weight: var(--font-weight-medium);
    text-decoration: underline;
    text-decoration-color: var(--color-border-strong);
    text-underline-offset: 3px;
  }
</style>
