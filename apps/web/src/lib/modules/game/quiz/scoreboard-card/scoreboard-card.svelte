<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    class?: string;
    children: Snippet;
  };
  let { class: className = "", children }: Props = $props();
</script>

<div data-slot="card" class="scoreboard-card {className}">
  {@render children()}
</div>

<style>
  .scoreboard-card {
    display: flex;
    flex-direction: column;
    width: min(100%, 42rem);
    overflow: hidden;
    margin-inline: auto;
    color: var(--card-foreground);
    background: #fff;
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    box-shadow:
      0 1px 2px rgba(16, 16, 20, 0.06),
      0 18px 42px rgba(16, 16, 20, 0.05);
  }

  .scoreboard-card :global(.scoreboard-card__header) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 1rem 1rem 0.95rem;
    border-bottom: 1px solid rgba(16, 16, 20, 0.08);
  }

  .scoreboard-card :global(.scoreboard-card__header-copy) {
    display: grid;
    min-width: 0;
    gap: 0.28rem;
  }

  .scoreboard-card :global([data-slot="card-title"]) {
    font-family:
      Inter,
      ui-sans-serif,
      system-ui,
      -apple-system,
      BlinkMacSystemFont,
      "Segoe UI",
      sans-serif;
    font-size: 1.02rem;
    font-weight: 760;
    line-height: 1.2;
  }

  .scoreboard-card :global(.scoreboard-card__header-copy p) {
    margin: 0;
    color: rgba(16, 16, 20, 0.52);
    font-size: 0.82rem;
    font-weight: 560;
    line-height: 1.35;
  }

  .scoreboard-card :global([data-slot="card-content"]) {
    padding: 0;
  }

  .scoreboard-card :global(.team-scoreboard-list) {
    padding: 0.8rem;
  }

  @media (max-width: 640px) {
    .scoreboard-card :global(.scoreboard-card__header) {
      padding: 0.92rem 0.88rem 0.85rem;
    }
  }
</style>
