<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    /** The row's name, on one line (a snippet for a placeholder while it loads). */
    title: string | Snippet;
    /** A line under the title: a plain string, or a snippet for richer meta (a code, a count). */
    detail?: string | Snippet;
    /** The media column: an icon or a game's mark, as wide as a card header's media so the
        rows' text lines up with the header's title. */
    leading?: Snippet;
    /** Badges and buttons on the trailing edge. */
    trailing?: Snippet;
    /** Makes the whole row a link: it lights up on hover and presses like a row. */
    href?: string;
    /** A dimmer row: a closed room, an archived pack. */
    muted?: boolean;
    /** Keeps the media column empty, so a row without an icon still lines up with a header's
        title (and with sibling rows that have one). */
    indented?: boolean;
    /** Lets the detail run to a second line (a description) instead of ending in an ellipsis. */
    wrapDetail?: boolean;
    /** Lets the title break onto more lines, anywhere in a word, for a value that must show
        whole on a narrow screen (an email address beside a badge). */
    wrapTitle?: boolean;
    /** On a row too narrow for its title and its trailing badges and buttons side by side (a
        phone), the trailing edge moves to a line of its own under the title. */
    stackTrailing?: boolean;
    class?: string;
  };

  let {
    title,
    detail,
    leading,
    trailing,
    href,
    muted = false,
    indented = false,
    wrapDetail = false,
    wrapTitle = false,
    stackTrailing = false,
    class: className,
  }: Props = $props();

  const hasMedia = $derived(Boolean(leading) || indented);
</script>

{#snippet body()}
  {#if leading}
    <span class="row__leading">{@render leading()}</span>
  {:else if indented}
    <span class="row__leading" aria-hidden="true"></span>
  {/if}
  <span class="row__text">
    {#if typeof title === "string"}
      <span class={["row__title", wrapTitle && "is-wrapping"]}>{title}</span>
    {:else}
      <span class={["row__title", wrapTitle && "is-wrapping"]}>{@render title()}</span>
    {/if}
    {#if typeof detail === "string"}
      <span class={["row__detail", wrapDetail && "is-wrapping"]}>{detail}</span>
    {:else if detail}
      <span class={["row__detail", wrapDetail && "is-wrapping"]}>{@render detail()}</span>
    {/if}
  </span>
  {#if trailing}<span class="row__trailing">{@render trailing()}</span>{/if}
{/snippet}

<!-- One line of a list on a surface. It has no plate of its own: rows are told apart by their
     rhythm. A link row lights up on hover with a plate concentric with the card (the card's
     radius less the inset), and its text stays on the card's padding edge. -->
<li class={["row-item", stackTrailing && "stacks-trailing", className]} data-slot="row">
  {#if href}
    <a class={["row", "is-link", muted && "is-muted", hasMedia && "has-leading"]} {href}>
      {@render body()}
    </a>
  {:else}
    <div class={["row", muted && "is-muted", hasMedia && "has-leading"]}>
      {@render body()}
    </div>
  {/if}
</li>

<style>
  .row-item {
    display: block;
    min-width: 0;
  }

  .row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    column-gap: var(--row-gap);
    min-height: var(--row-height);
    margin-inline: calc(-1 * var(--row-padding-x));
    padding: var(--space-2) var(--row-padding-x);
    color: var(--color-foreground);
    text-decoration: none;
    border-radius: var(--row-radius);
  }

  .row.has-leading {
    grid-template-columns: var(--row-media-size) minmax(0, 1fr) auto;
    /* The icon and the trailing controls stay with the title's first lines: a short text is
       centred on the icon, a long one runs on below it, never pulling the icon down to its
       middle. */
    align-items: start;
  }

  .row.has-leading > .row__text,
  .row.has-leading > .row__trailing {
    min-height: var(--row-media-size);
  }

  .row.has-leading > .row__text {
    align-content: center;
  }

  /* A stacking row measures its own width, so it stacks wherever it is narrow, in a phone's
     card or a narrow column. */
  .row-item.stacks-trailing {
    container: row / inline-size;
  }

  @container row (max-width: 24rem) {
    .row {
      grid-template-columns: minmax(0, 1fr);
      row-gap: var(--space-2);
    }

    .row.has-leading {
      grid-template-columns: var(--row-media-size) minmax(0, 1fr);
    }

    .row.has-leading > .row__leading {
      grid-row: span 2;
      align-self: start;
    }

    .row__trailing {
      flex-wrap: wrap;
    }
  }

  .row.is-link {
    --focus-ring-offset: var(--focus-ring-inset);
    transition:
      var(--press-release),
      background-color var(--duration-fast) ease;
  }

  .row.is-link:active {
    transform: scale(var(--press-scale-row));
    transition-duration: var(--duration-press);
  }

  @media (hover: hover) and (pointer: fine) {
    .row.is-link:hover {
      background: var(--color-fill-hover);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .row.is-link:active {
      transform: none;
    }
  }

  .row__leading {
    display: grid;
    place-items: center;
    width: var(--row-media-size);
    height: var(--row-media-size);
  }

  /* A bare icon gets the same tile as a card header's icon. */
  .row__leading:has(> :global(svg:only-child)) {
    border-radius: var(--control-radius);
    background: var(--color-fill);
    color: var(--color-foreground-muted);
  }

  .row__leading > :global(svg:only-child) {
    width: var(--space-5);
    height: var(--space-5);
  }

  .row__text {
    display: grid;
    gap: var(--space-0_5);
    min-width: 0;
  }

  .row__title,
  .row__detail {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .row__title {
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body--line-height);
    letter-spacing: var(--text-body--letter-spacing);
  }

  .row__detail.is-wrapping {
    white-space: normal;
  }

  .row__title.is-wrapping {
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .row__detail {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .row.is-muted .row__leading,
  .row.is-muted .row__title {
    opacity: 0.6;
  }

  .row__trailing {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: var(--space-2);
  }

  /* Badges beside the row's small buttons take their height, so the trailing edge is one line
     of controls. */
  .row__trailing > :global([data-slot="badge"]) {
    height: var(--control-height-sm);
    padding-inline: var(--space-3);
  }
</style>
