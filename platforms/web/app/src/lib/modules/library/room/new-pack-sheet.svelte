<script lang="ts">
  import { Exit } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { Minus, Plus, RotateCcw, Sparkles } from "@lucide/svelte";
  import { getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import {
    createPackAtom,
    generatePackAtom,
    roomAtom,
    startSessionAtom,
  } from "@partyround/client-session";
  import type { GeneratedPack } from "@partyround/protocol-library";
  import type { Room } from "@partyround/schema";
  import { Button } from "@partyround/ui/button";
  import * as Dialog from "@partyround/ui/dialog";
  import { Input } from "@partyround/ui/input";
  import { SegmentedControl } from "@partyround/ui/segmented-control";
  import { toast } from "@partyround/ui/toast";
  import { causeMessage } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";
  import { packTopicsFor } from "./new-pack-topics";
  import { themesTopic } from "./new-quiz";
  import ThemePicker from "./theme-picker.svelte";

  type Game = "board" | "who-am-i";

  type Props = {
    room: Room;
    /** The game the new pack is for: a board of themes, or a deck of roles. */
    game: Game;
    open?: boolean;
  };

  let { room, game, open = $bindable(false) }: Props = $props();

  // A board the room plays in one sitting: one round of themes × prices, no final. The game
  // takes 2–6 of each; five by five is its classic board.
  const BOARD_MIN = 2;
  const BOARD_MAX = 6;
  const BOARD_DEFAULT = 5;
  // The generator fills 3–30 items in one call; two dozen roles seat any party twice over.
  const ROLES_MIN = 3;
  const ROLES_MAX = 30;
  const ROLES_DEFAULT = 24;
  // A pack's title holds 80 characters; a longer theme is cut for the title only.
  const TITLE_MAX = 80;
  // The preview shows this many themes or roles in full and counts the rest.
  const PREVIEW_COUNT = 6;

  type Difficulty = "easy" | "medium" | "hard";

  const registry = getAtomRegistry();
  const generate = useAtomAction(generatePackAtom);
  const createPack = useAtomAction(createPackAtom);
  const startSession = useAtomAction(startSessionAtom);

  const locale = getLocale();
  // svelte-ignore state_referenced_locally
  const topics = packTopicsFor(game, locale);

  // The first theme is chosen when the sheet opens, so its main action is ready at once.
  let topic = $state(topics[0] ?? "");
  // A board takes as many themes as it has columns; the chosen ones lead, AI fills the rest.
  let boardThemes = $state<ReadonlyArray<string>>(topics.slice(0, 1));
  let difficulty = $state<Difficulty>("medium");
  let themes = $state(BOARD_DEFAULT);
  let prices = $state(BOARD_DEFAULT);
  let roles = $state(ROLES_DEFAULT);
  let generated = $state<GeneratedPack | null>(null);

  const difficulties = $derived([
    { value: "easy", label: m.game_quiz_difficulty_easy() },
    { value: "medium", label: m.game_quiz_difficulty_medium() },
    { value: "hard", label: m.game_quiz_difficulty_hard() },
  ]);
  const difficultyName = $derived(
    difficulties.find((option) => option.value === difficulty)?.label ?? "",
  );
  const sheetTitle = $derived(
    game === "board" ? m.next_game_new_board() : m.next_game_new_roles(),
  );
  const busy = $derived(createPack.isRunning || startSession.isRunning);
  const title = $derived(
    game === "board" && boardThemes.length > 0 ? boardThemes.join(", ") : topic.trim(),
  );
  const canGenerate = $derived((game === "board" || topic.trim() !== "") && !generate.isRunning);
  const failed = $derived(AsyncResult.isFailure(generate.result));

  /** What the preview lists: a board's themes with their first question, or the role names. */
  // The generated pack's content does not narrow by its game id, so it is told apart by shape.
  const preview = $derived.by(() => {
    const content = generated?.content;
    if (content === undefined) return null;
    if ("set" in content) {
      const boardThemes = content.set.rounds.flatMap((round) => round.themes);
      return {
        meta: m.new_pack_board_meta({
          themes: boardThemes.length,
          prices: boardThemes[0]?.questions.length ?? 0,
          difficulty: difficultyName,
        }),
        items: boardThemes.map((theme) => ({
          title: theme.title,
          line: theme.questions[0]?.question ?? "",
        })),
      };
    }
    if ("roles" in content) {
      return {
        meta: m.new_pack_roles_meta({ count: content.roles.length }),
        items: content.roles.map((role) => ({ title: role.name, line: "" })),
      };
    }
    return null;
  });
  const shown = $derived(preview?.items.slice(0, PREVIEW_COUNT) ?? []);
  const hidden = $derived(Math.max(0, (preview?.items.length ?? 0) - PREVIEW_COUNT));

  function chooseDifficulty(value: string) {
    if (value === "easy" || value === "medium" || value === "hard") difficulty = value;
  }

  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

  // The library's generator takes a theme and a size; a board's difficulty rides in its theme,
  // the way the host would ask for it.
  function request() {
    const theme = topic.trim();
    if (game === "board") {
      return {
        gameId: game,
        topic: `${themesTopic(boardThemes, themes)} (${m.new_pack_difficulty_words({
          difficulty: difficultyName,
        })})`.slice(0, 200),
        language: locale,
        board: { rounds: 1, themes, questions: prices, final: false },
      };
    }
    return { gameId: game, topic: theme, language: locale, size: roles };
  }

  async function make() {
    if (!canGenerate) return;
    const exit = await generate.trigger({ payload: request() });
    if (Exit.isSuccess(exit)) generated = exit.value;
  }

  // The pack goes to the host's library first, so the room starts it the way it starts any
  // pack, and the host finds it there afterwards.
  async function savePack() {
    if (!generated) return null;
    const exit = await createPack.trigger({
      payload: {
        ...generated,
        title: (title || sheetTitle).slice(0, TITLE_MAX),
        language: locale,
        source: "ai",
      },
    });
    if (Exit.isFailure(exit)) {
      toast.error(causeMessage(exit.cause, m.library_request_failed()));
      return null;
    }
    return exit.value;
  }

  async function play() {
    const pack = await savePack();
    if (!pack) return;
    const exit = await startSession.trigger({
      params: { code: room.code },
      payload: { gameId: game, packId: pack.id },
    });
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
    generated = null;
  }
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

<Dialog.Root bind:open onOpenChange={(next) => (next ? null : (generated = null))}>
  <Dialog.Content size="md" closeLabel={m.ui_close()} class="new-pack-sheet">
    {#if preview}
      <Dialog.Header>
        <Dialog.Title>{title || sheetTitle}</Dialog.Title>
        <Dialog.Description>{preview.meta}</Dialog.Description>
      </Dialog.Header>
      <Dialog.Body>
        {#if game === "board"}
          <ol class="preview">
            {#each shown as item (item.title)}
              <li class="preview__item">
                <p class="preview__title">{item.title}</p>
                <p class="preview__line">{item.line}</p>
              </li>
            {/each}
          </ol>
        {:else}
          <ul class="roles">
            {#each shown as item (item.title)}
              <li class="roles__name">{item.title}</li>
            {/each}
          </ul>
        {/if}
        {#if hidden > 0}
          <p class="preview__more">{m.new_pack_more({ count: hidden })}</p>
        {/if}
        <Button
          variant="ghost"
          class="preview__again"
          disabled={generate.isRunning || busy}
          onclick={make}
        >
          <RotateCcw aria-hidden="true" />
          {#if generate.isRunning}
            {m.new_pack_making()}
          {:else}
            {game === "who-am-i" ? m.new_pack_other_roles() : m.room_new_quiz_again()}
          {/if}
        </Button>
      </Dialog.Body>
      <Dialog.Footer class="new-pack__footer">
        <Button variant="secondary" size="lg" disabled={busy} onclick={keep}>
          {m.room_new_quiz_to_library()}
        </Button>
        <Button size="lg" disabled={busy || generate.isRunning} onclick={play}>
          {m.room_new_quiz_play()}
        </Button>
      </Dialog.Footer>
    {:else}
      <Dialog.Header>
        <Dialog.Title>{sheetTitle}</Dialog.Title>
      </Dialog.Header>
      <Dialog.Body>
        <form
          id="new-pack-form"
          class="form"
          onsubmit={(event) => {
            event.preventDefault();
            void make();
          }}
        >
          {#if game === "board"}
            <ThemePicker
              suggestions={topics}
              selected={boardThemes}
              max={themes}
              exact={themes}
              onChange={(next) => (boardThemes = next)}
            />
          {:else}
          <div class="group">
            <span class="group__label" id="new-pack-topics">{m.room_new_quiz_topics()}</span>
            <div class="chips" role="group" aria-labelledby="new-pack-topics">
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
            <span class="group__label">
              {m.new_pack_roles_theme()}
            </span>
            <Input
              bind:value={topic}
              placeholder={m.game_quiz_config_theme_placeholder()}
              required
            />
          </label>
          {/if}
          {#if game === "board"}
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
            {@render stepper(m.new_pack_themes(), themes, BOARD_MIN, BOARD_MAX, (next) => {
              themes = next;
              boardThemes = boardThemes.slice(0, next);
            })}
            {@render stepper(m.new_pack_prices(), prices, BOARD_MIN, BOARD_MAX, (next) => {
              prices = next;
            })}
          {:else}
            {@render stepper(m.new_pack_roles_count(), roles, ROLES_MIN, ROLES_MAX, (next) => {
              roles = next;
            })}
          {/if}
          {#if failed && !generate.isRunning}
            <p class="form__error" role="alert">{m.game_quiz_config_error()}</p>
          {/if}
        </form>
      </Dialog.Body>
      <Dialog.Footer class="new-pack__footer">
        <Button type="submit" form="new-pack-form" size="lg" disabled={!canGenerate}>
          <Sparkles aria-hidden="true" />
          {generate.isRunning ? m.new_pack_making() : m.room_new_quiz_make()}
        </Button>
      </Dialog.Footer>
    {/if}
  </Dialog.Content>
</Dialog.Root>

<style>
  /* On a phone the sheet keeps one height from form to preview, so its top and its footer
     never move; only the body scrolls. */
  @media (max-width: 479px) {
    :global(.ui-dialog.new-pack-sheet) {
      height: 88svh;
    }
  }

  /* The sheet's actions span its foot at the docked bar's button height: one full-width
     primary, or a quieter secondary beside it. */
  :global(.new-pack__footer) {
    flex-wrap: nowrap;
  }

  :global(.new-pack__footer > .btn) {
    --btn-height: var(--control-height-xl);
    flex: 1;
  }

  :global(.new-pack__footer > .btn.variant-default) {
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

  .preview__title {
    margin: 0;
    font-weight: var(--font-weight-semibold);
  }

  .preview__line {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }

  .roles {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .roles__name {
    padding: var(--space-2) var(--space-3);
    background: var(--color-surface-sunken);
    border-radius: var(--card-radius);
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
