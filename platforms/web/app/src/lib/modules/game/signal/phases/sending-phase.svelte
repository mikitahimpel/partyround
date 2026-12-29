<script lang="ts">
  import Send from "@lucide/svelte/icons/send";
  import { SEND_WINDOW_MS, type SignalAction, type SignalModel } from "@partyround/game-signal";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";
  import CandidateBoard from "../board/candidate-board.svelte";
  import { markLive } from "../board/candidate-marks";
  import ClueGrid from "../board/clue-grid.svelte";
  import { fullPicks, togglePick, type CluePicks } from "../board/clue-picks";
  import RoundHeader from "../board/round-header.svelte";
  import ScoreList from "../board/score-list.svelte";
  import { Countdown } from "$lib/modules/game/core";
  import { haptic } from "$lib/modules/game/core";
  import PhaseLayout from "./phase-layout.svelte";

  type Props = {
    model: Extract<SignalModel, { readonly _tag: "Sending" }>;
    isSending: boolean;
    onAction: (action: SignalAction) => void;
  };

  let { model, isSending, onAction }: Props = $props();

  let picks = $state<CluePicks>([]);

  const isSender = $derived(model.role._tag === "Sender");
  const ready = $derived(fullPicks(picks));
  const target = $derived(
    model.role._tag === "Sender" ? (model.round.candidates[model.role.targetIndex] ?? "") : "",
  );

  function toggle(gridIndex: number) {
    picks = togglePick(picks, gridIndex);
    haptic("select");
  }

  function send() {
    if (ready === null) return;
    haptic("commit");
    onAction({ _tag: "SendClues", picks: ready });
  }
</script>

<PhaseLayout
  label={m.game_signal_phase_sending()}
  actions={isSender ? sendAction : undefined}
>
  <RoundHeader
    round={model.round}
    title={isSender
      ? m.game_signal_sending_sender_title({ word: target })
      : m.game_signal_sending_guesser_title({ name: model.round.sender.name })}
    copy={isSender ? m.game_signal_sending_sender_copy() : m.game_signal_sending_guesser_copy()}
  >
    {#snippet aside()}
      <Countdown
        deadline={model.deadline}
        windowMs={SEND_WINDOW_MS}
        label={m.game_signal_time_to_send()}
      />
    {/snippet}
  </RoundHeader>

  <CandidateBoard
    candidates={model.round.candidates}
    marks={markLive(model)}
    label={m.game_signal_candidates_label()}
  />

  <div class="sending__grid">
    <h3 class="sending__heading">
      {isSender
        ? m.game_signal_grid_pick_heading({ count: picks.length })
        : m.game_signal_grid_heading()}
    </h3>
    <ClueGrid
      grid={model.round.grid}
      {picks}
      label={m.game_signal_grid_label()}
      onToggle={isSender ? toggle : undefined}
      disabled={isSending}
    />
  </div>

  {#snippet side()}
    <ScoreList title={m.game_signal_scores_title()} lines={model.round.scores} />
  {/snippet}

</PhaseLayout>

{#snippet sendAction()}
  <Button size="lg" disabled={ready === null || isSending} onclick={send}>
    <Send />
    {m.game_signal_send_button()}
  </Button>
{/snippet}

<style>
  .sending__grid {
    display: grid;
    gap: var(--space-3);
  }

  .sending__heading {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
  }
</style>
