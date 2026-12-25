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
    user-select: none;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-xs);
    font-weight: var(--font-semibold);
    text-transform: uppercase;
    line-height: 1;
    letter-spacing: normal;
    color: #737373;
  }
  :global(.peer:disabled ~ .label),
  :global([data-disabled="true"] .label) {
    cursor: not-allowed;
    opacity: 0.5;
    pointer-events: none;
  }
</style>
