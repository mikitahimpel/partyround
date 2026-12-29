<script lang="ts">
  import type { GameNight } from "@partyround/protocol-library";
  import * as m from "$lib/paraglide/messages";
  import GameProp from "../game-prop.svelte";

  type Props = { night: GameNight };

  let { night }: Props = $props();

  const when = $derived(
    night.scheduledFor === undefined
      ? null
      : new Date(night.scheduledFor).toLocaleString(undefined, {
          weekday: "short",
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        }),
  );
</script>

<a class="night-card" href="/app/nights/{night.id}">
  <span class="night-card__props" aria-hidden="true">
    {#each night.rounds.slice(0, 4) as round, index (index)}
      <GameProp gameId={round.gameId} size="sm" />
    {/each}
  </span>
  <span class="night-card__text">
    <span class="night-card__eyebrow">
      {m.nights_game_count({ count: night.rounds.length })}{#if when}&nbsp;· {when}{/if}
    </span>
    <span class="night-card__title">{night.title}</span>
  </span>
</a>

<style>
  .night-card {
    display: grid;
    gap: var(--space-3);
    padding: var(--card-padding);
    color: var(--color-foreground);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    transition:
      border-color var(--duration-fast) var(--ease-standard),
      background-color var(--duration-fast) var(--ease-standard),
      transform var(--duration-fast) var(--ease-out);
  }

  .night-card:active {
    transform: scale(0.99);
  }

  @media (hover: hover) and (pointer: fine) {
    .night-card:hover {
      background: var(--color-surface-raised);
      border-color: var(--color-border-strong);
    }
  }

  .night-card__props {
    display: flex;
    gap: var(--space-1);
  }

  .night-card__text {
    display: grid;
    gap: var(--space-0_5);
  }

  .night-card__eyebrow {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .night-card__title {
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
  }
</style>
