<script lang="ts">
  import { Trophy } from "@lucide/svelte";
  import { totalPoints } from "@partyround/display-model";
  import { PlayerAvatar } from "@partyround/ui/avatar";
  import { Score } from "@partyround/ui/score";
  import * as m from "$lib/paraglide/messages";
  import type { Place } from "./standings";

  type Props = {
    place: Place;
    /** Order on the podium, for the entrance stagger. */
    index: number;
    /** Points the winner is ahead by; shown under runner-up scores when known. */
    gap?: number | null;
  };
  let { place, index, gap = null }: Props = $props();

  const isWinner = $derived(place.rank === 1);
  const isShared = $derived(place.standings.length > 1);
  const lead = $derived(place.standings[0]);
  const rankLabel = $derived.by(() => {
    if (isWinner) return isShared ? m.game_podium_rank_winner_shared() : m.game_podium_rank_winner();
    const rank = place.rank;
    return isShared ? m.game_podium_rank_place_shared({ rank }) : m.game_podium_rank_place({ rank });
  });
  const avatarSize = $derived(isWinner && !isShared ? "lg" : "md");
</script>

<article
  class={["podium-card", { "is-winner": isWinner, "is-shared": isShared }]}
  style:--podium-index={index}
>
  <span class="podium-card__rank">
    {#if isWinner}
      <Trophy aria-hidden="true" />
    {/if}
    <span>{rankLabel}</span>
    {#if lead?.scoreText !== undefined}
      <span aria-hidden="true">·</span>
      <span>{lead.scoreText}</span>
    {/if}
  </span>
  <ul class="podium-card__players">
    {#each place.standings as standing (standing.id)}
      <li class={["podium-card__identity", { "is-you": standing.isYou }]}>
        <PlayerAvatar name={standing.name} size={avatarSize} />
        <h3 class="podium-card__name" title={standing.name}>{standing.name}</h3>
        {#if standing.isYou}
          <span class="podium-card__you">{m.game_player_list_you()}</span>
        {/if}
      </li>
    {/each}
  </ul>
  {#if lead && lead.scoreText === undefined}
    <p class="podium-card__score">
      <span class="podium-card__score-value"><Score value={totalPoints(lead.score)} /></span>
      <span class="podium-card__score-suffix">{m.game_podium_points_suffix()}</span>
    </p>
    {#if gap !== null && gap > 0}
      <p class="podium-card__gap">{m.game_podium_gap_behind_winner({ gap })}</p>
    {/if}
  {/if}
</article>

<style>
  .podium-card {
    display: grid;
    align-content: start;
    gap: var(--space-3);
    min-width: 0;
    padding: var(--card-padding);
    background: var(--color-surface);
    border-radius: var(--card-radius);
    box-shadow: var(--card-elevation);
    animation: podium-card-enter var(--duration-enter) var(--ease-out) both;
    animation-delay: calc(var(--podium-index) * 50ms);
  }

  /* The winner is the scene's cream face, carrying its own ink, as the lobby's room code does. */
  .podium-card.is-winner {
    --color-foreground: var(--color-face-ink);
    --color-foreground-muted: var(--color-face-ink-muted);
    --color-fill: color-mix(in oklab, var(--color-face-ink) 10%, transparent);
    gap: var(--space-4);
    background: var(--color-face);
    box-shadow: var(--card-elevation-hero);
  }

  .podium-card__rank {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1_5);
    color: var(--color-foreground-muted);
    font-size: var(--text-micro);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-micro--line-height);
  }

  .podium-card__rank :global(svg) {
    width: var(--space-3_5);
    height: var(--space-3_5);
  }

  .is-winner .podium-card__rank {
    color: var(--color-face-ink);
  }

  .podium-card__players {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* A shared place lays its players out side by side, each as wide as its name, and wraps to
     another line rather than cutting a long name in an equal column. */
  .is-shared .podium-card__players {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-6);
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
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    line-height: var(--text-title-3--line-height);
    letter-spacing: var(--text-title-3--letter-spacing);
    /* A name is shown whole: one longer than the card breaks onto a second line. */
    overflow-wrap: anywhere;
  }

  .is-winner:not(.is-shared) .podium-card__name {
    font-size: var(--text-display);
    font-weight: var(--text-display--font-weight);
    line-height: var(--text-display--line-height);
    letter-spacing: var(--text-display--letter-spacing);
  }

  .podium-card__you {
    flex: none;
    padding: 0 var(--space-1_5);
    color: var(--color-foreground-muted);
    font-size: var(--text-micro);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-micro--line-height);
    background: var(--color-fill);
    border-radius: var(--badge-radius);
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
      animation: podium-card-fade var(--duration-enter) ease both;
    }
  }

  @keyframes podium-card-fade {
    from {
      opacity: 0;
    }
  }
</style>
