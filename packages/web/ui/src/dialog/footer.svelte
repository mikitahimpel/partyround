<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  let { class: className, children, ...restProps }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div data-slot="dialog-footer" class="ui-dialog-footer {className ?? ''}" {...restProps}>
  {@render children?.()}
</div>

<style>
  .ui-dialog-footer {
    display: flex;
    flex-wrap: wrap-reverse;
    justify-content: flex-end;
    gap: var(--space-2);
    margin-top: var(--space-1);
  }
</style>
