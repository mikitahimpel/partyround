<script lang="ts">
  import { providePlayerSeats } from "@partyround/ui/avatar";
  import { untrack } from "svelte";
  import { Exit } from "effect";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { quizSession, type RoomKey } from "@partyround/client-session";
  import type { QuizAction, QuizModel } from "@partyround/game-quiz";
  import type { QuizTeamMode } from "@partyround/schema";
  import { toast } from "@partyround/ui/toast";
  import { causeMessage } from "$lib/core";
  import { isHostOf, playersOf, RoomLobby, RoomStage } from "$lib/modules/game/core";
  import { RoomLoadingState } from "$lib/modules/room";
  import { DelayedLoading } from "$lib/components/delayed-loading";
  import * as m from "$lib/paraglide/messages";
  import QuizGame from "./quiz-game.svelte";

  type Props = {
    roomKey: RoomKey;
    maxPlayers: number | null;
    teamMode: QuizTeamMode;
  };

  let { roomKey, maxPlayers, teamMode }: Props = $props();

  // The parent remounts this component for another room, so the key is fixed for its life.
  const key = untrack(() => roomKey);
  const registry = getAtomRegistry();
  const model = fromAtom(quizSession.model(key), registry);
  const roomAction = useAtomAction(quizSession.sendRoom(key), registry);
  const gameAction = useAtomAction(quizSession.sendGame(key), registry);

  const room = $derived(model.current._tag === "InRoom" ? model.current.room : null);
  // Every avatar in the room wears its seat's colour, unique while there are colours enough.
  providePlayerSeats(() => room?.seats.map((seat) => seat.name) ?? []);

  const PHASE_STATUS = {
    Planning: "planning",
    Choosing: "choosing",
    Answering: "playing",
    Revealed: "revealed",
    RoundOver: "round-ended",
  } as const satisfies Record<QuizModel["phase"], string>;

  async function play(action: QuizAction) {
    const exit = await gameAction.trigger(action);
    if (Exit.isFailure(exit)) toast.error(causeMessage(exit.cause, m.room_action_failed()));
  }
</script>

{#if room === null}
  <DelayedLoading>
    <RoomLoadingState />
  </DelayedLoading>
{:else}
  <RoomStage phase={room._tag === "Playing" ? room.game.phase : room._tag}>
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
      <QuizGame
        status={room._tag === "Finished" ? "finished" : PHASE_STATUS[room.game.phase]}
        model={room.game}
        players={playersOf(room.seats)}
        roomCode={key.roomCode}
        isAdmin={isHostOf(room.seats, key.playerId)}
        currentUserId={key.playerId}
        {teamMode}
        onAction={play}
      />
    {/if}
  </RoomStage>
{/if}
