<script lang="ts">
  import { Command as CommandPrimitive, Dialog as DialogPrimitive } from "bits-ui";
  import type { Snippet } from "svelte";

  type Props = {
    open?: boolean;
    label: string;
    value?: string;
    shouldFilter?: boolean;
    children: Snippet;
    footer?: Snippet;
    onOpenChange?: (open: boolean) => void;
    onEscapeKeydown?: (event: KeyboardEvent) => void;
  };

  let {
    open = $bindable(false),
    label,
    value = $bindable(""),
    shouldFilter = true,
    children,
    footer,
    onOpenChange,
    onEscapeKeydown,
  }: Props = $props();
</script>

<!-- No open/close animation: the palette is summoned many times a day and must feel instant. -->
<DialogPrimitive.Root bind:open {onOpenChange}>
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay class="ui-command-overlay" />
    <DialogPrimitive.Content class="ui-command-dialog" aria-label={label} {onEscapeKeydown}>
      <CommandPrimitive.Root bind:value {shouldFilter} {label} class="ui-command" loop>
        {@render children()}
      </CommandPrimitive.Root>
      {#if footer}
        <div class="ui-command-footer">{@render footer()}</div>
      {/if}
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
</DialogPrimitive.Root>

<style>
  :global(.ui-command-overlay) {
    position: fixed;
    z-index: 60;
    inset: 0;
    background: var(--color-scrim);
  }
  :global(.ui-command-dialog) {
    position: fixed;
    z-index: 60;
    top: min(20vh, 10rem);
    left: 50%;
    display: flex;
    flex-direction: column;
    width: min(calc(100vw - var(--space-6)), 40rem);
    overflow: hidden;
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    background: var(--color-surface-overlay);
    color: var(--color-foreground);
    box-shadow: var(--shadow-dialog);
    transform: translateX(-50%);
    outline: none;
  }
  :global(.ui-command) {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .ui-command-footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: var(--space-4);
    height: var(--space-10);
    padding: 0 var(--space-3);
    border-top: 1px solid var(--color-border);
    background: var(--color-surface-raised);
    color: var(--color-foreground-subtle);
    font-size: var(--text-caption);
  }
</style>
