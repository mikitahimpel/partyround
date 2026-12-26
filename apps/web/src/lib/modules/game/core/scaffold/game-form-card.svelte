<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    class?: string;
    children: Snippet;
  };
  let { class: className = "", children }: Props = $props();
</script>

<div data-slot="card" class="game-form-card {className}">
  {@render children()}
</div>

<style>
  .game-form-card {
    display: flex;
    flex-direction: column;
    width: min(100%, 32rem);
    min-width: 0;
    margin-inline: auto;
    overflow: hidden;
    color: var(--color-foreground);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-xs);
  }

  .game-form-card :global([data-slot="card-header"]) {
    padding: var(--space-5) var(--space-5) var(--space-3);
  }

  .game-form-card :global([data-slot="card-content"]) {
    padding: 0 var(--space-5) var(--space-5);
  }
</style>
