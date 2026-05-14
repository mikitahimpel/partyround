<script lang="ts">
  import type {
    HTMLInputAttributes,
    HTMLInputTypeAttribute,
  } from "svelte/elements";
  import type { WithElementRef } from "$lib/ui/utils.js";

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
    display: flex;
    width: 100%;
    min-width: 0;
    height: var(--space-11);
    border-radius: var(--radius-lg);
    border: 1px solid rgba(10, 10, 10, 0.12);
    background: rgba(255, 255, 255, 0.78);
    padding: var(--space-2) var(--space-3_5);
    font-size: var(--text-sm);
    font-weight: var(--font-medium);
    color: #0a0a0a;
    outline: none;
    transition: border-color var(--duration-base), box-shadow var(--duration-base);
  }
  .input--file {
    padding-top: var(--space-2);
    padding-bottom: 0;
  }
  .input::placeholder {
    color: #a3a3a3;
  }
  .input::selection {
    background: var(--primary);
    color: var(--primary-foreground);
  }
  .input:focus-visible {
    border-color: rgba(10, 10, 10, 0.28);
    box-shadow: 0 0 0 3px color-mix(in oklch, var(--ring) 45%, transparent);
  }
  .input:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
  .input[aria-invalid="true"] {
    border-color: var(--destructive);
    box-shadow: 0 0 0 3px color-mix(in oklch, var(--destructive) 20%, transparent);
  }
  .input[type="number"] {
    -moz-appearance: textfield;
    appearance: textfield;
  }
  .input[type="number"]::-webkit-outer-spin-button,
  .input[type="number"]::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }

  :global(.dark) .input {
    background: color-mix(in oklch, var(--input) 30%, transparent);
  }
  :global(.dark) .input[aria-invalid="true"] {
    box-shadow: 0 0 0 3px color-mix(in oklch, var(--destructive) 40%, transparent);
  }
</style>
