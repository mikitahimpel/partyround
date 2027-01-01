<script lang="ts">
  import { Exit } from "effect";
  import { Minus, Plus, RotateCcw, Sparkles } from "@lucide/svelte";
  import { getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import {
    createPackAtom,
    generateQuizAtom,
    loadPackAtom,
    roomAtom,
    startSessionAtom,
  } from "@partyround/client-session";
  import type { QuizQuestion, Room } from "@partyround/schema";
  import { Button } from "@partyround/ui/button";
  import * as Dialog from "@partyround/ui/dialog";
  import { Input } from "@partyround/ui/input";
  import { SegmentedControl } from "@partyround/ui/segmented-control";
  import { toast } from "@partyround/ui/toast";
  import { causeMessage } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";
  import { quizTopicsFor } from "./new-quiz-topics";
  import { packQuestionOf } from "./new-quiz";
  import { makeInParts, type PartOutcome } from "./new-quiz-batches";

  type Props = {
    room: Room;
    open?: boolean;
    /** Off when another control opens the sheet (the Next game sheet's New quiz row). */
    withTrigger?: boolean;
  };

  let { room, open = $bindable(false), withTrigger = true }: Props = $props();

  // The server makes 3–30 questions; a dozen is a good round for a party.
  const MIN_QUESTIONS = 3;
  const MAX_QUESTIONS = 30;
  const DEFAULT_QUESTIONS = 12;
  // A pack's title holds 80 characters; a longer theme is cut for the title only.
  const TITLE_MAX = 80;
  // The preview shows this many questions in full and counts the rest.
  const PREVIEW_COUNT = 4;

  type Difficulty = "easy" | "medium" | "hard";

  const registry = getAtomRegistry();
  const generate = useAtomAction(generateQuizAtom);
  const createPack = useAtomAction(createPackAtom);
  const loadPack = useAtomAction(loadPackAtom);
  const startSession = useAtomAction(startSessionAtom);

  const locale = getLocale();
  const topics = quizTopicsFor(locale);

  // The first theme is chosen when the sheet opens, so its main action is ready at once.
  let topic = $state(topics[0] ?? "");
  let difficulty = $state<Difficulty>("medium");
  let questionCount = $state(DEFAULT_QUESTIONS);
  let questions = $state<ReadonlyArray<QuizQuestion> | null>(null);
  // The quiz as it grows part by part, and what a failed try left, kept for the next try.
  let making = $state(false);
  let made = $state<ReadonlyArray<QuizQuestion>>([]);
  let failed = $state(false);
  // The count the questions so far were made for; a new count starts afresh.
  let madeFor = $state({ topic: "", difficulty: "", count: 0 });

  const difficulties = $derived([
    { value: "easy", label: m.game_quiz_difficulty_easy() },
    { value: "medium", label: m.game_quiz_difficulty_medium() },
    { value: "hard", label: m.game_quiz_difficulty_hard() },
  ]);
  const difficultyName = $derived(
    difficulties.find((option) => option.value === difficulty)?.label ?? "",
  );
  const saving = $derived(createPack.isRunning || loadPack.isRunning);
  const canGenerate = $derived(topic.trim() !== "" && !making);
  // "Making questions…" until the first part lands, then how many are ready.
  const progressLabel = $derived(
    made.length === 0
      ? m.room_new_quiz_making()
      : m.room_new_quiz_progress({ made: made.length, total: questionCount }),
  );
  const shown = $derived(questions?.slice(0, PREVIEW_COUNT) ?? []);
  const hidden = $derived(Math.max(0, (questions?.length ?? 0) - PREVIEW_COUNT));

  function chooseDifficulty(value: string) {
    if (value === "easy" || value === "medium" || value === "hard") difficulty = value;
  }

  function changeCount(step: number) {
    questionCount = Math.min(MAX_QUESTIONS, Math.max(MIN_QUESTIONS, questionCount + step));
  }

  // One part of the quiz; the sheet shows no cover, so the server draws none.
  async function askPart(count: number): Promise<PartOutcome<QuizQuestion>> {
    const exit = await generate.trigger({
      params: { code: room.code },
      payload: {
        config: {
          primaryTheme: topic.trim(),
          category: "general",
          difficulty,
          teamMode: "ffa",
          questionCount: count,
        },
        locale,
        cover: false,
      },
    });
    return Exit.isSuccess(exit)
      ? { _tag: "Made", questions: exit.value.questions }
      : { _tag: "Failed" };
  }

  const sameRequest = () =>
    madeFor.topic === topic.trim() &&
    madeFor.difficulty === difficulty &&
    madeFor.count === questionCount;

  // A retry after a failure keeps the questions already made for the same theme and count;
  // "Make another" (from the preview) starts afresh.
  async function makeQuiz(fresh = false) {
    if (!canGenerate) return;
    const kept = !fresh && failed && sameRequest() ? made : [];
    madeFor = { topic: topic.trim(), difficulty, count: questionCount };
    made = kept;
    failed = false;
    making = true;
    const outcome = await makeInParts({
      total: questionCount,
      kept,
      ask: askPart,
      cancel: generate.reset,
      keyOf: (question) => question.question.trim().toLowerCase(),
      onProgress: (sofar) => (made = sofar),
    });
    making = false;
    if (outcome._tag === "Done" && outcome.questions.length > 0) {
      questions = outcome.questions;
      return;
    }
    made = outcome.questions;
    failed = true;
    questions = null;
  }

  // The questions become an ordinary pack in the host's library, so the room loads it the way
  // it loads any pack, and the host finds it there afterwards.
  async function savePack() {
    if (!questions) return null;
    const exit = await createPack.trigger({
      payload: {
        gameId: "quiz",
        title: topic.trim().slice(0, TITLE_MAX),
        language: locale,
        source: "ai",
        content: { questions: questions.map(packQuestionOf) },
      },
    });
    if (Exit.isFailure(exit)) {
      toast.error(causeMessage(exit.cause, m.library_request_failed()));
      return null;
    }
    return exit.value;
  }

  // A quiz room loads the pack; a room playing another game starts a quiz as its next game.
  async function putInRoom(packId: string) {
    const round = { gameId: "quiz" as const, settings: { topicGrid: false } };
    const params = { code: room.code };
    if (room.mode === "quiz") {
      return (await loadPack.trigger({ params, payload: { packId, round } })).pipe(Exit.asVoid);
    }
    const payload = { gameId: "quiz" as const, packId, round };
    return (await startSession.trigger({ params, payload })).pipe(Exit.asVoid);
  }

  async function play() {
    const pack = await savePack();
    if (!pack) return;
    const exit = await putInRoom(pack.id);
    if (Exit.isFailure(exit)) {
      toast.error(causeMessage(exit.cause, m.library_request_failed()));
      return;
    }
    registry.refresh(roomAtom(room.code));
    close();
  }

  async function keep() {
    const pack = await savePack();
    if (!pack) return;
    toast.success(m.room_new_quiz_saved());
    close();
  }

  function close() {
    open = false;
    questions = null;
  }

  const isCorrect = (question: QuizQuestion, optionId: string) =>
    question.correctAnswers.includes(optionId);
</script>

<Dialog.Root bind:open onOpenChange={(next) => (next ? null : (questions = null))}>
  {#if withTrigger}
    <Dialog.Trigger>
      {#snippet child({ props })}
        <Button {...props} variant="outline">
          <Sparkles aria-hidden="true" />{m.room_new_quiz_open()}
        </Button>
      {/snippet}
    </Dialog.Trigger>
  {/if}
  <Dialog.Content size="md" closeLabel={m.ui_close()}>
    {#if questions}
      <Dialog.Header>
        <Dialog.Title>{topic.trim()}</Dialog.Title>
        <Dialog.Description>
          {m.room_new_quiz_preview_meta({ count: questions.length, difficulty: difficultyName })}
        </Dialog.Description>
      </Dialog.Header>
      <Dialog.Body>
        <ol class="preview">
          {#each shown as question (question.id)}
            <li class="preview__item">
              <p class="preview__question">{question.question}</p>
              <p class="preview__answers">
                {#if question.options.length > 0}
                  {#each question.options as option, index (option.id)}
                    {#if index > 0}<span aria-hidden="true"> · </span>{/if}
                    <span class={{ "is-correct": isCorrect(question, option.id) }}>
                      {option.label}
                    </span>
                  {/each}
                {:else}
                  <span class="is-correct">{question.correctAnswers[0]}</span>
                {/if}
              </p>
            </li>
          {/each}
        </ol>
        {#if hidden > 0}
          <p class="preview__more">{m.room_new_quiz_more({ count: hidden })}</p>
        {/if}
        <Button
          variant="ghost"
          class="preview__again"
          disabled={making || saving}
          onclick={() => makeQuiz(true)}
        >
          <RotateCcw aria-hidden="true" />
          {making ? progressLabel : m.room_new_quiz_again()}
        </Button>
      </Dialog.Body>
      <Dialog.Footer class="new-quiz__footer">
        <Button variant="secondary" size="lg" disabled={saving} onclick={keep}>
          {m.room_new_quiz_to_library()}
        </Button>
        <Button size="lg" disabled={saving || making} onclick={play}>
          {m.room_new_quiz_play()}
        </Button>
      </Dialog.Footer>
    {:else}
      <Dialog.Header>
        <Dialog.Title>{m.room_new_quiz_title()}</Dialog.Title>
      </Dialog.Header>
      <Dialog.Body>
        <form
          id="new-quiz-form"
          class="form"
          onsubmit={(event) => {
            event.preventDefault();
            void makeQuiz();
          }}
        >
          <div class="group">
            <span class="group__label" id="new-quiz-topics">{m.room_new_quiz_topics()}</span>
            <div class="chips" role="group" aria-labelledby="new-quiz-topics">
              {#each topics as suggestion (suggestion)}
                <Button
                  size="sm"
                  variant={topic === suggestion ? "default" : "secondary"}
                  aria-pressed={topic === suggestion}
                  onclick={() => (topic = suggestion)}
                >
                  {suggestion}
                </Button>
              {/each}
            </div>
          </div>
          <label class="group">
            <span class="group__label">{m.game_quiz_config_theme_label()}</span>
            <Input
              bind:value={topic}
              placeholder={m.game_quiz_config_theme_placeholder()}
              required
            />
          </label>
          <div class="group">
            <span class="group__label">{m.game_quiz_config_difficulty_label()}</span>
            <SegmentedControl
              options={difficulties}
              value={difficulty}
              width="fill"
              label={m.game_quiz_config_difficulty_label()}
              onValueChange={chooseDifficulty}
            />
          </div>
          <div class="count">
            <span class="group__label">{m.room_new_quiz_count()}</span>
            <div class="count__stepper">
              <Button
                size="icon"
                variant="secondary"
                aria-label={m.room_new_quiz_fewer()}
                disabled={questionCount <= MIN_QUESTIONS}
                onclick={() => changeCount(-1)}
              >
                <Minus aria-hidden="true" />
              </Button>
              <output class="count__value" aria-live="polite">{questionCount}</output>
              <Button
                size="icon"
                variant="secondary"
                aria-label={m.room_new_quiz_more_questions()}
                disabled={questionCount >= MAX_QUESTIONS}
                onclick={() => changeCount(1)}
              >
                <Plus aria-hidden="true" />
              </Button>
            </div>
          </div>
          {#if failed && !making}
            <p class="form__error" role="alert">{m.room_new_quiz_failed()}</p>
          {/if}
        </form>
      </Dialog.Body>
      <Dialog.Footer class="new-quiz__footer">
        <Button type="submit" form="new-quiz-form" size="lg" disabled={!canGenerate}>
          {#if failed}
            <RotateCcw aria-hidden="true" />{m.room_new_quiz_retry()}
          {:else}
            <Sparkles aria-hidden="true" />{making ? progressLabel : m.room_new_quiz_make()}
          {/if}
        </Button>
      </Dialog.Footer>
    {/if}
  </Dialog.Content>
</Dialog.Root>

<style>
  /* The sheet's actions span its foot, as the room's bar does: one full-width primary, or a
     quieter secondary beside it. */
  :global(.new-quiz__footer) {
    flex-wrap: nowrap;
  }

  /* The sheet's one decision, at the docked bar's button height. */
  :global(.new-quiz__footer > .btn) {
    --btn-height: var(--control-height-xl);
    flex: 1;
  }

  :global(.new-quiz__footer > .btn.variant-default) {
    flex-grow: 2;
  }

  .form {
    display: grid;
    gap: var(--form-gap);
  }

  .group {
    display: grid;
    gap: var(--field-gap);
  }

  .group__label {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-semibold);
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .count {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .count__stepper {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  .count__value {
    font-size: var(--text-title);
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
    text-align: center;
  }

  .form__error {
    margin: 0;
    color: var(--color-destructive);
    font-size: var(--text-caption);
  }

  .preview {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .preview__item {
    display: grid;
    gap: var(--space-1);
    padding: var(--space-3) var(--space-4);
    background: var(--color-surface-sunken);
    border-radius: var(--card-radius);
  }

  .preview__question {
    margin: 0;
    font-weight: var(--font-weight-semibold);
  }

  .preview__answers {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }

  .preview__answers .is-correct {
    color: var(--color-success);
    font-weight: var(--font-weight-semibold);
  }

  .preview__more {
    margin: var(--space-3) 0 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    text-align: center;
  }

  :global(.preview__again) {
    justify-self: center;
    margin-top: var(--space-2);
  }
</style>
