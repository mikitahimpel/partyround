<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  type Props = HTMLAttributes<HTMLDivElement> & {
    width?: string;
    height?: string;
    radius?: string;
  };

  let {
    width = "100%",
    height = "var(--space-4)",
    radius = "var(--radius-sm)",
    class: className,
    ...restProps
  }: Props = $props();
</script>

<div
  data-slot="skeleton"
  class="skeleton {className ?? ''}"
  style:width
  style:height
  style:border-radius={radius}
  aria-hidden="true"
  {...restProps}
></div>

<style>
  .skeleton {
    flex-shrink: 0;
    background: var(--color-fill-hover);
  }
  @media (prefers-reduced-motion: no-preference) {
    .skeleton {
      animation: ui-skeleton-pulse 1400ms var(--ease-in-out) infinite alternate;
    }
  }
  @keyframes ui-skeleton-pulse {
    to {
      opacity: 0.45;
    }
  }
</style>
