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

<section class="hero" aria-label={m.room_invite_players_title()}>
  <p class="hero__join">
    {joinLine[0]}<strong>{site}</strong>{joinLine[1]}
  </p>
  <p class="hero__code" aria-label={`${m.room_layout_code_card_kicker()} ${roomCode}`}>
    {roomCode}
  </p>
  <div class="hero__actions">{@render actions()}</div>

  <div class="hero__players">
    <div class="hero__players-head">
      <h2 class="hero__title">{m.game_lobby_players_kicker()}</h2>
      <span class="hero__count">
        {m.lobby_players_count({ joined: view.joined, capacity: view.capacity, ready: view.ready })}
      </span>
    </div>
    <LobbySeats seats={view.seats} open={view.open} />
  </div>
</section>

<style>
  .hero {
    display: grid;
    justify-items: center;
    gap: var(--space-4);
    padding: var(--space-5) var(--space-4);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    box-shadow: var(--shadow-xs);
  }

  .hero__join {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
    text-align: center;
  }

  .hero__join strong {
    color: var(--color-foreground);
    font-weight: var(--font-weight-semibold);
  }

  /* The room code is the lobby's one display moment: it reads from across the room. The
     letter spacing is mirrored on the left so the code stays optically centred. */
  .hero__code {
    margin: 0;
    padding-left: 0.08em;
    font-family: var(--font-mono);
    font-size: var(--text-5xl);
    font-weight: var(--font-weight-semibold);
    line-height: 1;
    letter-spacing: 0.08em;
    font-variant-numeric: tabular-nums;
  }

  .hero__actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2_5);
    width: 100%;
  }

  .hero__actions :global([data-slot="button"]) {
    width: 100%;
  }

  .hero__actions > :global(:only-child) {
    grid-column: 1 / -1;
  }

  .hero__players {
    display: grid;
    gap: var(--space-4);
    width: 100%;
    padding-top: var(--space-5);
    border-top: 1px solid var(--color-border);
  }

  .hero__players-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .hero__title {
    margin: 0;
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body--line-height);
  }

  .hero__count {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-variant-numeric: tabular-nums;
  }

  @media (min-width: 768px) {
    .hero {
      gap: var(--space-5);
      padding: var(--space-9) var(--space-10) var(--space-8);
      border-radius: var(--card-radius-hero);
    }

    .hero__join {
      font-size: var(--text-body);
    }

    /* 96px on a desk: above the type scale, because the code is read from the sofa. */
    .hero__code {
      padding-left: 0.1em;
      font-size: calc(var(--text-display) * 2.4);
      letter-spacing: 0.1em;
    }

    .hero__actions {
      display: flex;
      justify-content: center;
      width: auto;
    }

    .hero__actions :global([data-slot="button"]) {
      width: auto;
    }

    .hero__players {
      margin-top: var(--space-1_5);
    }

    .hero__title {
      font-size: var(--text-title-3);
      line-height: var(--text-title-3--line-height);
      letter-spacing: var(--text-title-3--letter-spacing);
    }
  }
</style>
