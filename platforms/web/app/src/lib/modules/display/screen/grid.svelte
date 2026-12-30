<script lang="ts">
  import type { GridCell, GridColumn, Standings } from "@partyround/game-sdk/screen";
  import {
    boardRows,
    rankedRows,
    stageColors,
    standingsBoard,
    type Seats,
  } from "@partyround/display-model";
  import { gridCellKey } from "@partyround/game-sdk";
  import { useGridPicks } from "../kit/grid-picks";
  import StageText from "../kit/stage-text.svelte";
  import StandingPill from "../kit/standing-pill.svelte";
  import { materialCss } from "../kit/material";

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

  const picksOf = useGridPicks();
  // Each cell with the host's pick for it, when it is open and the host may pick it here.
  const pickedColumns = $derived.by(() => {
    const picks = picksOf();
    return columns.map((column, index) => ({
      title: column.title,
      cells: column.cells.map((cell, row) => ({
        cell,
        pick: cell.state === "open" ? picks(gridCellKey(index, row)) : null,
      })),
    }));
  });

  const backgroundOf = (cell: GridCell) => {
    if (cell.state === "picked") return stageColors.cream;
    if (cell.state === "played") return stageColors.cardSunken;
    return stageColors.card;
  };

  const shadowOf = (cell: GridCell) => {
    if (cell.state === "picked") return materialCss("face");
    if (cell.state === "played") return "none";
    return materialCss("surface");
  };
</script>

<!-- Columns of cells under their titles; spent cells stay as empty slots and the one in play
     lights up. The scores, when given, stand beside the board. -->
<div class="board">
  <div class="grid">
    {#each pickedColumns as column, index (`${column.title}-${index}`)}
      <div class="column">
        <div class="title">
          <StageText role="body" color={stageColors.text} lines={2}>{column.title}</StageText>
        </div>
        {#each column.cells as { cell, pick }, row (row)}
          {#if pick === null}
            <div
              class="cell"
              style="background: {backgroundOf(cell)}; box-shadow: {shadowOf(cell)}"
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
          {:else}
            <!-- The host picks this cell with Enter or the remote's OK; arrows move between cells. -->
            <button
              type="button"
              class="cell pick"
              data-remote
              aria-label={pick.label}
              style="--cell-bg: {backgroundOf(cell)}; --cell-shadow: {shadowOf(cell)};
                --cell-lift: {materialCss('face')};
                --cell-focus: {stageColors.text}; --cell-ink: {stageColors.ink};
                --cell-gold: {stageColors.gold}"
              onclick={pick.onPick}
            >
              <span class="pick-label">{cell.label}</span>
            </button>
          {/if}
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
    border: 0;
    border-radius: 24px;
  }

  .pick {
    color: var(--cell-gold);
    font: 700 56px/1 -apple-system, BlinkMacSystemFont, "Inter Variable", system-ui, sans-serif;
    background: var(--cell-bg);
    box-shadow: var(--cell-shadow);
    cursor: pointer;
    transition: transform 160ms ease;
  }

  .pick:focus,
  .pick:focus-visible {
    color: var(--cell-ink);
    background: var(--cell-focus);
    box-shadow: var(--cell-lift);
    outline: none;
    transform: scale(1.06);
  }

  @media (prefers-reduced-motion: reduce) {
    .pick {
      transition: none;
    }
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
