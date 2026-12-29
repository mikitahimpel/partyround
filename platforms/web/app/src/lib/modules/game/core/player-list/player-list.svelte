<script lang="ts">
  import type { Player } from "@partyround/schema";
  import PlayerRow from "./player-row.svelte";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    players: ReadonlyArray<Player>;
    currentUserId: string;
    /** Total seats in the room; the gap to the player count renders as open-seat rows. */
    seatCapacity?: number;
  };
  let { players, currentUserId, seatCapacity }: Props = $props();

  const capacity = $derived(Math.max(seatCapacity ?? players.length, players.length));
  const openSeatCount = $derived(capacity - players.length);
  const openSeats = $derived(Array.from({ length: openSeatCount }, (_, index) => index));
</script>

<section class="seat-list" aria-label={m.game_player_list_aria()}>
  <header class="seat-list__head">
    <h2 class="seat-list__title">{m.game_lobby_players_kicker()}</h2>
    <span class="seat-list__count" aria-label={`${players.length} / ${capacity}`}>
      {players.length}<span class="seat-list__total">/{capacity}</span>
    </span>
  </header>

  <ul class="seat-list__rows" role="list">
    {#each players as player (player.userId)}
      <PlayerRow {player} isCurrent={player.userId === currentUserId} />
    {/each}
    {#each openSeats as seat (seat)}
      <li class="seat-list__open">
        <span class="seat-list__open-avatar" aria-hidden="true"></span>
        <span>{m.game_lobby_open_seat()}</span>
      </li>
    {/each}
  </ul>
</section>

<style>
  .seat-list {
    display: grid;
    gap: var(--space-2);
    padding: var(--space-4) var(--space-3) var(--space-3);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    box-shadow: var(--shadow-xs);
  }

  .seat-list__head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-3);
    padding-inline: var(--space-2);
  }

  .seat-list__title {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    line-height: var(--text-title-3--line-height);
    letter-spacing: var(--text-title-3--letter-spacing);
  }

  .seat-list__count {
    color: var(--color-foreground);
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
  }

  .seat-list__total {
    color: var(--color-foreground-subtle);
    font-weight: var(--font-weight-medium);
  }

  .seat-list__rows {
    display: grid;
    gap: var(--space-0_5);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .seat-list__open {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--space-11);
    padding: var(--space-1_5) var(--space-2);
    color: var(--color-foreground-subtle);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  .seat-list__open-avatar {
    flex-shrink: 0;
    width: var(--space-8);
    height: var(--space-8);
    border: 1px dashed var(--color-border-strong);
    border-radius: var(--pill-radius);
  }
</style>
