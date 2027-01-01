<script lang="ts">
  import { Exit } from "effect";
  import { getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import {
    removeQueuedAtom,
    reorderQueueAtom,
    roomAtom,
  } from "@partyround/client-session";
  import type { QueuedGame, Room } from "@partyround/schema";
  import { ArrowDown, ArrowUp, X } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Row, RowList } from "@partyround/ui/row";
  import { toast } from "@partyround/ui/toast";
  import { Mark } from "$lib/components/mark";
  import { causeMessage } from "$lib/core";
  import { gameCatalog } from "$lib/modules/game-catalog";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    room: Room;
    /** The games after the next one; the next one has its own card. */
    games: ReadonlyArray<QueuedGame>;
    isHost: boolean;
  };

  let { room, games, isHost }: Props = $props();

  const registry = getAtomRegistry();
  const reorder = useAtomAction(reorderQueueAtom);
  const remove = useAtomAction(removeQueuedAtom);
  const busy = $derived(reorder.isRunning || remove.isRunning);

  const gameName = (game: QueuedGame) =>
    gameCatalog.find((entry) => entry.id === game.gameId)?.name() ?? game.gameId;

  const refreshAfter = (exit: Exit.Exit<unknown, unknown>) => {
    if (Exit.isFailure(exit)) toast.error(causeMessage(exit.cause, m.library_request_failed()));
    registry.refresh(roomAtom(room.code));
  };

  // The whole queue's order with one game moved a place; the next game stays where it is.
  async function move(game: QueuedGame, by: number) {
    const queue = room.queue ?? [];
    const ids = queue.map((entry) => entry.id);
    const from = ids.indexOf(game.id);
    const to = from + by;
    if (from < 1 || to < 1 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to]!, ids[from]!];
    refreshAfter(await reorder.trigger({ params: { code: room.code }, payload: { ids } }));
  }

  async function drop(game: QueuedGame) {
    refreshAfter(await remove.trigger({ params: { code: room.code, id: game.id } }));
  }
</script>

<!-- The games after the next one, in the order the room plays them; the host moves and removes
     them. -->
<RowList>
  {#each games as game, index (game.id)}
    <Row title={gameName(game)} detail={game.packTitle ?? m.room_queue_no_pack()}>
      {#snippet leading()}<Mark name={game.gameId} size="var(--row-media-size)" />{/snippet}
      {#snippet trailing()}
        {#if isHost}
          <span class="queue__actions">
            <Button
              variant="ghost"
              size="icon"
              aria-label={m.room_queue_move_up({ game: gameName(game) })}
              disabled={busy || index === 0}
              onclick={() => move(game, -1)}
            >
              <ArrowUp aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={m.room_queue_move_down({ game: gameName(game) })}
              disabled={busy || index === games.length - 1}
              onclick={() => move(game, 1)}
            >
              <ArrowDown aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={m.room_queue_remove({ game: gameName(game) })}
              disabled={busy}
              onclick={() => drop(game)}
            >
              <X aria-hidden="true" />
            </Button>
          </span>
        {/if}
      {/snippet}
    </Row>
  {/each}
</RowList>

<style>
  .queue__actions {
    display: inline-flex;
    gap: var(--space-1);
  }
</style>
