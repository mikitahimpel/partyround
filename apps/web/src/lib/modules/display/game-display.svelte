<script lang="ts" generics="View">
  import type { Snippet } from "svelte";
  import type { Atom } from "effect/reactivity";
  import type { RoomState, Seat } from "@partyround/game-core";
  import { fromAtom } from "@partyround/atom-svelte";
  import type { ConnectionState, DisplayScreen } from "@partyround/client-session";
  import type { Room } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";
  import { emptyBoard, type Board } from "./board";
  import DisplayNotice from "./display-notice.svelte";
  import DisplayRoom from "./display-room.svelte";

  type Props = {
    room: Room;
    modeLabel: string;
    origin: string;
    screenAtom: Atom.Atom<DisplayScreen<View>>;
    connectionAtom: Atom.Atom<ConnectionState>;
    boardOf: (view: View, seats: ReadonlyArray<Seat>) => Board;
    stage: Snippet<[View, ReadonlyArray<Seat>]>;
  };
  let { room, modeLabel, origin, screenAtom, connectionAtom, boardOf, stage }: Props = $props();

  const screen = $derived(fromAtom(screenAtom));
  const connection = $derived(fromAtom(connectionAtom));
  const view = $derived(screen.current._tag === "Showing" ? screen.current.view : null);
  const board = $derived(view ? boardFor(view.room) : emptyBoard);

  function boardFor(state: RoomState<View>) {
    if (state._tag === "Lobby" || state._tag === "Starting") return emptyBoard;
    return boardOf(state.game, state.seats);
  }
</script>

{#if screen.current._tag === "Revoked"}
  <DisplayNotice title={m.display_notice_revoked_title()} body={m.display_notice_revoked_body()} />
{:else}
  <DisplayRoom
    {room}
    {modeLabel}
    {origin}
    connection={connection.current}
    state={view?.room ?? null}
    timerEndsAt={view?.timerEndsAt ?? null}
    {board}
    {stage}
  />
{/if}
