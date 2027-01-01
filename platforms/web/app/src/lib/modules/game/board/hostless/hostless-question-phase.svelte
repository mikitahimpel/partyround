<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import X from "@lucide/svelte/icons/x";
  import { boardActions, BUZZ_WINDOW_MS, type BoardAction } from "@partyround/game-board";
  import { signedPoints } from "@partyround/display-model";
  import { ActionBar } from "@partyround/ui/action-bar";
  import { Button } from "@partyround/ui/button";
  import { Score } from "@partyround/ui/score";
  import { Value } from "@partyround/ui/value";
  import { Countdown, haptic } from "$lib/modules/game/core";
  import { TextInputControl } from "$lib/modules/game/quiz";
  import * as m from "$lib/paraglide/messages";
  import BuzzerButton from "../parts/buzzer.svelte";
  import PhaseFrame from "../parts/phase-frame.svelte";
  import QuestionCard from "../parts/question-card.svelte";
  import CreatorMenu from "./creator-menu.svelte";
  import {
    ANSWER_WINDOW_MS,
    hostlessActions,
    typedAnswer,
    VOTE_WINDOW_MS,
    type HostlessAction,
    type HostlessQuestion,
    type Verdict,
  } from "./model";

  type Props = {
    model: HostlessQuestion;
    isSending: boolean;
    onAction: (action: BoardAction | HostlessAction) => void;
  };

  let { model, isSending, onAction }: Props = $props();

  let draft = $state("");

  const stage = $derived(model.stage);
  const isResponder = $derived(
    (stage._tag === "Typing" || stage._tag === "Checking" || stage._tag === "Voting") &&
      stage.responder.isYou,
  );

  const title = $derived.by(() => {
    switch (stage._tag) {
      case "Reading":
        return m.game_board_reading_hostless();
      case "Open":
        return m.game_board_open();
      case "Typing":
        return stage.responder.isYou
          ? m.game_board_typing_you({ stake: stage.stake })
          : m.game_board_answering({ name: stage.responder.name, stake: stage.stake });
      case "Checking":
        return stage.responder.isYou
          ? m.game_board_checking_you()
          : m.game_board_checking({ name: stage.responder.name });
      case "Voting":
        return stage.responder.isYou ? m.game_board_voting_you() : m.game_board_voting();
      default:
        return m.game_board_answer();
    }
  });

  const verdict = $derived(stage._tag === "Verdict" ? stage.verdict : null);

  // The reading bar spans the time left when the question appeared.
  const readingWindowMs = $derived(
    stage._tag === "Reading" ? Math.max(stage.opensAt - Date.now(), 1) : 1,
  );

  // The right answer reaches a phone only for a voter and once the question is revealed.
  const shownAnswer = $derived(stage._tag === "Voting" && isResponder ? null : model.answer);

  function buzz() {
    haptic("commit");
    onAction(boardActions.buzz());
  }

  function submit() {
    const text = typedAnswer(draft);
    if (text === null) return;
    haptic("commit");
    onAction(hostlessActions.submitAnswer(text));
  }

  function vote(accept: boolean) {
    haptic(accept ? "success" : "failure");
    onAction(hostlessActions.vote(accept));
  }

  function sourceOf(verdict: Verdict): string {
    if (verdict.by === "match") return m.game_board_verdict_by_match();
    if (verdict.by === "ai") return m.game_board_verdict_by_ai();
    const tally = verdict.tally ?? { accept: 0, reject: 0 };
    return m.game_board_verdict_by_vote({ accept: tally.accept, reject: tally.reject });
  }
</script>

