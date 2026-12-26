<script lang="ts">
  import { page } from "$app/state";
  import { ArrowLeft } from "@lucide/svelte";
  import { Option } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { fromAtom } from "@partyround/atom-svelte";
  import { connectionFor, credentialsAtom, roomAtom } from "@partyround/client-session";
  import { Alert } from "@partyround/ui/alert";
  import type { GameModeId } from "@partyround/schema";
  import { PairDisplayDialog } from "$lib/modules/display";
  import { RoomLoadingState, roomKeyOf, signalOf, type RoomSignal } from "$lib/modules/room";
  import * as m from "$lib/paraglide/messages";

  let { children } = $props();

  const roomCode = $derived(page.params.roomCode ?? "");
  const roomResult = $derived(fromAtom(roomAtom(roomCode)));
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
  const modeLabel = $derived(roomModeLabel(room?.mode));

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

<div class="room-stage-canvas" aria-hidden="true"></div>
<div class="room-page">
  <div class="room-status-band" aria-label={m.room_layout_status_aria()}>
    <a class="room-status-band__back" href="/app/dashboard" aria-label={m.room_layout_back_to_dashboard()}>
      <ArrowLeft />
    </a>
    <h1 class="room-status-band__name" title={room?.name ?? roomCode}>{room?.name ?? roomCode}</h1>
    <div class="room-status-band__meta">
      <span class="room-status-band__cell room-status-band__cell--mode">{m.room_layout_mode_label()} <span>{modeLabel}</span></span>
      <span class="room-status-band__sep" aria-hidden="true">·</span>
      <span class="room-status-band__cell room-status-band__cell--seats">
        {m.room_layout_seats_label()} <span>{room ? m.room_layout_seats_value({ count: room.maxPlayers }) : m.room_layout_seats_unknown()}</span>
      </span>
    </div>
    {#if room && isOwner}
      <span class="room-status-band__display"><PairDisplayDialog roomCode={room.code} /></span>
    {/if}
    <span
      class="room-status-band__signal"
      class:is-warning={signal !== "live"}
      aria-label={statusLabel}
      aria-live="polite"
      title={statusLabel}
    >
      <i></i>
      <span class="room-status-band__signal-text">{statusLabel}</span>
    </span>
  </div>

  <main class="room-stage">
    {#if loadFailed}
      <Alert variant="error">{m.room_layout_load_error()}</Alert>
    {:else if !room}
      <RoomLoadingState />
    {:else}
      {@render children()}
    {/if}
  </main>
</div>

<style>
  /* Stage atmosphere: a warm-peach + cool-cyan pair behind the 78rem container
     so the cream gutters at 1440/1600 read as composed space, not absence.
     Lives outside the page so it doesn't compete with content stacking. */
  .room-stage-canvas {
    position: fixed;
    inset: 0;
    z-index: 0;
    pointer-events: none;
  }

  .room-stage-canvas::before {
    position: absolute;
    inset: 0;
    content: "";
    background:
      radial-gradient(circle at 14% 12%, rgba(255, 154, 75, 0.22), transparent 22rem),
      radial-gradient(circle at 86% 88%, rgba(35, 183, 210, 0.22), transparent 24rem);
  }

  @media (max-width: 1023px) {
    .room-stage-canvas::before {
      background:
        radial-gradient(circle at 12% 8%, rgba(255, 154, 75, 0.14), transparent 14rem),
        radial-gradient(circle at 88% 92%, rgba(35, 183, 210, 0.14), transparent 14rem);
    }
  }

  .room-page {
    position: relative;
    z-index: 1;
    width: min(
      calc(100% - var(--app-shell-gutter, 1rem) - var(--app-shell-gutter, 1rem)),
      var(--app-shell-max-width, 72rem)
    );
    margin-inline: auto;
    padding: clamp(0.85rem, 2.5vw, 1.75rem) 0 4rem;
    display: flex;
    flex-direction: column;
    gap: 1.15rem;
  }

  @media (min-width: 1024px) {
    .room-page {
      gap: 1.4rem;
    }
  }

  .room-status-band {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.7rem;
    padding: 0.55rem 0.8rem 0.55rem 0.55rem;
    background: rgba(255, 255, 255, 0.78);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    color: rgba(16, 16, 20, 0.55);
    font-size: 0.8rem;
    backdrop-filter: blur(20px);
    box-shadow: 0 18px 44px rgba(16, 16, 20, 0.06);
    position: relative;
    z-index: 2;
  }

  @media (min-width: 1024px) {
    .room-status-band {
      gap: 0.95rem;
      padding: 0.6rem 1rem 0.6rem 0.6rem;
      font-size: 0.8rem;
      min-height: 3rem;
    }
  }

  @media (min-width: 1280px) {
    .room-status-band {
      min-height: 3.25rem;
    }
  }

  .room-status-band__back {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    color: rgba(16, 16, 20, 0.62);
    background: transparent;
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: 999px;
    transition:
      background 160ms,
      color 160ms,
      border-color 160ms;
  }

  .room-status-band__back:hover {
    color: #101014;
    background: rgba(16, 16, 20, 0.05);
    border-color: rgba(16, 16, 20, 0.16);
  }

  .room-status-band__back :global(svg) {
    width: 1rem;
    height: 1rem;
  }

  /* Room name: the anchor of the row. ClashDisplay small-caps weight 680,
     ~1.05rem. The rest recedes. */
  .room-status-band__name {
    margin: 0;
    padding: 0;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 0.94rem;
    font-weight: 680;
    line-height: 1;
    letter-spacing: 0.02em;
    text-transform: uppercase;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
    max-width: 18rem;
  }

  @media (min-width: 1024px) {
    .room-status-band__name {
      font-size: 1.05rem;
    }
  }

  .room-status-band__meta {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    min-width: 0;
  }

  .room-status-band__cell {
    display: inline-flex;
    align-items: center;
    gap: 0.32rem;
    color: rgba(16, 16, 20, 0.5);
    font-size: 0.8rem;
    font-weight: 500;
    letter-spacing: 0;
  }

  .room-status-band__cell span {
    color: rgba(16, 16, 20, 0.7);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .room-status-band__sep {
    color: rgba(16, 16, 20, 0.22);
  }

  .room-status-band__signal {
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
    margin-left: auto;
    padding: 0.32rem 0.78rem;
    color: #047857;
    font-size: 0.78rem;
    font-weight: 720;
    letter-spacing: 0.04em;
    background: rgba(16, 185, 129, 0.13);
    border-radius: 999px;
  }

  .room-status-band__display {
    margin-left: auto;
  }

  .room-status-band__display + .room-status-band__signal {
    margin-left: 0;
  }

  .room-status-band__signal i {
    width: 0.42rem;
    height: 0.42rem;
    background: #16a34a;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.18);
  }

  .room-status-band__signal.is-warning {
    color: #9a3412;
    background: rgba(255, 106, 61, 0.14);
  }

  .room-status-band__signal.is-warning i {
    background: #ff6a3d;
    box-shadow: 0 0 0 4px rgba(255, 106, 61, 0.18);
  }

  .room-stage {
    position: relative;
    padding-block: clamp(0.5rem, 2vw, 1rem);
    min-width: 0;
  }

  @media (min-width: 1024px) {
    .room-page :global(.quiz-stage-bleed__inner),
    .room-page :global(.who-stage-bleed__inner) {
      max-width: calc(
        var(--app-shell-max-width, 72rem) + var(--app-shell-gutter, 3rem) +
          var(--app-shell-gutter, 3rem)
      );
      padding-inline: var(--app-shell-gutter, clamp(1.25rem, 5vw, 3rem));
    }
  }

  @media (max-width: 640px) {
    .room-page {
      padding-bottom: 5.5rem;
      gap: 0.9rem;
    }

    .room-status-band {
      display: grid;
      grid-template-columns: 2.75rem minmax(0, 1fr) auto auto;
      grid-template-areas:
        "back name display signal"
        "back meta display signal";
      column-gap: 0.65rem;
      row-gap: 0.18rem;
      align-items: center;
      flex-wrap: nowrap;
      padding: 0.45rem 0.6rem 0.45rem 0.45rem;
      font-size: 0.78rem;
    }

    .room-status-band__back {
      grid-area: back;
      width: 2.75rem;
      height: 2.75rem;
    }

    .room-status-band__name {
      grid-area: name;
      font-size: 0.88rem;
      line-height: 1.05;
      max-width: none;
    }

    .room-status-band__meta {
      grid-area: meta;
      overflow: hidden;
      font-size: 0.74rem;
    }

    .room-status-band__cell {
      font-size: 0.74rem;
    }

    .room-status-band__cell--mode {
      max-width: 100%;
      min-width: 0;
    }

    .room-status-band__cell--mode span {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .room-status-band__cell--seats,
    .room-status-band__sep {
      display: none;
    }

    .room-status-band__display {
      grid-area: display;
      margin-left: 0;
    }

    .room-status-band__signal {
      grid-area: signal;
      justify-content: center;
      justify-self: end;
      width: 2rem;
      height: 2rem;
      margin-left: 0;
      padding: 0;
    }

    .room-status-band__signal-text {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: -1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }
  }
</style>
