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

  /* At lg+, the scoreboard owns the full main column — no cap. */
  @media (min-width: 1024px) {
    .scoreboard-card {
      width: 100%;
      max-width: none;
    }
  }

  .scoreboard-card :global(.scoreboard-card__header) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 1rem 1rem 0.95rem;
    border-bottom: 1px solid rgba(16, 16, 20, 0.08);
  }

  @media (min-width: 1024px) {
    .scoreboard-card :global(.scoreboard-card__header) {
      padding: 1.3rem 1.5rem 1.2rem;
    }
  }

  .scoreboard-card :global(.scoreboard-card__header-copy) {
    display: grid;
    min-width: 0;
    gap: 0.28rem;
  }

  .scoreboard-card :global([data-slot="card-title"]) {
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 1.15rem;
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: 0;
  }

  @media (min-width: 1024px) {
    .scoreboard-card :global([data-slot="card-title"]) {
      font-size: 1.5rem;
      font-weight: 600;
    }
  }

  .scoreboard-card :global(.scoreboard-card__header-copy p) {
    margin: 0;
    color: rgba(16, 16, 20, 0.52);
    font-size: 0.82rem;
    font-weight: 540;
    line-height: 1.35;
  }

  @media (min-width: 1024px) {
    .scoreboard-card :global(.scoreboard-card__header-copy p) {
      font-size: 0.92rem;
    }
  }

  .scoreboard-card :global([data-slot="card-content"]) {
    padding: 0;
  }

  .scoreboard-card :global(.team-scoreboard-list) {
    padding: 0.8rem;
  }

  @media (min-width: 1024px) {
    .scoreboard-card :global(.team-scoreboard-list) {
      padding: 1.2rem;
    }
  }

  @media (max-width: 640px) {
    .scoreboard-card :global(.scoreboard-card__header) {
      padding: 0.92rem 0.88rem 0.85rem;
    }
  }
</style>
