<script lang="ts">
  import { Check } from "@lucide/svelte";
  import type { LobbyPlayer, LobbySeat } from "@partyround/client-session";
  import { PlayerAvatar } from "@partyround/ui/avatar";
  import { enter } from "@partyround/ui/motion";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    seats: ReadonlyArray<LobbySeat>;
    /** How many seats are open; a phone says it in a line instead of drawing them. */
    open: number;
  };

  let { seats, open }: Props = $props();

  /** A desk fits four capsules in a row, a phone two. */
  const WIDE_ROW = 4;
  const PHONE_ROW = 2;

  // Rows as even as the count allows: nine seats stand three by three, not four, four and one;
  // a row that still comes out short is centred.
  function evenColumns(count: number, most: number) {
    const rows = Math.max(1, Math.ceil(count / most));
    return Math.max(1, Math.ceil(count / rows));
  }

  const players = $derived(seats.filter((seat) => seat._tag === "Player").length);
  const wideColumns = $derived(evenColumns(seats.length, WIDE_ROW));
  const phoneColumns = $derived(evenColumns(players, PHONE_ROW));

  // A host who only presents is never ready or waiting, so a screen reader names their role.
  function seatLabel(seat: LobbyPlayer) {
    const name = { name: seat.name };
    if (seat.presents) return m.lobby_seat_host_aria(name);
    return seat.isReady ? m.lobby_seat_ready_aria(name) : m.lobby_seat_waiting_aria(name);
  }
</script>

<!-- The TV's seat pills: a player's token and name on a raised capsule, an open seat a dim
     capsule waiting for someone. On a phone the open seats give way to a line, so the table
     stays two rows. -->
<ul class="seats" style:--wide-columns={wideColumns} style:--phone-columns={phoneColumns}>
  {#each seats as seat (seat._tag === "Player" ? seat.playerId : `open-${seat.index}`)}
    {#if seat._tag === "Player"}
      <li class="seat" aria-label={seatLabel(seat)} in:enter>
        <span class="seat__avatar" aria-hidden="true">
          <PlayerAvatar name={seat.name} size="md" />
          {#if seat.isReady}
            <span class="seat__check" in:enter={{ spring: "snappy" }}>
              <Check strokeWidth={3.5} />
            </span>
          {/if}
        </span>
        <span class="seat__name" title={seat.name}>
          {seat.isYou ? m.lobby_seat_you() : seat.name}
        </span>
        <span class="seat__note" aria-hidden="true">
          {#if seat.isHost}
            {m.lobby_seat_host()}
          {:else if !seat.isReady}
            {m.game_lobby_status_you_not_ready()}
          {/if}
        </span>
      </li>
    {:else}
      <li class="seat seat--open" aria-label={m.game_lobby_open_seat()}>
        <span class="seat__avatar seat__avatar--open" aria-hidden="true"></span>
      </li>
    {/if}
  {/each}
</ul>
{#if open > 0}
  <p class="seats__open-line">{m.lobby_open_seats({ count: open })}</p>
{/if}

<style>
  .seats {
    --seat-columns: var(--phone-columns);
    --seat-gap: var(--space-2_5);
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--seat-gap);
    width: 100%;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .seat {
    flex: 0 0
      calc((100% - (var(--seat-columns) - 1) * var(--seat-gap)) / var(--seat-columns));
    display: flex;
    align-items: center;
    gap: var(--space-2_5);
    min-width: 0;
    height: var(--space-12);
    padding: 0 var(--space-4) 0 var(--space-2);
    background: var(--color-surface-raised);
    border-radius: var(--pill-radius);
    box-shadow: var(--card-elevation);
  }

  .seat__avatar {
    position: relative;
    flex-shrink: 0;
    width: var(--space-9);
    height: var(--space-9);
  }

  .seat__avatar :global(.player-avatar) {
    width: 100%;
    height: 100%;
  }

  /* An open seat: the capsule without its player, a quiet ring rather than a dashed outline. */
  .seat--open {
    display: none;
    background: transparent;
    box-shadow: inset 0 0 0 1.5px var(--color-fill-hover);
  }

  .seat__avatar--open {
    background: var(--color-fill);
    border-radius: var(--pill-radius);
  }

  /* A badge on the token's corner, cut out of the capsule by a ring of its colour. */
  .seat__check {
    position: absolute;
    right: calc(-1 * var(--space-1));
    bottom: calc(-1 * var(--space-1));
    display: grid;
    place-items: center;
    width: var(--space-4);
    height: var(--space-4);
    color: var(--color-background);
    background: var(--color-live);
    border-radius: var(--pill-radius);
    box-shadow: 0 0 0 2.5px var(--color-surface-raised);
  }

  .seat__check :global(svg) {
    width: var(--space-2_5);
    height: var(--space-2_5);
  }

  .seat__name {
    min-width: 0;
    overflow: hidden;
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body--line-height);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* A phone's capsule only has room for the name; the tick already says who is ready. */
  .seat__note {
    display: none;
    flex-shrink: 0;
    color: var(--color-foreground-subtle);
    font-size: var(--text-caption);
    line-height: var(--text-caption--line-height);
    white-space: nowrap;
  }

  .seats__open-line {
    margin: 0;
    color: var(--color-foreground-subtle);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
    text-align: center;
  }

  @media (min-width: 768px) {
    .seats {
      --seat-columns: var(--wide-columns);
      --seat-gap: var(--space-3);
    }

    .seat--open {
      display: flex;
    }

    .seat__note {
      display: inline;
    }

    .seats__open-line {
      display: none;
    }
  }
</style>
