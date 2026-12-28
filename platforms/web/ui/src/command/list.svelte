<script lang="ts">
  import { Command as CommandPrimitive } from "bits-ui";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: CommandPrimitive.ListProps = $props();
</script>

<CommandPrimitive.List bind:ref class="ui-command-list {className ?? ''}" {...restProps}>
  <CommandPrimitive.Viewport>
    {@render children?.()}
  </CommandPrimitive.Viewport>
</CommandPrimitive.List>

<style>
  :global(.ui-command-list) {
    max-height: min(24rem, 50dvh);
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: var(--space-2);
    scroll-padding: var(--space-2);
  }
</style>
