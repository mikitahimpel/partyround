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
  .select__control {
    width: 100%;
    min-width: 0;
    height: var(--select-height);
    padding: 0 var(--space-8) 0 var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--control-radius);
    background: var(--color-fill);
    color: var(--color-foreground);
    font: inherit;
    font-size: var(--text-body);
    appearance: none;
    cursor: pointer;
    outline: none;
    transition:
      border-color var(--duration-fast) ease,
      box-shadow var(--duration-fast) ease;
  }
  .select[data-size="sm"] .select__control {
    font-size: var(--text-callout);
  }
  @media (hover: hover) and (pointer: fine) {
    .select__control:hover {
      border-color: var(--color-border-strong);
    }
  }
  .select__control:focus-visible {
    border-color: var(--color-accent);
    box-shadow: 0 0 0 3px var(--color-accent-soft);
  }
  .select__control:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
  .select__control[aria-invalid="true"] {
    border-color: var(--color-danger);
  }
  .select__chevron {
    position: absolute;
    top: 50%;
    right: var(--space-3);
    width: var(--space-4);
    height: var(--space-4);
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
