<script lang="ts">
  import type { Cell, Grid } from "@partyround/game-board";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    grid: Grid;
    canPick: boolean;
    disabled: boolean;
    onPick: (cell: Cell) => void;
  };

  let { grid, canPick, disabled, onPick }: Props = $props();
</script>

<!-- A theme to a row, so the board reads on a phone as well as on a laptop. -->
<div class="grid" role="grid" aria-label={m.game_board_round({ number: grid.round })}>
  {#each grid.themes as theme, themeIndex (themeIndex)}
    <div class="grid__row" role="row">
      <span class="grid__theme" role="rowheader">{theme.title}</span>
      {#each theme.cells as cell (cell.cell.row)}
        <span role="gridcell" class="grid__slot">
          {#if cell.played}
            <span class="grid__cell is-played" aria-hidden="true"></span>
          {:else}
            <button
              type="button"
              class="grid__cell"
              disabled={!canPick || disabled}
              aria-label={m.game_board_cell_label({ theme: theme.title, value: cell.value })}
              onclick={() => onPick(cell.cell)}
            >
              {cell.value}
            </button>
          {/if}
        </span>
      {/each}
    </div>
  {/each}
</div>

<style>
  .grid {
    display: grid;
    gap: var(--space-2);
  }

  .grid__row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) repeat(5, minmax(0, 1fr));
    gap: var(--space-1_5);
    align-items: stretch;
  }

  .grid__theme {
    display: flex;
    align-items: center;
    min-width: 0;
    overflow-wrap: break-word;
    hyphens: auto;
    font-size: var(--text-caption);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-caption--line-height);
  }

  .grid__slot {
    display: flex;
  }

  .grid__cell {
    flex: 1;
    min-height: var(--control-height-lg);
    color: var(--color-foreground);
    font: inherit;
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
    background: var(--color-surface);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--control-radius);
    cursor: pointer;
    transition: background var(--duration-fast) var(--ease-standard);
  }

  .grid__cell:enabled:hover {
    background: var(--color-fill);
  }

  .grid__cell:disabled {
    cursor: default;
  }

  .grid__cell.is-played {
    background: transparent;
    border-style: dashed;
    border-color: var(--color-border);
  }

  @media (min-width: 640px) {
    .grid__row {
      grid-template-columns: minmax(0, 1.6fr) repeat(5, minmax(0, 1fr));
    }

    .grid__theme {
      font-size: var(--text-callout);
    }
  }
</style>
