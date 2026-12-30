<script lang="ts">
  import { untrack } from "svelte";
  import { Exit } from "effect";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { signalSession, type RoomKey } from "@partyround/client-session";
  import { onlineSeats } from "@partyround/game-sdk";
  import type { SignalAction } from "@partyround/game-signal";
  import { toast } from "@partyround/ui/toast";
  import { causeMessage } from "$lib/core";
  import { isHostOf, RoomLobby, RoomStage } from "$lib/modules/game/core";
  import { RoomLoadingState } from "$lib/modules/room";
  import { DelayedLoading } from "$lib/components/delayed-loading";
  import * as m from "$lib/paraglide/messages";
  import { haptic } from "$lib/modules/game/core";
  import SignalGame from "./signal-game.svelte";

  type Props = {
    roomKey: RoomKey;
    maxPlayers: number | null;
  };

  let { roomKey, maxPlayers }: Props = $props();

  // The parent remounts this component for another room, so the key is fixed for its life.
  const key = untrack(() => roomKey);
  const registry = getAtomRegistry();
  const model = fromAtom(signalSession.model(key), registry);
  const roomAction = useAtomAction(signalSession.sendRoom(key), registry);
  const gameAction = useAtomAction(signalSession.sendGame(key), registry);

  const room = $derived(model.current._tag === "InRoom" ? model.current.room : null);

  async function play(action: SignalAction) {
    if (gameAction.isRunning) return;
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
      <SignalGame
        model={room.game}
        roomCode={key.roomCode}
        isHost={isHostOf(room.seats, key.playerId)}
        playerCount={onlineSeats(room.seats).length}
        isSending={gameAction.isRunning}
        onAction={play}
      />
    {/if}
  </RoomStage>
{/if}
