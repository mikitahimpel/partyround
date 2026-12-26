<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    class?: string;
    children: Snippet;
  };
  let { class: className = "", children }: Props = $props();
</script>

<div class="player-list-grid {className}">{@render children()}</div>

<style>
  .player-list-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
    gap: var(--space-3);
    min-width: 0;
  }
</style>
