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
    padding-inline: var(--card-padding);
  }
  :global(.border-t) .card-footer {
    padding-top: var(--card-padding);
  }
</style>
