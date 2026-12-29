<script lang="ts">
  import LockIcon from "@lucide/svelte/icons/lock";
  import {
    CLUE_WINDOW_MS,
    LOCK_POINTS,
    SignalRole,
    type SignalAction,
    type SignalModel,
  } from "@partyround/game-signal";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";
  import CandidateBoard from "../board/candidate-board.svelte";
  import { CandidateMark, markLive } from "../board/candidate-marks";
  import ClueTrack from "../board/clue-track.svelte";
  import LockStrip from "../board/lock-strip.svelte";
  import RoundHeader from "../board/round-header.svelte";
  import ScoreList from "../board/score-list.svelte";
  import { Countdown } from "$lib/modules/game/core";
  import { haptic } from "$lib/modules/game/core";
  import PhaseLayout from "./phase-layout.svelte";

  type Props = {
    model: Extract<SignalModel, { readonly _tag: "Revealing" }>;
    isSending: boolean;
    onAction: (action: SignalAction) => void;
  };

  let { model, isSending, onAction }: Props = $props();

  let chosen = $state<number | null>(null);

  const canLock = $derived(model.role._tag === "Guesser" && model.role.lock === null);
  const guesserCount = $derived(Math.max(0, model.round.scores.length - 1));
  const waitingCount = $derived(Math.max(0, guesserCount - model.locks.length));
  const points = $derived(LOCK_POINTS[model.shown]);
  const marks = $derived(
    canLock && chosen !== null
      ? markLive(model).map((mark, index) => (index === chosen ? CandidateMark.Chosen() : mark))
      : markLive(model),
  );
  const chosenWord = $derived(chosen === null ? "" : (model.round.candidates[chosen] ?? ""));

  const title = $derived(
    SignalRole.$match(model.role, {
      Sender: () => m.game_signal_revealing_sender_title(),
      Guesser: ({ lock }) =>
        lock === null
          ? m.game_signal_revealing_guesser_title()
          : m.game_signal_revealing_locked_title({ number: lock.afterClue }),
      Watcher: () => m.game_signal_revealing_watcher_title(),
    }),
  );

  function choose(index: number) {
    chosen = chosen === index ? null : index;
    haptic("select");
  }

  function lock() {
    if (chosen === null) return;
    haptic("commit");
    onAction({ _tag: "Lock", candidateIndex: chosen });
  }
</script>

<PhaseLayout label={m.game_signal_phase_revealing()} actions={canLock ? lockAction : undefined}>
  <RoundHeader round={model.round} {title}>
    {#snippet aside()}
      <Countdown
        deadline={model.nextClueAt}
        windowMs={CLUE_WINDOW_MS}
        label={m.game_signal_time_to_next_clue()}
      />
    {/snippet}
  </RoundHeader>

  <ClueTrack clues={model.clues} current={model.shown} />

  <CandidateBoard
    candidates={model.round.candidates}
    {marks}
    label={m.game_signal_candidates_label()}
    onPick={canLock ? choose : undefined}
    disabled={isSending}
  />

  <LockStrip locks={model.locks} {waitingCount} />

  {#snippet side()}
    <ScoreList title={m.game_signal_scores_title()} lines={model.round.scores} />
  {/snippet}
</PhaseLayout>

{#snippet lockAction()}
  {#if chosen !== null}
    <Button variant="ghost" size="lg" onclick={() => (chosen = null)}>
      {m.game_signal_lock_cancel()}
    </Button>
  {/if}
  <Button size="lg" disabled={chosen === null || isSending} onclick={lock}>
    <LockIcon />
    {chosen === null
      ? m.game_signal_lock_pick_first()
      : m.game_signal_lock_button({ word: chosenWord, points })}
  </Button>
{/snippet}
