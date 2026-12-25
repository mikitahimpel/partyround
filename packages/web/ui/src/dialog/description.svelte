<script lang="ts">
  import { Dialog as DialogPrimitive } from "bits-ui";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: DialogPrimitive.DescriptionProps = $props();
</script>

<DialogPrimitive.Description
  bind:ref
  class="ui-dialog-description {className ?? ''}"
  {...restProps}
/>

<style>
  :global(.ui-dialog-description) {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }
</style>
