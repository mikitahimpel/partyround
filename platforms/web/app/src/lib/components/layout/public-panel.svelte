<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    class?: string;
    children: Snippet;
  };
  let { class: className = "", children }: Props = $props();
</script>

<div class="public-panel {className}">{@render children()}</div>

<style>
  .public-panel {
    background: var(--color-surface-raised);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    box-shadow: var(--shadow-edge), var(--shadow-md);
  }
</style>
