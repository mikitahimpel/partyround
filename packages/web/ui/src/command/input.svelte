<script lang="ts">
  import { Command as CommandPrimitive } from "bits-ui";
  import SearchIcon from "@lucide/svelte/icons/search";
  import type { Snippet } from "svelte";

  type Props = CommandPrimitive.InputProps & {
    leading?: Snippet;
  };

  let {
    ref = $bindable(null),
    value = $bindable(""),
    leading,
    class: className,
    ...restProps
  }: Props = $props();
</script>

<div class="ui-command-input-row">
  {#if leading}
    {@render leading()}
  {:else}
    <SearchIcon class="ui-command-input-icon" aria-hidden="true" />
  {/if}
  <CommandPrimitive.Input
    bind:ref
    bind:value
    class="ui-command-input {className ?? ''}"
    {...restProps}
  />
</div>

<style>
  .ui-command-input-row {
    display: flex;
    align-items: center;
    gap: var(--space-2_5);
    height: var(--space-12);
    padding: 0 var(--space-4);
    border-bottom: 1px solid var(--color-border);
  }
  :global(.ui-command-input-icon) {
    flex-shrink: 0;
    width: var(--space-4);
    height: var(--space-4);
    color: var(--color-foreground-subtle);
  }
  :global(.ui-command-input) {
    flex: 1;
    min-width: 0;
    height: 100%;
    border: 0;
    background: transparent;
    color: var(--color-foreground);
    font-size: var(--text-body-lg);
    letter-spacing: var(--text-body-lg--letter-spacing);
    outline: none;
  }
  :global(.ui-command-input::placeholder) {
    color: var(--color-foreground-subtle);
  }
</style>
