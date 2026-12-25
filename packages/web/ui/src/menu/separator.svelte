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
  :global(.ui-dropdown-separator) {
    height: 1px;
    margin: var(--space-1) calc(-1 * var(--space-1));
    background: var(--color-border);
  }
</style>
