<script lang="ts">
  import {
    boardRows,
    rankedRows,
    stageColors,
    type Seats,
  } from "@partyround/display-model";
  import type { QuizView } from "@partyround/game-quiz";
  import {
    answerTokens,
    hasPictureOptions,
    lockedInLabel,
    questionTextRole,
    quizBoard,
    rightLabel,
    upcomingStagePictures,
    watcherModel,
  } from "@partyround/game-quiz-display";
  import { preloadImages } from "$lib/modules/game/core";
  import { usePictureUrls } from "../../kit/pictures";
  import StagePicture from "../../kit/stage-picture.svelte";
  import PlayerTokens from "../../kit/player-tokens.svelte";
  import PropMoment from "../../kit/prop-moment.svelte";
  import Prop from "../../kit/prop.svelte";
  import StageText from "../../kit/stage-text.svelte";
  import StandingPill from "../../kit/standing-pill.svelte";
  import TimerPuck from "../../kit/timer-puck.svelte";
  import QuizOptions from "./quiz-options.svelte";

  const CARD_STACK_BOX = { width: 380, height: 380 };
  // Picture answers need the height: the question row gives up a third of its own.
  const COMPACT_STACK_BOX = { width: 260, height: 260 };
  const QUESTION_PICTURE = { width: 400, height: 300 };
  const COMPACT_QUESTION_PICTURE = { width: 320, height: 240 };
  const PICTURE_RADIUS = 32;
  const PUCK_SIZE = 260;
  // Room for the tokens beside the "locked in" note at the bottom of the frame.
  const TOKEN_ROW_WIDTH = 1300;
  const NUMBER_SIZE = 96;
  const TOTAL_SIZE = 36;
  const NUMBER_INK = "#1d3a3c";
  const SUMMARY_ROWS = 4;
  const SUMMARY_STACK_BOX = { width: 240, height: 240 };
  const STANDING_ROWS = 5;
  const STANDING_HEIGHT = 84;

  type Props = { view: QuizView; seats: Seats; now: number; timerEndsAt: number | null };
  let { view, seats, now, timerEndsAt }: Props = $props();

  const question = $derived(watcherModel(view, seats).currentQuestion);
  const tokens = $derived(answerTokens(view, seats));
  const compact = $derived(question !== undefined && hasPictureOptions(question));
  const urlOf = usePictureUrls();

  $effect(() => {
    const urls = upcomingStagePictures(view).map((image) => urlOf(image.imageId));
    preloadImages(urls.filter((url) => url !== undefined));
  });
  const standings = $derived(
    rankedRows(boardRows(quizBoard(view, seats))).slice(0, STANDING_ROWS),
  );
</script>

{#snippet questionNumber(index: number, total: number)}
  <div class="number">
    <StageText
      role="hero"
      color={NUMBER_INK}
      style="font-size: {NUMBER_SIZE}px; line-height: {NUMBER_SIZE}px; font-weight: 900"
    >
      {index + 1}
    </StageText>
    <StageText
      role="label"
      color={NUMBER_INK}
      style="font-size: {TOTAL_SIZE}px; line-height: {TOTAL_SIZE}px"
    >
      /{total}
    </StageText>
  </div>
{/snippet}

{#if view._tag === "Planning"}
  <PropMoment
    prop="question-card-stack"
    title="The host is choosing questions"
    detail="Phones at the ready: the first question lands here."
  />
{:else if view._tag === "Answering"}
  <div class="stage">
    <div class="question-row">
      <Prop
        name="question-card-stack"
        box={compact ? COMPACT_STACK_BOX : CARD_STACK_BOX}
        style="margin-left: -30px"
      >
        {#snippet face()}
          {@render questionNumber(view.index, view.questions.length)}
        {/snippet}
      </Prop>
      <StageText role={questionTextRole(question)} lines={3} style="flex: 1; min-width: 0">
        {question?.question ?? ""}
      </StageText>
      {#if question?.image !== undefined}
        <StagePicture
          image={question.image}
          size={compact ? COMPACT_QUESTION_PICTURE : QUESTION_PICTURE}
          radius={PICTURE_RADIUS}
        />
      {/if}
      {#if timerEndsAt !== null}
        <TimerPuck endsAt={timerEndsAt} {now} size={PUCK_SIZE} />
      {/if}
    </div>
    {#if question !== undefined}
      <QuizOptions {question} />
    {/if}
    <div class="footer">
      <PlayerTokens entries={tokens} rowWidth={TOKEN_ROW_WIDTH} />
      <StageText role="body" color={stageColors.textMuted}>{lockedInLabel(tokens)}</StageText>
    </div>
  </div>
{:else}
  <div class="round-over">
    <div class="summary">
      <div class="summary-head">
        <Prop name="question-card-stack" box={SUMMARY_STACK_BOX} />
        <StageText role="headline" style="flex: 1">Round {view.round} complete</StageText>
      </div>
      <div class="results">
        {#each view.questions.slice(0, SUMMARY_ROWS) as asked, index (asked.id)}
          <div
            class="result"
            style="border-color: {stageColors.cardBorder}; background: {stageColors.card}"
          >
            <StageText role="label" color={stageColors.gold} style="width: 40px; font-weight: 900">
              {index + 1}
            </StageText>
            <StageText role="body" lines={1} style="flex: 1">{asked.question}</StageText>
            <StageText role="body" color={stageColors.live}>
              {rightLabel(view, asked.id, seats.length)}
            </StageText>
          </div>
        {/each}
      </div>
    </div>
    <div class="standings">
      {#each standings as row (row.id)}
        <StandingPill {row} height={STANDING_HEIGHT} />
      {/each}
    </div>
  </div>
{/if}

<style>
  .stage {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 18px;
    height: 100%;
  }

  .question-row {
    display: flex;
    flex: none;
    align-items: center;
    gap: 24px;
  }

  .number {
    display: flex;
    align-items: baseline;
    gap: 4px;
  }

  .footer {
    display: flex;
    flex: none;
    align-items: flex-end;
    justify-content: space-between;
  }

  .round-over {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 64px;
    height: 100%;
  }

  .summary {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 40px;
    min-width: 0;
  }

  .summary-head {
    display: flex;
    align-items: center;
    gap: 32px;
  }

  .results {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .result {
    display: flex;
    align-items: center;
    gap: 24px;
    padding: 24px 32px;
    border: 2px solid;
    border-radius: 28px;
  }

  .standings {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 16px;
    width: 520px;
  }
</style>
