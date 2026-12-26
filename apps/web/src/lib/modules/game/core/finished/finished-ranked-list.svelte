<script lang="ts">
  import { PlayerAvatar } from "@partyround/ui/avatar";
  import * as m from "$lib/paraglide/messages";

  interface RankedEntry {
    name: string;
    score: number;
  }

  type Props = {
    entries: ReadonlyArray<RankedEntry>;
    /** Rank of the first entry; the list continues where the podium stops. */
    firstRank: number;
  };
  let { entries, firstRank }: Props = $props();
</script>

<ol class="ranked-list" start={firstRank}>
  {#each entries as entry, index (entry.name + index)}
    <li class="ranked-list__row">
      <span class="ranked-list__rank">{firstRank + index}</span>
      <PlayerAvatar name={entry.name} size="sm" />
      <span class="ranked-list__name" title={entry.name}>{entry.name}</span>
      <span class="ranked-list__score">
        {entry.score}
        <span class="ranked-list__suffix">{m.game_podium_points_suffix()}</span>
      </span>
    </li>
  {/each}
</ol>

<style>
  .ranked-list {
    display: grid;
    margin: 0;
    padding: var(--space-1) 0;
    list-style: none;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-xs);
  }

  .ranked-list__row {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--space-11);
    padding: 0 var(--space-4);
  }

  .ranked-list__row + .ranked-list__row {
    border-top: 1px solid var(--color-border);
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
