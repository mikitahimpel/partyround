<script lang="ts">
  import { DropdownMenu as DropdownMenuPrimitive } from "bits-ui";

  let {
    ref = $bindable(null),
    class: className,
    inset,
    variant = "default",
    ...restProps
  }: DropdownMenuPrimitive.ItemProps & {
    inset?: boolean;
    variant?: "default" | "destructive";
  } = $props();
</script>

<DropdownMenuPrimitive.Item
  bind:ref
  data-slot="dropdown-menu-item"
  data-inset={inset}
  data-variant={variant}
  class="ui-dropdown-item {className ?? ''}"
  {...restProps}
/>

<style>
  :global(.ui-dropdown-item) {
    position: relative;
    display: flex;
    cursor: default;
    user-select: none;
    align-items: center;
    gap: var(--space-2);
    border-radius: calc(var(--radius-lg) - var(--space-1));
    min-height: var(--space-8);
    padding: 0 var(--space-2);
    font-size: var(--text-callout);
    outline: none;
  }
  :global(.ui-dropdown-item[data-highlighted]) {
    background: var(--color-fill-hover);
    color: var(--color-foreground);
  }
  :global(.ui-dropdown-item[data-disabled]) {
    pointer-events: none;
    opacity: 0.5;
  }
  :global(.ui-dropdown-item[data-inset]) {
    padding-left: var(--space-8);
  }
  :global(.ui-dropdown-item[data-variant="destructive"]) {
    color: var(--color-danger-text);
  }
  :global(.ui-dropdown-item[data-variant="destructive"][data-highlighted]) {
    background: color-mix(in oklch, var(--color-danger-text) 10%, transparent);
  }
  :global(.ui-dropdown-item[data-variant="destructive"] svg) {
    color: var(--color-danger-text) !important;
  }
  :global(.ui-dropdown-item svg) {
    pointer-events: none;
    flex-shrink: 0;
  }
  :global(.ui-dropdown-item svg:not([class*="size-"])) {
    width: var(--space-4);
    height: var(--space-4);
  }
  :global(.ui-dropdown-item svg:not([class*="text-"])) {
    color: var(--color-foreground-subtle);
  }
</style>
