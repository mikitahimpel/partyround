<script lang="ts" module>
  export type BadgeVariant = "neutral" | "accent" | "success" | "warning" | "danger" | "outline";
</script>

<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  type Props = HTMLAttributes<HTMLSpanElement> & {
    variant?: BadgeVariant;
  };

  let { variant = "neutral", class: className, children, ...restProps }: Props = $props();
</script>

<span data-slot="badge" class="badge variant-{variant} {className ?? ''}" {...restProps}>
  {@render children?.()}
</span>

<style>
  .badge {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    height: var(--space-5);
    padding: 0 var(--space-1_5);
    border: 1px solid transparent;
    border-radius: var(--badge-radius);
    font-size: var(--text-caption);
    font-weight: var(--text-caption--font-weight);
    line-height: 1;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .badge :global(svg) {
    width: var(--space-3);
    height: var(--space-3);
  }
  .variant-neutral {
    background: var(--color-fill-hover);
    color: var(--color-foreground-muted);
  }
  .variant-accent {
    background: var(--color-accent-soft);
    color: var(--color-accent-text);
  }
  .variant-success {
    background: var(--color-success-soft);
    color: var(--color-success);
  }
  .variant-warning {
    background: var(--color-warning-soft);
    color: var(--color-warning);
  }
  .variant-danger {
    background: var(--color-danger-soft);
    color: var(--color-danger-text);
  }
  .variant-outline {
    border-color: var(--color-border-strong);
    color: var(--color-foreground-muted);
  }
</style>
