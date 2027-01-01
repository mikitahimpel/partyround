<script lang="ts">
  import type { BoardReviewEntry } from "@partyround/game-board";
  import { signedPoints } from "@partyround/display-model";
  import { Row, RowList } from "@partyround/ui/row";
  import { Score } from "@partyround/ui/score";
  import { Section } from "@partyround/ui/section";
  import * as m from "$lib/paraglide/messages";

  /** A cell already shown: its question, its answer and who answered it for how much. */
  let { entry }: { entry: BoardReviewEntry } = $props();
</script>

<Section level={3} variant="plain" class="past-cell-card">
  <div class="past-cell">
    <span class="past-cell__eyebrow">
      {m.game_history_board_cell({
        round: entry.round,
        theme: entry.theme,
        value: entry.value,
      })}
    </span>
    <p class="past-cell__text">{entry.question}</p>
  </div>
  <RowList>
    <Row title={m.game_history_answer()} detail={entry.answer} wrapDetail />
    {#each entry.attempts as attempt, index (index)}
      <Row title={attempt.player.name} class={attempt.player.isYou ? "is-you" : undefined}>
        {#snippet trailing()}
          <span class={["past-cell__points", { "is-right": attempt.points > 0 }]}>
            <Score value={signedPoints(attempt.points)} />
          </span>
        {/snippet}
      </Row>
    {:else}
      <Row title={m.game_history_no_attempts()} muted />
    {/each}
  </RowList>
</Section>

<style>
  .past-cell {
    display: grid;
    gap: var(--space-1);
  }

  .past-cell__eyebrow {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-caption--line-height);
    overflow-wrap: break-word;
  }

  /* The question whole, however long: it wraps between words, never inside one. */
  .past-cell__text {
    margin: 0;
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body--line-height);
    overflow-wrap: break-word;
    hyphens: manual;
  }

  /* Answers and names are titles, not running text: they break between words, never inside. */
  :global(.past-cell-card li) {
    hyphens: manual;
  }

  .past-cell__points {
    font-weight: var(--font-weight-semibold);
  }

  .past-cell__points.is-right {
    color: var(--color-success);
  }

  :global(.past-cell-card .is-you) {
    font-weight: var(--font-weight-semibold);
  }
</style>
