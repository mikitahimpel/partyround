<script lang="ts">
  import { DropdownMenu as DropdownMenuPrimitive } from "bits-ui";

  let {
    ref = $bindable(null),
    sideOffset = 4,
    portalProps,
    class: className,
    ...restProps
  }: DropdownMenuPrimitive.ContentProps & {
    portalProps?: DropdownMenuPrimitive.PortalProps;
  } = $props();
</script>

<DropdownMenuPrimitive.Portal {...portalProps}>
  <DropdownMenuPrimitive.Content
    bind:ref
    data-slot="dropdown-menu-content"
    {sideOffset}
    class="ui-dropdown-content {className ?? ''}"
    {...restProps}
  />
</DropdownMenuPrimitive.Portal>

<style>
  :global(.ui-dropdown-content) {
    z-index: 50;
    min-width: 8rem;
    max-height: var(--bits-dropdown-menu-content-available-height);
    transform-origin: var(--bits-dropdown-menu-content-transform-origin);
    overflow-y: auto;
    overflow-x: hidden;
    border-radius: var(--radius-md);
    border: 1px solid var(--border);
    background: var(--popover);
    color: var(--popover-foreground);
    padding: var(--space-1);
    box-shadow: var(--shadow-md);
  }
</style>
