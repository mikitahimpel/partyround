<script lang="ts">
  import { Dialog as DialogPrimitive } from "bits-ui";
  import XIcon from "@lucide/svelte/icons/x";
  import type { Snippet } from "svelte";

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
    ...restProps
  }: Props = $props();
</script>

<DialogPrimitive.Portal>
  <DialogPrimitive.Overlay class="ui-dialog-overlay" />
  <DialogPrimitive.Content
    bind:ref
    data-slot="dialog-content"
    class="ui-dialog size-{size} {className ?? ''}"
    {...restProps}
  >
    {@render children?.()}
    {#if showClose}
      <DialogPrimitive.Close class="ui-dialog-close" aria-label={closeLabel}>
        <XIcon />
      </DialogPrimitive.Close>
    {/if}
  </DialogPrimitive.Content>
</DialogPrimitive.Portal>

<style>
  :global(.ui-dialog-overlay) {
    position: fixed;
    z-index: 50;
    inset: 0;
    background: var(--color-scrim);
  }
  :global(.ui-dialog) {
    --dialog-padding: var(--space-5);
    position: fixed;
    z-index: 50;
    top: 50%;
    left: 50%;
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    width: min(calc(100vw - var(--space-8)), var(--dialog-width));
    max-height: calc(100dvh - var(--space-16));
    overflow-y: auto;
    padding: var(--dialog-padding);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    background: var(--color-surface-overlay);
    color: var(--color-foreground);
    box-shadow: var(--shadow-dialog);
    transform: translate(-50%, -50%);
    outline: none;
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
    top: var(--space-3);
    right: var(--space-3);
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
</style>
