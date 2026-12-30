<script lang="ts">
  import type { BoardCell, BoardColumn, BoardModel } from "@partyround/game-quiz";
  import {
    GamePhaseHeader,
    TopicGrid,
    type TopicGridCell,
    type TopicGridColumn,
  } from "$lib/modules/game/core";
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

  const columns = $derived(board.columns.map(columnOf));

  function columnOf(column: BoardColumn, index: number): TopicGridColumn {
    return {
      key: column.category ?? `theme-${index}`,
      title: themeOf(column.category),
      cells: column.cells.map((cell) => ({
        key: cell.questionId,
        value: cell.points,
        played: cell.played,
        label: cellLabel(column.category, cell),
      })),
    };
  }

  async function pick(cell: TopicGridCell) {
    if (!board.canPick || cell.played || pickedId !== null) return;
    pickedId = cell.key;
    await onPick(cell.key);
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

  <TopicGrid
    {columns}
    disabled={!board.canPick || pickedId !== null}
    pickedKey={pickedId}
    onPick={pick}
  />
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
</style>
