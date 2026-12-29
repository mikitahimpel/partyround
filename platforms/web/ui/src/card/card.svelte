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
  data-slot="card"
  class="card {className ?? ''}"
  {...restProps}
>
  {@render children?.()}
</div>

<style>
  /* Public style API: consumers recolor a card with `--card-bg`, `--card-border`,
     `--card-shadow` and `--card-backdrop` instead of fighting specificity. Padding, gap and radius
     come from the `--card-*` tokens in foundation.css so every card shares one rhythm. */
  .card {
    display: flex;
    flex-direction: column;
    gap: var(--card-gap);
    padding: var(--card-padding) 0;
    border: var(--card-border, 1px solid var(--color-border));
    border-radius: var(--card-radius);
    background: var(--card-bg, var(--color-surface));
    color: var(--color-foreground);
    box-shadow: var(--card-shadow, var(--shadow-edge), var(--shadow-sm));
    backdrop-filter: var(--card-backdrop, none);
  }
</style>
