<script lang="ts">
  import type { ScoreLine } from "@partyround/game-board";
  import { Badge } from "@partyround/ui/badge";
  import { Score } from "@partyround/ui/score";
  import { totalPoints } from "@partyround/display-model";
  import { Row, RowList } from "@partyround/ui/row";
  import { Section } from "@partyround/ui/section";
  import * as m from "$lib/paraglide/messages";

  type Props = { scores: ReadonlyArray<ScoreLine> };
  let { scores }: Props = $props();
</script>

<!-- The standings as Rows: one height and one rhythm, the badges and the points on the trailing
     edge. -->
<Section title={m.game_board_scores()} level={3}>
  <RowList compact>
    {#each scores as line (line.player.id)}
      <Row title={line.player.name}>
        {#snippet trailing()}
          {#if line.player.isYou}<Badge variant="neutral">{m.game_player_list_you()}</Badge>{/if}
          {#if line.inControl}<Badge variant="accent">{m.game_board_in_control()}</Badge>{/if}
          <span class={["score__points", line.points < 0 && "is-negative"]}>
            <Score value={totalPoints(line.points)} />
          </span>
        {/snippet}
      </Row>
    {/each}
  </RowList>
</Section>

<style>
  .score__points {
    min-width: var(--space-10);
    font-weight: var(--font-weight-semibold);
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  .score__points.is-negative {
    color: var(--color-danger-text);
  }
</style>
