<script lang="ts">
  import { totalPoints } from "@partyround/display-model";
  import { PlayerAvatar } from "@partyround/ui/avatar";
  import { Score } from "@partyround/ui/score";
  import * as m from "$lib/paraglide/messages";

  import type { RankedStanding } from "../podium/standings";

  type Props = {
    /** The players below the podium; tied players repeat their shared rank. */
    entries: ReadonlyArray<RankedStanding>;
  };
  let { entries }: Props = $props();
</script>

<ol class="ranked-list">
  {#each entries as entry (entry.id)}
    <li class={["ranked-list__row", { "is-you": entry.isYou }]}>
      <span class="ranked-list__rank">{entry.rank}</span>
      <PlayerAvatar name={entry.name} size="sm" />
      <span class="ranked-list__name" title={entry.name}>{entry.name}</span>
      <span class="ranked-list__score">
        {#if entry.scoreText !== undefined}
          {entry.scoreText}
        {:else}
          <Score value={totalPoints(entry.score)} />
          <span class="ranked-list__suffix">{m.game_podium_points_suffix()}</span>
        {/if}
      </span>
    </li>
  {/each}
</ol>

<style>
  /* One column as wide as the card: a long name ends in an ellipsis instead of widening it. */
  .ranked-list {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    margin: 0;
    padding: var(--space-2) var(--card-padding);
    list-style: none;
    background: var(--color-surface);
    border-radius: var(--card-radius);
    box-shadow: var(--card-elevation);
  }

  .ranked-list__row {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--control-height-lg);
  }

  .ranked-list__row.is-you .ranked-list__name {
    font-weight: var(--font-weight-semibold);
  }

  .ranked-list__rank {
    width: var(--space-5);
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-variant-numeric: tabular-nums;
  }

  .ranked-list__name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: var(--color-foreground);
    font-size: var(--text-body);
    font-weight: var(--font-weight-medium);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .ranked-list__score {
    color: var(--color-foreground);
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
  }

  .ranked-list__suffix {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-regular);
  }
</style>
