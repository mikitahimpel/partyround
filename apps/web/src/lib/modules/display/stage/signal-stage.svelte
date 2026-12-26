<script lang="ts">
  import type { Seat } from "@partyround/game-core";
  import type { SignalView } from "@partyround/game-signal";
  import * as m from "$lib/paraglide/messages";
  import { nameOf, signalBoard } from "../board";
  import FinalStandings from "./final-standings.svelte";
  import StageHeading from "./stage-heading.svelte";

  type Props = { view: SignalView; seats: ReadonlyArray<Seat> };
  let { view, seats }: Props = $props();

  const CLUES_PER_ROUND = 3;
</script>

<section class="signal">
  {#if view._tag === "Choosing"}
    <StageHeading kicker={m.room_layout_mode_signal()} title={m.display_signal_choosing({ deck: view.deck.title })} />
  {:else if view._tag === "GameOver"}
    <StageHeading kicker={view.deck.title} title={m.display_final_standings()} />
    <FinalStandings board={signalBoard(view, seats)} />
  {:else}
    {#if view._tag === "Sending"}
      <StageHeading
        kicker={m.display_signal_round({ round: view.round.number, total: view.round.totalRounds })}
        title={m.display_signal_sending({ name: nameOf(seats, view.round.senderId) })}
      />
    {:else if view._tag === "Revealing"}
      <StageHeading
        kicker={m.display_signal_round({ round: view.round.number, total: view.round.totalRounds })}
        title={m.display_signal_revealing({ shown: view.shown, total: CLUES_PER_ROUND })}
      />
    {:else}
      <StageHeading
        kicker={m.display_signal_round({ round: view.round.number, total: view.round.totalRounds })}
        title={m.display_signal_answer({ word: view.round.candidates[view.targetIndex] ?? "" })}
      />
    {/if}

    {#if view._tag !== "Sending"}
      <ol class="signal__clues">
        {#each view.clues as clue, index (index)}
          <li>{clue}</li>
        {/each}
      </ol>
    {/if}

    <ul class="signal__candidates">
      {#each view.round.candidates as candidate, index (index)}
        <li class={[{ "is-target": view._tag === "RoundOver" && index === view.targetIndex }]}>
          {candidate}
        </li>
      {/each}
    </ul>

    {#if view._tag === "Revealing"}
      <p class="signal__locks">{m.display_signal_locked({ count: view.locks.length })}</p>
    {/if}
  {/if}
</section>

<style>
  .signal {
    display: grid;
    align-content: start;
    gap: var(--space-7);
  }

  ol,
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .signal__clues {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
  }

  .signal__clues li {
    padding: 0.5em 1em;
    font-size: 1.6em;
    font-weight: 650;
    color: var(--color-accent-foreground);
    background: var(--color-accent);
    border-radius: var(--radius-lg);
  }

  .signal__candidates {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(9em, 1fr));
    gap: var(--space-3);
  }

  .signal__candidates li {
    padding: 0.9em 1em;
    font-size: 1.2em;
    font-weight: 600;
    text-align: center;
    background: var(--color-surface-raised);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
  }

  .signal__candidates li.is-target {
    color: var(--color-success);
    border-color: var(--color-success);
    background: var(--color-success-soft);
  }

  .signal__locks {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: 1.2em;
  }
</style>
