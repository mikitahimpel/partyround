<script lang="ts">
  import type { HTMLTextareaAttributes } from "svelte/elements";
  import type { WithElementRef } from "../utils/types.ts";

  let {
    ref = $bindable(null),
    value = $bindable(),
    class: className,
    ...restProps
  }: WithElementRef<HTMLTextareaAttributes, HTMLTextAreaElement> = $props();
</script>

<textarea
  bind:this={ref}
  bind:value
  data-slot="textarea"
  class="textarea {className ?? ''}"
  {...restProps}
></textarea>

<style>
  /* Shares the input's border, fill, radius and focus ring; its padding puts the first line where
     a single-line input puts its text. */
  .textarea {
    display: block;
    width: 100%;
    min-width: 0;
    min-height: calc(var(--control-height-md) * 2);
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--control-radius);
    background: var(--color-fill);
    color: var(--color-foreground);
    font: inherit;
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
    letter-spacing: var(--text-body--letter-spacing);
    resize: vertical;
    outline: none;
    transition:
      border-color var(--duration-fast) ease,
      box-shadow var(--duration-fast) ease,
      background-color var(--duration-fast) ease;
  }
  .textarea::placeholder {
    color: var(--color-foreground-subtle);
  }
  @media (hover: hover) and (pointer: fine) {
    .textarea:hover {
      border-color: var(--color-border-strong);
    }
  }
  .textarea:focus-visible {
    border-color: var(--color-accent);
    background: transparent;
    box-shadow: 0 0 0 3px var(--color-accent-soft);
  }
  .textarea:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
  .textarea[aria-invalid="true"] {
    border-color: var(--color-danger);
    box-shadow: 0 0 0 3px var(--color-danger-soft);
  }
  /* 16px text stops iOS Safari from zooming into a focused field. */
  @media (pointer: coarse) {
    .textarea {
      font-size: var(--text-body-lg);
    }
  }
</style>
