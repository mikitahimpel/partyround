<script lang="ts">
  import { Command as CommandPrimitive } from "bits-ui";

  type Props = CommandPrimitive.GroupProps & {
    heading?: string;
  };

  let { ref = $bindable(null), heading, children, ...restProps }: Props = $props();
</script>

<CommandPrimitive.Group bind:ref class="ui-command-group" {...restProps}>
  {#if heading}
    <CommandPrimitive.GroupHeading class="ui-command-group-heading">
      {heading}
    </CommandPrimitive.GroupHeading>
  {/if}
  <CommandPrimitive.GroupItems>
    {@render children?.()}
  </CommandPrimitive.GroupItems>
</CommandPrimitive.Group>

<style>
  :global(.ui-command-group + .ui-command-group) {
    margin-top: var(--space-2);
  }
  :global(.ui-command-group-heading) {
    display: flex;
    align-items: center;
    height: var(--space-7);
    padding: 0 var(--space-2);
    color: var(--color-foreground-subtle);
    font-size: var(--text-caption);
    font-weight: var(--text-caption--font-weight);
  }
</style>
