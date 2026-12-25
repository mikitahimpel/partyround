<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import type { WithElementRef } from "$lib/ui/utils.js";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLSpanElement>> = $props();
</script>

<span
  bind:this={ref}
  data-slot="dropdown-menu-shortcut"
  class="ui-dropdown-shortcut {className ?? ''}"
  {...restProps}
>
  {@render children?.()}
</span>

<style>
  .ui-dropdown-shortcut {
    margin-left: auto;
    font-size: var(--text-xs);
    letter-spacing: normal;
    color: var(--muted-foreground);
  }
</style>
