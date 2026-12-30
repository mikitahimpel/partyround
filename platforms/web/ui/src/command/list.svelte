<script lang="ts">
  import { Command as CommandPrimitive } from "bits-ui";

  type Props = CommandPrimitive.ListProps & {
    /** The list's name for screen readers, in the page's language. */
    label: string;
  };

  let { ref = $bindable(null), label, class: className, children, ...restProps }: Props = $props();
</script>

<CommandPrimitive.List
  bind:ref
  aria-label={label}
  class="ui-command-list {className ?? ''}"
  {...restProps}
>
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
