<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    /** What the value is ("Answer", "Bid"). */
    label: string;
    /** `lg` for the one value a screen is about (the answer the host reads out). */
    size?: "md" | "lg";
    class?: string;
    children: Snippet;
  };

  let { label, size = "md", class: className, children }: Props = $props();
</script>

<!-- A value shown, not asked for: a quiet label over the value, with no well or plate, so only
     a field ever looks like a field. It wraps like text and never takes a capsule's corners. -->
<div class={["value", className]} data-slot="value" data-size={size}>
  <span class="value__label">{label}</span>
  <span class="value__content">{@render children()}</span>
</div>

<style>
  .value {
    display: grid;
    gap: var(--space-0_5);
    min-width: 0;
  }

  .value__label {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-caption--line-height);
  }

  .value__content {
    color: var(--color-foreground);
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body--line-height);
    overflow-wrap: anywhere;
  }

  .value[data-size="lg"] .value__content {
    font-size: var(--text-title-3);
    line-height: var(--text-title-3--line-height);
    letter-spacing: var(--text-title-3--letter-spacing);
  }
</style>
