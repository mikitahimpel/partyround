<script lang="ts">
  import { Trophy } from "@lucide/svelte";
  import { PlayerAvatar } from "@partyround/ui/avatar";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    name: string;
    score: number;
    rank: number;
    /** Points the winner is ahead by; shown under runner-up scores when known. */
    gap?: number | null;
  };
  let { name, score, rank, gap = null }: Props = $props();

  const isWinner = $derived(rank === 1);
  const rankLabel = $derived(
    isWinner ? m.game_podium_rank_winner() : m.game_podium_rank_place({ rank }),
  );
</script>

<article class={["podium-card", { "is-winner": isWinner }]} style:--podium-index={rank - 1}>
  <span class="podium-card__rank">
    {#if isWinner}
      <Trophy aria-hidden="true" />
    {/if}
    {rankLabel}
  </span>
  <div class="podium-card__identity">
    <PlayerAvatar {name} size={isWinner ? "lg" : "md"} />
    <h3 class="podium-card__name" title={name}>{name}</h3>
  </div>
  <p class="podium-card__score">
    <span class="podium-card__score-value">{score}</span>
    <span class="podium-card__score-suffix">{m.game_podium_points_suffix()}</span>
  </p>
  {#if gap !== null && gap > 0}
    <p class="podium-card__gap">{m.game_podium_gap_behind_winner({ gap })}</p>
  {/if}
</article>

<style>
  .podium-card {
    display: grid;
    align-content: start;
    gap: var(--space-3);
    min-width: 0;
    padding: var(--space-4);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-xs);
    animation: podium-card-enter var(--duration-enter) var(--ease-out) both;
    animation-delay: calc(var(--podium-index) * 50ms);
  }

  .podium-card.is-winner {
    gap: var(--space-4);
    padding: var(--space-5);
    background: var(--color-accent-soft);
    border-color: color-mix(in oklch, var(--color-accent) 30%, transparent);
  }

  .podium-card__rank {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1_5);
    color: var(--color-foreground-muted);
    font-size: var(--text-micro);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-micro--line-height);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .podium-card__rank :global(svg) {
    width: var(--space-3_5);
    height: var(--space-3_5);
  }

  .is-winner .podium-card__rank {
    color: var(--color-accent-text);
  }

  .podium-card__identity {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-width: 0;
  }

  .podium-card__name {
    min-width: 0;
    margin: 0;
    overflow: hidden;
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    line-height: var(--text-title-3--line-height);
    letter-spacing: var(--text-title-3--letter-spacing);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .is-winner .podium-card__name {
    font-size: var(--text-display);
    font-weight: var(--text-display--font-weight);
    line-height: var(--text-display--line-height);
    letter-spacing: var(--text-display--letter-spacing);
  }

  .podium-card__score {
    display: flex;
    align-items: baseline;
    gap: var(--space-1);
    margin: 0;
    font-variant-numeric: tabular-nums;
  }

  .podium-card__score-value {
    color: var(--color-foreground);
    font-size: var(--text-title-2);
    font-weight: var(--text-title-2--font-weight);
    line-height: var(--text-title-2--line-height);
  }

  .is-winner .podium-card__score-value {
    font-size: var(--text-title-1);
    font-weight: var(--text-title-1--font-weight);
    line-height: var(--text-title-1--line-height);
  }

  .podium-card__score-suffix {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }

  .podium-card__gap {
    margin: calc(-1 * var(--space-2)) 0 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    line-height: var(--text-caption--line-height);
    font-variant-numeric: tabular-nums;
  }

  @keyframes podium-card-enter {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .podium-card {
      animation: none;
    }
  }
</style>
