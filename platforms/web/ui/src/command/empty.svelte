<script lang="ts">
  import { Command as CommandPrimitive } from "bits-ui";

  let { class: className, ...restProps }: CommandPrimitive.EmptyProps = $props();
</script>

<CommandPrimitive.Empty class="ui-command-empty {className ?? ''}" {...restProps} />

<style>
  :global(.ui-command-empty) {
    padding: var(--space-8) var(--space-4);
    color: var(--color-foreground-subtle);
    font-size: var(--text-body);
    text-align: center;
  }
</style>
