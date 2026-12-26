<script lang="ts">
  import { LobbyPhase } from "$lib/modules/game/core";
  import { QuizGame } from "$lib/modules/game/quiz";
  import { SignalGame } from "$lib/modules/game/signal";
  import { WhoAmIGame } from "$lib/modules/game/who-am-i";
  import { RoomLoadError, RoomLoadingState } from "$lib/modules/room";
  import { lobbyPlayers, PREVIEW_ROOM_CODE, PREVIEW_VIEWER, seatedPlayers } from "./preview-players";
  import type { PreviewBody } from "./preview-screens";

  type Props = { body: PreviewBody };

  let { body }: Props = $props();

  const PREVIEW_MAX_PLAYERS = 8;
  const SIGNAL_PLAYERS = 4;

  function noop() {}
</script>

{#if body._tag === "Loading"}
  <RoomLoadingState />
{:else if body._tag === "LoadError"}
  <RoomLoadError backHref="/dev/room" onRetry={noop} />
{:else if body._tag === "Lobby"}
  <LobbyPhase
    players={lobbyPlayers}
    currentUserId={body.isAdmin ? PREVIEW_VIEWER : "dan"}
    isAdmin={body.isAdmin}
    isReady={body.isAdmin}
    allReady={false}
    roomCode={PREVIEW_ROOM_CODE}
    maxPlayers={PREVIEW_MAX_PLAYERS}
    isStarting={body.isStarting}
    onReady={noop}
    onStart={noop}
  />
{:else if body._tag === "WhoAmI"}
  <WhoAmIGame
    status={body.status}
    model={body.model}
    players={seatedPlayers}
    userId={PREVIEW_VIEWER}
    isAdmin={body.isAdmin}
    isSending={false}
    onAction={noop}
  />
{:else if body._tag === "Signal"}
  <SignalGame
    model={body.model}
    roomCode={PREVIEW_ROOM_CODE}
    isHost={body.isHost}
    playerCount={SIGNAL_PLAYERS}
    isSending={false}
    onAction={noop}
  />
{:else}
  <QuizGame
    status={body.status}
    model={body.model}
    players={seatedPlayers}
    roomCode={PREVIEW_ROOM_CODE}
    isAdmin={body.isAdmin}
    currentUserId={PREVIEW_VIEWER}
    teamMode={body.teamMode}
    onAction={noop}
  />
{/if}
