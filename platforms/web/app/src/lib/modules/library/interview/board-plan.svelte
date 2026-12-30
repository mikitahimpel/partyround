<script lang="ts">
  import type { BoardPackContent } from "@partyround/game-board";
  import { bidName, giftName } from "$lib/modules/game/board/name";
  import * as m from "$lib/paraglide/messages";
  import { valueAt, valueRange } from "../editor/board-set";

  type Props = { content: BoardPackContent };

  let { content }: Props = $props();

  const specialName = (special: "gift" | "bid") => (special === "gift" ? giftName() : bidName());
</script>

<div class="board-plan">
  {#each content.set.rounds as round, roundIndex (roundIndex)}
    <section class="board-plan__round">
      <h3 class="board-plan__label">
        {m.library_board_round_title({
          number: roundIndex + 1,
          values: valueRange(roundIndex, round.themes[0]?.questions.length ?? 0),
        })}
      </h3>
      {#each round.themes as theme, themeIndex (themeIndex)}
        <details class="board-plan__theme">
          <summary>{theme.title}</summary>
          <ol>
            {#each theme.questions as question, row (row)}
              <li>
                <span class="board-plan__value">{valueAt(roundIndex, row)}</span>
                <span>
                  {question.question}
                  <span class="board-plan__answer">{question.answer}</span>
                  {#if question.special}
                    <span class="board-plan__special">{specialName(question.special)}</span>
                  {/if}
                </span>
              </li>
            {/each}
          </ol>
        </details>
      {/each}
    </section>
  {/each}
  {#if content.set.final}
    <section class="board-plan__round">
      <h3 class="board-plan__label">{m.library_plan_board_final()} · {content.set.final.theme}</h3>
      <p class="board-plan__final">
        {content.set.final.question}
        <span class="board-plan__answer">{content.set.final.answer}</span>
      </p>
    </section>
  {/if}
</div>

<style>
  .board-plan {
    display: grid;
    gap: var(--space-5);
  }

  .board-plan__round {
    display: grid;
    gap: var(--space-2);
  }

  .board-plan__label {
    margin: 0;
    font-size: var(--text-callout);
    font-weight: var(--font-weight-semibold);
  }

  .board-plan__theme summary {
    cursor: pointer;
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
  }

  .board-plan__theme ol {
    display: grid;
    gap: var(--space-1_5);
    margin: var(--space-2) 0 0;
    padding: 0;
    list-style: none;
  }

  .board-plan__theme li {
    display: grid;
    grid-template-columns: 3rem minmax(0, 1fr);
    gap: var(--space-2);
    font-size: var(--text-callout);
  }

  .board-plan__value {
    color: var(--color-foreground-muted);
    font-variant-numeric: tabular-nums;
  }

  .board-plan__answer {
    display: block;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }

  .board-plan__special {
    display: inline-block;
    margin-top: var(--space-1);
    padding: 0 var(--space-1_5);
    font-size: var(--text-caption);
    background: var(--color-fill);
    border-radius: var(--control-radius);
  }

  .board-plan__final {
    margin: 0;
    font-size: var(--text-callout);
  }
</style>
