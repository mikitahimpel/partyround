<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { headerActionsSlot } from "./header-actions-slot.svelte";

  type Props = {
    /** Quieter actions on the leading edge (import, export, delete). */
    secondary?: Snippet;
    /** The main action, on the trailing edge. */
    children: Snippet;
    label?: string;
    /** A long form (a pack, a night): on a wide screen its steps go up into the page header,
        always in view and over nothing, instead of waiting at the foot screens below. A phone
        still docks the bar. Without a page header to lend them to, the bar stays in the flow. */
    long?: boolean;
    class?: string;
  };

  let { secondary, children, label, long = false, class: className }: Props = $props();

  const headerSlot = headerActionsSlot();
  const lifted = $derived(long && headerSlot !== undefined);

  $effect(() => {
    if (!lifted || headerSlot === undefined) return;
    headerSlot.content = headerSteps;
    return () => {
      headerSlot.content = null;
    };
  });

  // On a phone the bar is fixed to the screen's edge, out of the flow; its slot keeps its
  // height in the page so the last content can scroll clear of it.
  let barHeight = $state(0);

  // The toaster (outside the page) reads the bar's height from the root to rise just over it,
  // whether the bar is one row or wraps to two on a phone.
  const ROOT_HEIGHT_PROPERTY = "--action-bar-live-height";

  // Measured with a ResizeObserver where there is one (a test DOM has none and needs no slot).
  const measureHeight: Attachment<HTMLElement> = (bar) => {
    if (typeof ResizeObserver === "undefined") return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      barHeight = bar.offsetHeight;
      root.style.setProperty(ROOT_HEIGHT_PROPERTY, `${barHeight}px`);
    });
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.style.removeProperty(ROOT_HEIGHT_PROPERTY);
    };
  };
</script>

