<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    class?: string;
    children: Snippet;
  };
  let { class: className = "", children }: Props = $props();
</script>

<div class="game-command-row {className}">
  {@render children()}
</div>

<style>
  .game-command-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: var(--space-2);
  }

  .game-command-row > :global([data-slot="button"]) {
    min-width: 10rem;
  }

  /* On a phone the row floats above the content so the main action stays under the thumb. */
  @media (max-width: 639px) {
    .game-command-row {
      position: sticky;
      bottom: var(--space-3);
      z-index: 8;
      flex-direction: column;
      align-items: stretch;
      width: 100%;
      min-width: 0;
      padding: var(--space-2);
      background: var(--color-surface-raised);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-md);
    }

    .game-command-row > :global(*) {
      width: 100%;
      justify-content: center;
    }
  }
</style>
