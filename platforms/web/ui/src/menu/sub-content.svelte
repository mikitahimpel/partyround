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
    :global(.ui-dropdown-sub-content[data-state="open"]) {
      animation: ui-menu-sub-in var(--duration-fast) var(--ease-out);
    }
  }
  @keyframes -global-ui-menu-sub-in {
    from {
      opacity: 0;
      transform: scale(0.97);
    }
  }
</style>
