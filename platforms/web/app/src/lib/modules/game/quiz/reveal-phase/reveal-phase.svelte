<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import X from "@lucide/svelte/icons/x";
  import type { RevealModel } from "@partyround/game-quiz";
  import { ANSWER_HOLD_MS } from "@partyround/game-sdk";
  import { HoldButton } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import MultiSelectControl from "../multi-select-control/multi-select-control.svelte";
  import QuestionCard from "../question-card/question-card.svelte";
  import SingleSelectControl from "../single-select-control/single-select-control.svelte";
  import { verdictOf, type NextStep } from "./reveal-verdict";

  type Props = {
    reveal: RevealModel;
    questionNumber: number;
    totalQuestions: number;
    /** The viewer's own choice, when they answered themselves. */
    mySelection: ReadonlyArray<string>;
    isAdmin: boolean;
    nextStep: NextStep;
    /** Until when the answer stays up before a plain Next goes. */
    heldUntil?: number;
    onNext: () => void;
    /** Next marked early, for a host who holds the button down. */
    onSkip?: () => void;
  };

  let {
    reveal,
    questionNumber,
    totalQuestions,
    mySelection,
    isAdmin,
    nextStep,
    heldUntil,
    onNext,
    onSkip = onNext,
  }: Props = $props();

  const question = $derived(reveal.question);
  const verdict = $derived(verdictOf(reveal.viewerOutcome));
  const isTyped = $derived(question.controlType === "text-input");
  const given = $derived(reveal.viewerOutcome?.given);
  const nextLabel = $derived(
    {
      question: m.game_quiz_reveal_next(),
      results: m.game_quiz_reveal_results(),
      board: m.game_quiz_reveal_board(),
    }[nextStep],
  );

  function headline() {
    switch (verdict._tag) {
      case "Right":
        return verdict.asTeam
          ? m.game_quiz_reveal_team_right({ points: verdict.points })
          : m.game_quiz_reveal_right({ points: verdict.points });
      case "Wrong":
        return verdict.asTeam ? m.game_quiz_reveal_team_wrong() : m.game_quiz_reveal_wrong();
      case "NoAnswer":
        return m.game_quiz_reveal_none();
      case "Watching":
        return m.game_quiz_reveal_kicker();
    }
  }

  function ignore() {}
</script>

