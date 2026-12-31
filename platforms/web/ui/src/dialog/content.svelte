<script lang="ts">
  import { Dialog as DialogPrimitive } from "bits-ui";
  import XIcon from "@lucide/svelte/icons/x";
  import type { Snippet } from "svelte";
  import { sheetDrag } from "./sheet-drag";

  type Props = DialogPrimitive.ContentProps & {
    /** The close button's name for screen readers, in the page's language. */
    closeLabel: string;
    showClose?: boolean;
    size?: "sm" | "md" | "lg";
    children?: Snippet;
  };

  let {
    ref = $bindable(null),
    closeLabel,
    showClose = true,
    size = "md",
    class: className,
    children,
    onOpenAutoFocus,
    ...restProps
  }: Props = $props();

  // A dialog opens with focus on itself, not on its first button: a primary action in the
  // header would otherwise open wearing a focus ring, and Tab still reaches it first. A dialog
  // that wants a field focused passes its own handler.
  function focusDialog(event: Event) {
    if (onOpenAutoFocus) {
      onOpenAutoFocus(event);
      return;
    }
    event.preventDefault();
    ref?.focus();
  }

  // Dragged down far or fast enough, the sheet closes the way Escape does, so the dialog's own
  // close handling (and its owner's onOpenChange) runs.
  function dismiss() {
    ref?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  }
</script>

