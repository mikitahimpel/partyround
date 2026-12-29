<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    status?: string;
    /** Kept for callers; the phase entrance belongs to RoomStage. */
    animate?: boolean;
    class?: string;
    children: Snippet;
  };
  let { status, class: className = "", children }: Props = $props();
</script>

<div class="game-phase {status ? `game-phase--${status}` : ''} {className}">
  {@render children()}
</div>

<style>
  .game-phase {
    display: grid;
    min-width: 0;
    gap: var(--space-4);
  }

  @media (min-width: 1024px) {
    .game-phase {
      gap: var(--space-6);
    }
  }

  .game-phase > :global(.game-phase-header) {
    padding: var(--card-padding);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    box-shadow: var(--shadow-xs);
  }
</style>
