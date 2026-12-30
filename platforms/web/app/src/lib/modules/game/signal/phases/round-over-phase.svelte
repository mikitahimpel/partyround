<script lang="ts">
  import ArrowRight from "@lucide/svelte/icons/arrow-right";
  import Trophy from "@lucide/svelte/icons/trophy";
  import type { SignalAction, SignalModel } from "@partyround/game-signal";
  import { LoadingState } from "@partyround/ui/alert";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";
  import CandidateBoard from "../board/candidate-board.svelte";
  import { markRevealed } from "../board/candidate-marks";
  import ClueTrack from "../board/clue-track.svelte";
  import RoundHeader from "../board/round-header.svelte";
  import ScoreList from "../board/score-list.svelte";
  import { haptic } from "$lib/modules/game/core";
  import PhaseLayout from "./phase-layout.svelte";

  type Props = {
    model: Extract<SignalModel, { readonly _tag: "RoundOver" }>;
    isHost: boolean;
    isSending: boolean;
    onAction: (action: SignalAction) => void;
  };

  let { model, isHost, isSending, onAction }: Props = $props();

  const target = $derived(model.round.candidates[model.targetIndex] ?? "");
  const isLastRound = $derived(model.round.number >= model.round.totalRounds);
  const sendMissed = $derived(model.clues.length === 0);
  const correctCount = $derived(model.locks.filter((lock) => lock.correct).length);

  const copy = $derived.by(() => {
    if (sendMissed) return m.game_signal_round_over_missed({ name: model.round.sender.name });
    if (correctCount === 0) return m.game_signal_round_over_nobody();
    return m.game_signal_round_over_found({ count: correctCount });
  });

  function next() {
    haptic("commit");
    onAction({ _tag: "NextRound" });
  }
</script>

<PhaseLayout label={m.game_signal_phase_round_over()} actions={isHost ? hostAction : undefined}>
  <RoundHeader round={model.round} title={m.game_signal_round_over_title({ word: target })} {copy} />

  {#if !sendMissed}
    <ClueTrack clues={model.clues} current={null} />
  {/if}

  <CandidateBoard
    candidates={model.round.candidates}
    marks={markRevealed(model)}
    label={m.game_signal_candidates_label()}
  />

  {#if model.locks.length > 0}
    <ul class="lock-results" aria-label={m.game_signal_lock_results_label()}>
      {#each model.locks as lock (lock.player.id)}
        <li class={[lock.correct ? "is-correct" : "is-wrong"]}>
          <span class="lock-results__name">{lock.player.name}</span>
          <span class="lock-results__word">{model.round.candidates[lock.candidateIndex]}</span>
          <span class="lock-results__when">
            {m.game_signal_locked_after({ number: lock.afterClue })}
          </span>
        </li>
      {/each}
    </ul>
  {/if}

  {#if !isHost}
    <LoadingState>{m.game_signal_waiting_for_host()}</LoadingState>
  {/if}

  {#snippet side()}
    <ScoreList title={m.game_signal_scores_title()} lines={model.round.scores} gains={model.awards} />
  {/snippet}
</PhaseLayout>

{#snippet hostAction()}
  <Button size="lg" disabled={isSending} onclick={next}>
    {#if isLastRound}
      <Trophy />
      {m.game_signal_see_results_button()}
    {:else}
      {m.game_next_round_button()}
      <ArrowRight />
    {/if}
  </Button>
{/snippet}

<style>
  .lock-results {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
    border-top: 1px solid var(--color-border);
  }

  .lock-results li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    align-items: baseline;
    gap: var(--space-3);
    padding: var(--space-2) 0;
    font-size: var(--text-callout);
    border-bottom: 1px solid var(--color-border);
  }

  .lock-results__name {
    overflow: hidden;
    font-weight: var(--font-weight-medium);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .lock-results__word {
    font-weight: var(--font-weight-semibold);
  }

  .is-correct .lock-results__word {
    color: var(--color-success);
  }

  .is-wrong .lock-results__word {
    color: var(--color-danger-text);
    text-decoration: line-through;
  }

  .lock-results__when {
    color: var(--color-foreground-subtle);
  }
</style>
