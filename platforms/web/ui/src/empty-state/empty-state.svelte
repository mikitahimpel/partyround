<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    title: string;
    description?: string;
    /**
     * `block` centres a picture, text and action in the space the content would fill. `row` lays
     * them out like one list row (picture, text, action at the end) at the row height, for a
     * slot that holds a single item when it is filled.
     */
    layout?: "block" | "row";
    tone?: "neutral" | "danger";
    /** A game mark, an icon or a small picture. */
    media?: Snippet;
    action?: Snippet;
    class?: string;
  };

  let {
    title,
    description,
    layout = "block",
    tone = "neutral",
    media,
    action,
    class: className,
  }: Props = $props();
</script>

<div
  class="empty-state {className ?? ''}"
  data-slot="empty-state"
  data-layout={layout}
  data-tone={tone}
  role={tone === "danger" ? "alert" : undefined}
>
  {#if media}<div class="empty-state__media">{@render media()}</div>{/if}
  <div class="empty-state__text">
    <p class="empty-state__title">{title}</p>
    {#if description}<p class="empty-state__description">{description}</p>{/if}
  </div>
  {#if action}<div class="empty-state__action">{@render action()}</div>{/if}
</div>

<style>
  .empty-state {
    display: grid;
    gap: var(--space-3);
    min-width: 0;
  }
  .empty-state[data-layout="block"] {
    align-content: center;
    justify-items: center;
    min-block-size: 100%;
    padding: var(--space-4) var(--card-padding);
    text-align: center;
  }
  .empty-state[data-layout="row"] {
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    min-block-size: var(--row-height);
  }
  .empty-state[data-layout="row"]:not(:has(.empty-state__media)) {
    grid-template-columns: minmax(0, 1fr) auto;
  }
  .empty-state__media {
    display: grid;
    place-items: center;
    color: var(--color-foreground-muted);
  }
  /* A bare icon gets a tile in either layout; a game mark or a picture brings its own shape. */
  .empty-state__media:has(> :global(svg:only-child)) {
    width: var(--space-10);
    height: var(--space-10);
    border-radius: var(--control-radius);
    background: var(--color-fill);
  }
  .empty-state[data-tone="danger"] .empty-state__media:has(> :global(svg:only-child)) {
    background: var(--color-danger-soft);
    color: var(--color-danger-text);
  }
  .empty-state__media > :global(svg:only-child) {
    width: var(--space-5);
    height: var(--space-5);
  }
  .empty-state__text {
    display: grid;
    gap: var(--space-0_5);
    min-width: 0;
  }
  .empty-state__title {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body--line-height);
  }
  /* In a row the empty state sits under its card's heading, so it reads as a quiet line of
     content, not as a second heading. */
  .empty-state[data-layout="row"] .empty-state__title {
    color: var(--color-foreground-muted);
    font-weight: var(--font-weight-regular);
  }
  .empty-state__description {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }
  .empty-state[data-layout="block"] .empty-state__description {
    max-width: 32ch;
  }
  .empty-state[data-layout="block"] .empty-state__action {
    margin-top: var(--space-1);
  }
</style>
