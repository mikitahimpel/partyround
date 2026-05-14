<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import type { WithElementRef } from "$lib/ui/utils.js";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLParagraphElement>> = $props();
</script>

<p
  bind:this={ref}
  data-slot="card-description"
  class="card-description {className ?? ''}"
  {...restProps}
>
  {@render children?.()}
</p>

<style>
  .card-description {
    font-size: var(--text-sm);
    line-height: var(--leading-base);
    color: #737373;
  }
</style>
