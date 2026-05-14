<script lang="ts">
  import type { WithElementRef } from "$lib/ui/utils.js";
  import type { HTMLAttributes } from "svelte/elements";

  let {
    ref = $bindable(null),
    class: className,
    inset,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    inset?: boolean;
  } = $props();
</script>

<div
  bind:this={ref}
  data-slot="dropdown-menu-label"
  data-inset={inset}
  class="ui-dropdown-label {className ?? ''}"
  {...restProps}
>
  {@render children?.()}
</div>

<style>
  .ui-dropdown-label {
    padding: var(--space-1_5) var(--space-2);
    font-size: var(--text-sm);
    font-weight: var(--font-semibold);
  }
  .ui-dropdown-label[data-inset] {
    padding-left: var(--space-8);
  }
</style>
