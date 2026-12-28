<script lang="ts">
  import { Label as LabelPrimitive } from "bits-ui";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: LabelPrimitive.RootProps = $props();
</script>

<LabelPrimitive.Root
  bind:ref
  data-slot="label"
  class="label {className ?? ''}"
  {...restProps}
/>

<style>
  :global(.label) {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-callout--line-height);
    user-select: none;
  }
  :global(.peer:disabled ~ .label),
  :global([data-disabled="true"] .label) {
    cursor: not-allowed;
    opacity: 0.5;
    pointer-events: none;
  }
</style>
