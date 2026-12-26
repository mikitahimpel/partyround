<script lang="ts">
  import type { Seat } from "@partyround/game-core";
  import type { AtomAction } from "@partyround/atom-svelte";
  import type { RoomCommand } from "@partyround/game-core";
  import LobbyPhase from "./lobby-phase.svelte";
  import { everyoneReady, isHostOf, isReadyIn, playersOf } from "./room-players";

  type Props = {
    seats: ReadonlyArray<Seat>;
    isStarting: boolean;
    userId: string;
    roomCode: string;
    maxPlayers: number | null;
    roomAction: AtomAction<RoomCommand, void, unknown>;
  };

  let { seats, isStarting, userId, roomCode, maxPlayers, roomAction }: Props = $props();

  function send(command: RoomCommand) {
    if (roomAction.isRunning) return;
    void roomAction.trigger(command);
  }
</script>

<LobbyPhase
  players={playersOf(seats)}
  currentUserId={userId}
  isAdmin={isHostOf(seats, userId)}
  isReady={isReadyIn(seats, userId)}
  allReady={everyoneReady(seats)}
  {roomCode}
  {maxPlayers}
  {isStarting}
  onReady={() => send({ _tag: "Ready" })}
  onStart={() => send({ _tag: "Start" })}
/>
