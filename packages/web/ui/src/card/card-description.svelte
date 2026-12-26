<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import type { WithElementRef } from "../utils/types.ts";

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
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }
</style>
