<script lang="ts">
  import { Exit } from "effect";
  import { Minus, Plus, RotateCcw, Sparkles } from "@lucide/svelte";
  import { getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import {
    createPackAtom,
    generatePackAtom,
    generateQuizAtom,
    loadPackAtom,
    roomAtom,
    startSessionAtom,
  } from "@partyround/client-session";
  import type { QuizQuestion, Room } from "@partyround/schema";
  import { Button } from "@partyround/ui/button";
  import * as Dialog from "@partyround/ui/dialog";
  import { SegmentedControl } from "@partyround/ui/segmented-control";
  import { toast } from "@partyround/ui/toast";
  import { causeMessage } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";
  import { quizTopicsFor } from "./new-quiz-topics";
  import { fitGrid, gridQuestionsOf, packQuestionOf, themesTopic } from "./new-quiz";
  import { makeInParts, type PartOutcome } from "./new-quiz-batches";
  import ThemePicker from "./theme-picker.svelte";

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
  // Questions in a row share up to five themes evenly.
  const ROW_THEMES_MAX = 5;
  // A topic grid («Сетка тем») is 4–6 themes × 4–5 prices; 6 × 4 fills a TV.
  const GRID_THEMES_MIN = 4;
  const GRID_THEMES_MAX = 6;
  const GRID_PRICES_MIN = 4;
  const GRID_PRICES_MAX = 5;

  type Difficulty = "easy" | "medium" | "hard";
  type Format = "questions" | "grid";

  const registry = getAtomRegistry();
  const generate = useAtomAction(generateQuizAtom);
  const generateGrid = useAtomAction(generatePackAtom);
  const createPack = useAtomAction(createPackAtom);
  const loadPack = useAtomAction(loadPackAtom);
  const startSession = useAtomAction(startSessionAtom);

  const locale = getLocale();
  const topics = quizTopicsFor(locale);

  // The first theme is chosen when the sheet opens, so its main action is ready at once.
  let themes = $state<ReadonlyArray<string>>(topics.slice(0, 1));
  let format = $state<Format>("questions");
  let difficulty = $state<Difficulty>("medium");
  let questionCount = $state(DEFAULT_QUESTIONS);
  let gridThemes = $state(GRID_THEMES_MAX);
  let gridPrices = $state(GRID_PRICES_MIN);
  // How many columns the last grid came with, for its preview.
  let gridDrawn = $state(0);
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
  const formats = $derived([
    { value: "questions", label: m.new_quiz_format_questions() },
    { value: "grid", label: m.new_quiz_format_grid() },
  ]);
  const isGrid = $derived(format === "grid");
  const themesMax = $derived(isGrid ? gridThemes : ROW_THEMES_MAX);
  const topic = $derived(themes.length > 0 ? themes.join(", ") : m.room_new_quiz_title());
  const saving = $derived(createPack.isRunning || loadPack.isRunning || startSession.isRunning);
  // A grid's open columns are filled by AI, so it needs no theme; questions in a row need one.
  const canGenerate = $derived((isGrid || themes.length > 0) && !making);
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

  function chooseFormat(value: string) {
    format = value === "grid" ? "grid" : "questions";
    themes = themes.slice(0, themesMax);
  }

  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

  function setGridThemes(next: number) {
    gridThemes = next;
    themes = themes.slice(0, next);
  }

  // One part of the quiz; the sheet shows no cover, so the server draws none. The chosen themes
  // share the questions evenly.
  async function askPart(count: number): Promise<PartOutcome<QuizQuestion>> {
    const exit = await generate.trigger({
      params: { code: room.code },
      payload: {
        config: {
          primaryTheme: `${themesTopic(themes)}${themes.length > 1 ? m.new_quiz_even_split() : ""}`,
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
  async function makeQuestions(fresh: boolean) {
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

  // The board generator's smallest board has two themes.
  const MIN_DRAWN_THEMES = 2;

  // One board of `count` themes × the grid's prices from the board generator, as its themes.
  async function drawThemes(topic: string, count: number) {
    const difficultyWords = m.new_pack_difficulty_words({ difficulty: difficultyName });
    const exit = await generateGrid.trigger({
      payload: {
        gameId: "board",
        topic: `${topic} (${difficultyWords})`.slice(0, 200),
        language: locale,
        board: {
          rounds: 1,
          themes: Math.max(MIN_DRAWN_THEMES, count),
          questions: gridPrices,
          final: false,
        },
      },
    });
    if (Exit.isFailure(exit)) return null;
    const content = exit.value.content;
    if (!("set" in content)) return null;
    return content.set.rounds.flatMap((round) => round.themes);
  }

  // A topic grid in exactly the shape the host set: what the generator drew, cut to N themes ×
  // M prices; a column it left short is asked for once more, as a theme of its own.
  async function makeGrid() {
    const drawn = await drawThemes(themesTopic(themes, gridThemes), gridThemes);
    if (drawn === null) {
      failed = true;
      return;
    }
    let grid = fitGrid(drawn, gridThemes, gridPrices);
    if (grid.missing > 0) {
      const taken = grid.themes.map((theme) => theme.title).join("; ");
      const more = await drawThemes(m.new_quiz_more_themes({ count: grid.missing, taken }), grid.missing);
      if (more !== null) grid = fitGrid([...grid.themes, ...more], gridThemes, gridPrices);
    }
    gridDrawn = grid.themes.length;
    questions = gridQuestionsOf(grid.themes, difficulty);
  }

  async function makeQuiz(fresh = false) {
    if (!canGenerate) return;
    if (!isGrid) {
      await makeQuestions(fresh);
      return;
    }
    failed = false;
    making = true;
    await makeGrid();
    making = false;
  }

  // The questions become an ordinary pack in the host's library, so the room loads it the way
  // it loads any pack, and the host finds it there afterwards.
  async function savePack() {
    if (!questions) return null;
    const exit = await createPack.trigger({
      payload: {
        gameId: "quiz",
        title: topic.slice(0, TITLE_MAX),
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
    const round = { gameId: "quiz" as const, settings: { topicGrid: isGrid } };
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

{#snippet stepper(
  label: string,
  value: number,
  min: number,
  max: number,
  set: (next: number) => void,
)}
  <div class="count">
    <span class="group__label">{label}</span>
    <div class="count__stepper">
      <Button
        size="icon"
        variant="secondary"
        aria-label={`${label} −`}
        disabled={value <= min}
        onclick={() => set(clamp(value - 1, min, max))}
      >
        <Minus aria-hidden="true" />
      </Button>
      <output class="count__value" aria-live="polite">{value}</output>
      <Button
        size="icon"
        variant="secondary"
        aria-label={`${label} +`}
        disabled={value >= max}
        onclick={() => set(clamp(value + 1, min, max))}
      >
        <Plus aria-hidden="true" />
      </Button>
    </div>
  </div>
{/snippet}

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
  <Dialog.Content size="md" closeLabel={m.ui_close()} class="new-quiz-sheet">
    {#if questions}
      <Dialog.Header>
        <Dialog.Title>{topic}</Dialog.Title>
        <Dialog.Description>
          {isGrid
            ? m.new_pack_board_meta({
                themes: gridDrawn,
                prices: gridPrices,
                difficulty: difficultyName,
              })
            : m.room_new_quiz_preview_meta({
                count: questions.length,
                difficulty: difficultyName,
              })}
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
            <span class="group__label">{m.new_quiz_format()}</span>
            <SegmentedControl
              options={formats}
              value={format}
              width="fill"
              label={m.new_quiz_format()}
              onValueChange={chooseFormat}
            />
          </div>
          <ThemePicker
            suggestions={topics}
            selected={themes}
            max={themesMax}
            exact={isGrid ? gridThemes : undefined}
            onChange={(next) => (themes = next)}
          />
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
          {#if isGrid}
            {@render stepper(m.new_pack_themes(), gridThemes, GRID_THEMES_MIN, GRID_THEMES_MAX, setGridThemes)}
            {@render stepper(m.new_pack_prices(), gridPrices, GRID_PRICES_MIN, GRID_PRICES_MAX, (next) => {
              gridPrices = next;
            })}
          {:else}
            {@render stepper(m.room_new_quiz_count(), questionCount, MIN_QUESTIONS, MAX_QUESTIONS, (next) => {
              questionCount = next;
            })}
          {/if}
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
  /* On a phone the sheet keeps one height from form to preview, so its top and its footer
     never move; only the body scrolls. */
  @media (max-width: 479px) {
    :global(.ui-dialog.new-quiz-sheet) {
      height: 88svh;
    }
  }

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