<!-- Closes the page column, in its flow after the content it acts on; on a phone, docks to the
     screen's bottom edge. -->
{#snippet headerSteps()}
  {#if secondary}{@render secondary()}{/if}
  {@render children()}
{/snippet}

<div
  class={["action-bar-slot", lifted && "is-lifted"]}
  style:--action-bar-height="{barHeight}px"
>
  <div
    class="action-bar {className ?? ''}"
    data-slot="action-bar"
    role="group"
    aria-label={label}
    {@attach measureHeight}
  >
    {#if secondary}<div class="action-bar__secondary">{@render secondary()}</div>{/if}
    <div class="action-bar__primary">{@render children()}</div>
  </div>
</div>

<style>
  /* The slot is invisible to the page's layout on a wide screen: the bar is the column's own
     item there, at its foot. */
  .action-bar-slot {
    display: contents;
  }
  /* A long form's steps are in the page header on a wide screen; the bar is for a phone. */
  @media (min-width: 480px) {
    .action-bar-slot.is-lifted {
      display: none;
    }
  }
  /* A capsule of the bar's material at the column's foot, in the page's flow: it never floats
     over a card, so nothing it acts on is hidden under it. Whatever the page says about the
     action (a status, a count) sits in it on the leading edge, the buttons on the trailing one.
     With nothing to say (no status, only buttons) it hugs its buttons at the trailing edge
     instead of spreading an empty slab. Its buttons are standard controls, whatever size the
     page asked for, and it has no edge line: a soft shadow lifts it. */
  .action-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    margin-bottom: var(--action-bar-inset);
    padding: var(--action-bar-padding) var(--action-bar-padding) var(--action-bar-padding)
      var(--action-bar-padding-leading);
    border-radius: var(--action-bar-radius);
    /* Opaque: docked over a form on a phone, a translucent bar let the fields show through its
       buttons where the browser draws no blur (Telegram). */
    background: var(--color-background);
    box-shadow: var(--shadow-md);
  }
  /* With nothing to say it hugs its buttons at the trailing edge (a phone docks it instead). */
  @media (min-width: 480px) {
    .action-bar:not(:has(.action-bar__secondary > :global(:not(button, input[type="file"])))) {
      justify-self: end;
      align-self: end;
      width: fit-content;
      max-width: 100%;
      margin-left: auto;
      padding-left: var(--action-bar-padding);
    }
  }
  .action-bar :global(.btn[data-slot="button"]) {
    --btn-height: var(--control-height-md);
    padding: 0 var(--space-5);
    font-size: var(--text-body);
  }
  .action-bar__secondary {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  /* Main buttons that don't fit one row take a row each, rather than widening the bar. */
  .action-bar__primary {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin-left: auto;
  }
  /* On a phone the main action takes the rest of the row, or a row of its own when the
     secondary actions leave it too little. */
  /* On a phone the bar docks to the screen's bottom edge: fixed there, its material runs to the
     edge (under a browser's floating toolbar and the home indicator), rounded on top only, so
     nothing scrolls through a gap below it, even at the page's end; its buttons keep their
     place above the edge. */
  @media (max-width: 479px) {
    .action-bar-slot {
      display: block;
      height: var(--action-bar-height);
    }
    /* Through the slot, so it outranks the hugging rule above. */
    .action-bar-slot > .action-bar {
      position: fixed;
      z-index: 10;
      right: 0;
      bottom: 0;
      left: 0;
      width: auto;
      max-width: none;
      margin: 0;
      /* 12px inside above and below the buttons, the safe area added under them; the buttons
         line up with the cards, the page's gutter from the screen's sides. */
      padding: var(--space-3) var(--page-gutter)
        calc(var(--space-3) + env(safe-area-inset-bottom, 0px));
      border-radius: var(--action-bar-radius) var(--action-bar-radius) 0 0;
      /* Its own material, not the page's: a raised surface, lit along its top edge, casting
         its shadow up over the content, so the step in it reads as live in both themes. */
      background: var(--color-surface-raised);
      box-shadow: var(--shadow-dock);
    }
    /* The status sits on the first line, under the rounded top corners: it keeps the curve's
       radius from the side, while the buttons below line up with the cards. */
    .action-bar-slot > .action-bar > .action-bar__secondary {
      padding-inline: calc(var(--action-bar-radius) - var(--page-gutter));
    }
    .action-bar__primary {
      flex: 1 1 10rem;
    }
    .action-bar__primary > :global(*) {
      flex: 1;
    }
    /* A side with nothing in it this moment (no hint once an answer is picked, no button once
       it is sent) takes no room, so the other side has the whole bar. */
    .action-bar__secondary:not(:has(> :global(*))),
    .action-bar__primary:not(:has(> :global(*))) {
      display: none;
    }
    /* A status (a hint, a confirmation) is a line of its own across the bar, and the main step
       spans the full row under it: never two half-width columns. */
    .action-bar__secondary:has(> :global(:not(button, a, input))) {
      flex: 1 1 100%;
    }
    .action-bar__secondary:has(> :global(:not(button, a, input))) + .action-bar__primary {
      flex-basis: 100%;
    }
    /* Every button of a docked bar is the main step's height: neighbours share one height. */
    /* Any .btn, whatever data-slot a library gives it (a menu's trigger says its own). */
    .action-bar-slot > .action-bar :global(.btn) {
      --btn-height: var(--control-height-xl);
    }
    /* Two or more quieter buttons (Delete, Save) share a row of their own in equal parts, and
       the main step takes the full row under them: one bar of two even rows, not buttons at
       three heights. A lone quieter button (a "…") keeps its own size beside the main one. */
    .action-bar__secondary:has(> :global(button + button)) {
      flex: 1 1 100%;
    }
    .action-bar__secondary:has(> :global(button + button)) > :global(button) {
      flex: 1;
    }
    .action-bar__secondary:has(> :global(button + button)) + .action-bar__primary {
      flex-basis: 100%;
    }
  }
</style>
