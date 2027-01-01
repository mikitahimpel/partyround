<script lang="ts">
  import { untrack } from "svelte";
  import { page } from "$app/state";
  import { Option } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { Check, Link, Share, Tv } from "@lucide/svelte";
  import {
    fromAtom,
    getAtomRegistry,
    useAtomAction,
    type AtomAction,
  } from "@partyround/atom-svelte";
  import {
    copiedAtom,
    copiedNoticeAtom,
    credentialsAtom,
    gameSetupOf,
    loadedPackFor,
    lobbyView,
    anyRoomSession,
    roomAtom,
    roomSessionsAtom,
    roomViewAtom,
  } from "@partyround/client-session";
  import { hasGameChosen, type Room } from "@partyround/schema";
  import { Section } from "@partyround/ui/section";
  import { RoomCommand, type Lineup, type Seat } from "@partyround/game-sdk";
  import { gameFor } from "@partyround/games";
  import { Button } from "@partyround/ui/button";
  import { PairDisplayDialog } from "$lib/modules/display/host";
  import { NextGameCard, NextGameDialog } from "$lib/modules/library";
  import {
    canShareInvite,
    copyInvite,
    EveningScoreTable,
    eveningSummaryOf,
    roomKeyOf,
    RoomTopics,
    shareInvite,
  } from "$lib/modules/room";
  import * as m from "$lib/paraglide/messages";
  import LobbyPhase from "./lobby-phase.svelte";

  type Props = {
    seats: ReadonlyArray<Seat>;
    isStarting: boolean;
    userId: string;
    roomCode: string;
    maxPlayers: number | null;
    roomAction: AtomAction<RoomCommand, void, unknown>;
  };

  let { seats, isStarting, userId, roomCode, maxPlayers, roomAction }: Props = $props();

  // Every game needs at least two; the room's own game says more once its record is here.
  const FALLBACK_LINEUP: Lineup = { minPlayers: 2, host: "plays" };

  // The room page remounts the lobby for another room, so the code is fixed for its life.
  const code = untrack(() => roomCode);
  const roomResult = fromAtom(roomViewAtom(code));
  const room = $derived(Option.getOrNull(AsyncResult.value(roomResult.current)));
  const credentials = fromAtom(credentialsAtom);
  // A pack the host loads while this lobby is open arrives from the room, ahead of its record.
  const pushedPack = $derived(
    room ? fromAtom(loadedPackFor(room.mode)(roomKeyOf(room, credentials.current))) : null,
  );
  const roomKey = $derived(room ? roomKeyOf(room, credentials.current) : null);
  const copied = fromAtom(copiedAtom(`invite:${code}`));
  const copiedNotice = useAtomAction(copiedNoticeAtom(`invite:${code}`));

  const view = $derived(
    lobbyView({
      seats,
      viewerId: userId,
      maxPlayers,
      lineup: room ? gameFor(room.mode) : FALLBACK_LINEUP,
      starting: isStarting,
    }),
  );
  const setup = $derived(
    room ? gameSetupOf(room, pushedPack?.current ?? Option.none()) : null,
  );
  const canShare = canShareInvite();

  // A room is a place and its games are sessions: with no game on the table (none chosen yet,
  // or the last one ended) the lobby offers the next game, and the night's scores so far.
  const isBetweenGames = (current: Room) =>
    !hasGameChosen(current) || current.currentSession?.endedAt !== undefined;
  const noGameOnTable = $derived(room !== null && isBetweenGames(room));
  const sessions = fromAtom(roomSessionsAtom(code));

  // The room says over its socket when something outside it changed (its queue: a new
  // revision) or the game on its table did; every player's lobby then reads the room again,
  // so a guest follows the host's queue and the next game without reloading the page.
  const registry = getAtomRegistry();
  const roomNews = $derived(
    room && roomKey ? fromAtom(anyRoomSession(room.mode).lobby(roomKey)) : null,
  );
  let heardNews = "";
  $effect(() => {
    const news = roomNews?.current;
    if (news === undefined || Option.isNone(news)) return;
    const { revision, game } = news.value;
    const key = JSON.stringify({ revision, game });
    if (key === heardNews) return;
    const first = heardNews === "";
    heardNews = key;
    if (first) return;
    registry.refresh(roomAtom(code));
    registry.refresh(roomSessionsAtom(code));
  });
  const summary = $derived(
    eveningSummaryOf(AsyncResult.isSuccess(sessions.current) ? sessions.current.value : []),
  );

  const { Ready, Unready, Start } = RoomCommand.cases;

  function send(command: RoomCommand) {
    if (roomAction.isRunning) return;
    void roomAction.trigger(command);
  }

  const copyOnly = (target: string) => copyInvite(target).then(() => "copied" as const);

  // A refused clipboard is explained by the browser; the button then stays as it is.
  async function invite() {
    const share = canShare ? shareInvite : copyOnly;
    const outcome = await share(code).catch(() => "refused" as const);
    if (outcome === "copied") void copiedNotice.trigger();
  }
</script>

<LobbyPhase
  {view}
  roomCode={code}
  site={page.url.host}
  {setup}
  busy={roomAction.isRunning}
  onReady={() => send(view.isReady ? Unready.make({}) : Ready.make({}))}
  onStart={() => send(Start.make({}))}
  isBetweenGames={noGameOnTable}
>
  {#snippet inviteActions()}
    <Button size="lg" onclick={invite}>
      {#if copied.current}
        <Check aria-hidden="true" />{m.room_invite_copied()}
      {:else if canShare}
        <Share aria-hidden="true" />{m.lobby_share_invite()}
      {:else}
        <Link aria-hidden="true" />{m.lobby_copy_invite()}
      {/if}
    </Button>
    {#if view.isHost}
      <PairDisplayDialog roomCode={code}>
        {#snippet trigger(props)}
          <Button {...props} size="lg" variant="outline">
            <Tv aria-hidden="true" />{m.lobby_show_on_tv()}
          </Button>
        {/snippet}
      </PairDisplayDialog>
    {/if}
  {/snippet}
  {#snippet setupAction()}
    {#if room}<NextGameDialog {room} />{/if}
  {/snippet}
  {#snippet betweenGames()}
    {#if room}
      <NextGameCard {room} isHost={view.isHost} played={summary.games.length > 0} />
      {#if summary.games.length > 0}
        <Section title={m.room_night_scores_title()}>
          <EveningScoreTable {summary} viewerId={userId} />
        </Section>
      {/if}
    {/if}
  {/snippet}
  {#snippet extra()}
    <!-- The host meets the players' topics in the New quiz sheet, not here. -->
    {#if room && roomKey && !view.isHost}
      {#key `${room.mode}:${roomKey.roomCode}:${roomKey.playerId}`}
        <RoomTopics mode={room.mode} {roomKey} />
      {/key}
    {/if}
  {/snippet}
</LobbyPhase>
