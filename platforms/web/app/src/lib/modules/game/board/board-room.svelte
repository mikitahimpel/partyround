<script lang="ts">
  import { providePlayerSeats } from "@partyround/ui/avatar";
  import { untrack } from "svelte";
  import { Exit } from "effect";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { boardSession, type RoomKey } from "@partyround/client-session";
  import type { BoardAction } from "@partyround/game-board";
  import { onlineSeats } from "@partyround/game-sdk";
  import { toast } from "@partyround/ui/toast";
  import { causeMessage } from "$lib/core";
  import { haptic, RoomLobby, RoomStage } from "$lib/modules/game/core";
  import { RoomLoadingState } from "$lib/modules/room";
  import { DelayedLoading } from "$lib/components/delayed-loading";
  import * as m from "$lib/paraglide/messages";
  import BoardGame from "./board-game.svelte";
  import { isHostlessAction, type HostlessAction } from "./hostless/model";

  type Props = {
    roomKey: RoomKey;
    maxPlayers: number | null;
  };

  let { roomKey, maxPlayers }: Props = $props();

  // The parent remounts this component for another room, so the key is fixed for its life.
  const key = untrack(() => roomKey);
  const registry = getAtomRegistry();
  const model = fromAtom(boardSession.model(key), registry);
  const roomAction = useAtomAction(boardSession.sendRoom(key), registry);
  const gameAction = useAtomAction(boardSession.sendGame(key), registry);

  const room = $derived(model.current._tag === "InRoom" ? model.current.room : null);
  // Every avatar in the room wears its seat's colour, unique while there are colours enough.
  providePlayerSeats(() => room?.seats.map((seat) => seat.name) ?? []);

  async function play(action: BoardAction | HostlessAction) {
    if (gameAction.isRunning) return;
    // The engine has no game without a host yet, so it never shows the screens that send these.
    if (isHostlessAction(action)) return;
    const exit = await gameAction.trigger(action);
    if (Exit.isSuccess(exit)) return;
    haptic("failure");
    toast.error(causeMessage(exit.cause, m.room_action_failed()));
  }
</script>

{#if room === null}
  <DelayedLoading>
    <RoomLoadingState />
  </DelayedLoading>
{:else}
  <RoomStage phase={room._tag === "Playing" ? room.game._tag : room._tag}>
    {#if room._tag === "Lobby" || room._tag === "Starting"}
      <RoomLobby
        seats={room.seats}
        isStarting={room._tag === "Starting"}
        userId={key.playerId}
        roomCode={key.roomCode}
        {maxPlayers}
        {roomAction}
      />
    {:else}
      <BoardGame
        model={room.game}
        playerCount={onlineSeats(room.seats).length}
        isSending={gameAction.isRunning}
        onAction={play}
      />
    {/if}
  </RoomStage>
{/if}
