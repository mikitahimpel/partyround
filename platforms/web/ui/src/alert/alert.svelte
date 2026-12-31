<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    variant?: "default" | "error";
    class?: string;
    children: Snippet;
  };
  let { variant = "default", class: className = "", children }: Props = $props();
</script>

<div role={variant === "error" ? "alert" : "status"} class="app-alert {variant === 'error' ? 'app-alert--error' : ''} {className}">
  {@render children()}
</div>

<style>
  .app-alert {
    /* Text keeps its corner's radius from the side, so it never runs into the curve. */
    padding: var(--space-3) var(--card-nested-radius);
    border-radius: var(--card-nested-radius);
    background: var(--color-fill);
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }
  .app-alert--error {
    background: var(--color-danger-soft);
    color: var(--color-danger-text);
  }
</style>
