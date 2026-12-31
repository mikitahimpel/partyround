<script lang="ts" module>
  export type SegmentedOption = {
    readonly value: string;
    readonly label: string;
    readonly disabled?: boolean;
  };
</script>

<script lang="ts">
  import { RadioGroup } from "bits-ui";
  import type { Attachment } from "svelte/attachments";

  type Props = {
    options: ReadonlyArray<SegmentedOption>;
    value?: string;
    label: string;
    size?: "sm" | "md" | "chrome";
    /** `fill` stretches the track to its container: each segment as wide as its label, and the
        room left over shared evenly, so a long label ("Викторина") isn't cut beside short
        ones. */
    width?: "fit" | "fill";
    class?: string;
    onValueChange?: (value: string) => void;
  };

  let {
    options,
    value = $bindable(options[0]?.value ?? ""),
    label,
    size = "md",
    width = "fit",
    class: className,
    onValueChange,
  }: Props = $props();

  const selectedIndex = $derived(
    Math.max(
      options.findIndex((option) => option.value === value),
      0,
    ),
  );

  // A filling track's segments differ in width, so the thumb takes the checked segment's place
  // and width as measured; it reads them again whenever the track resizes.
  const placeThumb: Attachment<HTMLElement> = (root) => {
    if (width !== "fill") return;
    const index = selectedIndex;
    const place = () => {
      const item = root.querySelectorAll<HTMLElement>(".segmented__item")[index];
      if (item === undefined) return;
      root.style.setProperty("--thumb-x", `${item.offsetLeft}px`);
      root.style.setProperty("--thumb-width", `${item.offsetWidth}px`);
      root.dataset.thumbPlaced = "";
    };
    place();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(place);
    observer.observe(root);
    return () => observer.disconnect();
  };
</script>

<RadioGroup.Root
  bind:value
  {onValueChange}
  orientation="horizontal"
  aria-label={label}
  data-slot="segmented-control"
  data-size={size}
  data-width={width}
  class="segmented {className ?? ''}"
  style="--segment-count: {options.length}; --segment-index: {selectedIndex}"
  {@attach placeThumb}
>
  <span class="segmented__thumb" aria-hidden="true"></span>
  {#each options as option (option.value)}
    <RadioGroup.Item value={option.value} disabled={option.disabled} class="segmented__item">
      <span class="segmented__label">{option.label}</span>
    </RadioGroup.Item>
  {/each}
</RadioGroup.Root>

<style>
  /* The track and its thumb share one inset on all four sides, and the thumb's radius is the
     track's minus that inset, so the selected segment sits evenly inside the track. */
  :global(.segmented) {
    --segment-height: var(--control-height-md);
    position: relative;
    display: inline-grid;
    grid-template-columns: repeat(var(--segment-count), minmax(0, 1fr));
    box-sizing: border-box;
    height: var(--segment-height);
    padding: var(--control-inset);
    border-radius: var(--control-radius);
    background: var(--color-fill);
    isolation: isolate;
  }
  :global(.segmented[data-size="chrome"]) {
    --segment-height: var(--chrome-control-height);
  }
  :global(.segmented[data-size="sm"]) {
    --segment-height: var(--control-height-sm);
  }
  :global(.segmented[data-width="fill"]) {
    display: grid;
    grid-template-columns: none;
    grid-auto-columns: auto;
    grid-auto-flow: column;
    width: 100%;
  }
  /* Once measured, a filling track's thumb stands on the checked segment itself. */
  :global(.segmented[data-width="fill"][data-thumb-placed] .segmented__thumb) {
    left: var(--thumb-x);
    width: var(--thumb-width);
    transform: none;
  }
  :global(.segmented__thumb) {
    position: absolute;
    z-index: -1;
    inset: var(--control-inset) auto var(--control-inset) var(--control-inset);
    width: calc((100% - 2 * var(--control-inset)) / var(--segment-count));
    border-radius: var(--control-inner-radius);
    background: var(--color-control-thumb);
    box-shadow: var(--card-elevation);
    transform: translateX(calc(100% * var(--segment-index)));
  }
  @media (prefers-reduced-motion: no-preference) {
    :global(.segmented__thumb) {
      transition:
        transform var(--duration-spring-snappy) var(--ease-spring-snappy),
        left var(--duration-spring-snappy) var(--ease-spring-snappy),
        width var(--duration-spring-snappy) var(--ease-spring-snappy);
    }
  }
  :global(.segmented__item) {
    /* Items fill the track edge to edge, so the ring is drawn inside. */
    --focus-ring-offset: var(--focus-ring-inset);
    min-width: 0;
    padding: 0 var(--space-3);
    border: 0;
    border-radius: var(--control-inner-radius);
    background: transparent;
    color: var(--color-foreground-muted);
    font: inherit;
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-callout--line-height);
    cursor: pointer;
    transition: color var(--duration-fast) ease;
  }
  /* The label ends in an ellipsis inside the segment; the segment itself must not clip, or it
     would cut off its touch area. */
  :global(.segmented__label) {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  :global(.segmented__item[data-state="checked"]) {
    color: var(--color-foreground);
  }
  @media (hover: hover) and (pointer: fine) {
    :global(.segmented__item:not([data-state="checked"]):not([data-disabled]):hover) {
      color: var(--color-foreground);
    }
  }
  :global(.segmented__item[data-disabled]) {
    cursor: not-allowed;
    opacity: 0.45;
  }

  /* Segments answer a finger-sized area on a touch screen; the control keeps its look. */
  @media (pointer: coarse) {
    :global(.segmented__item) {
      position: relative;
    }

    :global(.segmented__item::after) {
      position: absolute;
      inset: min(0px, (100% - var(--touch-target)) / 2) 0;
      content: "";
    }
  }
</style>
