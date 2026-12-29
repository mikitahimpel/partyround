<script lang="ts">
  import type { GridCell, GridColumn } from "@partyround/game-sdk/screen";
  import { stageColors } from "@partyround/display-model";
  import StageText from "../kit/stage-text.svelte";

  let { columns }: { columns: ReadonlyArray<GridColumn> } = $props();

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
        <div class="cell" style="background: {backgroundOf(cell)}; border-color: {borderOf(cell)}">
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
</style>
