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
      <h3 class="grid__theme">{column.title}</h3>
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
  .grid {
    display: grid;
    grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
    gap: var(--space-2);
  }

  .grid__column {
    display: grid;
    grid-auto-rows: min-content;
    gap: var(--space-2);
    min-width: 0;
  }

  .grid__theme {
    display: -webkit-box;
    overflow: hidden;
    min-height: calc(2 * 1.25em);
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: 600;
    line-height: 1.25;
    text-align: center;
    overflow-wrap: anywhere;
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
    font-size: var(--text-title-3);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    background: var(--color-surface);
    border: 1px solid var(--color-border-strong);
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

  .grid__cell:focus-visible {
    outline: 2px solid var(--color-ring);
    outline-offset: 2px;
  }

  .grid__cell:disabled {
    cursor: default;
  }

  .grid__cell.is-played {
    background: var(--color-surface-sunken);
    border-color: var(--color-border);
  }

  .grid__cell.is-picked {
    color: var(--color-accent-foreground);
    background: var(--color-accent);
    border-color: var(--color-accent);
  }

  @media (min-width: 768px) {
    .grid {
      gap: var(--space-3);
    }

    .grid__column {
      gap: var(--space-3);
    }

    .grid__cell {
      min-height: var(--space-16);
      font-size: var(--text-title-2);
    }
  }
</style>
