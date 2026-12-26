<script lang="ts">
  import type { Seat } from "@partyround/game-core";
  import * as m from "$lib/paraglide/messages";

  type Props = { seats: ReadonlyArray<Seat>; showReadiness: boolean };
  let { seats, showReadiness }: Props = $props();

  const PLAYER_COLOURS = 8;

  const colourOf = (index: number) => `var(--color-player-${(index % PLAYER_COLOURS) + 1})`;

  function statusOf(seat: Seat) {
    if (seat.presence === "offline") return m.display_player_offline();
    if (showReadiness && seat.readiness === "ready") return m.display_player_ready();
    return "";
  }
</script>

<section class="presence">
  <h2>{m.display_players_title()} <span>{seats.length}</span></h2>
  {#if seats.length === 0}
    <p class="presence__empty">{m.display_players_empty()}</p>
  {:else}
    <ul>
      {#each seats as seat, index (seat.playerId)}
        <li class={[{ "is-offline": seat.presence === "offline" }]}>
          <span class="presence__dot" style:background={colourOf(index)} aria-hidden="true"></span>
          <span class="presence__name">{seat.name}</span>
          <span class="presence__status">{statusOf(seat)}</span>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .presence {
    display: grid;
    gap: var(--space-3);
  }

  h2 {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: 0.85em;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  h2 span {
    color: var(--color-foreground-subtle);
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    padding: 0.35em 0.8em 0.35em 0.55em;
    background: var(--color-fill);
    border-radius: var(--radius-full);
    transition: opacity var(--duration-base) var(--ease-out);
  }

  li.is-offline {
    opacity: 0.45;
  }

  .presence__dot {
    width: 0.7em;
    height: 0.7em;
    border-radius: var(--radius-full);
  }

  .presence__name {
    font-weight: 600;
  }

  .presence__status {
    color: var(--color-foreground-subtle);
    font-size: 0.85em;
  }

  .presence__status:empty {
    display: none;
  }

  .presence__empty {
    margin: 0;
    color: var(--color-foreground-subtle);
  }
</style>