<PhaseFrame {title} isHost={false} scores={model.scores}>
  {#snippet aside()}
    {#if model.isCreator}<CreatorMenu {isSending} {onAction} />{/if}
    {#if stage._tag === "Reading"}
      <Countdown
        deadline={stage.opensAt}
        windowMs={readingWindowMs}
        label={m.game_board_buzzers_open_in()}
      />
    {:else if stage._tag === "Open"}
      <Countdown deadline={stage.closesAt} windowMs={BUZZ_WINDOW_MS} label={m.game_board_time_left()} />
    {:else if stage._tag === "Typing"}
      <Countdown
        deadline={stage.closesAt}
        windowMs={ANSWER_WINDOW_MS}
        label={m.game_board_time_left()}
      />
    {:else if stage._tag === "Voting"}
      <Countdown deadline={stage.closesAt} windowMs={VOTE_WINDOW_MS} label={m.game_board_time_left()} />
    {/if}
  {/snippet}

  <QuestionCard prompt={model.prompt} answer={shownAnswer} />

  {#if stage._tag === "Reading" || stage._tag === "Open"}
    <BuzzerButton buzzer={model.buzzer} disabled={isSending} onBuzz={buzz} />
  {:else if stage._tag === "Typing" && stage.responder.isYou}
    <TextInputControl bind:value={draft} onSubmit={submit} withButton={false} disabled={isSending} />
  {:else if stage._tag === "Checking" || stage._tag === "Voting"}
    <div class="hostless__response" aria-live="polite">
      <Value label={m.game_board_response({ name: stage.responder.name })} size="lg">
        {stage.response}
      </Value>
    </div>
    {#if stage._tag === "Voting" && !stage.canVote}
      <!-- The responder and those who voted see the count, never who voted how. -->
      <p class="hostless__note" role="status">
        {stage.ownVote === null
          ? m.game_board_vote_tally({
              cast: stage.tally.accept + stage.tally.reject,
              voters: stage.voters,
            })
          : m.game_board_vote_cast()}
      </p>
    {/if}
  {:else if verdict !== null}
    <div class={["hostless__verdict", !verdict.correct && "is-wrong"]} role="status">
      <span class="hostless__mark" aria-hidden="true">
        {#if verdict.correct}<Check strokeWidth={2.5} />{:else}<X strokeWidth={2.5} />{/if}
      </span>
      <span class="hostless__verdict-copy">
        <strong>{verdict.player.name} · «{verdict.response}»</strong>
        <span>{sourceOf(verdict)}</span>
      </span>
      <span class="hostless__points"><Score value={signedPoints(verdict.points)} /></span>
    </div>
  {:else if stage._tag === "Verdict"}
    <p class="hostless__note" role="status">{m.game_board_unanswered()}</p>
  {/if}
</PhaseFrame>

{#if stage._tag === "Typing" && stage.responder.isYou}
  <ActionBar label={m.game_board_submit_answer()}>
    <Button size="lg" disabled={isSending || typedAnswer(draft) === null} onclick={submit}>
      {m.game_board_submit_answer()}
    </Button>
  </ActionBar>
{:else if stage._tag === "Voting" && stage.canVote}
  <ActionBar label={m.game_board_vote_label()}>
    {#snippet secondary()}
      <Button variant="secondary" disabled={isSending} onclick={() => vote(false)}>
        <X />
        {m.game_board_vote_reject()}
      </Button>
    {/snippet}
    <Button size="lg" disabled={isSending} onclick={() => vote(true)}>
      <Check />
      {m.game_board_vote_accept()}
    </Button>
  </ActionBar>
{/if}

<style>
  .hostless__response {
    min-width: 0;
  }

  .hostless__verdict {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  .hostless__verdict > .hostless__verdict-copy {
    flex: 1 1 0;
  }

  .hostless__verdict > :not(.hostless__verdict-copy) {
    flex: none;
  }

  .hostless__mark {
    display: grid;
    place-items: center;
    width: var(--space-9);
    height: var(--space-9);
    color: var(--color-success);
    background: var(--color-success-soft);
    border-radius: var(--control-radius);
  }

  .is-wrong .hostless__mark {
    color: var(--color-danger-text);
    background: var(--color-danger-soft);
  }

  .hostless__mark :global(svg) {
    width: var(--space-4);
    height: var(--space-4);
  }

  .hostless__verdict-copy {
    display: grid;
    gap: var(--space-0_5);
    min-width: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .hostless__verdict-copy strong {
    overflow: hidden;
    color: var(--color-foreground);
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .hostless__points {
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
  }

  .is-wrong .hostless__points {
    color: var(--color-danger-text);
  }

  .hostless__note {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
    font-variant-numeric: tabular-nums;
  }
</style>
