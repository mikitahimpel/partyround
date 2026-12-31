<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import X from "@lucide/svelte/icons/x";
  import { boardActions, BUZZ_WINDOW_MS, type BoardAction, type BoardModel } from "@partyround/game-board";
  import { Button } from "@partyround/ui/button";
  import { Score } from "@partyround/ui/score";
  import { signedPoints } from "@partyround/display-model";
  import { Row, RowList } from "@partyround/ui/row";
  import { Section } from "@partyround/ui/section";
  import { Countdown, haptic } from "$lib/modules/game/core";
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
    if (stage._tag === "Reading") return m.game_board_reading();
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

  function goOn() {
    haptic("commit");
    onAction(boardActions.continue());
  }
</script>

<PhaseFrame {title} isHost={model.role === "host"} scores={model.scores}>
  {#snippet aside()}
    {#if model.stage._tag === "Open"}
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
    {:else if model.canReveal}
      <Button disabled={isSending} onclick={reveal}>
        {m.game_board_reveal()}
      </Button>
    {:else if model.canContinue}
      <Button size="lg" disabled={isSending} onclick={goOn}>{m.game_board_continue()}</Button>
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
