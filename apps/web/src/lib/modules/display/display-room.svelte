<script lang="ts" generics="View">
  import type { Snippet } from "svelte";
  import type { RoomState, Seat } from "@partyround/game-core";
  import type { ConnectionState } from "@partyround/client-session";
  import type { Room } from "@partyround/schema";
  import { BrandLockup } from "$lib/components/layout";
  import * as m from "$lib/paraglide/messages";
  import type { Board } from "./board";
  import ConnectionPill from "./connection-pill.svelte";
  import JoinPanel from "./join-panel.svelte";
  import PresenceList from "./presence-list.svelte";
  import Scoreboard from "./scoreboard.svelte";
  import LobbyStage from "./stage/lobby-stage.svelte";
  import TimerBadge from "./timer-badge.svelte";

  type Props = {
    room: Room;
    modeLabel: string;
    origin: string;
    connection: ConnectionState;
    state: RoomState<View> | null;
    timerEndsAt: number | null;
    board: Board;
    stage: Snippet<[View, ReadonlyArray<Seat>]>;
  };
  let { room, modeLabel, origin, connection, state, timerEndsAt, board, stage }: Props = $props();

  const seats = $derived(state?.seats ?? []);
  const countdownTo = $derived(state?._tag === "Starting" ? state.startsAt : timerEndsAt);

  function phaseLabel(current: RoomState<View> | null) {
    if (current === null) return m.display_connection_connecting();
    switch (current._tag) {
      case "Lobby":
        return m.display_phase_lobby();
      case "Starting":
        return m.display_phase_starting();
      case "Playing":
        return m.display_phase_playing();
      case "Finished":
        return m.display_phase_finished();
    }
  }
</script>

<div class="room">
  <header class="room__bar">
    <BrandLockup />
    <h1 class="room__name">{room.name}</h1>
    <span class="room__meta">{modeLabel} · {phaseLabel(state)}</span>
    <span class="room__spacer"></span>
    {#if countdownTo !== null}
      <TimerBadge endsAt={countdownTo} label={m.display_timer_label()} />
    {/if}
    <ConnectionPill {connection} />
  </header>

  <main class="room__stage">
    {#if state === null}
      <p class="room__waiting">{m.display_notice_loading_room()}</p>
    {:else if state._tag === "Lobby" || state._tag === "Starting"}
      <LobbyStage starting={state._tag === "Starting"} {seats} />
    {:else}
      {@render stage(state.game, seats)}
    {/if}
  </main>

  <aside class="room__side">
    <JoinPanel roomCode={room.code} {origin} />
    <PresenceList {seats} showReadiness={state?._tag === "Lobby"} />
    <Scoreboard {board} />
  </aside>
</div>

<style>
  .room {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(18em, 26em);
    grid-template-rows: auto minmax(0, 1fr);
    gap: var(--space-6) var(--space-8);
    height: 100svh;
    padding: clamp(1.25rem, 2.5vw, 2.5rem);
  }

  .room__bar {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    gap: var(--space-4);
    min-width: 0;
  }

  .room__name {
    margin: 0 0 0 var(--space-4);
    padding-left: var(--space-4);
    overflow: hidden;
    font-size: 1.35em;
    font-weight: 650;
    text-overflow: ellipsis;
    white-space: nowrap;
    border-left: 1px solid var(--color-border-strong);
  }

  .room__meta {
    color: var(--color-foreground-muted);
    white-space: nowrap;
  }

  .room__spacer {
    flex: 1;
  }

  .room__stage {
    display: grid;
    min-height: 0;
    padding: clamp(1.5rem, 3vw, 3rem);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-2xl);
    overflow: hidden;
  }

  .room__waiting {
    place-self: center;
    color: var(--color-foreground-muted);
    font-size: 1.3em;
  }

  .room__side {
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
    min-height: 0;
    overflow: hidden;
  }

  @media (max-width: 900px) {
    .room {
      grid-template-columns: 1fr;
      grid-template-rows: auto auto auto;
      height: auto;
    }
  }
</style>
