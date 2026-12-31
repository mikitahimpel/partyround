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

<!-- One grid on the phone for every game played on themes and values (Board, «Сетка тем»). -->
<div class="grid" style="--columns: {columns.length}">
  {#each columns as column (column.key)}
    <div class="grid__column">
      <h3 class="grid__theme"><span class="grid__theme-text">{column.title}</span></h3>
      {#each column.cells as cell (cell.key)}
        <button
          type="button"
          class={["grid__cell", { "is-played": cell.played, "is-picked": pickedKey === cell.key }]}
          aria-label={cell.label}
          disabled={disabled || cell.played}
          onclick={() => onPick(cell)}
        >
          {#if !cell.played}{cell.value}{/if}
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

  /* Every theme takes a two-line slot so the squares line up across columns, and sits at its
     foot, so a one-line theme doesn't float above its column. A long word hyphenates rather
     than splitting at any letter; a little inset keeps neighbouring themes apart. */
  .grid__theme {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    min-height: calc(2 * 1.25em);
    margin: 0;
    padding-inline: var(--space-0_5);
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: 600;
    line-height: 1.25;
    text-align: center;
  }

  .grid__theme-text {
    display: -webkit-box;
    overflow: hidden;
    text-wrap: balance;
    overflow-wrap: break-word;
    hyphens: auto;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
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

  /* A played tile keeps its place in the grid, finished and quiet: the same tile, faded. */
  .grid__cell.is-played {
    opacity: 0.4;
  }

  .grid__cell.is-picked {
    color: var(--color-accent-foreground);
    background: var(--color-accent);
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
