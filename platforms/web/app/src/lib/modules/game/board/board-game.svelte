<script lang="ts">
  import type { BoardAction, BoardModel, BoardReviewEntry } from "@partyround/game-board";
  import PastCells from "./parts/past-cells.svelte";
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
    model: BoardModel;
    playerCount: number;
    isSending: boolean;
    onAction: (action: BoardAction) => void;
    /** Every cell shown so far, the latest first, to look back at from any moment. */
    review?: ReadonlyArray<BoardReviewEntry>;
    /** Opens the past questions sheet on arrival; /dev previews show it this way. */
    historyOpen?: boolean;
  };

  let {
    model,
    playerCount,
    isSending,
    onAction,
    review = [],
    historyOpen = false,
  }: Props = $props();

  const isHost = $derived("role" in model && model.role === "host");

  // A new question, bid or wager starts with fresh drafts, so typed amounts never carry over.
  const stageKey = $derived(
    model._tag === "Question" ? `Question:${model.prompt.theme}:${model.prompt.value}` : model._tag,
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
  {:else if model._tag === "FinalWager"}
    <FinalWagerPhase {model} {isSending} {onAction} />
  {:else if model._tag === "FinalAnswer"}
    <FinalAnswerPhase {model} {isSending} {onAction} />
  {:else if model._tag === "FinalJudging"}
    <FinalJudgingPhase {model} {isSending} {onAction} />
  {:else}
    <FinishedPhase {model} {isSending} {onAction} {review} walkthroughOpen={historyOpen} />
  {/if}
{/key}

<!-- Outside the moments, so the sheet stays open while the next question is read. A shown
     answer is the latest cell itself, and the end of the game goes through every cell on its own
     screen, so neither needs the pill. -->
{#if model._tag !== "Finished" && !(model._tag === "Question" && model.stage._tag === "Revealed")}
  <PastCells {review} {isHost} initiallyOpen={historyOpen} />
{/if}
