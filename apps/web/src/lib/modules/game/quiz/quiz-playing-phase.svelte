<script lang="ts">
  import type { Snippet } from "svelte";
  import { Button } from "$lib/ui/components/button";
  import { LoadingState } from "$lib/ui/components/alert";
  import SingleSelectControl from "./single-select-control/single-select-control.svelte";
  import MultiSelectControl from "./multi-select-control/multi-select-control.svelte";
  import TextInputControl from "./text-input-control/text-input-control.svelte";
  import type { PublicQuizAnswer, PublicQuizQuestion } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    currentQuestion: PublicQuizQuestion | undefined;
    questionIndex: number;
    totalQuestions: number;
    submittedAnswer?: PublicQuizAnswer;
    answeredCount: number;
    totalPlayers: number;
    onSubmitAnswer: (answer: {
      questionId: string;
      selectedOptionIds: string[];
      textAnswer?: string;
    }) => void;
    /** Optional content rendered between the hero and the answer body — used at lg
     *  to slot the presence strip in the canonical hero → presence → answers order. */
    betweenHeroAndBody?: Snippet;
    /** Wrapper rendered around just the hero — used by the parent to anchor the
     *  viewport-spanning dark band on the page-centered container. The snippet
     *  receives a snippet that renders the hero markup. */
    heroWrapper?: Snippet<[Snippet]>;
  };

  let {
    currentQuestion,
    questionIndex,
    totalQuestions,
    submittedAnswer,
    answeredCount,
    totalPlayers,
    onSubmitAnswer,
    betweenHeroAndBody,
    heroWrapper,
  }: Props = $props();

  let selectedOption = $state<string | null>(null);
  let selectedOptions = $state<string[]>([]);
  let textAnswer = $state("");
  let localSubmittedQuestionId = $state<string | null>(null);

  const isSubmitted = $derived(
    Boolean(submittedAnswer) ||
      Boolean(currentQuestion && localSubmittedQuestionId === currentQuestion.id),
  );
  const displaySelectedOption = $derived(
    submittedAnswer?.selectedOptionIds?.[0] ?? selectedOption,
  );
  const displaySelectedOptions = $derived(
    submittedAnswer?.selectedOptionIds ?? selectedOptions,
  );
  const answerProgress = $derived(
    m.game_quiz_playing_progress_value({
      answered: answeredCount,
      total: totalPlayers,
    }),
  );
  const answerProgressPercent = $derived(
    totalPlayers > 0
      ? Math.min(100, Math.max(0, (answeredCount / totalPlayers) * 100))
      : 0,
  );
  const canSubmitSingle = $derived(Boolean(selectedOption) && !isSubmitted);
  const canSubmitMulti = $derived(selectedOptions.length > 0 && !isSubmitted);
  const singleSubmitHint = $derived(submitHint(Boolean(selectedOption)));
  const multiSubmitHint = $derived(submitHint(selectedOptions.length > 0));
  const textSubmitHint = $derived(submitHint(textAnswer.trim().length > 0));

  function pad(n: number) {
    return n.toString().padStart(2, "0");
  }

  function submitHint(hasAnswer: boolean) {
    if (isSubmitted) return m.game_quiz_playing_progress_submitted();
    if (hasAnswer) return m.game_quiz_playing_submit_ready_hint();
    return m.game_quiz_playing_progress_waiting();
  }

  function markSubmitted() {
    if (currentQuestion) localSubmittedQuestionId = currentQuestion.id;
  }

  function submitSingleSelect() {
    if (!currentQuestion || !selectedOption || isSubmitted) return;
    onSubmitAnswer({
      questionId: currentQuestion.id,
      selectedOptionIds: [selectedOption],
    });
    markSubmitted();
  }

  function submitMultiSelect() {
    if (!currentQuestion || selectedOptions.length === 0 || isSubmitted) return;
    onSubmitAnswer({
      questionId: currentQuestion.id,
      selectedOptionIds: selectedOptions,
    });
    markSubmitted();
  }

  function submitTextInput() {
    if (!currentQuestion || !textAnswer.trim() || isSubmitted) return;
    onSubmitAnswer({
      questionId: currentQuestion.id,
      selectedOptionIds: [],
      textAnswer: textAnswer.trim(),
    });
    markSubmitted();
  }
</script>

