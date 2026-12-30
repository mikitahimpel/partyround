<script lang="ts">
  import { Check } from "@lucide/svelte";
  import type { LobbyPlayer, LobbySeat } from "@partyround/client-session";
  import { PlayerAvatar } from "@partyround/ui/avatar";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    seats: ReadonlyArray<LobbySeat>;
    /** How many seats are open; a phone says it in a line instead of drawing them. */
    open: number;
  };

  let { seats, open }: Props = $props();

  // A host who only presents is never ready or waiting, so a screen reader names their role.
  function seatLabel(seat: LobbyPlayer) {
    const name = { name: seat.name };
    if (seat.presents) return m.lobby_seat_host_aria(name);
    return seat.isReady ? m.lobby_seat_ready_aria(name) : m.lobby_seat_waiting_aria(name);
  }
</script>

<!-- One grid: the players, then a dashed circle per open seat. On a phone the open seats give
     way to a line, so four players fit a row without a second row of empty circles. -->
<ul class="seats">
  {#each seats as seat (seat._tag === "Player" ? seat.playerId : `open-${seat.index}`)}
    {#if seat._tag === "Player"}
      <li
        class="seat"
        aria-label={seatLabel(seat)}
      >
        <span class="seat__avatar" aria-hidden="true">
          <PlayerAvatar name={seat.name} size="lg" />
          {#if seat.isReady}
            <span class="seat__check"><Check strokeWidth={3} /></span>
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
    --seat-size: var(--space-14);
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-3) var(--space-2);
    width: 100%;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .seat {
    display: grid;
    justify-items: center;
    align-content: start;
    gap: var(--space-1_5);
    min-width: 0;
  }

  .seat__avatar {
    position: relative;
    width: var(--seat-size);
    height: var(--seat-size);
  }

  /* The lobby's seats are its picture, so the avatar grows past its largest size. */
  .seat__avatar :global(.player-avatar) {
    width: 100%;
    height: 100%;
    font-size: var(--text-body);
  }

  .seat__avatar--open {
    border: 1.5px dashed var(--color-border-strong);
    border-radius: var(--pill-radius);
  }

  .seat__check {
    position: absolute;
    right: calc(-1 * var(--space-0_5));
    bottom: calc(-1 * var(--space-0_5));
    display: grid;
    place-items: center;
    width: var(--space-5);
    height: var(--space-5);
    color: var(--color-primary-foreground);
    background: var(--color-success);
    border: 2px solid var(--color-surface);
    border-radius: var(--pill-radius);
  }

  .seat__check :global(svg) {
    width: var(--space-2_5);
    height: var(--space-2_5);
  }

  .seat__name {
    max-width: 100%;
    overflow: hidden;
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-caption--line-height);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Holds its line when empty, so a player getting ready never moves the row below. */
  .seat__note {
    min-height: var(--text-micro--line-height);
    margin-top: calc(-1 * var(--space-1));
    color: var(--color-foreground-subtle);
    font-size: var(--text-micro);
    line-height: var(--text-micro--line-height);
  }

  .seat--open {
    display: none;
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
      --seat-size: var(--space-16);
      grid-template-columns: repeat(8, minmax(0, 1fr));
      gap: var(--space-4) var(--space-3);
    }

    .seat__name {
      font-size: var(--text-callout);
    }

    .seat__note {
      font-size: var(--text-caption);
    }

    .seat--open {
      display: grid;
    }

    .seats__open-line {
      display: none;
    }
  }
</style>
