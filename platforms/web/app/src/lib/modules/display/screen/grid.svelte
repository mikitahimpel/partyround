<script lang="ts">
  import type { GridCell, GridColumn } from "@partyround/game-sdk/screen";
  import { stageColors } from "@partyround/display-model";
  import { useGridPicks } from "../kit/grid-picks";
  import StageText from "../kit/stage-text.svelte";

  let { columns }: { columns: ReadonlyArray<GridColumn> } = $props();

  const picksOf = useGridPicks();
  const pickAt = (cell: GridCell, column: number, row: number) =>
    cell.state === "open" ? picksOf()(`${column}:${row}`) : null;

  const backgroundOf = (cell: GridCell) => {
    if (cell.state === "picked") return stageColors.cream;
    if (cell.state === "played") return "transparent";
    return stageColors.card;
  };

  const borderOf = (cell: GridCell) =>
    cell.state === "picked" ? stageColors.gold : stageColors.cardBorder;
</script>

<!-- Columns of cells under their titles; spent cells stay as empty slots and the one in play
     lights up. -->
<div class="grid">
  {#each columns as column, index (`${column.title}-${index}`)}
    <div class="column">
      <div class="title">
        <StageText role="body" color={stageColors.text} lines={2}>{column.title}</StageText>
      </div>
      {#each column.cells as cell, row (row)}
        {@const pick = pickAt(cell, index, row)}
        {#if pick === null}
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
        {:else}
          <!-- The host picks this cell with Enter or the remote's OK; arrows move between cells. -->
          <button
            type="button"
            class="cell pick"
            data-remote
            aria-label={pick.label}
            style="--cell-bg: {backgroundOf(cell)}; --cell-border: {borderOf(cell)};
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

<style>
  .grid {
    display: flex;
    flex: 1;
    gap: 16px;
    min-height: 0;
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

  .pick {
    color: var(--cell-gold);
    font: 700 56px/1 -apple-system, BlinkMacSystemFont, "Inter Variable", system-ui, sans-serif;
    background: var(--cell-bg);
    border-color: var(--cell-border);
    cursor: pointer;
    transition: transform 160ms ease;
  }

  .pick:focus,
  .pick:focus-visible {
    color: var(--cell-ink);
    background: var(--cell-focus);
    border-color: var(--cell-focus);
    outline: none;
    transform: scale(1.06);
  }

  @media (prefers-reduced-motion: reduce) {
    .pick {
      transition: none;
    }
  }
</style>