{#snippet hero()}
  {#if currentQuestion}
    <section
      class="quiz-playing__hero quiz-playing__hero--{currentQuestion.difficulty}"
      aria-label={m.game_quiz_playing_kicker()}
    >
      <header class="quiz-playing__hero-meta">
        <span class="quiz-playing__index">
          Q<strong>{pad(questionIndex + 1)}</strong>
          <span class="quiz-playing__index-sep">/</span>
          <span class="quiz-playing__index-total">{pad(totalQuestions)}</span>
        </span>
        <span class="quiz-playing__chips">
          <span class="quiz-playing__chip quiz-playing__chip--difficulty">
            {currentQuestion.difficulty}
          </span>
          {#if currentQuestion.points}
            <span class="quiz-playing__chip quiz-playing__chip--points">
              {m.game_quiz_question_card_points({
                points: currentQuestion.points,
              })}
            </span>
          {/if}
        </span>
      </header>

      <h1 class="quiz-playing__question">{currentQuestion.question}</h1>

      <footer class="quiz-playing__hero-foot">
        <div class="quiz-playing__progress" role="status" aria-live="polite">
          <span class="quiz-playing__progress-label">
            {isSubmitted
              ? m.game_quiz_playing_progress_submitted()
              : m.game_quiz_playing_progress_waiting()}
          </span>
          <span class="quiz-playing__progress-value">{answerProgress}</span>
        </div>
        <div
          class="quiz-playing__meter"
          aria-hidden="true"
          style={`--answer-progress: ${answerProgressPercent}%`}
        >
          <span></span>
        </div>
      </footer>
    </section>
  {/if}
{/snippet}

{#if currentQuestion}
  <div class="quiz-playing">
    {#if heroWrapper}
      {@render heroWrapper(hero)}
    {:else}
      {@render hero()}
    {/if}

    <div class="quiz-playing__body-wrap">
      {#if betweenHeroAndBody}
        {@render betweenHeroAndBody()}
      {/if}

      <section class="quiz-playing__body" aria-label="Answers">
        {#if currentQuestion.controlType === "single-select"}
          <SingleSelectControl
            options={currentQuestion.options}
            selected={displaySelectedOption}
            onSelect={(id) => {
              selectedOption = id;
            }}
            disabled={isSubmitted}
          />
          <div class="quiz-playing__submit-row" class:is-submitted={isSubmitted}>
            <p id="quiz-submit-hint" class="quiz-playing__submit-hint" aria-live="polite">
              {singleSubmitHint}
            </p>
            <div class="quiz-playing__submit-action">
              <Button
                onclick={submitSingleSelect}
                disabled={!canSubmitSingle}
                size="lg"
                class="quiz-playing__submit"
                aria-describedby="quiz-submit-hint"
              >
                {m.game_quiz_playing_submit_answer()}
              </Button>
            </div>
          </div>
        {:else if currentQuestion.controlType === "multi-select"}
          <MultiSelectControl
            options={currentQuestion.options}
            selected={displaySelectedOptions}
            onToggle={(id) => {
              selectedOptions = selectedOptions.includes(id)
                ? selectedOptions.filter((o) => o !== id)
                : [...selectedOptions, id];
            }}
            disabled={isSubmitted}
          />
          <div class="quiz-playing__submit-row" class:is-submitted={isSubmitted}>
            <p id="quiz-submit-hint" class="quiz-playing__submit-hint" aria-live="polite">
              {multiSubmitHint}
            </p>
            <div class="quiz-playing__submit-action">
              <Button
                onclick={submitMultiSelect}
                disabled={!canSubmitMulti}
                size="lg"
                class="quiz-playing__submit"
                aria-describedby="quiz-submit-hint"
              >
                {m.game_quiz_playing_submit_answer()}
              </Button>
            </div>
          </div>
        {:else if currentQuestion.controlType === "text-input"}
          <div class="quiz-playing__text-answer">
            <TextInputControl
              bind:value={textAnswer}
              onSubmit={submitTextInput}
              disabled={isSubmitted}
            />
            <p id="quiz-text-submit-hint" class="quiz-playing__submit-hint" aria-live="polite">
              {textSubmitHint}
            </p>
          </div>
        {/if}
      </section>
    </div>
  </div>
{:else}
  <LoadingState>{m.game_quiz_playing_waiting_questions()}</LoadingState>
{/if}

<style>
  .quiz-playing {
    display: grid;
    gap: 1rem;
    min-width: 0;
  }

  /* Body wrap — at xl+ the body sits in the same column as the hero above
     (left col of the 2-col grid). Below the bleed band, the rail column is
     empty, so we mirror the grid template with a single populated cell. */
  .quiz-playing__body-wrap {
    display: grid;
    gap: 1rem;
    min-width: 0;
  }

  @media (min-width: 1280px) {
    .quiz-playing__body-wrap {
      grid-template-columns: minmax(0, 1fr) 22rem;
      column-gap: 1.5rem;
    }

    .quiz-playing__body-wrap > * {
      grid-column: 1;
    }
  }

  @media (min-width: 1536px) {
    .quiz-playing__body-wrap {
      grid-template-columns: minmax(0, 56rem) 24rem;
    }
  }

  /* Mobile-only hero panel — at lg+ the parent's bleed wrapper owns the
     dark surface and this strips its chrome. */
  .quiz-playing__hero {
    position: relative;
    display: grid;
    gap: 1.2rem;
    padding: clamp(1.1rem, 2.6vw, 1.6rem);
    color: #fff;
    background:
      radial-gradient(circle at 86% 18%, rgba(84, 224, 212, 0.18), transparent 16rem),
      radial-gradient(circle at 14% 88%, rgba(245, 215, 92, 0.1), transparent 14rem),
      linear-gradient(145deg, #18181c 0%, #101014 58%, #07080a 100%);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: var(--radius);
    box-shadow: 0 24px 70px rgba(16, 16, 20, 0.22);
    /* sub-stagger: hero panel = 80ms beat */
    opacity: 0;
    transform: scale(0.985);
    animation: quiz-hero-rise 520ms cubic-bezier(0.22, 1, 0.36, 1) 80ms both;
  }

  .quiz-playing__hero-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
    min-width: 0;
    flex-wrap: wrap;
  }

  .quiz-playing__index {
    display: inline-flex;
    align-items: baseline;
    gap: 0.32rem;
    color: rgba(255, 255, 255, 0.72);
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 1rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    font-variant-numeric: tabular-nums;
  }

  .quiz-playing__index strong {
    color: #fff;
    font-weight: 680;
  }

  .quiz-playing__index-sep {
    margin: 0 0.06em;
    color: rgba(255, 255, 255, 0.34);
    font-weight: 500;
  }

  .quiz-playing__index-total {
    color: rgba(255, 255, 255, 0.5);
  }

  .quiz-playing__chips {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
  }

  .quiz-playing__chip {
    display: inline-flex;
    align-items: center;
    min-height: 1.55rem;
    padding-inline: 0.6rem;
    color: rgba(255, 255, 255, 0.72);
    font-size: 0.7rem;
    font-weight: 780;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 999px;
  }

  /* Difficulty stays the "key" yellow treatment regardless of level — the
     value tells the player the level; the chip is the consistent label slot.
     Three hue swaps for easy/medium/hard read as three competing accents on
     a screen whose dominant accent is cyan. */
  .quiz-playing__chip--difficulty {
    color: rgba(245, 215, 92, 0.95);
    background: rgba(245, 215, 92, 0.12);
    border-color: rgba(245, 215, 92, 0.24);
  }

  /* Points chip — quiet metadata. The points value is contextual, not the
     focal point during playing. Sits on a neutral ghost background so cyan
     can hold dominance. */
  .quiz-playing__chip--points {
    color: rgba(255, 255, 255, 0.62);
    background: rgba(255, 255, 255, 0.04);
    border-color: rgba(255, 255, 255, 0.08);
    font-variant-numeric: tabular-nums;
  }

  /* The page's loudest object during playing — Clash, oversized */
  .quiz-playing__question {
    margin: 0;
    max-width: 14ch;
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.95rem, 5.4vw, 2.45rem);
    font-weight: 680;
    line-height: 1;
    letter-spacing: 0;
    text-wrap: balance;
    /* sub-stagger: question display = 180ms beat */
    opacity: 0;
    transform: translateY(18px);
    animation: quiz-question-rise 540ms cubic-bezier(0.22, 1, 0.36, 1) 180ms both;
  }

  @media (min-width: 1024px) {
    .quiz-playing__hero {
      padding: 1rem 0 0;
      gap: 1.65rem;
      background: transparent;
      border: none;
      box-shadow: none;
      border-radius: 0;
    }

    .quiz-playing__question {
      font-size: clamp(2.6rem, 4.8vw, 3.4rem);
      line-height: 1.02;
      max-width: 16ch;
    }
  }

  @media (min-width: 1280px) {
    .quiz-playing__question {
      font-size: 3.4rem;
    }
  }

  .quiz-playing__hero-foot {
    display: grid;
    gap: 0.55rem;
  }

  .quiz-playing__progress {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.6rem;
    flex-wrap: wrap;
    min-width: 0;
  }

  .quiz-playing__progress-label {
    color: rgba(255, 255, 255, 0.62);
    font-size: 0.72rem;
    font-weight: 720;
    letter-spacing: 0;
    text-transform: uppercase;
  }

  .quiz-playing__progress-value {
    color: #fff;
    font-size: 0.82rem;
    font-weight: 760;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0;
  }

  .quiz-playing__meter {
    position: relative;
    overflow: hidden;
    height: 0.32rem;
    background: rgba(255, 255, 255, 0.08);
    border-radius: 999px;
  }

  .quiz-playing__meter span {
    position: absolute;
    inset: 0 auto 0 0;
    width: var(--answer-progress, 0%);
    background: #54e0d4;
    border-radius: inherit;
    transition: width 320ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  /* Answer grid + submit body */
  .quiz-playing__body {
    display: grid;
    gap: 1rem;
    min-width: 0;
  }

  @media (min-width: 1024px) {
    .quiz-playing__body {
      gap: 1.2rem;
    }
  }

  .quiz-playing__submit-row {
    display: grid;
    gap: 0.55rem;
    align-items: stretch;
    padding: 0.64rem;
    background: rgba(255, 255, 255, 0.72);
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: var(--radius);
    box-shadow:
      0 18px 44px rgba(16, 16, 20, 0.08),
      inset 0 1px 0 rgba(255, 255, 255, 0.78);
    backdrop-filter: blur(18px);
  }

  .quiz-playing__text-answer {
    display: grid;
    gap: 0.55rem;
    min-width: 0;
  }

  .quiz-playing__submit-action {
    display: grid;
    min-width: 0;
  }

  .quiz-playing__submit-hint {
    margin: 0;
    color: rgba(16, 16, 20, 0.62);
    font-size: 0.82rem;
    font-weight: 650;
    line-height: 1.35;
  }

  /* Mobile-first: light cream Submit that lifts off the dark question hero.
     Inverts visual weight so the action floor reads as its own band, not as
     the hero's afterglow. Desktop reverts to the default dark fill via the
     lg+ block below. */
  .quiz-playing__submit-action :global(.quiz-playing__submit) {
    flex: 1 1 auto;
    width: 100%;
    min-width: 0;
    min-height: 3.5rem;
    background: #f5f4ef;
    color: #101014;
    border-radius: 0.85rem;
    box-shadow:
      0 16px 32px rgba(16, 16, 20, 0.1),
      inset 0 1px 0 rgba(255, 255, 255, 0.9),
      inset 0 0 0 1px rgba(16, 16, 20, 0.08);
  }

  .quiz-playing__submit-action :global(.quiz-playing__submit:hover:not([disabled])) {
    background: #fff;
  }

  .quiz-playing__submit-action :global(.quiz-playing__submit[disabled]),
  .quiz-playing__text-answer :global(.quiz-text-answer__submit[disabled]) {
    color: rgba(16, 16, 20, 0.68);
    background: rgba(245, 244, 239, 0.86);
    border: 1px solid rgba(16, 16, 20, 0.1);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.74),
      0 8px 20px rgba(16, 16, 20, 0.06);
    opacity: 1;
  }

  @media (max-width: 767px) {
    .quiz-playing__submit-row {
      position: sticky;
      bottom: 0.75rem;
      z-index: 4;
    }
  }

  @media (min-width: 1024px) {
    .quiz-playing__submit-row {
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 1rem;
      padding: 0;
      background: transparent;
      border: none;
      border-radius: 0;
      box-shadow: none;
      backdrop-filter: none;
    }

    .quiz-playing__submit-hint {
      color: rgba(16, 16, 20, 0.56);
      font-size: 0.88rem;
    }

    .quiz-playing__submit-action {
      justify-self: end;
    }

    .quiz-playing__submit-action :global(.quiz-playing__submit) {
      flex: 0 0 auto;
      min-width: 16rem;
      min-height: 4rem;
      padding-inline: 1.8rem;
      font-size: 1.05rem;
      background: #0a0a0a;
      color: #fff;
      border-radius: 0.9rem;
      box-shadow:
        0 18px 38px rgba(16, 16, 20, 0.2),
        inset 0 1px 0 rgba(255, 255, 255, 0.14);
    }

    .quiz-playing__submit-action :global(.quiz-playing__submit:hover:not([disabled])) {
      background: #262626;
    }

    .quiz-playing__submit-action :global(.quiz-playing__submit[disabled]),
    .quiz-playing__text-answer :global(.quiz-text-answer__submit[disabled]) {
      color: rgba(255, 255, 255, 0.72);
      background: rgba(16, 16, 20, 0.34);
      border-color: rgba(16, 16, 20, 0.08);
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.08),
        0 8px 20px rgba(16, 16, 20, 0.08);
    }
  }

  @keyframes quiz-hero-rise {
    from {
      opacity: 0;
      transform: scale(0.985);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes quiz-question-rise {
    from {
      opacity: 0;
      transform: translateY(18px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .quiz-playing__hero,
    .quiz-playing__question {
      opacity: 1;
      transform: none;
      animation: none;
    }

    .quiz-playing__meter span {
      transition: none;
    }
  }
</style>
