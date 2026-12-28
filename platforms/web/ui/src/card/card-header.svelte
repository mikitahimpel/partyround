<script lang="ts">
  import type { WithElementRef } from "../utils/types.ts";
  import type { HTMLAttributes } from "svelte/elements";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();
</script>

<div
  bind:this={ref}
  data-slot="card-header"
  class="card-header {className ?? ''}"
  {...restProps}
>
  {@render children?.()}
</div>

<style>
  .card-header {
    display: grid;
    grid-auto-rows: min-content;
    grid-template-rows: auto auto;
    align-items: start;
    gap: var(--space-1);
    padding-left: var(--space-5);
    padding-right: var(--space-5);
    container-type: inline-size;
    container-name: card-header;
  }
  .card-header:has(:global([data-slot="card-action"])) {
    grid-template-columns: 1fr auto;
  }
  :global(.border-b) .card-header {
    padding-bottom: var(--space-5);
  }
</style>
