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
    --input-height: var(--control-height-md);
    display: flex;
    width: 100%;
    min-width: 0;
    height: var(--input-height);
    padding: 0 var(--space-4);
    border: 0;
    border-radius: var(--control-radius);
    background: var(--color-surface-sunken);
    box-shadow: var(--field-well);
    color: var(--color-foreground);
    font-size: var(--text-body);
    letter-spacing: var(--text-body--letter-spacing);
    outline: none;
    transition:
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
  .input:focus-visible {
    box-shadow:
      var(--field-well),
      0 0 0 2px var(--color-ring);
  }
  .input:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
  .input[aria-invalid="true"] {
    box-shadow:
      var(--field-well),
      0 0 0 2px var(--color-danger);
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
      font-size: var(--text-body-lg);
    }
  }
</style>
