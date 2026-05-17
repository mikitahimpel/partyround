<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    boxed?: boolean;
    class?: string;
    children: Snippet;
  };
  let { boxed = false, class: className = "", children }: Props = $props();
</script>

<div class="game-phase-header {boxed ? 'game-phase-header--boxed' : ''} {className}">
  {@render children()}
</div>

<style>
  .game-phase-header {
    position: relative;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
    padding-bottom: 0.35rem;
  }

  .game-phase-header--boxed {
    overflow: hidden;
    padding: 1rem;
    background:
      radial-gradient(circle at 100% 0%, rgba(35, 183, 210, 0.08), transparent 9rem),
      linear-gradient(180deg, rgba(255, 255, 255, 0.82), rgba(255, 255, 255, 0.62)),
      rgba(255, 255, 255, 0.72);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    box-shadow:
      0 18px 46px rgba(16, 16, 20, 0.075),
      inset 0 1px 0 rgba(255, 255, 255, 0.74);
    backdrop-filter: blur(18px);
  }

  .game-phase-header :global(h2) {
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.65rem, 3.2vw, 2.45rem);
    font-weight: 650;
    line-height: 1;
    letter-spacing: 0;
  }

  .game-phase-header :global(p) {
    margin-top: 0.45rem;
    color: rgba(16, 16, 20, 0.58);
    font-size: 0.95rem;
    line-height: 1.65;
  }

  .game-phase-header :global(.public-kicker) {
    margin-bottom: 0.9rem;
  }

  @media (max-width: 640px) {
    .game-phase-header {
      align-items: stretch;
      flex-direction: column;
    }
  }
</style>
