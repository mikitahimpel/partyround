<script lang="ts">
  import { RoomCommand, type Seat } from "@partyround/game-sdk";
  import type { AtomAction } from "@partyround/atom-svelte";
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

  const isReady = $derived(isReadyIn(seats, userId));

  const { Ready, Unready, Start } = RoomCommand.cases;

  function send(command: RoomCommand) {
    if (roomAction.isRunning) return;
    void roomAction.trigger(command);
  }
</script>

<LobbyPhase
  players={playersOf(seats)}
  currentUserId={userId}
  isAdmin={isHostOf(seats, userId)}
  {isReady}
  allReady={everyoneReady(seats)}
  {roomCode}
  {maxPlayers}
  {isStarting}
  onReady={() => send(isReady ? Unready.make({}) : Ready.make({}))}
  onStart={() => send(Start.make({}))}
/>
