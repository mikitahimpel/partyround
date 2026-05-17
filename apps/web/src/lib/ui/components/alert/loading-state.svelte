<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    class?: string;
    children: Snippet;
  };
  let { class: className = "", children }: Props = $props();
</script>

<p class="app-loading-state {className}">{@render children()}</p>

<style>
  .app-loading-state {
    padding: 0.95rem 1rem;
    color: rgba(16, 16, 20, 0.68);
    font-size: 0.92rem;
    font-weight: 700;
    background: rgba(255, 255, 255, 0.64);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: 0.5rem;
  }
</style>
