<script lang="ts">
  import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
  import type { Placing, SignalAction, SignalModel } from "@partyround/game-signal";
  import { PlayerAvatar } from "@partyround/ui/avatar";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";
  import { haptic } from "../timing/haptic";
  import PhaseLayout from "./phase-layout.svelte";

  type Props = {
    model: Extract<SignalModel, { readonly _tag: "Finished" }>;
    isHost: boolean;
    isSending: boolean;
    onAction: (action: SignalAction) => void;
  };

  let { model, isHost, isSending, onAction }: Props = $props();

  const FIRST_PLACE = 1;
  const PODIUM_PLACES = 3;

  const winners = $derived(model.standings.filter((placing) => placing.rank === FIRST_PLACE));
  const podium = $derived(model.standings.filter((placing) => placing.rank <= PODIUM_PLACES));
  const rest = $derived(model.standings.filter((placing) => placing.rank > PODIUM_PLACES));

  const title = $derived(
    winners.length === 1
      ? m.game_signal_finished_winner({ name: winners[0]?.player.name ?? "" })
      : m.game_signal_finished_tie({ names: winners.map((winner) => winner.player.name).join(" & ") }),
  );

  const placeLabel = (placing: Placing) => m.game_signal_place({ rank: placing.rank });

  function playAgain() {
    haptic("commit");
    onAction({ _tag: "PlayAgain" });
  }
</script>

<PhaseLayout label={m.game_signal_phase_finished()} actions={finishActions} centered>
  <header class="finished__header">
    <span class="finished__kicker">{m.game_signal_finished_kicker()}</span>
    <h2 class="finished__title">{title}</h2>
    <p class="finished__copy">{m.game_signal_finished_copy({ deck: model.deck.title })}</p>
  </header>

  <ol class="podium" aria-label={m.game_signal_podium_label()}>
    {#each podium as placing (placing.player.id)}
      <li class={["podium__step", `rank-${placing.rank}`, placing.player.isYou && "is-you"]}>
        <span class="podium__place">{placeLabel(placing)}</span>
        <PlayerAvatar name={placing.player.name} size="lg" />
        <span class="podium__name">{placing.player.name}</span>
        <span class="podium__points">{m.game_signal_points({ points: placing.points })}</span>
      </li>
    {/each}
  </ol>

  {#if rest.length > 0}
    <ol class="rest">
      {#each rest as placing (placing.player.id)}
        <li>
          <span class="rest__place">{placeLabel(placing)}</span>
          <span class="rest__name">{placing.player.name}</span>
          <span class="rest__points">{placing.points}</span>
        </li>
      {/each}
    </ol>
  {/if}
</PhaseLayout>

{#snippet finishActions()}
  <Button href="/app/dashboard" variant="outline" size="lg">
    {m.game_finished_back_to_dashboard()}
  </Button>
  {#if isHost}
    <Button size="lg" disabled={isSending} onclick={playAgain}>
      <RotateCcw />
      {m.game_signal_play_again_button()}
    </Button>
  {/if}
{/snippet}

<style>
  .finished__header {
    display: grid;
    gap: var(--space-2);
    text-align: center;
    justify-items: center;
  }

  .finished__kicker {
    color: var(--color-accent-text);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-semibold);
    letter-spacing: var(--text-caption--letter-spacing);
    text-transform: uppercase;
  }

  .finished__title {
    margin: 0;
    font-size: var(--text-display);
    font-weight: var(--text-display--font-weight);
    letter-spacing: var(--text-display--letter-spacing);
    line-height: var(--text-display--line-height);
    text-wrap: balance;
  }

  .finished__copy {
    margin: 0;
    color: var(--color-foreground-muted);
  }

  .podium {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: end;
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .podium__step {
    display: grid;
    justify-items: center;
    gap: var(--space-2);
    width: min(10rem, 30%);
    min-width: 6.5rem;
    padding: var(--space-4) var(--space-3);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
    animation: podium-rise var(--duration-enter) var(--ease-out) both;
  }

  .podium__step.rank-1 {
    padding-block: var(--space-6);
    background: var(--color-accent-soft);
    border-color: transparent;
  }

  .podium__step.rank-2 {
    animation-delay: 60ms;
  }

  .podium__step.rank-3 {
    animation-delay: 110ms;
  }

  .podium__step.is-you {
    box-shadow: inset 0 0 0 2px var(--color-foreground);
  }

  .podium__place {
    color: var(--color-foreground-subtle);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-semibold);
  }

  .podium__name {
    max-width: 100%;
    overflow: hidden;
    font-weight: var(--font-weight-semibold);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .podium__points {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-variant-numeric: tabular-nums;
  }

  .rest {
    display: grid;
    margin: 0 auto;
    padding: 0;
    width: min(100%, 28rem);
    list-style: none;
  }

  .rest li {
    display: grid;
    grid-template-columns: 3rem minmax(0, 1fr) auto;
    padding: var(--space-2) 0;
    border-bottom: 1px solid var(--color-border);
  }

  .rest__place {
    color: var(--color-foreground-subtle);
  }

  .rest__points {
    font-variant-numeric: tabular-nums;
  }

  @keyframes podium-rise {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .podium__step {
      animation: none;
    }
  }
</style>
