<script lang="ts">
  import type { BoardCellState, BoardColumn } from "@partyround/game-sdk/screen";
  import { stageColors } from "@partyround/display-model";
  import StageText from "../kit/stage-text.svelte";

  let { columns }: { columns: ReadonlyArray<BoardColumn> } = $props();

  const looks: Record<BoardCellState, { background: string; border: string; color: string }> = {
    open: { background: stageColors.cream, border: "transparent", color: stageColors.ink },
    live: { background: stageColors.coral, border: "transparent", color: stageColors.text },
    played: {
      background: stageColors.cardSunken,
      border: stageColors.cardBorder,
      color: stageColors.textFaint,
    },
  };
</script>

<!-- A column per theme, a square per price; a played square stays as an empty dark tile. -->
<div class="board">
  {#each columns as column (column.title)}
    <div class="column">
      <div class="title">
        <StageText role="body" color={stageColors.textMuted} lines={1}>{column.title}</StageText>
      </div>
      {#each column.cells as cell (cell.id)}
        {const look = $derived(looks[cell.state])}
        <div class="cell" style="background: {look.background}; border-color: {look.border}">
          {#if cell.state !== "played"}
            <StageText role="title" color={look.color} lines={1}>{cell.label}</StageText>
          {/if}
        </div>
      {/each}
    </div>
  {/each}
</div>

<style>
  .board {
    display: flex;
    flex: 1;
    gap: 20px;
    min-height: 0;
  }

  .column {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }

  .title {
    text-align: center;
  }

  .cell {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    border: 2px solid;
    border-radius: 28px;
  }
</style>
