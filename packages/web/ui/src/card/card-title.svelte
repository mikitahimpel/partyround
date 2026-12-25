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
  data-slot="card-title"
  class="card-title font-clash {className ?? ''}"
  {...restProps}
>
  {@render children?.()}
</div>

<style>
  .card-title {
    font-size: var(--text-2xl);
    font-weight: var(--font-semibold);
    line-height: 1;
    letter-spacing: normal;
    color: #0a0a0a;
  }
</style>
