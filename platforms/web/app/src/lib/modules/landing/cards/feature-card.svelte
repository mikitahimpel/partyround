<script lang="ts">
  import type { Snippet } from "svelte";
  import { Prop, type PropName } from "$lib/components/prop";

  type Props = {
    /** A prop cut out on a transparent ground, so it stands on the card itself. */
    prop: PropName;
    title: string;
    /** `row` (the default) puts the picture beside the text on a phone, so a prop never takes a
     whole screen; `stack` keeps a detailed scene full width; `inline` keeps the picture beside
     the text at every width, for a short fact. */
    layout?: "stack" | "row" | "inline";
    children: Snippet;
  };

  let { prop, title, layout = "row", children }: Props = $props();
</script>

<article class={["feature-card", `feature-card--${layout}`]} data-reveal>
  <div class="feature-card__art"><Prop name={prop} /></div>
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

  /* Every card of a row has the same prop slot, so their props share one size and one floor. */
  .feature-card__art {
    --prop-slot: var(--prop-slot-lg);
    display: grid;
  }

  .feature-card__text {
    display: grid;
    align-content: start;
    gap: var(--space-2);
  }

  /* A short card reads as a row: the prop at the start, the text beside it. */
  /* Facts stand side by side in a strip, so their titles line up at the top. */
  .feature-card--inline {
    grid-template-columns: var(--prop-slot-sm) minmax(0, 1fr);
    grid-template-rows: none;
    align-items: start;
  }

  .feature-card--inline .feature-card__art {
    --prop-slot: var(--prop-slot-sm);
  }

  @media (max-width: 639px) {
    .feature-card--row {
      grid-template-columns: var(--prop-slot-md) minmax(0, 1fr);
      grid-template-rows: none;
      align-items: center;
    }

    .feature-card--row .feature-card__art {
      --prop-slot: var(--prop-slot-md);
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
