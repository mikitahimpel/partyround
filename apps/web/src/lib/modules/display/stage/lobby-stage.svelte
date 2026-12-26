<script lang="ts">
  import type { Seat } from "@partyround/game-core";
  import * as m from "$lib/paraglide/messages";

  type Props = { starting: boolean; seats: ReadonlyArray<Seat> };
  let { starting, seats }: Props = $props();

  const readyCount = $derived(seats.filter((seat) => seat.readiness === "ready").length);
</script>

<section class="lobby">
  {#if starting}
    <h2>{m.display_starting_title()}</h2>
  {:else}
    <h2>{m.display_lobby_title()}</h2>
    <p>{m.display_lobby_body()}</p>
    {#if seats.length > 0}
      <p class="lobby__ready">{m.display_lobby_ready({ count: readyCount, total: seats.length })}</p>
    {/if}
  {/if}
</section>

<style>
  .lobby {
    place-self: center;
    display: grid;
    gap: var(--space-4);
    max-width: 30em;
    text-align: center;
  }

  h2 {
    margin: 0;
    font-size: 3.4em;
    font-weight: 650;
    letter-spacing: -0.025em;
    line-height: 1.05;
  }

  p {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: 1.2em;
    line-height: 1.5;
  }

  .lobby__ready {
    color: var(--color-foreground);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
</style>
