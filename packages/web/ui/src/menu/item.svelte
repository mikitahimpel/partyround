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
    border-radius: var(--radius-sm);
    padding: var(--space-1_5) var(--space-2);
    font-size: var(--text-sm);
    outline: none;
  }
  :global(.ui-dropdown-item[data-highlighted]) {
    background: var(--accent);
    color: var(--accent-foreground);
  }
  :global(.ui-dropdown-item[data-disabled]) {
    pointer-events: none;
    opacity: 0.5;
  }
  :global(.ui-dropdown-item[data-inset]) {
    padding-left: var(--space-8);
  }
  :global(.ui-dropdown-item[data-variant="destructive"]) {
    color: var(--destructive);
  }
  :global(.ui-dropdown-item[data-variant="destructive"][data-highlighted]) {
    background: color-mix(in oklch, var(--destructive) 10%, transparent);
  }
  :global(.dark .ui-dropdown-item[data-variant="destructive"][data-highlighted]) {
    background: color-mix(in oklch, var(--destructive) 20%, transparent);
  }
  :global(.ui-dropdown-item[data-variant="destructive"] svg) {
    color: var(--destructive) !important;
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
    color: var(--muted-foreground);
  }
</style>
