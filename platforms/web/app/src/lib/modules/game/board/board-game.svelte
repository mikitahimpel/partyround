<script lang="ts">
  import type { BoardAction } from "@partyround/game-board";
  import HostlessQuestionPhase from "./hostless/hostless-question-phase.svelte";
  import type { BoardScreenModel, HostlessAction } from "./hostless/model";
  import BiddingPhase from "./phases/bidding-phase.svelte";
  import FinalAnswerPhase from "./phases/final-answer-phase.svelte";
  import FinalJudgingPhase from "./phases/final-judging-phase.svelte";
  import FinalWagerPhase from "./phases/final-wager-phase.svelte";
  import FinishedPhase from "./phases/finished-phase.svelte";
  import GiftingPhase from "./phases/gifting-phase.svelte";
  import PickingPhase from "./phases/picking-phase.svelte";
  import QuestionPhase from "./phases/question-phase.svelte";
  import SetupPhase from "./phases/setup-phase.svelte";

  type Props = {
    model: BoardScreenModel;
    playerCount: number;
    isSending: boolean;
    onAction: (action: BoardAction | HostlessAction) => void;
  };

  let { model, playerCount, isSending, onAction }: Props = $props();

  // A new question, bid or wager starts with fresh drafts, so typed amounts never carry over.
  const stageKey = $derived(
    model._tag === "Question" || model._tag === "HostlessQuestion"
      ? `Question:${model.prompt.theme}:${model.prompt.value}` : model._tag,
  );
</script>

{#key stageKey}
  {#if model._tag === "Setup"}
    <SetupPhase {model} {playerCount} {isSending} {onAction} />
  {:else if model._tag === "Picking"}
    <PickingPhase {model} {isSending} {onAction} />
  {:else if model._tag === "Gifting"}
    <GiftingPhase {model} {isSending} {onAction} />
  {:else if model._tag === "Bidding"}
    <BiddingPhase {model} {isSending} {onAction} />
  {:else if model._tag === "Question"}
    <QuestionPhase {model} {isSending} {onAction} />
  {:else if model._tag === "HostlessQuestion"}
    <HostlessQuestionPhase {model} {isSending} {onAction} />
  {:else if model._tag === "FinalWager"}
    <FinalWagerPhase {model} {isSending} {onAction} />
  {:else if model._tag === "FinalAnswer"}
    <FinalAnswerPhase {model} {isSending} {onAction} />
  {:else if model._tag === "FinalJudging"}
    <FinalJudgingPhase {model} {isSending} {onAction} />
  {:else}
    <FinishedPhase {model} {isSending} {onAction} />
  {/if}
{/key}
