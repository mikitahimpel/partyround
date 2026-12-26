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
    max-height: var(--bits-dropdown-menu-content-available-height);
    z-index: 50;
    min-width: 12rem;
    overflow-x: hidden;
    overflow-y: auto;
    padding: var(--space-1);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: var(--color-surface-raised);
    color: var(--color-foreground);
    box-shadow: var(--shadow-popover);
    transform-origin: var(--bits-dropdown-menu-content-transform-origin);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }
  @media (prefers-reduced-motion: no-preference) {
    :global(.ui-dropdown-content[data-state="open"]) {
      animation: ui-menu-in var(--duration-fast) var(--ease-out);
    }
  }
  @keyframes -global-ui-menu-in {
    from {
      opacity: 0;
      transform: scale(0.97);
    }
  }
</style>
