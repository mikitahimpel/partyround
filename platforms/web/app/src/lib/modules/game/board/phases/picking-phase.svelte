<script lang="ts">
  import { boardActions, type BoardAction, type BoardModel, type Cell } from "@partyround/game-board";
  import { Button } from "@partyround/ui/button";
  import { haptic } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import BoardGrid from "../parts/board-grid.svelte";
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

  function pick(cell: Cell) {
    haptic("select");
    onAction(boardActions.pick(cell));
  }

  function endRound() {
    haptic("commit");
    onAction(boardActions.endRound());
  }
</script>

<PhaseFrame
  {title}
  detail={m.game_board_round({ number: model.grid.round })}
  isHost={model.role === "host"}
  scores={model.scores}
>
  <BoardGrid grid={model.grid} canPick={model.canPick} disabled={isSending} onPick={pick} />
  {#snippet actions()}
    {#if model.canEndRound}
      <Button variant="outline" disabled={isSending} onclick={endRound}>
        {m.game_board_end_round()}
      </Button>
    {/if}
  {/snippet}
</PhaseFrame>
