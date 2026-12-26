<script lang="ts">
  import { DropdownMenu as DropdownMenuPrimitive } from "bits-ui";
  import CircleIcon from "@lucide/svelte/icons/circle";
  import type { WithoutChild } from "../utils/types.ts";

  let {
    ref = $bindable(null),
    class: className,
    children: childrenProp,
    ...restProps
  }: WithoutChild<DropdownMenuPrimitive.RadioItemProps> = $props();
</script>

<DropdownMenuPrimitive.RadioItem
  bind:ref
  data-slot="dropdown-menu-radio-item"
  class="ui-dropdown-radio-item {className ?? ''}"
  {...restProps}
>
  {#snippet children({ checked })}
    <span class="ui-dropdown-radio-icon">
      {#if checked}
        <CircleIcon class="size-2 fill-current" />
      {/if}
    </span>
    {@render childrenProp?.({ checked })}
  {/snippet}
</DropdownMenuPrimitive.RadioItem>

<style>
  :global(.ui-dropdown-radio-item) {
    position: relative;
    display: flex;
    cursor: default;
    user-select: none;
    align-items: center;
    gap: var(--space-2);
    border-radius: calc(var(--radius-lg) - var(--space-1));
    padding: var(--space-1_5) var(--space-2) var(--space-1_5) var(--space-8);
    font-size: var(--text-callout);
    outline: none;
  }
  :global(.ui-dropdown-radio-item:focus) {
    background: var(--color-fill-hover);
    color: var(--color-foreground);
  }
  :global(.ui-dropdown-radio-item[data-disabled]) {
    pointer-events: none;
    opacity: 0.5;
  }
  :global(.ui-dropdown-radio-item svg) {
    pointer-events: none;
    flex-shrink: 0;
  }
  :global(.ui-dropdown-radio-item svg:not([class*="size-"])) {
    width: var(--space-4);
    height: var(--space-4);
  }
  :global(.ui-dropdown-radio-icon) {
    pointer-events: none;
    position: absolute;
    left: var(--space-2);
    display: flex;
    width: var(--space-3_5);
    height: var(--space-3_5);
    align-items: center;
    justify-content: center;
  }
</style>
