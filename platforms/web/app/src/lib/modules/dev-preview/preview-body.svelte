<script lang="ts">
  import { GameSetup, lobbyView } from "@partyround/client-session";
  import { Button } from "@partyround/ui/button";
  import { BoardGame } from "$lib/modules/game/board";
  import { LobbyPhase } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import { QuizGame } from "$lib/modules/game/quiz";
  import { SignalGame } from "$lib/modules/game/signal";
  import { WhoAmIGame } from "$lib/modules/game/who-am-i";
  import { RoomLoadError, RoomLoadingState } from "$lib/modules/room";
  import { lobbySeats, PREVIEW_ROOM_CODE, PREVIEW_VIEWER, seatedPlayers } from "./preview-players";
  import type { PreviewBody } from "./preview-screens";

  type Props = { body: PreviewBody };

  let { body }: Props = $props();

  const PREVIEW_MAX_PLAYERS = 8;
  // A host and three players, enough for every game the previews show.
  const SIGNAL_PLAYERS = 4;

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
      minPlayers: PREVIEW_MIN_PLAYERS,
      starting,
    });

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
  >
    {#snippet inviteActions()}
      <Button size="lg">{m.lobby_copy_invite()}</Button>
      {#if body.isAdmin}<Button size="lg" variant="outline">{m.lobby_show_on_tv()}</Button>{/if}
    {/snippet}
    {#snippet setupAction()}
      <Button variant="outline">{m.lobby_setup_change()}</Button>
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
  <BoardGame model={body.model} playerCount={SIGNAL_PLAYERS} isSending={false} onAction={noop} />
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
