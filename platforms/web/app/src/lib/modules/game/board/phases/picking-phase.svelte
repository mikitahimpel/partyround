<script lang="ts">
  import {
    boardActions,
    endRoundConfirm,
    unplayedCount,
    type BoardAction,
    type BoardModel,
    type Cell,
    type GridTheme,
  } from "@partyround/game-board";
  import { Button } from "@partyround/ui/button";
  import { ConfirmDialog, ConfirmPrompt } from "$lib/components/confirm-dialog";
  import { haptic, TopicGrid, type TopicGridColumn } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";
  import PhaseFrame from "../parts/phase-frame.svelte";

  type Props = {
    model: Extract<BoardModel, { readonly _tag: "Picking" }>;
    isSending: boolean;
    onAction: (action: BoardAction) => void;
  };

  let { model, isSending, onAction }: Props = $props();

  const title = $derived.by(() => {
    if (model.chooser.isYou) return m.game_board_picking_you();
    if (model.role === "host") return m.game_board_picking_host({ name: model.chooser.name });
    return m.game_board_picking_other({ name: model.chooser.name });
  });

  const columns = $derived(model.grid.themes.map(columnOf));

  function keyOf(cell: Cell) {
    return `${cell.theme}:${cell.row}`;
  }

  function columnOf(theme: GridTheme, themeIndex: number): TopicGridColumn {
    return {
      key: String(themeIndex),
      title: theme.title,
      cells: theme.cells.map(({ cell, value, played }) => {
        const values = { theme: theme.title, value };
        return {
          key: keyOf(cell),
          value,
          played,
          label: played ? m.game_board_cell_played_label(values) : m.game_board_cell_label(values),
        };
      }),
    };
  }

  function pick(key: string) {
    const picked = model.grid.themes
      .flatMap((theme) => theme.cells)
      .find(({ cell }) => keyOf(cell) === key);
    if (picked === undefined) return;
    haptic("select");
    onAction(boardActions.pick(picked.cell));
  }

  const prompt = new ConfirmPrompt();

  // The questions left are lost for good, so the host confirms in the app's dialog, with the
  // same words the TV remote uses.
  async function endRound() {
    const ask = endRoundConfirm(unplayedCount(model.grid));
    const locale = getLocale();
    const confirmed = await prompt.ask({
      title: ask.title[locale],
      message: ask.message[locale],
      action: ask.action[locale],
    });
    if (!confirmed) return;
    haptic("commit");
    onAction(boardActions.endRound());
  }
</script>

<PhaseFrame
  {title}
  detail={model.role === "host" && !model.chooser.isYou
    ? m.game_board_round_host({ number: model.grid.round })
    : m.game_board_round({ number: model.grid.round })}
  isHost={model.role === "host"}
  scores={model.scores}
>
  <TopicGrid {columns} disabled={!model.canPick || isSending} onPick={(cell) => pick(cell.key)} />
  {#snippet actions()}
    {#if model.canEndRound}
      <Button variant="outline" disabled={isSending} onclick={endRound}>
        {m.game_board_end_round()}
      </Button>
    {/if}
  {/snippet}
</PhaseFrame>

<ConfirmDialog {prompt} />
