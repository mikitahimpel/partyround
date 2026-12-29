<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    boxed?: boolean;
    /** "panel" sets the title in the title-2 role; "phase" gives it the title-1 role. */
    scale?: "panel" | "phase";
    class?: string;
    children: Snippet;
  };
  let { boxed = false, scale = "panel", class: className = "", children }: Props = $props();
</script>

<div
  class="game-phase-header scale-{scale} {boxed ? 'game-phase-header--boxed' : ''} {className}"
>
  {@render children()}
</div>

<style>
  .game-phase-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-4);
    min-width: 0;
  }

  .game-phase-header--boxed {
    padding: var(--card-padding);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    box-shadow: var(--shadow-xs);
  }

  .game-phase-header :global(h2) {
    margin: 0;
    color: var(--color-foreground);
  }

  .scale-panel :global(h2) {
    font-size: var(--text-title-2);
    font-weight: var(--text-title-2--font-weight);
    line-height: var(--text-title-2--line-height);
    letter-spacing: var(--text-title-2--letter-spacing);
  }

  .scale-phase :global(h2) {
    font-size: var(--text-title-1);
    font-weight: var(--text-title-1--font-weight);
    line-height: var(--text-title-1--line-height);
    letter-spacing: var(--text-title-1--letter-spacing);
  }

  .game-phase-header :global(p) {
    max-width: 40rem;
    margin: var(--space-1) 0 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  .game-phase-header :global(.public-kicker) {
    margin-bottom: var(--space-3);
  }

  @media (max-width: 639px) {
    .game-phase-header {
      flex-direction: column;
      align-items: stretch;
    }
  }
</style>
