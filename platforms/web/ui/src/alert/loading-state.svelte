<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    class?: string;
    children: Snippet;
  };
  let { class: className = "", children }: Props = $props();
</script>

<p role="status" class="app-loading-state {className}">{@render children()}</p>

<style>
  .app-loading-state {
    display: flex;
    align-items: center;
    gap: var(--space-2_5);
    margin: 0;
    padding: var(--space-3) var(--space-3_5);
    border: 1px solid var(--color-border);
    border-radius: var(--card-nested-radius);
    background: var(--color-fill);
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }
  .app-loading-state::before {
    content: "";
    flex-shrink: 0;
    width: var(--space-3_5);
    height: var(--space-3_5);
    border: 2px solid var(--color-border-strong);
    border-top-color: var(--color-foreground);
    border-radius: var(--pill-radius);
    animation: ui-spin 600ms linear infinite;
  }
  @keyframes ui-spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
