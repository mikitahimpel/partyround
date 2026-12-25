<script lang="ts">
  import type {
    HTMLInputAttributes,
    HTMLInputTypeAttribute,
  } from "svelte/elements";
  import type { WithElementRef } from "../utils/types.ts";

  type InputType = Exclude<HTMLInputTypeAttribute, "file">;

  type Props = WithElementRef<
    Omit<HTMLInputAttributes, "type"> &
      (
        | { type: "file"; files?: FileList }
        | { type?: InputType; files?: undefined }
      )
  >;

  let {
    ref = $bindable(null),
    value = $bindable(),
    type,
    files = $bindable(),
    class: className,
    ...restProps
  }: Props = $props();
</script>

{#if type === "file"}
  <input
    bind:this={ref}
    data-slot="input"
    class="input input--file {className ?? ''}"
    type="file"
    bind:files
    bind:value
    {...restProps}
  />
{:else}
  <input
    bind:this={ref}
    data-slot="input"
    class="input {className ?? ''}"
    {type}
    bind:value
    {...restProps}
  />
{/if}

<style>
  .input {
    --input-height: var(--space-9);
    display: flex;
    width: 100%;
    min-width: 0;
    height: var(--input-height);
    padding: 0 var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-fill);
    color: var(--color-foreground);
    font-size: var(--text-body);
    letter-spacing: var(--text-body--letter-spacing);
    outline: none;
    transition:
      border-color var(--duration-fast) ease,
      box-shadow var(--duration-fast) ease,
      background-color var(--duration-fast) ease;
  }
  .input--file {
    padding-top: var(--space-1_5);
  }
  .input::placeholder {
    color: var(--color-foreground-subtle);
  }
  .input::selection {
    background: var(--color-accent-soft);
  }
  @media (hover: hover) and (pointer: fine) {
    .input:hover {
      border-color: var(--color-border-strong);
    }
  }
  .input:focus-visible {
    border-color: var(--color-accent);
    background: transparent;
    box-shadow: 0 0 0 3px var(--color-accent-soft);
  }
  .input:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
  .input[aria-invalid="true"] {
    border-color: var(--color-danger);
    box-shadow: 0 0 0 3px var(--color-danger-soft);
  }
  .input[type="number"] {
    font-variant-numeric: tabular-nums;
    -moz-appearance: textfield;
    appearance: textfield;
  }
  .input[type="number"]::-webkit-outer-spin-button,
  .input[type="number"]::-webkit-inner-spin-button {
    margin: 0;
    -webkit-appearance: none;
  }
  /* 16px text stops iOS Safari from zooming into a focused field. */
  @media (pointer: coarse) {
    .input {
      --input-height: var(--space-11);
      font-size: var(--text-body-lg);
    }
  }
</style>
