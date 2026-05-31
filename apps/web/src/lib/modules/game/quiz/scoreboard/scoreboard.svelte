<script lang="ts">
  import * as Card from "$lib/ui/components/card";
  import { Podium } from "$lib/modules/game/core";
  import ScoreboardCard from "../scoreboard-card/scoreboard-card.svelte";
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
    m.game_quiz_scoreboard_correct_long({
      correct: entry.correctCount,
      total: entry.totalCount,
    });
  const subtitle = $derived(
    m.game_quiz_scoreboard_subtitle({ count: playerCount }),
  );
</script>

<Podium entries={entries} />

<ScoreboardCard class="scoreboard__card">
  <Card.Header class="scoreboard-card__header">
    <div class="scoreboard-card__header-copy">
      <Card.Title>{title}</Card.Title>
      <p>{subtitle}</p>
    </div>
  </Card.Header>
  <Card.Content class="scoreboard__content">
    <div class="scoreboard-table" role="table" aria-label={title}>
      <div
        class="scoreboard-table__row scoreboard-table__row--head"
        role="row"
      >
        <span role="columnheader">{m.game_quiz_scoreboard_column_rank()}</span>
        <span role="columnheader">{m.game_quiz_scoreboard_column_player()}</span>
        <span role="columnheader">{m.game_quiz_scoreboard_column_correct()}</span>
        <span role="columnheader">{m.game_quiz_scoreboard_column_points()}</span>
      </div>
      {#each sorted as entry, i}
        <div
          class="scoreboard-table__row {i === 0
            ? 'scoreboard-table__row--leader'
            : ''}"
          data-testid="scoreboard-entry"
          role="row"
        >
          <span class="scoreboard-table__rank" role="cell">{i + 1}</span>
          <span class="scoreboard-table__name" role="cell" title={entry.name}>
            {entry.name}
          </span>
          <span
            class="scoreboard-table__metric scoreboard-table__metric--answers"
            role="cell"
          >
            <span class="scoreboard-table__metric-long">{answerLabel(entry)}</span>
            <span class="scoreboard-table__metric-short">
              {entry.correctCount}/{entry.totalCount}
            </span>
          </span>
          <span
            class="scoreboard-table__metric scoreboard-table__metric--points"
            role="cell"
          >
            <strong>{entry.score}</strong>
            <span class="scoreboard-table__pts">{m.game_quiz_scoreboard_column_points()}</span>
          </span>
        </div>
      {/each}
    </div>
  </Card.Content>
</ScoreboardCard>

<style>
  :global(.scoreboard__card) {
    margin-left: auto;
    margin-right: auto;
    width: 100%;
    max-width: 42rem;
  }

  @media (min-width: 1024px) {
    :global(.scoreboard__card) {
      max-width: none;
    }
  }

  :global(.scoreboard__content) {
    min-width: 0;
  }

  .scoreboard-table {
    display: grid;
    overflow: hidden;
    background: #fff;
  }

  .scoreboard-table__row {
    display: grid;
    grid-template-columns: 2.55rem minmax(0, 1fr) minmax(6.2rem, auto) minmax(5rem, auto);
    gap: 0.75rem;
    align-items: center;
    min-height: 3.2rem;
    padding: 0.72rem 1rem;
    border-top: 1px solid rgba(16, 16, 20, 0.075);
  }

  .scoreboard-table__row:first-child {
    border-top: 0;
  }

  .scoreboard-table__row--head {
    min-height: 2.25rem;
    padding-block: 0.5rem;
    color: rgba(16, 16, 20, 0.46);
    font-size: 0.7rem;
    font-weight: 720;
    letter-spacing: 0;
    text-transform: uppercase;
    background: #fafafa;
  }

  .scoreboard-table__row--leader {
    background: linear-gradient(
      90deg,
      rgba(255, 154, 75, 0.08) 0%,
      rgba(255, 255, 255, 0) 70%
    );
    box-shadow: inset 3px 0 0 #ff9a4b;
  }

  .scoreboard-table__rank {
    color: rgba(16, 16, 20, 0.42);
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 1rem;
    font-weight: 680;
    font-variant-numeric: tabular-nums;
  }

  .scoreboard-table__row--leader .scoreboard-table__rank {
    color: #c2410c;
  }

  .scoreboard-table__name {
    min-width: 0;
    color: #101014;
    font-weight: 640;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .scoreboard-table__metric {
    justify-self: end;
    color: rgba(16, 16, 20, 0.58);
    font-size: 0.88rem;
    font-weight: 620;
    font-variant-numeric: tabular-nums;
    text-align: right;
    white-space: nowrap;
  }

  .scoreboard-table__metric-long {
    display: inline;
  }

  .scoreboard-table__metric-short {
    display: none;
  }

  .scoreboard-table__metric--points {
    display: inline-flex;
    align-items: baseline;
    gap: 0.3rem;
    color: #101014;
    font-weight: 760;
  }

  .scoreboard-table__metric--points strong {
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 1.1rem;
    font-weight: 680;
  }

  .scoreboard-table__pts {
    color: rgba(16, 16, 20, 0.42);
    font-size: 0.7rem;
    font-weight: 720;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  /* Desktop scoreboard: more breathing room, bigger numbers, sharper hierarchy */
  @media (min-width: 1024px) {
    .scoreboard-table__row {
      grid-template-columns: 3rem minmax(0, 1fr) minmax(7rem, auto) minmax(7rem, auto);
      gap: 1rem;
      min-height: 3.85rem;
      padding: 0.85rem 1.5rem;
    }

    .scoreboard-table__row--head {
      min-height: 2.45rem;
      padding-block: 0.65rem;
      font-size: 0.68rem;
    }

    .scoreboard-table__rank {
      font-size: 1.2rem;
    }

    .scoreboard-table__name {
      font-size: 1rem;
    }

    .scoreboard-table__metric {
      font-size: 0.94rem;
    }

    .scoreboard-table__metric--points strong {
      font-size: 1.55rem;
    }

    .scoreboard-table__row--leader .scoreboard-table__metric--points strong {
      font-size: 1.85rem;
      color: #c2410c;
    }
  }

  @media (max-width: 640px) {
    .scoreboard-table__row {
      grid-template-columns: 2rem minmax(0, 1fr) minmax(3.4rem, auto) minmax(4.5rem, auto);
      gap: 0.5rem;
      min-height: 3.05rem;
      padding: 0.66rem 0.75rem;
    }

    .scoreboard-table__row--head {
      font-size: 0.61rem;
    }

    .scoreboard-table__metric {
      font-size: 0.82rem;
    }

    .scoreboard-table__metric-long {
      display: none;
    }

    .scoreboard-table__metric-short {
      display: inline;
    }

    .scoreboard-table__metric--points strong {
      font-size: 1.05rem;
    }

    .scoreboard-table__pts {
      display: none;
    }
  }
</style>
