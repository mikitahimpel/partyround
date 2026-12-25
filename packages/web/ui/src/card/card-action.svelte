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
  data-slot="card-action"
  class="card-action {className ?? ''}"
  {...restProps}
>
  {@render children?.()}
</div>

<style>
  .card-action {
    grid-column-start: 2;
    grid-row: 1 / span 2;
    align-self: start;
    justify-self: end;
  }
</style>
