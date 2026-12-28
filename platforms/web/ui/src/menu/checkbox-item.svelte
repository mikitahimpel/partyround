<script lang="ts">
  import { DropdownMenu as DropdownMenuPrimitive } from "bits-ui";
  import CheckIcon from "@lucide/svelte/icons/check";
  import MinusIcon from "@lucide/svelte/icons/minus";
  import type { WithoutChildrenOrChild } from "../utils/types.ts";
  import type { Snippet } from "svelte";

  let {
    ref = $bindable(null),
    checked = $bindable(false),
    indeterminate = $bindable(false),
    class: className,
    children: childrenProp,
    ...restProps
  }: WithoutChildrenOrChild<DropdownMenuPrimitive.CheckboxItemProps> & {
    children?: Snippet;
  } = $props();
</script>

<DropdownMenuPrimitive.CheckboxItem
  bind:ref
  bind:checked
  bind:indeterminate
  data-slot="dropdown-menu-checkbox-item"
  class="ui-dropdown-checkbox-item {className ?? ''}"
  {...restProps}
>
  {#snippet children({ checked, indeterminate })}
    <span class="ui-dropdown-checkbox-icon">
      {#if indeterminate}
        <MinusIcon class="size-4" />
      {:else}
        <CheckIcon class="size-4 {!checked ? 'is-hidden' : ''}" />
      {/if}
    </span>
    {@render childrenProp?.()}
  {/snippet}
</DropdownMenuPrimitive.CheckboxItem>

<style>
  :global(.ui-dropdown-checkbox-item) {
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
  :global(.ui-dropdown-checkbox-item:focus) {
    background: var(--color-fill-hover);
    color: var(--color-foreground);
  }
  :global(.ui-dropdown-checkbox-item[data-disabled]) {
    pointer-events: none;
    opacity: 0.5;
  }
  :global(.ui-dropdown-checkbox-item svg) {
    pointer-events: none;
    flex-shrink: 0;
  }
  :global(.ui-dropdown-checkbox-item svg:not([class*="size-"])) {
    width: var(--space-4);
    height: var(--space-4);
  }
  :global(.ui-dropdown-checkbox-icon) {
    pointer-events: none;
    position: absolute;
    left: var(--space-2);
    display: flex;
    width: var(--space-3_5);
    height: var(--space-3_5);
    align-items: center;
    justify-content: center;
  }
  :global(.ui-dropdown-checkbox-icon .is-hidden) {
    color: transparent;
  }
</style>
