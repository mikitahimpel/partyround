<script lang="ts">
  import { providePlayerSeats } from "@partyround/ui/avatar";
  import { untrack } from "svelte";
  import { Exit } from "effect";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { suggestRolesAtom, whoAmISession, type RoomKey } from "@partyround/client-session";
  import type { WhoAmIAction, WhoAmIModel } from "@partyround/game-who-am-i";
  import { toast } from "@partyround/ui/toast";
  import { causeMessage } from "$lib/core";
  import { isHostOf, playersOf, RoomLobby, RoomStage } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import { RoomLoadingState } from "$lib/modules/room";
  import { DelayedLoading } from "$lib/components/delayed-loading";
  import WhoAmIGame from "./who-am-i-game.svelte";

  type Props = {
    roomKey: RoomKey;
    maxPlayers: number | null;
  };

  let { roomKey, maxPlayers }: Props = $props();

  // The parent remounts this component for another room, so the key is fixed for its life.
  const key = untrack(() => roomKey);
  const registry = getAtomRegistry();
  const model = fromAtom(whoAmISession.model(key), registry);
  const roomAction = useAtomAction(whoAmISession.sendRoom(key), registry);
  const gameAction = useAtomAction(whoAmISession.sendGame(key), registry);
  const suggestAction = useAtomAction(suggestRolesAtom, registry);

  const room = $derived(model.current._tag === "InRoom" ? model.current.room : null);
  // Every avatar in the room wears its seat's colour, unique while there are colours enough.
  providePlayerSeats(() => room?.seats.map((seat) => seat.name) ?? []);

  const PHASE_STATUS = {
    Writing: "planning",
    Guessing: "playing",
    RoundOver: "round-ended",
  } as const satisfies Record<WhoAmIModel["phase"], string>;

  async function play(action: WhoAmIAction) {
    if (gameAction.isRunning) return;
    const exit = await gameAction.trigger(action);
    if (Exit.isFailure(exit)) toast.error(causeMessage(exit.cause, m.room_action_failed()));
  }

  async function suggestRoles(): Promise<ReadonlyArray<string>> {
    const exit = await suggestAction.trigger({ params: { code: key.roomCode }, payload: {} });
    if (Exit.isSuccess(exit)) return exit.value;
    toast.error(causeMessage(exit.cause, m.room_action_failed()));
    return [];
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
      <WhoAmIGame
        status={room._tag === "Finished" ? "finished" : PHASE_STATUS[room.game.phase]}
        model={room.game}
        players={playersOf(room.seats)}
        userId={key.playerId}
        isAdmin={isHostOf(room.seats, key.playerId)}
        isSending={gameAction.isRunning}
        {suggestRoles}
        onAction={play}
      />
    {/if}
  </RoomStage>
{/if}
