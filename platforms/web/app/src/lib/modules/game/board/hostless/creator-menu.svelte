<script lang="ts">
  import Ellipsis from "@lucide/svelte/icons/ellipsis";
  import { boardActions, type BoardAction } from "@partyround/game-board";
  import { Button } from "@partyround/ui/button";
  import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
  } from "@partyround/ui/menu";
  import { haptic } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    isSending: boolean;
    onAction: (action: BoardAction) => void;
  };

  let { isSending, onAction }: Props = $props();

  // Both steps end what the table is playing, so each is confirmed in the system dialog.
  function confirmThen(question: string, action: BoardAction) {
    if (!window.confirm(question)) return;
    haptic("commit");
    onAction(action);
  }
</script>

<!-- Without a host the room's creator plays; the room's powers that are not judging wait in
     this menu, out of the way of the game. -->
<DropdownMenu>
  <DropdownMenuTrigger disabled={isSending}>
    {#snippet child({ props })}
      <Button {...props} variant="secondary" size="icon" aria-label={m.game_board_room_menu()}>
        <Ellipsis />
      </Button>
    {/snippet}
  </DropdownMenuTrigger>
  <DropdownMenuContent align="end">
    <DropdownMenuItem
      onSelect={() => confirmThen(m.game_board_end_round_confirm(), boardActions.endRound())}
    >
      {m.game_board_end_round()}
    </DropdownMenuItem>
    <DropdownMenuItem
      onSelect={() => confirmThen(m.game_board_play_again_confirm(), boardActions.playAgain())}
    >
      {m.game_board_play_again()}
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
