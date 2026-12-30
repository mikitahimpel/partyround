<script lang="ts">
  import { page } from "$app/state";
  import { Option } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { fromAtom } from "@partyround/atom-svelte";
  import {
    credentialsAtom,
    isLobbyPhase,
    phaseFor,
    roomViewAtom,
  } from "@partyround/client-session";
  import { Alert } from "@partyround/ui/alert";
  import { BoardRoom } from "$lib/modules/game/board";
  import { QuizRoom } from "$lib/modules/game/quiz";
  import { SignalRoom } from "$lib/modules/game/signal";
  import { WhoAmIRoom } from "$lib/modules/game/who-am-i";
  import { RoomGameSwitch, RoomHostTools } from "$lib/modules/library";
  import { roomKeyOf } from "$lib/modules/room";
  import * as m from "$lib/paraglide/messages";

  const roomCode = $derived(page.params.roomCode ?? "");
  const roomResult = $derived(fromAtom(roomViewAtom(roomCode)));
  const credentials = fromAtom(credentialsAtom);
  const room = $derived(Option.getOrNull(AsyncResult.value(roomResult.current)));
  const roomKey = $derived(room ? roomKeyOf(room, credentials.current) : null);
  const phase = $derived(room && roomKey ? fromAtom(phaseFor(room.mode)(roomKey)) : null);
  // The lobby names the night's game in its own setup row.
  const inLobby = $derived(phase !== null && isLobbyPhase(phase.current));
  const isHost = $derived(
    room !== null && Option.getOrNull(credentials.current)?.userId === room.createdBy,
  );
</script>

<svelte:head>
  <title>{m.room_lobby_head_title({ code: roomCode })}</title>
</svelte:head>

<!-- The layout shows loading and errors; this page renders once the room is known. -->
{#if room && roomKey}
  {#if !inLobby}<RoomHostTools {room} {isHost} />{/if}
  {#key roomKey}
    <RoomGameSwitch {room} {roomKey} />
    {#if room.mode === "quiz"}
      <QuizRoom {roomKey} maxPlayers={room.maxPlayers} teamMode={room.settings.teamMode ?? "ffa"} />
    {:else if room.mode === "who-am-i"}
      <WhoAmIRoom {roomKey} maxPlayers={room.maxPlayers} />
    {:else if room.mode === "board"}
      <BoardRoom {roomKey} maxPlayers={room.maxPlayers} />
    {:else if room.mode === "signal"}
      <SignalRoom {roomKey} maxPlayers={room.maxPlayers} />
    {:else}
      <Alert>{m.room_mode_unavailable()}</Alert>
    {/if}
  {/key}
{/if}
