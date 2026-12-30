<script lang="ts">
  import { DropdownMenu as DropdownMenuPrimitive } from "bits-ui";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: DropdownMenuPrimitive.SeparatorProps = $props();
</script>

<DropdownMenuPrimitive.Separator
  bind:ref
  data-slot="dropdown-menu-separator"
  class="ui-dropdown-separator {className ?? ''}"
  {...restProps}
/>

<style>
  /* Groups part by space, not by a line. */
  :global(.ui-dropdown-separator) {
    height: var(--space-2);
  }
</style>
