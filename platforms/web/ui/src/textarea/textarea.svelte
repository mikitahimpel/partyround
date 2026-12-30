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
  /* Shares the input's well and focus ring; a capsule can't hold several lines, so it takes the
     field radius. Its padding puts the first line where a single-line input puts its text. */
  .textarea {
    display: block;
    width: 100%;
    min-width: 0;
    min-height: calc(var(--control-height-md) * 2);
    padding: var(--space-2) var(--space-3);
    border: 0;
    border-radius: var(--field-radius);
    background: var(--color-surface-sunken);
    box-shadow: var(--field-well);
    color: var(--color-foreground);
    font: inherit;
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
    letter-spacing: var(--text-body--letter-spacing);
    resize: vertical;
    outline: none;
    transition:
      box-shadow var(--duration-fast) ease,
      background-color var(--duration-fast) ease;
  }
  .textarea::placeholder {
    color: var(--color-foreground-subtle);
  }
  .textarea:focus-visible {
    box-shadow:
      var(--field-well),
      0 0 0 2px var(--color-ring);
  }
  .textarea:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
  .textarea[aria-invalid="true"] {
    box-shadow:
      var(--field-well),
      0 0 0 2px var(--color-danger);
  }
  /* 16px text stops iOS Safari from zooming into a focused field. */
  @media (pointer: coarse) {
    .textarea {
      font-size: var(--text-body-lg);
    }
  }
</style>
