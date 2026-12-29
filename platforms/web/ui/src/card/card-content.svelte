<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import type { WithElementRef } from "../utils/types.ts";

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
    padding-inline: var(--card-padding);
  }
</style>
