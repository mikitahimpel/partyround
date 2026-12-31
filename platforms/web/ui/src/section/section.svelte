<script lang="ts">
  import { getContext, setContext, untrack, type Snippet } from "svelte";

  type Props = {
    title?: string;
    description?: string;
    /** Heading level for the title; pages pick the one that fits their outline. */
    level?: 2 | 3;
    /** A small mark or icon before the title. It sits in the header, not beside the body, so
        fields below always start at the card's padding edge. */
    media?: Snippet;
    /** Controls on the header's trailing edge. */
    actions?: Snippet;
    /** `card` is a surface; `dashed` marks an optional helper (generate with AI); `plain` keeps the
        rhythm with no surface, for content that sits directly on the page. */
    variant?: "card" | "dashed" | "plain";
    /** `list` drops the side padding so full-width rows run to the card's edges. */
    body?: "stack" | "list";
    /** The form's actions, closing the card: the main one on the trailing edge with the quieter
        ones before it, and on a phone each a full row with the main one last. */
    footer?: Snippet;
    class?: string;
    children: Snippet;
  };

  let {
    title,
    description,
    level = 2,
    media,
    actions,
    variant = "card",
    body = "stack",
    footer,
    class: className,
    children,
  }: Props = $props();

  // A card inside a card is never drawn: the inner one becomes a part of the outer surface.
  const SURFACE_KEY = "partyround:section-surface";
  const insideSurface = getContext<boolean>(SURFACE_KEY) ?? false;
  const drawnVariant = $derived(insideSurface && variant !== "plain" ? "part" : variant);
  // A section keeps its variant for its life; its children read it once.
  setContext(SURFACE_KEY, untrack(() => insideSurface || variant !== "plain"));
</script>

<section class="section {className ?? ''}" data-slot="section" data-variant={drawnVariant}>
  {#if title || actions}
    <header class="section__header">
      {#if media}<span class="section__media">{@render media()}</span>{/if}
      <!-- The title's line carries a trailing chip or action, centred on its line box, with the
           description under the title; a narrow card puts the action after the description. -->
      <div class={["section__heading", actions && "has-actions"]}>
        {#if title}
          <svelte:element this={`h${level}`} class="section__title">{title}</svelte:element>
        {/if}
        {#if description}<p class="section__description">{description}</p>{/if}
        {#if actions}<div class="section__actions">{@render actions()}</div>{/if}
      </div>
    </header>
  {/if}
  <div class="section__body" data-body={body}>{@render children()}</div>
  {#if footer}<footer class="section__footer">{@render footer()}</footer>{/if}
</section>

<style>
  /* One card rhythm: the header and the body sit `--card-padding` from every edge and
     `--card-gap` apart, whatever the section holds. */
  .section {
    display: grid;
    gap: var(--card-gap);
    min-width: 0;
    padding: var(--card-padding);
    border-radius: var(--card-radius);
  }
  .section[data-variant="card"] {
    background: var(--color-surface);
    box-shadow: var(--card-elevation);
  }
  /* A place for something not made yet: a quiet well, not a dashed outline. */
  .section[data-variant="dashed"] {
    background: var(--color-fill);
  }
  .section[data-variant="plain"] {
    padding: 0;
  }
  /* A section inside a card: no surface, no padding; its heading and the card's rhythm set it
     apart. */
  .section[data-variant="part"] {
    padding: 0;
  }
  .section:has(.section__body[data-body="list"]) {
    padding-bottom: 0;
  }
  .section__header {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-width: 0;
    container: section-header / inline-size;
  }
  .section__media {
    display: grid;
    flex-shrink: 0;
    place-items: center;
  }
  /* A bare icon gets a tile, so every icon-headed card looks the same; a mark or a picture
     brings its own shape. */
  .section__media:has(> :global(svg:only-child)) {
    width: var(--control-height-md);
    height: var(--control-height-md);
    border-radius: var(--control-radius);
    background: var(--color-accent-soft);
    color: var(--color-accent-text);
  }
  .section__media > :global(svg:only-child) {
    width: var(--space-5);
    height: var(--space-5);
  }
  /* One column as wide as the header: a title that breaks only between words can't widen it,
     and a word too long for a line splits instead. */
  .section__heading {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    flex: 1;
    gap: var(--space-0_5);
    min-width: 0;
  }
  .section__heading.has-actions {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      "title actions"
      "description .";
    column-gap: var(--space-3);
  }
  .section__heading.has-actions > .section__title {
    grid-area: title;
  }
  .section__heading.has-actions > .section__description {
    grid-area: description;
  }
  .section__heading.has-actions > .section__actions {
    grid-area: actions;
    align-self: center;
  }
  /* A header too narrow for a title and what trails it (a phone) gives the title the whole
     line: a chip, badge or countdown goes on the line under it; a button goes after the
     description, so the card reads title, what it is about, then the step. */
  @container section-header (max-width: 20rem) {
    .section__heading.has-actions {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas:
        "title"
        "actions"
        "description";
    }
    .section__heading.has-actions > .section__actions {
      justify-self: start;
      flex-wrap: wrap;
    }
    .section__heading.has-actions:has(.section__actions :global(.btn)) {
      grid-template-areas:
        "title"
        "description"
        "actions";
    }
    .section__heading.has-actions:has(.section__actions :global(.btn)) > .section__actions {
      margin-top: var(--space-2);
    }
  }
  /* A heading breaks between words, never inside one; a word only splits when it can't fit a
     line on its own. */
  .section__title {
    margin: 0;
    overflow-wrap: break-word;
    hyphens: manual;
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    line-height: var(--text-title-3--line-height);
    letter-spacing: var(--text-title-3--letter-spacing);
  }
  .section__description {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }
  .section__actions {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: var(--space-2);
  }
  .section__body {
    display: grid;
    gap: var(--form-gap);
    min-width: 0;
  }
  .section__body[data-body="list"] {
    gap: 0;
    margin-inline: calc(-1 * var(--card-padding));
  }
  /* A list's rows bring their own side padding; its empty or failed state, a row too, takes the
     card's, so its icon never lands on the card's edge. */
  .section__body[data-body="list"] :global([data-slot="empty-state"]) {
    padding-inline: var(--card-padding);
  }
  .section__footer {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
    padding-top: var(--space-2);
  }
  /* A footer whose steps are all hidden for this viewer (a player, a host between steps) takes
     no room at the card's foot. */
  .section__footer:not(:has(*)) {
    display: none;
  }
  /* A card's steps are standard controls whatever size the page asked for. */
  .section__footer :global(.btn[data-slot="button"]) {
    --btn-height: var(--control-height-md);
    padding: 0 var(--space-5);
    font-size: var(--text-body);
  }
  @media (max-width: 479px) {
    .section__footer {
      flex-direction: column;
    }
    .section__footer > :global(*) {
      width: 100%;
    }
  }
</style>
