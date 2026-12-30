<script lang="ts">
  import type { WithElementRef } from "../utils/types.ts";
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
    display: flex;
    align-items: center;
    min-height: var(--space-7);
    padding: 0 var(--space-3);
    color: var(--color-foreground-subtle);
    font-size: var(--text-caption);
    font-weight: var(--text-caption--font-weight);
  }
  .ui-dropdown-label[data-inset] {
    padding-left: var(--space-8);
  }
</style>
