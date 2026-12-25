<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import type { WithElementRef } from "$lib/ui/utils.js";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();
</script>

<div
  bind:this={ref}
  data-slot="card-content"
  class="card-content {className ?? ''}"
  {...restProps}
>
  {@render children?.()}
</div>

<style>
  .card-content {
    padding-left: var(--space-6);
    padding-right: var(--space-6);
  }
</style>
