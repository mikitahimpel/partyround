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
    align-items: center;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 0.75rem;
  }

  .game-command-row > :global([data-slot="button"]) {
    min-width: 9.5rem;
    min-height: 3.5rem;
    padding-inline: 1.35rem;
    font-size: 1rem;
  }

  @media (min-width: 1024px) {
    .game-command-row > :global([data-slot="button"]) {
      min-width: 11rem;
      min-height: 4rem;
      padding-inline: 1.6rem;
      font-size: 1.05rem;
    }
  }

  @media (max-width: 640px) {
    .game-command-row {
      align-items: stretch;
      flex-direction: column;
      position: sticky;
      bottom: 0.75rem;
      z-index: 8;
      width: 100%;
      min-width: 0;
      padding: 0.65rem;
      background: rgba(255, 255, 255, 0.82);
      border: 1px solid rgba(16, 16, 20, 0.1);
      border-radius: var(--radius);
      box-shadow: 0 18px 44px rgba(16, 16, 20, 0.14);
      backdrop-filter: blur(18px);
    }

    .game-command-row > :global(*) {
      width: 100%;
      justify-content: center;
    }

    .game-command-row > :global([data-slot="button"]) {
      min-height: 3.75rem;
      font-size: 1.04rem;
    }
  }
</style>
