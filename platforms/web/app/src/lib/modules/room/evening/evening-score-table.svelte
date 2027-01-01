<script lang="ts">
  import { gameName } from "$lib/modules/game-catalog";
  import * as m from "$lib/paraglide/messages";
  import type { EveningSummary } from "./evening-summary";

  type Props = {
    summary: EveningSummary;
    /** The viewer's line is marked, so they find themselves at a glance. */
    viewerId?: string;
  };

  let { summary, viewerId }: Props = $props();
</script>

<!-- The evening game by game: a column per scored game, in the order played, and the total last.
     The table scrolls sideways on its own when a long evening outgrows a phone. -->
<div class="evening-table" role="region" aria-label={m.room_evening_table()}>
  <table>
    <thead>
      <tr>
        <th scope="col" class="evening-table__name">{m.room_evening_player()}</th>
        {#each summary.games as game, index (game.id)}
          <th scope="col">
            <span class="evening-table__game">{index + 1}. {gameName(game.gameId)}</span>
          </th>
        {/each}
        <th scope="col">{m.room_evening_total()}</th>
      </tr>
    </thead>
    <tbody>
      {#each summary.rows as row (row.playerId)}
        <tr class={{ "is-you": row.playerId === viewerId }}>
          <th scope="row" class="evening-table__name">{row.name}</th>
          {#each row.points as points, index (summary.games[index]?.id)}
            <td>{points ?? "–"}</td>
          {/each}
          <td class="evening-table__total">{row.total}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .evening-table {
    max-width: 100%;
    overflow-x: auto;
  }

  table {
    min-width: 100%;
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
  }

  th,
  td {
    padding: var(--space-2) var(--space-3);
    text-align: end;
    white-space: nowrap;
  }

  thead th {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: 500;
  }

  .evening-table__name {
    text-align: start;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  tbody .evening-table__name {
    font-weight: 500;
  }

  .evening-table__total {
    font-weight: 600;
  }

  .is-you {
    background: var(--color-fill);
  }
</style>
