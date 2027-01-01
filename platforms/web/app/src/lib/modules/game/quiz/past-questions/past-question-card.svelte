<script lang="ts">
  import type { ReviewEntry } from "@partyround/game-quiz";
  import { Row, RowList } from "@partyround/ui/row";
  import { Score } from "@partyround/ui/score";
  import { Section } from "@partyround/ui/section";
  import * as m from "$lib/paraglide/messages";
  import { rightSidesOf, verdictOfEntry } from "./past-questions";

  /** A question already shown: its answer, the viewer's own, and who got it right. */
  let { entry }: { entry: ReviewEntry } = $props();

  const verdict = $derived(verdictOfEntry(entry));
  const right = $derived(rightSidesOf(entry));
  const asTeam = $derived(
    (verdict._tag === "Right" || verdict._tag === "Wrong") && verdict.asTeam,
  );
  const points = $derived(
    verdict._tag === "Right" ? m.game_quiz_reveal_points({ points: verdict.points }) : "0",
  );
</script>

<Section level={3} variant="plain" class="past-question-card">
  <div class="past-question">
    <span class="past-question__eyebrow">
      {m.game_history_round_question({ round: entry.round, number: entry.number })}
    </span>
    <p class="past-question__text">{entry.reveal.question.question}</p>
  </div>
  <RowList>
    <Row title={m.game_history_answer()} detail={entry.reveal.correctLabels.join(" / ")} wrapDetail />
    {#if verdict._tag !== "Watching"}
      <Row
        title={asTeam ? m.game_history_team_answer() : m.game_history_your_answer()}
        detail={entry.reveal.viewerOutcome?.given ?? m.game_quiz_reveal_no_answer()}
        wrapDetail
      >
        {#snippet trailing()}
          <span class={["past-question__points", { "is-right": verdict._tag === "Right" }]}>
            <Score value={points} />
          </span>
        {/snippet}
      </Row>
    {/if}
    <Row
      title={m.game_history_right_by()}
      detail={right.length > 0 ? right.join(", ") : m.game_history_nobody_right()}
      wrapDetail
    />
  </RowList>
  {#if entry.reveal.explanation}
    <p class="past-question__explanation">{entry.reveal.explanation}</p>
  {/if}
</Section>

<style>
  .past-question {
    display: grid;
    gap: var(--space-1);
  }

  .past-question__eyebrow {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-caption--line-height);
  }

  /* The question whole, however long: it wraps between words, never inside one. */
  .past-question__text {
    margin: 0;
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body--line-height);
    overflow-wrap: break-word;
    hyphens: manual;
  }

  /* The question, its answers and names are titles, not running text: they break between words,
     never inside one. The explanation below them hyphenates as running text does. */
  :global(.past-question-card li) {
    hyphens: manual;
  }

  .past-question__explanation {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
    overflow-wrap: break-word;
  }

  .past-question__points {
    font-weight: var(--font-weight-semibold);
  }

  .past-question__points.is-right {
    color: var(--color-success);
  }
</style>
