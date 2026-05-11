<script lang="ts">
  import * as Card from "$lib/ui/components/card";
  import { Podium } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";

  interface ScoreEntry {
    name: string;
    score: number;
    correctCount: number;
    totalCount: number;
  }

  type Props = {
    entries: ReadonlyArray<ScoreEntry>;
    title?: string;
  };
  let { entries, title = m.game_quiz_scoreboard_title() }: Props = $props();

  const sorted = $derived([...entries].sort((a, b) => b.score - a.score));
  const playerCount = $derived(entries.length);

  const answerLabel = (entry: ScoreEntry) =>
    m.game_quiz_scoreboard_correct_long({ correct: entry.correctCount, total: entry.totalCount });
  const subtitle = $derived(m.game_quiz_scoreboard_subtitle({ count: playerCount }));
</script>

<Podium entries={entries} />

<Card.Root class="scoreboard-card mx-auto w-full max-w-2xl">
  <Card.Header class="scoreboard-card__header">
    <div class="scoreboard-card__header-copy">
      <Card.Title>{title}</Card.Title>
      <p>{subtitle}</p>
    </div>
  </Card.Header>
  <Card.Content class="min-w-0">
    <div class="scoreboard-table" role="table" aria-label={title}>
      <div class="scoreboard-table__row scoreboard-table__row--head" role="row">
        <span role="columnheader">{m.game_quiz_scoreboard_column_rank()}</span>
        <span role="columnheader">{m.game_quiz_scoreboard_column_player()}</span>
        <span role="columnheader">{m.game_quiz_scoreboard_column_correct()}</span>
        <span role="columnheader">{m.game_quiz_scoreboard_column_points()}</span>
      </div>
      {#each sorted as entry, i}
        <div
          class="scoreboard-table__row {i === 0 ? 'scoreboard-table__row--leader' : ''}"
          data-testid="scoreboard-entry"
          role="row"
        >
          <span class="scoreboard-table__rank" role="cell">{i + 1}</span>
          <span class="scoreboard-table__name" role="cell" title={entry.name}>{entry.name}</span>
          <span class="scoreboard-table__metric scoreboard-table__metric--answers" role="cell">
            <span class="scoreboard-table__metric-long">{answerLabel(entry)}</span>
            <span class="scoreboard-table__metric-short">
              {entry.correctCount}/{entry.totalCount}
            </span>
          </span>
          <span class="scoreboard-table__metric scoreboard-table__metric--points" role="cell">
            {m.game_quiz_scoreboard_points({ score: entry.score })}
          </span>
        </div>
      {/each}
    </div>
  </Card.Content>
</Card.Root>
