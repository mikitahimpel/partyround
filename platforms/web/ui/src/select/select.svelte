<script lang="ts">
  import type { HTMLSelectAttributes } from "svelte/elements";
  // `size` here is the control height, not the native attribute (rows of a list box). The ref is
  // typed by hand: HTMLSelectElement's `remove(index)` overload fails WithElementRef's
  // `extends HTMLElement` constraint in the app's DOM lib.
  type Props = Omit<HTMLSelectAttributes, "size"> & {
    ref?: HTMLSelectElement | null;
    size?: "sm" | "md";
  };

  let {
    ref = $bindable(null),
    value = $bindable(),
    size = "md",
    class: className,
    children,
    ...restProps
  }: Props = $props();
</script>

<!-- A native select: the phone's own picker is the best one, so only the closed box is styled. -->
<span class="select {className ?? ''}" data-slot="select" data-size={size}>
  <select bind:this={ref} bind:value class="select__control" {...restProps}>
    {@render children?.()}
  </select>
  <svg class="select__chevron" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" />
  </svg>
</span>

<style>
  .select {
    --select-height: var(--control-height-md);
    position: relative;
    display: inline-flex;
    width: 100%;
    min-width: 0;
  }
  .select[data-size="sm"] {
    --select-height: var(--control-height-sm);
  }
  /* The same well as Input: its text on the field inset, the chevron as far from the right
     edge as the text is from the left. */
  .select {
    --select-inset: var(--space-4);
    --select-chevron: var(--space-4);
  }
  .select__control {
    width: 100%;
    min-width: 0;
    height: var(--select-height);
    padding: 0 calc(var(--select-inset) + var(--select-chevron) + var(--space-2)) 0
      var(--select-inset);
    border: 0;
    border-radius: var(--control-radius);
    background: var(--color-surface-sunken);
    box-shadow: var(--field-well);
    color: var(--color-foreground);
    font: inherit;
    font-size: var(--text-body);
    appearance: none;
    cursor: pointer;
    transition:
      background-color var(--duration-fast) ease,
      box-shadow var(--duration-fast) ease;
  }
  .select[data-size="sm"] .select__control {
    font-size: var(--text-callout);
  }
  .select__control:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
  .select__control:focus-visible {
    background: var(--field-focus-fill);
  }
  .select__control[aria-invalid="true"] {
    box-shadow:
      var(--field-well),
      0 0 0 2px var(--color-danger);
  }
  .select__chevron {
    position: absolute;
    top: 50%;
    right: var(--select-inset);
    width: var(--select-chevron);
    height: var(--select-chevron);
    color: var(--color-foreground-muted);
    transform: translateY(-50%);
    pointer-events: none;
  }
  @media (pointer: coarse) {
    .select__control {
      font-size: var(--text-body-lg);
    }
  }
</style>