<DialogPrimitive.Portal>
  <DialogPrimitive.Overlay class="ui-dialog-overlay" />
  <DialogPrimitive.Content
    bind:ref
    data-slot="dialog-content"
    class="ui-dialog size-{size} {className ?? ''}"
    preventScroll={false}
    tabindex={-1}
    onOpenAutoFocus={focusDialog}
    {...restProps}
  >
    <!-- On a phone the dialog is a sheet from the bottom edge: its grabber drags it away. -->
    <div class="ui-dialog-grabber" aria-hidden="true" {@attach sheetDrag(() => ref, dismiss)}>
      <span></span>
    </div>
    {@render children?.()}
    {#if showClose}
      <DialogPrimitive.Close class="ui-dialog-close" aria-label={closeLabel}>
        <XIcon />
      </DialogPrimitive.Close>
    {/if}
  </DialogPrimitive.Content>
</DialogPrimitive.Portal>

<style>
  /* An open dialog stops the page scrolling at the root. The library's own lock hides overflow
     on <body>, which (with the root clipping overflow) makes body a scroll container of its own,
     so a sticky action bar falls to the page's end. Locked at the root, the window stays the
     scroller and sticky things stay put. */
  :global(html:has(.ui-dialog[data-state="open"])) {
    overflow-y: hidden;
  }
  :global(.ui-dialog-overlay) {
    position: fixed;
    z-index: 50;
    inset: 0;
    background: var(--color-scrim);
  }
  /* The dialog itself never scrolls: its header with the close button and its footer stay in
     place, and only a Dialog.Body between them scrolls. Its other children keep the padding
     as their margin. */
  :global(.ui-dialog) {
    --dialog-padding: var(--card-padding);
    --dialog-radius: var(--card-radius-hero);
    /* The close is as tall as the title's line (a small control) and sits on it. */
    --dialog-close-inset: var(--dialog-padding);
    /* A thin scrollbar takes about this much of the body's trailing padding. */
    --dialog-scroll-padding-end: calc(var(--dialog-padding) - var(--space-2));
    position: fixed;
    z-index: 50;
    top: 50%;
    left: 50%;
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    width: min(calc(100vw - var(--space-8)), var(--dialog-width));
    max-height: calc(100dvh - var(--space-16));
    overflow: hidden;
    padding-block: var(--dialog-padding);
    border-radius: var(--dialog-radius);
    background: var(--color-surface-overlay);
    color: var(--color-foreground);
    box-shadow: var(--card-elevation-hero);
    transform: translate(-50%, -50%);
    outline: none;
  }
  :global(.ui-dialog > :not([data-slot="dialog-body"], .ui-dialog-close, .ui-dialog-grabber)) {
    flex-shrink: 0;
    margin-inline: var(--dialog-padding);
  }
  :global(.ui-dialog.size-sm) {
    --dialog-width: 22rem;
  }
  :global(.ui-dialog.size-md) {
    --dialog-width: 28rem;
  }
  :global(.ui-dialog.size-lg) {
    --dialog-width: 36rem;
  }
  :global(.ui-dialog-overlay[data-state="open"]) {
    animation: ui-fade-in var(--duration-enter) var(--ease-out);
  }
  :global(.ui-dialog-overlay[data-state="closed"]) {
    animation: ui-fade-out var(--duration-exit) var(--ease-out);
  }
  :global(.ui-dialog[data-state="open"]) {
    animation: ui-dialog-in var(--duration-enter) var(--ease-out);
  }
  :global(.ui-dialog[data-state="closed"]) {
    animation: ui-dialog-out var(--duration-exit) var(--ease-out);
  }
  :global(.ui-dialog-close) {
    position: absolute;
    top: var(--dialog-close-inset);
    right: var(--dialog-close-inset);
    display: grid;
    place-items: center;
    width: var(--space-7);
    height: var(--space-7);
    border: 0;
    border-radius: var(--control-radius);
    background: transparent;
    color: var(--color-foreground-subtle);
    cursor: pointer;
    transition: background-color var(--duration-fast) ease, color var(--duration-fast) ease;
  }
  :global(.ui-dialog-close:hover) {
    background: var(--color-fill);
    color: var(--color-foreground);
  }
  :global(.ui-dialog-close svg) {
    width: var(--space-4);
    height: var(--space-4);
  }
  @keyframes -global-ui-fade-in {
    from {
      opacity: 0;
    }
  }
  @keyframes -global-ui-fade-out {
    to {
      opacity: 0;
    }
  }
  @keyframes -global-ui-dialog-in {
    from {
      opacity: 0;
      transform: translate(-50%, -50%) scale(0.96);
    }
  }
  @keyframes -global-ui-dialog-out {
    to {
      opacity: 0;
      transform: translate(-50%, -50%) scale(0.98);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    :global(.ui-dialog[data-state]) {
      animation-name: ui-fade-in;
    }
    :global(.ui-dialog[data-state="closed"]) {
      animation-name: ui-fade-out;
    }
  }

  :global(.ui-dialog-grabber) {
    display: none;
  }

  /* A phone gets a bottom sheet: full width, rounded on top only, rising from the edge the
     thumb is on, with a grabber to drag it back down. */
  @media (max-width: 479px) {
    :global(.ui-dialog) {
      --dialog-radius: var(--card-radius-hero);
      top: auto;
      bottom: 0;
      left: 0;
      width: 100%;
      max-height: calc(100dvh - var(--space-12));
      padding-bottom: calc(var(--dialog-padding) + env(safe-area-inset-bottom, 0px));
      border-radius: var(--dialog-radius) var(--dialog-radius) 0 0;
      transform: none;
      transition: transform var(--duration-exit) var(--ease-out);
    }
    :global(.ui-dialog[data-dragging]) {
      transition: none;
    }
    :global(.ui-dialog[data-state="open"]) {
      animation: ui-sheet-in var(--duration-enter) var(--ease-out);
    }
    :global(.ui-dialog[data-state="closed"]) {
      animation: ui-sheet-out var(--duration-exit) var(--ease-out);
    }
    /* The grabber is a full-width strip along the top, tall enough for a thumb, with its bar
       drawn in the middle; the header below keeps its own padding. */
    :global(.ui-dialog-grabber) {
      position: absolute;
      top: 0;
      right: 0;
      left: 0;
      display: grid;
      place-items: center;
      height: var(--dialog-padding);
      touch-action: none;
      cursor: grab;
    }
    :global(.ui-dialog-grabber > span) {
      width: var(--space-10);
      height: var(--space-1);
      border-radius: var(--radius-capsule);
      background: var(--color-border-strong);
    }
  }
  @keyframes -global-ui-sheet-in {
    from {
      transform: translateY(100%);
    }
  }
  @keyframes -global-ui-sheet-out {
    to {
      transform: translateY(100%);
    }
  }
  @media (max-width: 479px) and (prefers-reduced-motion: reduce) {
    :global(.ui-dialog[data-state]) {
      animation-name: ui-fade-in;
    }
    :global(.ui-dialog[data-state="closed"]) {
      animation-name: ui-fade-out;
    }
  }
</style>
