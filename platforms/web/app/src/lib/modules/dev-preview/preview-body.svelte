<script lang="ts">
  import { GameSetup, lobbyView } from "@partyround/client-session";
  import { Button } from "@partyround/ui/button";
  import { BoardGame } from "$lib/modules/game/board";
  import type { Room } from "@partyround/schema";
  import { LobbyPhase } from "$lib/modules/game/core";
  import { NextGameCard } from "$lib/modules/library";
  import * as m from "$lib/paraglide/messages";
  import { QuizGame } from "$lib/modules/game/quiz";
  import { WhoAmIGame } from "$lib/modules/game/who-am-i";
  import { RoomLoadError, RoomLoadingState } from "$lib/modules/room";
  import { lobbySeats, PREVIEW_ROOM_CODE, PREVIEW_VIEWER, seatedPlayers } from "./preview-players";
  import type { PreviewBody } from "./preview-screens";

  type Props = { body: PreviewBody };

  let { body }: Props = $props();

  const PREVIEW_MAX_PLAYERS = 8;
  // A host and three players, enough for every game the previews show.
  const PREVIEW_PLAYERS = 4;

  const PREVIEW_MIN_PLAYERS = 2;
  const PREVIEW_SITE = "partyround.day";

  // The host's lobby has a pack loaded; the guest's waits for one.
  const lobbySetup = (isHost: boolean): GameSetup =>
    isHost
      ? GameSetup.cases.Pack.make({
          gameId: "who-am-i",
          title: "Office legends",
          count: 24,
          unit: "roles",
        })
      : GameSetup.cases.NoPack.make({ gameId: "who-am-i" });

  const lobbyOf = (isHost: boolean, starting: boolean) =>
    lobbyView({
      seats: lobbySeats,
      viewerId: isHost ? PREVIEW_VIEWER : "dan",
      maxPlayers: PREVIEW_MAX_PLAYERS,
      lineup: { minPlayers: PREVIEW_MIN_PLAYERS, host: "plays" },
      starting,
    });

  // A room with no game chosen: no current session.
  const previewRoom: Room = {
    id: "preview-room",
    code: PREVIEW_ROOM_CODE,
    name: "Friday night",
    mode: "quiz",
    status: "open",
    maxPlayers: PREVIEW_MAX_PLAYERS,
    createdBy: PREVIEW_VIEWER,
    coverImageUrl: null,
    settings: { maxPlayers: PREVIEW_MAX_PLAYERS },
    gamesPlayed: 0,
  };

  // The same room with three games queued, the first one up next.
  const queuedRoom: Room = {
    ...previewRoom,
    queue: [
      { id: "q1", gameId: "quiz", packId: "p-quiz", packTitle: "Office trivia" },
      { id: "q2", gameId: "board", packId: "p-board", packTitle: "Pub board" },
      { id: "q3", gameId: "who-am-i", packId: "p-whoami", packTitle: "Office legends" },
    ],
  };

  function noop() {}
</script>

{#if body._tag === "Loading"}
  <RoomLoadingState />
{:else if body._tag === "LoadError"}
  <RoomLoadError backHref="/dev/room" onRetry={noop} />
{:else if body._tag === "Lobby"}
  <LobbyPhase
    view={lobbyOf(body.isAdmin, body.isStarting)}
    roomCode={PREVIEW_ROOM_CODE}
    site={PREVIEW_SITE}
    setup={lobbySetup(body.isAdmin)}
    busy={false}
    onReady={noop}
    onStart={noop}
    isBetweenGames={body.betweenGames ?? false}
  >
    {#snippet betweenGames()}
      <NextGameCard
        room={body.queued ? queuedRoom : previewRoom}
        isHost={body.isAdmin}
        played={false}
      />
    {/snippet}
    {#snippet inviteActions()}
      <Button size="lg">{m.lobby_copy_invite()}</Button>
      {#if body.isAdmin}<Button size="lg" variant="outline">{m.lobby_show_on_tv()}</Button>{/if}
    {/snippet}
    {#snippet setupAction()}
      <Button variant="outline" aria-label={m.lobby_setup_change()}>
        {m.lobby_setup_change_short()}
      </Button>
    {/snippet}
  </LobbyPhase>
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
{:else if body._tag === "Board"}
  <BoardGame model={body.model} playerCount={PREVIEW_PLAYERS} isSending={false} onAction={noop} />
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
