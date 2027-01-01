<script lang="ts">
  import type { TopicGridCell, TopicGridColumn } from "./topic-grid";

  type Props = {
    columns: ReadonlyArray<TopicGridColumn>;
    /** Locks every square, for another player's turn or while a pick is on its way. */
    disabled: boolean;
    /** The square just picked, lit until the question opens. */
    pickedKey?: string | null;
    onPick: (cell: TopicGridCell) => void;
  };

  let { columns, disabled, pickedKey = null, onPick }: Props = $props();
</script>

<!-- One grid on the phone for every game played on themes and values (Board, «Сетка тем»).
     A phone reads it by theme: each theme is a row, its full name over its values. A wider
     screen lays the themes out as columns, as the TV does. -->
<div class="grid" style="--columns: {columns.length}">
  {#each columns as column (column.key)}
    <div class="grid__column" style="--cells: {column.cells.length}">
      <h3 class="grid__theme" title={column.title}>
        <span class="grid__theme-text">{column.title}</span>
      </h3>
      {#each column.cells as cell (cell.key)}
        <button
          type="button"
          class={["grid__cell", { "is-played": cell.played, "is-picked": pickedKey === cell.key }]}
          aria-label={cell.label}
          disabled={disabled || cell.played}
          onclick={() => onPick(cell)}
        >
          <span class="grid__value">{cell.value}</span>
        </button>
      {/each}
    </div>
  {/each}
</div>

<style>
  /* The grid is the container its squares size their values against. Four tabular digits are
     about 2.6em wide; with room for an em-wide margin each side a square needs 4em, so its
     width over 4 is the largest size at which "1000" still sits clear inside it. */
  .grid {
    --grid-gap: var(--space-2);
    --cell-width: calc((100cqi - (var(--columns) - 1) * var(--grid-gap)) / var(--columns));
    --value-fit: calc(var(--cell-width) / 4);
    display: grid;
    grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
    gap: var(--grid-gap);
    container-type: inline-size;
  }

  .grid__column {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-auto-rows: min-content;
    gap: var(--grid-gap);
    min-width: 0;
  }

  /* As columns, every theme takes a three-line slot in a smaller size, so the squares line up
     across columns, and sits at its foot, so a short theme doesn't float above its column.
     Lines break between words, never with a hyphen inside one; the full name is in its title
     for a longer one. */
  .grid__theme {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    min-height: calc(3 * 1.2em);
    margin: 0;
    padding-inline: var(--space-0_5);
    color: var(--color-foreground-muted);
    font-size: var(--text-xs);
    font-weight: 600;
    line-height: 1.2;
    text-align: center;
  }

  .grid__theme-text {
    display: -webkit-box;
    overflow: hidden;
    text-wrap: balance;
    overflow-wrap: break-word;
    hyphens: manual;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
  }

  .grid__cell {
    display: grid;
    place-items: center;
    min-height: var(--control-height-lg);
    padding: 0;
    color: var(--color-foreground);
    font: inherit;
    font-size: min(var(--text-title-3), var(--value-fit));
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    background: var(--color-fill);
    border: 0;
    border-radius: var(--control-radius);
    cursor: pointer;
    transition:
      background-color var(--duration-fast) ease,
      transform var(--duration-fast) var(--ease-out);
  }

  @media (hover: hover) and (pointer: fine) {
    .grid__cell:hover:not(:disabled) {
      background: var(--color-fill-hover);
    }
  }

  .grid__cell:active:not(:disabled) {
    transform: scale(0.96);
  }

  .grid__cell:disabled {
    cursor: default;
  }

  /* A played tile keeps its place in the grid, finished and quiet: the same tile, faded, its
     value gone from a column and kept, dimmed, in a phone's row. */
  .grid__cell.is-played {
    opacity: 0.4;
  }

  .grid__cell.is-played .grid__value {
    visibility: hidden;
  }

  .grid__cell.is-picked {
    color: var(--color-accent-foreground);
    background: var(--color-accent);
  }

  /* A phone reads the board by theme: one row each, the theme's full name (two lines at most,
     at body size, from the row's leading edge) over a row of its values as capsules. */
  @media (max-width: 639px) {
    .grid {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-4);
    }

    .grid__column {
      --cell-width: calc((100cqi - (var(--cells) - 1) * var(--grid-gap)) / var(--cells));
      --value-fit: calc(var(--cell-width) / 4);
      grid-template-columns: repeat(var(--cells), minmax(0, 1fr));
    }

    .grid__theme {
      grid-column: 1 / -1;
      min-height: 0;
      padding-inline: 0;
      color: var(--color-foreground);
      font-size: var(--text-callout);
      line-height: var(--text-callout--line-height);
      text-align: start;
    }

    .grid__theme-text {
      text-wrap: pretty;
      -webkit-line-clamp: 2;
      line-clamp: 2;
    }

    .grid__cell {
      border-radius: var(--pill-radius);
    }

    .grid__cell.is-played .grid__value {
      visibility: visible;
    }
  }

  @media (min-width: 768px) {
    .grid {
      --grid-gap: var(--space-3);
    }

    .grid__cell {
      min-height: var(--space-16);
      font-size: min(var(--text-title-2), var(--value-fit));
    }
  }
</style>
