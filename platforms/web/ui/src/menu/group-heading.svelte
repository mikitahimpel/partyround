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
    display: flex;
    align-items: center;
    min-height: var(--space-7);
    padding: 0 var(--space-3);
    color: var(--color-foreground-subtle);
    font-size: var(--text-caption);
    font-weight: var(--text-caption--font-weight);
  }
  :global(.ui-dropdown-group-heading[data-inset]) {
    padding-left: var(--space-8);
  }
</style>
