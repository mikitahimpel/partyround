<script lang="ts" module>
  export type SegmentedOption = {
    readonly value: string;
    readonly label: string;
    readonly disabled?: boolean;
  };
</script>

<script lang="ts">
  import { RadioGroup } from "bits-ui";

  type Props = {
    options: ReadonlyArray<SegmentedOption>;
    value?: string;
    label: string;
    size?: "sm" | "default";
    class?: string;
    onValueChange?: (value: string) => void;
  };

  let {
    options,
    value = $bindable(options[0]?.value ?? ""),
    label,
    size = "default",
    class: className,
    onValueChange,
  }: Props = $props();

  const selectedIndex = $derived(
    Math.max(
      options.findIndex((option) => option.value === value),
      0,
    ),
  );
</script>

<RadioGroup.Root
  bind:value
  {onValueChange}
  orientation="horizontal"
  aria-label={label}
  class="segmented size-{size} {className ?? ''}"
  style="--segment-count: {options.length}; --segment-index: {selectedIndex}"
>
  <span class="segmented__indicator" aria-hidden="true"></span>
  {#each options as option (option.value)}
    <RadioGroup.Item value={option.value} disabled={option.disabled} class="segmented__item">
      {option.label}
    </RadioGroup.Item>
  {/each}
</RadioGroup.Root>

<style>
  :global(.segmented) {
    --segment-height: var(--space-8);
    position: relative;
    display: inline-grid;
    grid-template-columns: repeat(var(--segment-count), minmax(0, 1fr));
    height: var(--segment-height);
    padding: 2px;
    border-radius: var(--radius-md);
    background: var(--color-fill);
    isolation: isolate;
  }
  :global(.segmented.size-sm) {
    --segment-height: var(--space-7);
  }
  :global(.segmented__indicator) {
    position: absolute;
    z-index: -1;
    top: 2px;
    bottom: 2px;
    left: 2px;
    width: calc((100% - 4px) / var(--segment-count));
    border-radius: calc(var(--radius-md) - 2px);
    background: var(--color-surface-overlay);
    box-shadow: var(--shadow-edge), var(--shadow-sm);
    transform: translateX(calc(100% * var(--segment-index)));
  }
  @media (prefers-reduced-motion: no-preference) {
    :global(.segmented__indicator) {
      transition: transform var(--duration-spring-snappy) var(--ease-spring-snappy);
    }
  }
  :global(.segmented__item) {
    padding: 0 var(--space-3);
    border: 0;
    border-radius: calc(var(--radius-md) - 2px);
    background: transparent;
    color: var(--color-foreground-muted);
    font: inherit;
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    white-space: nowrap;
    cursor: pointer;
    transition: color var(--duration-fast) ease;
  }
  :global(.segmented__item[data-state="checked"]) {
    color: var(--color-foreground);
  }
  :global(.segmented__item:focus-visible) {
    outline: 2px solid var(--color-ring);
    outline-offset: -1px;
  }
  :global(.segmented__item[data-disabled]) {
    cursor: not-allowed;
    opacity: 0.45;
  }
</style>
