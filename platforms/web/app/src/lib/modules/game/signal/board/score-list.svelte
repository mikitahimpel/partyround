<script lang="ts">
  import type { ScoreLine } from "@partyround/game-signal";
  import { PlayerAvatar } from "@partyround/ui/avatar";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    title: string;
    lines: ReadonlyArray<ScoreLine>;
    /** Points each player gained this round, shown beside the total. */
    gains?: ReadonlyArray<ScoreLine>;
  };

  let { title, lines, gains = [] }: Props = $props();

  const gainOf = (playerId: string) =>
    gains.find((gain) => gain.player.id === playerId)?.points ?? 0;
</script>

<section class="score-list" aria-label={title}>
  <h3 class="score-list__title">{title}</h3>
  <ol>
    {#each lines as line (line.player.id)}
      {const gain = $derived(gainOf(line.player.id))}
      <li class={[line.player.isYou && "is-you"]}>
        <PlayerAvatar name={line.player.name} size="sm" />
        <span class="score-list__name">
          {line.player.name}
          {#if line.player.isYou}
            <span class="score-list__you">{m.game_signal_you()}</span>
          {/if}
        </span>
        {#if gain > 0}
          <span class="score-list__gain">+{gain}</span>
        {/if}
        <span class="score-list__points">{line.points}</span>
      </li>
    {/each}
  </ol>
</section>

<style>
  .score-list {
    display: grid;
    gap: var(--space-2);
  }

  .score-list__title {
    margin: 0;
    color: var(--color-foreground-subtle);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
    letter-spacing: var(--text-caption--letter-spacing);
    text-transform: uppercase;
  }

  ol {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: var(--space-2_5);
    min-height: 2.75rem;
    padding: var(--space-1_5) 0;
    border-bottom: 1px solid var(--color-border);
  }

  li:last-child {
    border-bottom: 0;
  }

  .score-list__name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-weight: var(--font-weight-medium);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .score-list__you {
    margin-left: var(--space-1);
    color: var(--color-foreground-subtle);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-regular);
  }

  .score-list__gain {
    color: var(--color-success);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
  }

  .score-list__points {
    min-width: 2.5ch;
    font-size: var(--text-body-lg);
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
    text-align: right;
  }
</style>
