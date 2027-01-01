<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import X from "@lucide/svelte/icons/x";
  import { boardActions, BUZZ_WINDOW_MS, type BoardAction, type BoardModel } from "@partyround/game-board";
  import { ANSWER_HOLD_MS } from "@partyround/game-sdk";
  import { Button } from "@partyround/ui/button";
  import { Score } from "@partyround/ui/score";
  import { signedPoints } from "@partyround/display-model";
  import { Row, RowList } from "@partyround/ui/row";
  import { Section } from "@partyround/ui/section";
  import { Countdown, haptic, HoldButton } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import BuzzerButton from "../parts/buzzer.svelte";
  import PhaseFrame from "../parts/phase-frame.svelte";
  import QuestionCard from "../parts/question-card.svelte";

  type Props = {
    model: Extract<BoardModel, { readonly _tag: "Question" }>;
    isSending: boolean;
    onAction: (action: BoardAction) => void;
  };

  let { model, isSending, onAction }: Props = $props();

  const title = $derived.by(() => {
    const stage = model.stage;
    if (stage._tag === "Reading") {
      // The host is the one reading: their title says what to do, not what they are doing.
      return model.role === "host" ? m.game_board_reading_host() : m.game_board_reading();
    }
    if (stage._tag === "Open") return m.game_board_open();
    if (stage._tag === "Answering") {
      return m.game_board_answering({ name: stage.responder.name, stake: stage.stake });
    }
    if (stage._tag === "Unanswered") return m.game_board_unanswered();
    return m.game_board_answer();
  });

  function buzz() {
    haptic("commit");
    onAction(boardActions.buzz());
  }

  function judge(correct: boolean) {
    haptic(correct ? "success" : "failure");
    onAction(boardActions.judge(correct));
  }

  function reveal() {
    haptic("commit");
    onAction(boardActions.reveal());
  }

  // Skipping loses the question for good, so the host confirms in the system dialog.
  function skip() {
    if (!window.confirm(m.game_board_skip_confirm())) return;
    reveal();
  }

  // The bar of the reading countdown spans the time left when the question appeared.
  const readingWindowMs = $derived(
    model.stage._tag === "Reading" ? Math.max(model.stage.opensAt - Date.now(), 1) : 1,
  );

  const heldUntil = $derived(model.stage._tag === "Revealed" ? model.stage.heldUntil : undefined);
</script>

<PhaseFrame {title} isHost={model.role === "host"} scores={model.scores}>
  {#snippet aside()}
    {#if model.stage._tag === "Reading"}
      <!-- The buzzers open by themselves when the reading time is up: the host just reads. -->
      <Countdown
        deadline={model.stage.opensAt}
        windowMs={readingWindowMs}
        label={m.game_board_buzzers_open_in()}
      />
    {:else if model.stage._tag === "Open"}
      <Countdown
        deadline={model.stage.closesAt}
        windowMs={BUZZ_WINDOW_MS}
        label={m.game_board_time_left()}
      />
    {/if}
  {/snippet}
  <QuestionCard prompt={model.prompt} answer={model.answer} />
  <BuzzerButton buzzer={model.buzzer} disabled={isSending} onBuzz={buzz} />
  {#if model.attempts.length > 0}
    <Section title={m.game_board_attempts()} level={3}>
      <RowList compact>
        {#each model.attempts as attempt, index (index)}
          <Row title={attempt.player.name}>
            {#snippet trailing()}
              <span class={["attempts__points", attempt.points < 0 && "is-negative"]}>
                <Score value={signedPoints(attempt.points)} />
              </span>
            {/snippet}
          </Row>
        {/each}
      </RowList>
    </Section>
  {/if}
  {#snippet actions()}
    {#if model.canJudge}
      <Button variant="outline" size="lg" disabled={isSending} onclick={() => judge(false)}>
        <X />
        {m.game_board_wrong()}
      </Button>
      <Button size="lg" disabled={isSending} onclick={() => judge(true)}>
        <Check />
        {m.game_board_correct()}
      </Button>
    {:else if model.canReveal && model.stage._tag === "Unanswered"}
      <!-- Revealing is the next step only once nobody answered in time. -->
      <Button disabled={isSending} onclick={reveal}>
        {m.game_board_reveal()}
      </Button>
    {:else if model.canReveal}
      <!-- While the question is read or open, revealing would skip it: a quiet, confirmed step. -->
      <Button variant="secondary" disabled={isSending} onclick={skip}>
        {m.game_board_skip()}
      </Button>
    {:else if model.canContinue}
      <HoldButton
        until={heldUntil}
        holdMs={ANSWER_HOLD_MS}
        disabled={isSending}
        onPress={() => onAction(boardActions.continue())}
        onSkip={() => onAction(boardActions.continueEarly())}
      >
        {m.game_board_continue()}
      </HoldButton>
    {/if}
  {/snippet}
</PhaseFrame>

<style>
  .attempts__points {
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
  }

  .attempts__points.is-negative {
    color: var(--color-danger-text);
  }
</style>
