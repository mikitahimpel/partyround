<script lang="ts">
  import { DropdownMenu as DropdownMenuPrimitive } from "bits-ui";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: DropdownMenuPrimitive.SubContentProps = $props();
</script>

<DropdownMenuPrimitive.SubContent
  bind:ref
  data-slot="dropdown-menu-sub-content"
  class="ui-dropdown-sub-content {className ?? ''}"
  {...restProps}
/>

<style>
  :global(.ui-dropdown-sub-content) {
    z-index: 50;
    min-width: 8rem;
    transform-origin: var(--bits-dropdown-menu-content-transform-origin);
    overflow: hidden;
    border-radius: var(--radius-md);
    border: 1px solid var(--border);
    background: var(--popover);
    color: var(--popover-foreground);
    padding: var(--space-1);
    box-shadow: var(--shadow-lg);
  }
</style>
