<script lang="ts">
  import { SvelteSet } from "svelte/reactivity";
  import type { PackQuestion } from "@partyround/game-quiz";
  import { Section } from "@partyround/ui/section";
  import * as m from "$lib/paraglide/messages";
  import OutlineQuestion from "./outline-question.svelte";
  import { outlineOf } from "./question-outline";

  type Props = { questions: ReadonlyArray<PackQuestion> };

  let { questions }: Props = $props();

  const outline = $derived(outlineOf(questions));
  const showRounds = $derived(outline.length > 1);
  // Which answers the reader opened; every answer starts hidden on each visit.
  const opened = new SvelteSet<string>();

  function toggle(questionId: string) {
    if (opened.has(questionId)) opened.delete(questionId);
    else opened.add(questionId);
  }
</script>

<div class="pack-questions">
  <p class="pack-questions__hint">{m.library_questions_hint()}</p>
  {#each outline as round (round.round)}
    <div class="pack-questions__round">
      {#if showRounds}
        <h2 class="pack-questions__round-title">
          {m.library_questions_round({ number: round.round })}
        </h2>
      {/if}
      {#each round.themes as theme (theme.theme ?? "")}
        <Section
          title={theme.theme ?? (round.themes.length > 1 ? m.library_questions_no_theme() : undefined)}
          level={showRounds ? 3 : 2}
          body="list"
        >
          <div class="pack-questions__list">
            {#each theme.questions as question (question.id)}
              <OutlineQuestion
                {question}
                open={opened.has(question.id)}
                onToggle={() => toggle(question.id)}
              />
            {/each}
          </div>
        </Section>
      {/each}
    </div>
  {/each}
</div>

<style>
  .pack-questions,
  .pack-questions__round {
    display: grid;
    gap: var(--space-4);
    min-width: 0;
  }

  .pack-questions__hint {
    color: var(--color-foreground-muted);
  }

  .pack-questions__round-title {
    font-size: var(--text-title-2);
    font-weight: var(--text-title-2--font-weight);
    line-height: var(--text-title-2--line-height);
  }

  /* The first row sits right under the theme: the section's own gap already parts them. */
  .pack-questions__list > :global(:first-child) {
    padding-top: 0;
    border-top: none;
  }
</style>
