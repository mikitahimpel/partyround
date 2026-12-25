<script lang="ts">
  import { DropdownMenu as DropdownMenuPrimitive } from "bits-ui";
  import type { ComponentProps } from "svelte";

  let {
    ref = $bindable(null),
    class: className,
    inset,
    ...restProps
  }: ComponentProps<typeof DropdownMenuPrimitive.GroupHeading> & {
    inset?: boolean;
  } = $props();
</script>

<DropdownMenuPrimitive.GroupHeading
  bind:ref
  data-slot="dropdown-menu-group-heading"
  data-inset={inset}
  class="ui-dropdown-group-heading {className ?? ''}"
  {...restProps}
/>

<style>
  :global(.ui-dropdown-group-heading) {
    padding: var(--space-1_5) var(--space-2);
    font-size: var(--text-sm);
    font-weight: var(--font-semibold);
  }
  :global(.ui-dropdown-group-heading[data-inset]) {
    padding-left: var(--space-8);
  }
</style>
