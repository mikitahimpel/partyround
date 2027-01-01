<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { Option } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import {
    connectionFor,
    credentialsAtom,
    isLobbyPhase,
    phaseFor,
    renewGuestTokenAtom,
    roomAtom,
    roomViewAtom,
  } from "@partyround/client-session";
  import { hasGameChosen, type GameModeId, type Room } from "@partyround/schema";
  import {
    RoomFrame,
    RoomLoadError,
    RoomLoadingState,
    RoomMenuSheet,
    RoomTopicsSwitch,
    rememberedRoomLayout,
    rememberRoomLayout,
    roomCapacityLabel,
    roomKeyOf,
    signalOf,
    type RoomSignal,
  } from "$lib/modules/room";
  import Ellipsis from "@lucide/svelte/icons/ellipsis";
  import { Button } from "@partyround/ui/button";
  import { PairDisplayDialog } from "$lib/modules/display";
  import { RoomHostBar } from "$lib/modules/library";
  import { DelayedLoading } from "$lib/components/delayed-loading";
  import { currentCredentials, isGuest, localeHref, renewGuestSession } from "$lib/core";
  import { boardName } from "$lib/modules/game/board/name";
  import { setRoomExit } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";

  let { children } = $props();

  const registry = getAtomRegistry();

  const roomCode = $derived(page.params.roomCode ?? "");
  const roomResult = $derived(fromAtom(roomViewAtom(roomCode)));
  const credentials = fromAtom(credentialsAtom);
  const room = $derived(Option.getOrNull(AsyncResult.value(roomResult.current)));
  const loadFailed = $derived(AsyncResult.isFailure(roomResult.current));
  // A guest's token is renewed before anything connects: the socket is keyed by the token, so
  // connecting first would open the room twice.
  let sessionSettled = $state(!isGuest(currentCredentials(registry)));
  const roomKey = $derived(room && sessionSettled ? roomKeyOf(room, credentials.current) : null);
  const connection = $derived(
    room && roomKey ? fromAtom(connectionFor(room.mode)(roomKey)) : null,
  );
  const phase = $derived(room && roomKey ? fromAtom(phaseFor(room.mode)(roomKey)) : null);
  // The lobby is one centred stage; its header follows that column and leaves the TV to it.
  // The socket says the phase once it has synced ("Joining" until then, "Switched" between a
  // night's games). Before that the page guesses, so its skeleton has the shape that will load:
  // a running room's status, else the layout this browser last showed for the room, else the
  // lobby, where most players arrive.
  const knownPhase = $derived(
    phase !== null && phase.current !== "Joining" && phase.current !== "Switched"
      ? phase.current
      : null,
  );
  const remembered = $derived(rememberedRoomLayout(roomCode));
  const inLobby = $derived.by(() => {
    if (knownPhase !== null) return isLobbyPhase(knownPhase);
    if (room?.status === "active") return false;
    return remembered !== "game";
  });

  $effect(() => {
    if (knownPhase === null) return;
    rememberRoomLayout(roomCode, isLobbyPhase(knownPhase) ? "stage" : "game");
  });

  const signal = $derived<RoomSignal>(
    loadFailed ? "offline" : connection ? signalOf(connection.current) : "syncing",
  );
  const statusLabel = $derived(signalLabel(signal));
  const isOwner = $derived(
    room !== null && Option.getOrNull(credentials.current)?.userId === room.createdBy,
  );
  const guest = $derived(isGuest(credentials.current));
  const backHref = $derived(guest ? localeHref("/") : "/app/dashboard");
  const backLabel = $derived(
    guest ? m.room_layout_back_home() : m.room_layout_back_to_dashboard(),
  );
  // The results screen leaves the room the same way as the back button.
  setRoomExit(() => ({ href: backHref, label: backLabel }));
  const modeLabel = $derived(roomModeLabel(room?.mode));

  const renewGuestToken = useAtomAction(renewGuestTokenAtom);

  // Opening or reloading the room slides a guest's token forward by its full lifetime, so it does
  // not run out during an evening of play. A token the server refuses (expired on another tab, a
  // changed key) cannot be fixed by signing in: the guest rejoins the room by name.
  onMount(async () => {
    if (sessionSettled) return;
    const renewal = await renewGuestSession(() => renewGuestToken.trigger({}), registry);
    if (renewal === "refused") {
      await goto(`/join/${encodeURIComponent(roomCode)}`, { replaceState: true });
      return;
    }
    sessionSettled = true;
  });

  // The room's sheet, from ⋯ or a tap on the room's name.
  let menuOpen = $state(false);

  // The bar speaks for the room, not for one of its games: where the room stands, and the game
  // on its table only as part of that.
  const roomStatus = $derived(roomStatusLabel(room, knownPhase, modeLabel));
  const meta = $derived([roomStatus]);
  const ended = $derived(room !== null && isRoomOver(room));

  function signalLabel(value: RoomSignal) {
    if (value === "live") return m.room_layout_signal_live();
    if (value === "reconnecting") return m.room_layout_reconnecting();
    if (value === "offline") return m.room_layout_signal_offline();
    return m.room_layout_signal_syncing();
  }

  // A game decides whether its host takes a seat of their own; before one is chosen the room
  // holds its plain seats.
  function capacityOf(current: Room) {
    if (!hasGameChosen(current)) return m.room_layout_players_max({ count: current.maxPlayers });
    return roomCapacityLabel(current.mode, current.maxPlayers);
  }

  function isRoomOver(current: Room) {
    return current.status === "completed" || current.status === "archived";
  }

  function roomStatusLabel(current: Room | null, phase: string | null, game: string) {
    if (current === null) return m.room_layout_mode_loading();
    if (isRoomOver(current)) return m.room_status_over();
    const queued = current.queue?.[0];
    const waiting = !hasGameChosen(current) || current.currentSession?.endedAt !== undefined;
    if (waiting && queued) return m.room_status_lobby({ game: roomModeLabel(queued.gameId) });
    if (!hasGameChosen(current)) return m.room_status_pick_game();
    if (phase === "Playing" || phase === "Starting") return m.room_status_playing({ game });
    if (phase === "Finished") return m.room_status_results({ game });
    // The chosen game's own lobby: the players ready up for it.
    return m.room_status_game_lobby({ game });
  }

  function roomModeLabel(mode: GameModeId | undefined) {
    if (mode === "board") return boardName();
    if (mode === "quiz") return m.room_layout_mode_quiz();
    if (mode === "who-am-i") return m.room_layout_mode_whoami();
    return m.room_layout_mode_loading();
  }
