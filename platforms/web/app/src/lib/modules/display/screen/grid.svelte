<script lang="ts">
  import type { GridCell, GridColumn, Standings } from "@partyround/game-sdk/screen";
  import {
    boardRows,
    rankedRows,
    stageColors,
    standingsBoard,
    type Seats,
  } from "@partyround/display-model";
  import StageText from "../kit/stage-text.svelte";
  import StandingPill from "../kit/standing-pill.svelte";

  // Compact pills, so a full table of contestants fits beside the board at 1080p.
  const STANDING_HEIGHT = 64;

  type Props = {
    columns: ReadonlyArray<GridColumn>;
    standings?: Standings | undefined;
    seats: Seats;
  };
  let { columns, standings, seats }: Props = $props();

  const rows = $derived(
    standings === undefined ? [] : rankedRows(boardRows(standingsBoard(standings, seats))),
  );

  const backgroundOf = (cell: GridCell) => {
    if (cell.state === "picked") return stageColors.cream;
    if (cell.state === "played") return "transparent";
    return stageColors.card;
  };

  const borderOf = (cell: GridCell) =>
    cell.state === "picked" ? stageColors.gold : stageColors.cardBorder;
</script>

<!-- Columns of cells under their titles; spent cells stay as empty slots and the one in play
     lights up. The scores, when given, stand beside the board. -->
<div class="board">
  <div class="grid">
    {#each columns as column, index (`${column.title}-${index}`)}
      <div class="column">
        <div class="title">
          <StageText role="body" color={stageColors.text} lines={2}>{column.title}</StageText>
        </div>
        {#each column.cells as cell, row (row)}
          <div
            class="cell"
            style="background: {backgroundOf(cell)}; border-color: {borderOf(cell)}"
          >
            {#if cell.state !== "played"}
              <StageText
                role="title"
                color={cell.state === "picked" ? stageColors.ink : stageColors.gold}
              >
                {cell.label}
              </StageText>
            {/if}
          </div>
        {/each}
      </div>
    {/each}
  </div>
  {#if rows.length > 0}
    <div class="standings">
      {#each rows as row (row.id)}
        <StandingPill {row} height={STANDING_HEIGHT} />
      {/each}
    </div>
  {/if}
</div>

<style>
  .board {
    display: flex;
    flex: 1;
    gap: 40px;
    min-height: 0;
  }

  .grid {
    display: flex;
    flex: 1;
    gap: 16px;
    min-width: 0;
  }

  .column {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .title {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 96px;
    text-align: center;
  }

  .cell {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    min-height: 0;
    border: 2px solid;
    border-radius: 24px;
  }

  /* Starts level with the first row of cells, under the column titles. */
  .standings {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 12px;
    width: 400px;
    padding-top: 108px;
  }
</style>
