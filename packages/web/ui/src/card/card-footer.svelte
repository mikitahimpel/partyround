<script lang="ts">
  import type { WithElementRef } from "$lib/ui/utils.js";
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
  data-slot="card-footer"
  class="card-footer {className ?? ''}"
  {...restProps}
>
  {@render children?.()}
</div>

<style>
  .card-footer {
    display: flex;
    align-items: center;
    padding-left: var(--space-6);
    padding-right: var(--space-6);
  }
  :global(.border-t) .card-footer {
    padding-top: var(--space-6);
  }
</style>
