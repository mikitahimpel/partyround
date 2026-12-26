<script lang="ts" module>
  export interface ScoreEntry {
    userId?: string;
    name: string;
    score: number;
    correctCount: number;
    totalCount: number;
  }
</script>

<script lang="ts">
  import * as Card from "@partyround/ui/card";
  import { PlayerAvatar } from "@partyround/ui/avatar";
  import { Badge } from "@partyround/ui/badge";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    entries: ReadonlyArray<ScoreEntry>;
    title?: string;
    /** Marks the viewer's own row. */
    viewerId?: string;
  };
  let { entries, title = m.game_quiz_scoreboard_title(), viewerId }: Props = $props();

  const sorted = $derived([...entries].sort((a, b) => b.score - a.score));
  const subtitle = $derived(m.game_quiz_scoreboard_subtitle({ count: entries.length }));

  function isViewer(entry: ScoreEntry) {
    return viewerId !== undefined && entry.userId === viewerId;
  }
</script>

<Card.Root class="scoreboard">
  <Card.Header>
    <Card.Title>{title}</Card.Title>
    <Card.Description>{subtitle}</Card.Description>
  </Card.Header>
  <ol class="scoreboard__list" aria-label={title}>
    {#each sorted as entry, index (entry.userId ?? entry.name)}
      <li
        class={[
          "scoreboard__row",
          { "is-leader": index === 0, "is-viewer": isViewer(entry) },
        ]}
        data-testid="scoreboard-entry"
      >
        <span class="scoreboard__rank">{index + 1}</span>
        <PlayerAvatar name={entry.name} size="sm" />
        <span class="scoreboard__who">
          <span class="scoreboard__name" title={entry.name}>{entry.name}</span>
          {#if isViewer(entry)}
            <Badge variant="neutral">{m.game_quiz_player_you()}</Badge>
          {/if}
        </span>
        <span class="scoreboard__correct">
          <span class="scoreboard__correct-long">
            {m.game_quiz_scoreboard_correct_long({
              correct: entry.correctCount,
              total: entry.totalCount,
            })}
          </span>
          <span class="scoreboard__correct-short" aria-hidden="true">
            {entry.correctCount}/{entry.totalCount}
          </span>
        </span>
        <span class="scoreboard__score">
          <strong>{entry.score}</strong> <span>{m.game_podium_points_suffix()}</span>
        </span>
      </li>
    {/each}
  </ol>
</Card.Root>

<style>
  /* The kit's CardDescription is a <p> and the app has no paragraph margin reset. */
  :global(.scoreboard [data-slot="card-description"]) {
    margin: 0;
  }

  :global(.scoreboard.card) {
    gap: var(--space-3);
    padding-bottom: var(--space-2);
    box-shadow: var(--shadow-xs);
  }

  .scoreboard__list {
    display: grid;
    margin: 0;
    padding: 0 var(--space-2);
    list-style: none;
  }

  .scoreboard__row {
    display: grid;
    grid-template-columns: var(--space-5) auto minmax(0, 1fr) auto auto;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--space-12);
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-md);
  }

  .scoreboard__row + .scoreboard__row {
    box-shadow: 0 -1px 0 var(--color-border);
  }

  .scoreboard__row.is-viewer {
    background: var(--color-fill);
    box-shadow: none;
  }

  .scoreboard__row.is-viewer + .scoreboard__row {
    box-shadow: none;
  }

  .scoreboard__rank {
    color: var(--color-foreground-subtle);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
    text-align: center;
  }

  .is-leader .scoreboard__rank {
    color: var(--color-accent-text);
  }

  .scoreboard__who {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
  }

  .scoreboard__name {
    overflow: hidden;
    color: var(--color-foreground);
    font-size: var(--text-body);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-body--line-height);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .scoreboard__correct {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .scoreboard__correct-short {
    display: none;
  }

  .scoreboard__score {
    min-width: 4.5rem;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-variant-numeric: tabular-nums;
    text-align: right;
    white-space: nowrap;
  }

  .scoreboard__score strong {
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    letter-spacing: var(--text-title-3--letter-spacing);
  }

  @media (max-width: 639px) {
    .scoreboard__row {
      gap: var(--space-2_5);
      padding-inline: var(--space-2);
    }

    .scoreboard__correct-long {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }

    .scoreboard__correct-short {
      display: inline;
    }

    .scoreboard__score {
      min-width: 3.5rem;
    }
  }
</style>
