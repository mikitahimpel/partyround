<script lang="ts">
  import type { Seat } from "@partyround/game-core";
  import { projectQuizClient, type QuizView } from "@partyround/game-quiz";
  import * as m from "$lib/paraglide/messages";
  import { DISPLAY_VIEWER, quizBoard } from "../board";
  import FinalStandings from "./final-standings.svelte";
  import StageHeading from "./stage-heading.svelte";

  type Props = { view: QuizView; seats: ReadonlyArray<Seat> };
  let { view, seats }: Props = $props();

  const model = $derived(projectQuizClient(view, { viewer: DISPLAY_VIEWER, seats }));
  const question = $derived(model.currentQuestion);
</script>

<section class="quiz">
  {#if model.phase === "Planning"}
    <StageHeading kicker={m.display_round({ round: model.round })} title={m.display_quiz_planning()} />
  {:else if model.phase === "Answering" && question}
    <StageHeading
      kicker={m.display_quiz_question({
        index: model.questionIndex + 1,
        total: model.questions.length,
      })}
      title={question.question}
    />
    {#if question.options.length > 0}
      <ol class="quiz__options">
        {#each question.options as option, index (option.id)}
          <li><span>{String.fromCharCode(65 + index)}</span>{option.label}</li>
        {/each}
      </ol>
    {/if}
    <p class="quiz__answered">
      {m.display_quiz_answered({ count: model.answeredPlayerIds.length, total: seats.length })}
    </p>
  {:else}
    <StageHeading kicker={m.display_round({ round: model.round })} title={m.display_final_standings()} />
    <p class="quiz__answered">{m.display_quiz_questions_played({ count: model.questions.length })}</p>
    <FinalStandings board={quizBoard(view, seats)} />
  {/if}
</section>

<style>
  .quiz {
    display: grid;
    align-content: start;
    gap: var(--space-8);
  }

  .quiz__options {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-4);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .quiz__options li {
    display: flex;
    align-items: center;
    gap: var(--space-4);
    padding: 1em 1.2em;
    font-size: 1.35em;
    font-weight: 600;
    background: var(--color-surface-raised);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
  }

  .quiz__options span {
    display: grid;
    place-items: center;
    width: 1.8em;
    height: 1.8em;
    flex: none;
    color: var(--color-foreground-muted);
    background: var(--color-fill);
    border-radius: var(--radius-md);
  }

  .quiz__answered {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: 1.2em;
    font-variant-numeric: tabular-nums;
  }
</style>
