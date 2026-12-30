<script lang="ts">
  import type { Snippet } from "svelte";
  import type { LobbyView } from "@partyround/client-session";
  import * as m from "$lib/paraglide/messages";
  import LobbySeats from "./lobby-seats.svelte";

  type Props = {
    roomCode: string;
    /** The host the players type, shown in bold in the join line. */
    site: string;
    view: LobbyView;
    /** The invite buttons under the code. */
    actions: Snippet;
  };

  let { roomCode, site, view, actions }: Props = $props();

  // The message carries the site in the locale's word order; it is set in bold where it falls.
  const joinLine = $derived(m.lobby_join_at({ site }).split(site));
</script>

<!-- The invite is the page's one cream face, the code printed on a tile like the TV's; the
     players sit at the table on the card below it. -->
<section class="invite" aria-label={m.room_invite_players_title()}>
  <p class="invite__join">
    {joinLine[0]}<strong>{site}</strong>{joinLine[1]}
  </p>
  <p class="invite__code" aria-label={`${m.room_layout_code_card_kicker()} ${roomCode}`}>
    {roomCode}
  </p>
  <div class="invite__actions">{@render actions()}</div>
</section>

<section class="players" aria-label={m.game_lobby_players_kicker()}>
  <div class="players__head">
    <h2 class="players__title">{m.game_lobby_players_kicker()}</h2>
    <span class="players__count">
      {m.lobby_players_count({ joined: view.joined, capacity: view.capacity, ready: view.ready })}
    </span>
  </div>
  <LobbySeats seats={view.seats} open={view.open} />
</section>

<style>
  /* A cream face carries its own ink: inside it the primary action turns to teal ink on cream
     and a quiet button to a faint ink fill, so the invite buttons read as part of the tile. */
  .invite {
    --color-foreground: var(--color-face-ink);
    --color-foreground-muted: var(--color-face-ink-muted);
    --color-primary: var(--color-face-ink);
    --color-primary-hover: var(--color-face-ink);
    --color-primary-foreground: var(--color-face);
    --color-fill-hover: color-mix(in oklch, var(--color-face-ink) 9%, transparent);
    --color-fill-active: color-mix(in oklch, var(--color-face-ink) 14%, transparent);
    display: grid;
    justify-items: center;
    gap: var(--space-4);
    padding: var(--space-8) var(--space-5) var(--space-6);
    color: var(--color-foreground);
    background: var(--color-face);
    border-radius: var(--card-radius);
    box-shadow: var(--card-elevation-hero);
  }

  .invite__join {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
    text-align: center;
    text-wrap: balance;
  }

  .invite__join strong {
    color: var(--color-foreground);
    font-weight: var(--font-weight-semibold);
  }

  /* The room code is the lobby's one display moment: it reads from across the room. The
     letter spacing is mirrored on the left so the code stays optically centred. */
  .invite__code {
    margin: 0;
    padding-left: 0.08em;
    font-family: var(--font-mono);
    font-size: var(--text-5xl);
    font-weight: var(--font-weight-bold);
    line-height: 1;
    letter-spacing: 0.08em;
    font-variant-numeric: tabular-nums;
  }

  .invite__actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2_5);
    width: 100%;
  }

  .invite__actions :global([data-slot="button"]) {
    width: 100%;
  }

  .invite__actions > :global(:only-child) {
    grid-column: 1 / -1;
  }

  .players {
    display: grid;
    /* The column never grows past the card: a long name in a seat shrinks to its ellipsis
       instead of pushing every row, the header included, into the padding. */
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-4);
    padding: var(--card-padding);
    background: var(--color-surface);
    border-radius: var(--card-radius);
    box-shadow: var(--card-elevation);
  }

  /* On a narrow phone the count wraps under the title rather than run into the padding. */
  .players__head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-1) var(--space-3);
    min-width: 0;
  }

  .players__title {
    margin: 0;
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body--line-height);
  }

  .players__count {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-variant-numeric: tabular-nums;
  }

  @media (min-width: 768px) {
    .invite {
      gap: var(--space-5);
      padding: var(--space-10) var(--space-10) var(--space-9);
      border-radius: var(--card-radius-hero);
    }

    .invite__join {
      font-size: var(--text-body);
    }

    /* 96px on a desk: above the type scale, because the code is read from the sofa. */
    .invite__code {
      padding-left: 0.1em;
      font-size: calc(var(--text-display) * 2.4);
      letter-spacing: 0.1em;
    }

    .invite__actions {
      display: flex;
      justify-content: center;
      width: auto;
    }

    .invite__actions :global([data-slot="button"]) {
      width: auto;
    }

    .players__title {
      font-size: var(--text-title-3);
      line-height: var(--text-title-3--line-height);
      letter-spacing: var(--text-title-3--letter-spacing);
    }
  }
</style>
