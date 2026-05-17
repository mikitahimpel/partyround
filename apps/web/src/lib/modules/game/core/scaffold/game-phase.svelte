<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    status?: string;
    animate?: boolean;
    class?: string;
    children: Snippet;
  };
  let { status, animate = true, class: className = "", children }: Props = $props();
</script>

<div
  class="game-phase {animate ? 'game-phase--animate' : ''} {status ? `game-phase--${status}` : ''} {className}"
>
  {@render children()}
</div>

<style>
  .game-phase {
    display: grid;
    min-width: 0;
    gap: 1.3rem;
  }

  .game-phase--round-ended {
    gap: 0.7rem;
  }

  .game-phase > :global(.game-phase-header) {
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

  .game-phase--round-ended :global(.game-phase-header .public-kicker) {
    margin-bottom: 0.45rem;
    color: rgba(16, 16, 20, 0.62);
    background: #fff;
    box-shadow: none;
  }

  .game-phase--round-ended :global(.game-phase-header .public-kicker::before) {
    background: #ff6a3d;
    box-shadow: 0 0 0 3px rgba(255, 106, 61, 0.13);
  }

  .game-phase--round-ended :global(.game-phase-header h2) {
    font-family:
      Inter,
      ui-sans-serif,
      system-ui,
      -apple-system,
      BlinkMacSystemFont,
      "Segoe UI",
      sans-serif;
    font-size: clamp(1.5rem, 3vw, 2rem);
    font-weight: 760;
    line-height: 1.08;
  }

  .game-phase--round-ended :global(.game-phase-header p) {
    max-width: 32rem;
    color: rgba(16, 16, 20, 0.58);
    font-size: 0.94rem;
    line-height: 1.55;
  }

  .game-phase--animate {
    animation: game-phase-fade-in 0.3s ease-out;
  }

  @keyframes game-phase-fade-in {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .game-phase--animate {
      animation: none;
    }
  }
</style>
