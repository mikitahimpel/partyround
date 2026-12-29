<script lang="ts">
  import type { BoardCell, BoardModel } from "@partyround/game-quiz";
  import { GamePhaseHeader } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    board: BoardModel;
    round: number;
    isHost: boolean;
    onPick: (questionId: string) => Promise<void>;
  };
  let { board, round, isHost, onPick }: Props = $props();

  // One tap per pick: the board stays locked until the server answers. Once it opens the
  // question this phase is gone; a refused pick unlocks the board again.
  let pickedId = $state<string | null>(null);

  const title = $derived(
    board.isMyTurn ? m.game_quiz_board_your_pick() : m.game_quiz_board_their_pick({ name: board.chooserName }),
  );
  const copy = $derived(pickCopy());

  function pickCopy() {
    if (board.isMyTurn) return m.game_quiz_board_your_pick_copy();
    if (isHost) return m.game_quiz_board_host_copy();
    return m.game_quiz_board_their_pick_copy();
  }

  function themeOf(category: string | undefined) {
    return category ?? m.game_quiz_board_other_theme();
  }

  function cellLabel(category: string | undefined, cell: BoardCell) {
    const values = { category: themeOf(category), points: cell.points };
    return cell.played ? m.game_quiz_board_cell_played(values) : m.game_quiz_board_cell(values);
  }

  async function pick(cell: BoardCell) {
    if (!board.canPick || cell.played || pickedId !== null) return;
    pickedId = cell.questionId;
    await onPick(cell.questionId);
    pickedId = null;
  }
</script>

<section class="board-phase">
  <GamePhaseHeader>
    <div>
      <p class="board-phase__eyebrow">{m.game_quiz_board_title({ round })}</p>
      <h2>{title}</h2>
      <p>{copy}</p>
    </div>
  </GamePhaseHeader>

  <div class="board" style="--columns: {board.columns.length}">
    {#each board.columns as column, index (column.category ?? `theme-${index}`)}
      <div class="board__column">
        <h3 class="board__theme">{themeOf(column.category)}</h3>
        {#each column.cells as cell (cell.questionId)}
          <button
            type="button"
            class={[
              "board__cell",
              { "is-played": cell.played, "is-picked": pickedId === cell.questionId },
            ]}
            aria-label={cellLabel(column.category, cell)}
            disabled={!board.canPick || cell.played || pickedId !== null}
            onclick={() => pick(cell)}
          >
            {#if !cell.played}{cell.points}{/if}
          </button>
        {/each}
      </div>
    {/each}
  </div>
</section>

<style>
  .board-phase {
    display: grid;
    gap: var(--space-4);
    min-width: 0;
  }

  .board-phase__eyebrow {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }

  .board {
    display: grid;
    grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
    gap: var(--space-2);
  }

  .board__column {
    display: grid;
    grid-auto-rows: min-content;
    gap: var(--space-2);
    min-width: 0;
  }

  .board__theme {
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

  .board__cell {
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
    .board__cell:hover:not(:disabled) {
      background: var(--color-fill-hover);
    }
  }

  .board__cell:active:not(:disabled) {
    transform: scale(0.96);
  }

  .board__cell:focus-visible {
    outline: 2px solid var(--color-ring);
    outline-offset: 2px;
  }

  .board__cell:disabled {
    cursor: default;
  }

  .board__cell.is-played {
    background: var(--color-surface-sunken);
    border-color: var(--color-border);
  }

  .board__cell.is-picked {
    color: var(--color-accent-foreground);
    background: var(--color-accent);
    border-color: var(--color-accent);
  }

  @media (min-width: 768px) {
    .board {
      gap: var(--space-3);
    }

    .board__column {
      gap: var(--space-3);
    }

    .board__cell {
      min-height: var(--space-16);
      font-size: var(--text-title-2);
    }
  }
</style>
