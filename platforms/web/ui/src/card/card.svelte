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
  /* Public style API: consumers recolor a card with `--card-bg`, `--card-shadow` and
     `--card-backdrop` instead of fighting specificity. Padding, gap, radius and elevation come
     from the `--card-*` tokens in foundation.css so every card shares one rhythm. A card has no
     border: it floats on its elevation. */
  .card {
    display: flex;
    flex-direction: column;
    gap: var(--card-gap);
    padding: var(--card-padding) 0;
    border-radius: var(--card-radius);
    background: var(--card-bg, var(--color-surface));
    color: var(--color-foreground);
    box-shadow: var(--card-shadow, var(--card-elevation));
    backdrop-filter: var(--card-backdrop, none);
  }
</style>
