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
    padding: var(--space-3) var(--space-3_5);
    border: 1px solid var(--color-border);
    border-radius: var(--card-nested-radius);
    background: var(--color-fill);
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }
  .app-alert--error {
    border-color: transparent;
    background: var(--color-danger-soft);
    color: var(--color-danger-text);
  }
</style>
