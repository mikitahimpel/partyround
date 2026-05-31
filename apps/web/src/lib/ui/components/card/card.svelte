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
  data-slot="card"
  class="card {className ?? ''}"
  {...restProps}
>
  {@render children?.()}
</div>

<style>
  /* Public style API: consumers can recolor surfaces via component-level
     `--card-bg=`, `--card-border=`, `--card-shadow=`, `--card-radius=`,
     `--card-backdrop=` without fighting source-order specificity.
     Defaults below are the byte-equivalent originals. */
  .card {
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
    padding-top: var(--space-7);
    padding-bottom: var(--space-7);
    color: var(--card-foreground);
    background: var(--card-bg, rgba(255, 255, 255, 0.74));
    border: var(--card-border, 1px solid rgba(16, 16, 20, 0.1));
    border-radius: var(--card-radius, var(--radius));
    box-shadow: var(
      --card-shadow,
      0 28px 80px rgba(16, 16, 20, 0.14),
      inset 0 1px 0 rgba(255, 255, 255, 0.72)
    );
    backdrop-filter: var(--card-backdrop, blur(22px));
  }
</style>
