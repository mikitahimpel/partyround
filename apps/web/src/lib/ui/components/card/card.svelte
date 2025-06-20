<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { cn, type WithElementRef } from "$lib/ui/utils.js";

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
  class={cn(
    "bg-white text-card-foreground flex flex-col gap-6 rounded-2xl border-2 border-black py-8 shadow-[5px_5px_0px_0px_rgba(0,0,0,1)]",
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</div>
