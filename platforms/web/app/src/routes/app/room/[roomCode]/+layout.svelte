<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { Exit, Option } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import {
    checkSessionAtom,
    connectionFor,
    credentialsAtom,
    roomAtom,
    roomViewAtom,
  } from "@partyround/client-session";
  import type { GameModeId } from "@partyround/schema";
  import {
    RoomFrame,
    RoomLoadError,
    RoomLoadingState,
    roomKeyOf,
    signalOf,
    type RoomSignal,
  } from "$lib/modules/room";
  import { MonitorPlay } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { PairDisplayDialog } from "$lib/modules/display";
  import { currentCredentials, forgetGuest, isGuest, isUnauthorized } from "$lib/core";
  import * as m from "$lib/paraglide/messages";

  let { children } = $props();

  const registry = getAtomRegistry();

  const roomCode = $derived(page.params.roomCode ?? "");
  const roomResult = $derived(fromAtom(roomViewAtom(roomCode)));
  const credentials = fromAtom(credentialsAtom);
  const room = $derived(Option.getOrNull(AsyncResult.value(roomResult.current)));
  const loadFailed = $derived(AsyncResult.isFailure(roomResult.current));
  const connection = $derived(
    room ? fromAtom(connectionFor(room.mode)(roomKeyOf(room, credentials.current))) : null,
  );
  const signal = $derived<RoomSignal>(
    loadFailed ? "offline" : connection ? signalOf(connection.current) : "syncing",
  );
  const statusLabel = $derived(signalLabel(signal));
  const isOwner = $derived(
    room !== null && Option.getOrNull(credentials.current)?.userId === room.createdBy,
  );
  const guest = $derived(isGuest(credentials.current));
  const backHref = $derived(guest ? "/" : "/app/dashboard");
  const modeLabel = $derived(roomModeLabel(room?.mode));

  const checkSession = useAtomAction(checkSessionAtom);

  // The room loads without a session and a refused socket shows only as "offline", so a guest
  // asks the server directly. When it no longer accepts the token (its key changed, or it was
  // tampered with) there is no account to sign in to: the guest rejoins the room by name.
  onMount(async () => {
    if (!isGuest(currentCredentials(registry))) return;
    const exit = await checkSession.trigger({});
    if (Exit.isSuccess(exit) || !isUnauthorized(exit.cause)) return;
    forgetGuest(registry);
    await goto(`/join/${encodeURIComponent(roomCode)}`, { replaceState: true });
  });

  const meta = $derived(
    room ? [modeLabel, m.room_layout_players_max({ count: room.maxPlayers })] : [modeLabel],
  );

  function signalLabel(value: RoomSignal) {
    if (value === "live") return m.room_layout_signal_live();
    if (value === "reconnecting") return m.room_layout_reconnecting();
    if (value === "offline") return m.room_layout_signal_offline();
    return m.room_layout_signal_syncing();
  }

  function roomModeLabel(mode: GameModeId | undefined) {
    if (mode === "quiz") return m.room_layout_mode_quiz();
    if (mode === "who-am-i") return m.room_layout_mode_whoami();
    if (mode === "signal") return m.room_layout_mode_signal();
    return m.room_layout_mode_loading();
  }
</script>

<RoomFrame
  name={room?.name ?? roomCode}
  mark={room?.mode}
  {meta}
  {signal}
  signalLabel={statusLabel}
  {backHref}
  backLabel={guest ? m.room_layout_back_home() : m.room_layout_back_to_dashboard()}
  statusLabel={m.room_layout_status_aria()}
>
  {#snippet actions()}
    {#if room && isOwner}
      <Button
        href="/display?pair={encodeURIComponent(room.code)}"
        target="_blank"
        variant="secondary"
        size="sm"
        aria-label={m.display_host_open_here_aria()}
      >
        <MonitorPlay />{m.display_host_open_here()}
      </Button>
      <PairDisplayDialog roomCode={room.code} />
    {/if}
  {/snippet}
  {#if loadFailed}
    <RoomLoadError {backHref} onRetry={() => registry.refresh(roomAtom(roomCode))} />
  {:else if !room}
    <RoomLoadingState />
  {:else}
    {@render children()}
  {/if}
</RoomFrame>