<div class="reveal">
  <p class={["reveal__verdict", `is-${verdict._tag.toLowerCase()}`]} role="status">
    {headline()}
  </p>

  <QuestionCard
    questionText={question.question}
    {questionNumber}
    {totalQuestions}
    difficulty={question.difficulty}
    category={question.category}
    points={question.points}
    image={question.image}
  >
    {#if isTyped}
      <div class="reveal__typed">
        <p class="reveal__answer">
          {m.game_quiz_reveal_accepted({ answers: reveal.correctLabels.join(" / ") })}
        </p>
        {#if given}
          <p class="reveal__given">{m.game_quiz_reveal_given({ answer: given })}</p>
        {/if}
      </div>
    {:else if question.controlType === "multi-select"}
      <MultiSelectControl
        options={question.options}
        selected={mySelection}
        onToggle={ignore}
        disabled
        correctIds={reveal.correctOptionIds}
      />
    {:else}
      <SingleSelectControl
        options={question.options}
        selected={mySelection[0] ?? null}
        onSelect={ignore}
        disabled
        correctIds={reveal.correctOptionIds}
      />
    {/if}

    {#if reveal.explanation}
      <p class="reveal__explanation">{reveal.explanation}</p>
    {/if}
  </QuestionCard>

  <section class="reveal__results" aria-labelledby="reveal-results-title">
    <h3 id="reveal-results-title" class="reveal__results-title">
      {m.game_quiz_reveal_results_title()}
    </h3>
    <ul class="reveal__outcomes">
      {#each reveal.outcomes as outcome (outcome.sideId)}
        <li class={["reveal__outcome", { "is-viewer": outcome.isViewer }]}>
          <span
            class={["reveal__mark", { "is-right": outcome.isCorrect }]}
            aria-label={outcome.isCorrect
              ? m.game_quiz_reveal_right_mark()
              : m.game_quiz_reveal_wrong_mark()}
          >
            {#if outcome.isCorrect}<Check strokeWidth={2.5} />{:else}<X strokeWidth={2.5} />{/if}
          </span>
          <span class="reveal__side">
            <span class="reveal__name">{outcome.name}</span>
            <span class="reveal__given-by">{outcome.given ?? m.game_quiz_reveal_no_answer()}</span>
          </span>
          {#if outcome.isCorrect}
            <span class="reveal__points">{m.game_quiz_reveal_points({ points: outcome.points })}</span>
          {/if}
        </li>
      {/each}
    </ul>
  </section>

  <div class="reveal__action">
    {#if isAdmin}
      <HoldButton
        class="reveal__next"
        until={heldUntil}
        holdMs={ANSWER_HOLD_MS}
        onPress={onNext}
        {onSkip}
      >
        {nextLabel}
      </HoldButton>
    {:else}
      <p class="reveal__waiting">{m.game_quiz_reveal_waiting()}</p>
    {/if}
  </div>
</div>

<style>
  .reveal {
    display: grid;
    gap: var(--page-gap);
    min-width: 0;
  }

  .reveal__verdict {
    margin: 0;
    font-size: var(--text-title-1);
    font-weight: var(--text-title-1--font-weight);
    line-height: var(--text-title-1--line-height);
    letter-spacing: var(--text-title-1--letter-spacing);
  }

  .reveal__verdict.is-right {
    color: var(--color-success);
  }

  .reveal__typed {
    display: grid;
    gap: var(--space-2);
  }

  .reveal__answer {
    margin: 0;
    /* The answer may wrap, so it takes a block's corner and keeps its text that far in. */
    padding: var(--space-3) var(--card-nested-radius);
    border-radius: var(--card-nested-radius);
    background: var(--color-success-soft);
    font-weight: var(--font-weight-medium);
    overflow-wrap: anywhere;
  }

  .reveal__given,
  .reveal__explanation {
    margin: 0;
    color: var(--color-foreground-muted);
    overflow-wrap: anywhere;
  }

  .reveal__explanation {
    margin-top: var(--space-3);
  }

  .reveal__results {
    display: grid;
    gap: var(--space-2);
  }

  .reveal__results-title {
    margin: 0;
    font-size: var(--text-callout);
    font-weight: var(--font-weight-semibold);
  }

  .reveal__outcomes {
    display: grid;
    margin: 0;
    padding: 0;
    border-radius: var(--card-radius);
    background: var(--color-surface);
    box-shadow: var(--card-elevation);
    list-style: none;
  }

  .reveal__outcome {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: var(--space-3);
    align-items: center;
    min-block-size: var(--row-height);
    padding: var(--space-2) var(--card-padding);
  }

  .reveal__outcome.is-viewer .reveal__name {
    font-weight: var(--font-weight-semibold);
  }

  .reveal__mark {
    display: inline-flex;
    color: var(--color-foreground-muted);
  }

  .reveal__mark.is-right {
    color: var(--color-success);
  }

  .reveal__mark :global(svg) {
    inline-size: 1.125rem;
    block-size: 1.125rem;
  }

  .reveal__side {
    display: grid;
    min-width: 0;
  }

  .reveal__name,
  .reveal__given-by {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .reveal__given-by {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }

  .reveal__points {
    font-variant-numeric: tabular-nums;
    font-weight: var(--font-weight-semibold);
  }

  .reveal__action :global(.reveal__next) {
    width: 100%;
  }

  .reveal__waiting {
    margin: 0;
    color: var(--color-foreground-muted);
  }
</style>
