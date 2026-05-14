<script lang="ts">
  import { DropdownMenu as DropdownMenuPrimitive } from "bits-ui";
  import ChevronRightIcon from "@lucide/svelte/icons/chevron-right";

  let {
    ref = $bindable(null),
    class: className,
    inset,
    children,
    ...restProps
  }: DropdownMenuPrimitive.SubTriggerProps & {
    inset?: boolean;
  } = $props();
</script>

<DropdownMenuPrimitive.SubTrigger
  bind:ref
  data-slot="dropdown-menu-sub-trigger"
  data-inset={inset}
  class="ui-dropdown-sub-trigger {className ?? ''}"
  {...restProps}
>
  {@render children?.()}
  <ChevronRightIcon class="ui-dropdown-sub-trigger__chevron" />
</DropdownMenuPrimitive.SubTrigger>

<style>
  :global(.ui-dropdown-sub-trigger) {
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
  :global(.ui-dropdown-sub-trigger[data-highlighted]),
  :global(.ui-dropdown-sub-trigger[data-state="open"]) {
    background: var(--accent);
    color: var(--accent-foreground);
  }
  :global(.ui-dropdown-sub-trigger[data-inset]) {
    padding-left: var(--space-8);
  }
  :global(.ui-dropdown-sub-trigger[data-disabled]) {
    pointer-events: none;
    opacity: 0.5;
  }
  :global(.ui-dropdown-sub-trigger svg) {
    pointer-events: none;
    flex-shrink: 0;
    color: var(--muted-foreground);
  }
  :global(.ui-dropdown-sub-trigger svg:not([class*="size-"])) {
    width: var(--space-4);
    height: var(--space-4);
  }
  :global(.ui-dropdown-sub-trigger__chevron) {
    margin-left: auto;
    width: var(--space-4);
    height: var(--space-4);
  }
</style>
