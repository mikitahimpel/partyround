<script lang="ts">
  import {
    boardActions,
    FINAL_ANSWER_WINDOW_MS,
    FINAL_RESPONSE_MAX_LENGTH,
    type BoardAction,
    type BoardModel,
  } from "@partyround/game-board";
  import { Button } from "@partyround/ui/button";
  import { Field } from "@partyround/ui/field";
  import { Input } from "@partyround/ui/input";
  import { Countdown, haptic } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import PhaseFrame from "../parts/phase-frame.svelte";
  import QuestionCard from "../parts/question-card.svelte";

  type Props = {
    model: Extract<BoardModel, { readonly _tag: "FinalAnswer" }>;
    isSending: boolean;
    onAction: (action: BoardAction) => void;
  };

  let { model, isSending, onAction }: Props = $props();

  let response = $state("");
  const answeredCount = $derived(
    m.game_board_final_answered_count({ done: model.answered.length, total: model.finalists.length }),
  );

  function send() {
    haptic("commit");
    onAction(boardActions.answerFinal(response));
  }
</script>

<PhaseFrame
  title={m.game_board_final_title({ theme: model.prompt.theme })}
  detail={model.role === "watcher" ? m.game_board_final_watch() : undefined}
  isHost={model.role === "host"}
  scores={model.scores}
>
  {#snippet aside()}
    <Countdown
      deadline={model.closesAt}
      windowMs={FINAL_ANSWER_WINDOW_MS}
      label={m.game_board_time_left()}
    />
  {/snippet}
  <QuestionCard prompt={model.prompt} answer={model.answer} />
  {#if model.canAnswer}
    <Field id="board-final-answer" label={m.game_board_final_answer_label()}>
      {#snippet trailing()}{answeredCount}{/snippet}
      {#snippet children(attributes)}
        <Input {...attributes} bind:value={response} maxlength={FINAL_RESPONSE_MAX_LENGTH} />
      {/snippet}
    </Field>
  {:else if model.own?.response != null}
    <p class="final__note">{m.game_board_final_answer_sent({ answer: model.own.response })}</p>
  {/if}
  {#if !model.canAnswer}<p class="final__note">{answeredCount}</p>{/if}
  {#snippet actions()}
    {#if model.canAnswer}
      <Button size="lg" disabled={isSending} onclick={send}>
        {m.game_board_final_answer_send()}
      </Button>
    {/if}
  {/snippet}
</PhaseFrame>

<style>
  .final__note {
    margin: 0;
    color: var(--color-foreground-muted);
  }
</style>