</script>

<RoomFrame
  name={room?.name ?? roomCode}
  mark="partyround"
  markPending={room === null}
  stage={inLobby}
  night={room?.plan !== undefined}
  host={isOwner}
  {meta}
  {signal}
  signalLabel={statusLabel}
  {backHref}
  {backLabel}
  statusLabel={m.room_layout_status_aria()}
  onNameTap={() => (menuOpen = true)}
>
  {#snippet actions()}
    {#if room && isOwner}
      <PairDisplayDialog roomCode={room.code} />
    {/if}
    <Button
      variant="secondary"
      size="chrome"
      class="room-menu__trigger"
      aria-label={m.room_menu_open()}
      onclick={() => (menuOpen = true)}
    >
      <Ellipsis aria-hidden="true" />
    </Button>
  {/snippet}
  {#if loadFailed}
    <RoomLoadError {backHref} onRetry={() => registry.refresh(roomAtom(roomCode))} />
  {:else if !room || !sessionSettled}
    <DelayedLoading>
      <RoomLoadingState />
    </DelayedLoading>
  {:else}
    {@render children()}
  {/if}
</RoomFrame>

{#if room}
  <RoomMenuSheet
    bind:open={menuOpen}
    name={room.name}
    meta={[roomStatus, capacityOf(room)]}
    leaveHref={backHref}
    summaryHref={ended ? `/app/room/${room.code}/summary` : undefined}
  >
    {#if isOwner && roomKey}
      {#key `${room.mode}:${roomKey.roomCode}`}
        <RoomTopicsSwitch mode={room.mode} {roomKey} />
      {/key}
    {/if}
    {#if isOwner && !inLobby && roomKey}
      {#key `${room.mode}:${roomKey.roomCode}`}
        <RoomHostBar {room} {roomKey} placement="sheet" />
      {/key}
    {/if}
  </RoomMenuSheet>
{/if}
