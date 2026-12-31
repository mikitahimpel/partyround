<script lang="ts">
  import { SvelteSet } from "svelte/reactivity";
  import type { PackQuestion } from "@partyround/game-quiz";
  import { Section } from "@partyround/ui/section";
  import * as m from "$lib/paraglide/messages";
  import OutlineQuestion from "./outline-question.svelte";
  import { outlineOf, type OutlineTheme } from "./question-outline";

  type Props = {
    questions: ReadonlyArray<PackQuestion>;
    /** "page": each theme is a card on the page, under the hint. "sheet": the sheet is the
        surface, so themes are headings that stay at the top of its scroll, and the sheet's own
        header carries the hint. */
    surface?: "page" | "sheet";
  };

  let { questions, surface = "page" }: Props = $props();

  const outline = $derived(outlineOf(questions));
  const showRounds = $derived(outline.length > 1);
  // Which answers the reader opened; every answer starts hidden on each visit.
  const opened = new SvelteSet<string>();

  function toggle(questionId: string) {
    if (opened.has(questionId)) opened.delete(questionId);
    else opened.add(questionId);
  }

  function titleOf(theme: OutlineTheme, themeCount: number) {
    if (theme.theme) return theme.theme;
    return themeCount > 1 ? m.library_questions_no_theme() : undefined;
  }
</script>

{#snippet questionList(theme: OutlineTheme)}
  <div class="pack-questions__list">
    {#each theme.questions as question (question.id)}
      <OutlineQuestion
        {question}
        open={opened.has(question.id)}
        onToggle={() => toggle(question.id)}
      />
    {/each}
  </div>
{/snippet}

<div class={["pack-questions", `is-${surface}`]}>
  {#if surface === "page"}
    <p class="pack-questions__hint">{m.library_questions_hint()}</p>
  {/if}
  {#each outline as round (round.round)}
    <div class="pack-questions__round">
      {#if showRounds}
        <h2 class="pack-questions__round-title">
          {m.library_questions_round({ number: round.round })}
        </h2>
      {/if}
      {#each round.themes as theme (theme.theme ?? "")}
        {#if surface === "page"}
          <Section title={titleOf(theme, round.themes.length)} level={showRounds ? 3 : 2}>{@render questionList(theme)}</Section>
        {:else}
          <section class="pack-questions__theme">
            {#if titleOf(theme, round.themes.length)}
              <header class="pack-questions__theme-header">
                <svelte:element this={showRounds ? "h3" : "h2"} class="pack-questions__theme-title">
                  {titleOf(theme, round.themes.length)}
                </svelte:element>
                <span class="pack-questions__count">
                  {m.pack_size_questions({ count: theme.questions.length })}
                </span>
              </header>
            {/if}
            {@render questionList(theme)}
          </section>
        {/if}
      {/each}
    </div>
  {/each}
</div>

<style>
  .pack-questions,
  .pack-questions__round,
  .pack-questions__theme {
    display: grid;
    gap: var(--space-4);
    min-width: 0;
  }

  .pack-questions.is-sheet,
  .is-sheet .pack-questions__round {
    gap: var(--space-8);
  }

  .pack-questions__hint {
    margin: 0;
    color: var(--color-foreground-muted);
  }

  .pack-questions__round-title {
    margin: 0;
    font-size: var(--text-title-2);
    font-weight: var(--text-title-2--font-weight);
    line-height: var(--text-title-2--line-height);
  }

  /* Questions are further apart than the parts of one question. */
  .pack-questions__list {
    display: grid;
    gap: var(--space-8);
    min-width: 0;
  }

  /* A theme's heading stays at the top of the sheet's scroll while its questions pass under. */
  .pack-questions__theme-header {
    position: sticky;
    z-index: 1;
    top: 0;
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-3);
    padding-block: var(--space-2);
    background: var(--color-surface-overlay);
  }

  .pack-questions__theme-title {
    margin: 0;
    font-size: var(--text-title-3);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-title-3--line-height);
  }

  .pack-questions__count {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-variant-numeric: tabular-nums;
  }
</style>
