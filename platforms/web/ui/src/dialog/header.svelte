<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  let { class: className, children, ...restProps }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div data-slot="dialog-header" class="ui-dialog-header {className ?? ''}" {...restProps}>
  {@render children?.()}
</div>

<style>
  .ui-dialog-header {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding-right: var(--space-10);
  }
</style>
