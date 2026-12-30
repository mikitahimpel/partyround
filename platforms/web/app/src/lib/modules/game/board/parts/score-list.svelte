<script lang="ts">
  import type { ScoreLine } from "@partyround/game-board";
  import { Badge } from "@partyround/ui/badge";
  import { totalPoints } from "@partyround/display-model";
  import { Section } from "@partyround/ui/section";
  import * as m from "$lib/paraglide/messages";

  type Props = { scores: ReadonlyArray<ScoreLine> };

  let { scores }: Props = $props();
</script>

<Section title={m.game_board_scores()} level={3} body="list">
  <ol class="scores">
    {#each scores as line (line.player.id)}
      <li class={["score", line.player.isYou && "is-you"]}>
        <span class="score__name">
          {line.player.name}
          {#if line.player.isYou}<span class="score__you">({m.game_board_you()})</span>{/if}
        </span>
        {#if line.inControl}<Badge variant="accent">{m.game_board_in_control()}</Badge>{/if}
        <span class={["score__points", line.points < 0 && "is-negative"]}>{totalPoints(line.points)}</span>
      </li>
    {/each}
  </ol>
</Section>

<style>
  .scores {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .score {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: var(--row-height);
    padding: 0 var(--card-padding);
    border-top: 1px solid var(--color-border);
  }

  .score:first-child {
    border-top: 0;
  }

  .score__name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .score.is-you .score__name {
    font-weight: var(--font-weight-semibold);
  }

  .score__you {
    margin-left: var(--space-1);
    color: var(--color-foreground-muted);
    font-weight: var(--font-weight-regular);
  }

  .score__points {
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
  }

  .score__points.is-negative {
    color: var(--color-danger-text);
  }
</style>
