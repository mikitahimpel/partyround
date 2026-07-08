<script lang="ts">
  import { ArrowRight } from "@lucide/svelte";
  import RoomThumb from "../room-thumb/room-thumb.svelte";
  import type { Room } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    room: Room;
  };
  let { room }: Props = $props();

  const modeLabel = $derived(room.mode === "who-am-i" ? m.room_card_mode_whoami() : m.room_card_mode_quiz());
  const isFallback = $derived(room.status === "archived");
  const canEnterRoom = $derived(room.status !== "completed" && room.status !== "archived");
  const statusLabel = $derived(roomStatusLabel(room.status));
  const statusPillClass = $derived(statusPillVariant(room.status));
  const actionLabel = $derived(roomActionLabel(room.status));

  function roomStatusLabel(status: Room["status"]) {
    if (status === "created") return m.room_card_status_ready();
    if (status === "active") return m.room_card_status_live();
    if (status === "completed") return m.room_card_status_completed();
    if (status === "archived") return m.room_card_status_archived();
    return m.room_card_status_open();
  }

  function statusPillVariant(status: Room["status"]) {
    if (status === "created") return "dashboard-room__pill dashboard-room__pill--ready";
    if (status === "active") return "dashboard-room__pill dashboard-room__pill--live";
    if (status === "completed") return "dashboard-room__pill dashboard-room__pill--done";
    if (status === "archived") return "dashboard-room__pill dashboard-room__pill--archived";
    return "dashboard-room__pill dashboard-room__pill--open";
  }

  function roomActionLabel(status: Room["status"]) {
    if (status === "active") return m.room_row_rejoin();
    if (status === "completed" || status === "archived") return m.room_row_closed();
    return m.room_row_open();
  }
</script>

<a
  class="dashboard-room dashboard-room--{room.mode}"
  class:is-disabled={!canEnterRoom}
  href={canEnterRoom ? `/app/room/${room.code}` : undefined}
  aria-disabled={canEnterRoom ? undefined : "true"}
>
  <RoomThumb code={room.code} mode={room.mode} fallback={isFallback} />
  <div class="dashboard-room__body">
    <div class="dashboard-room__topline">
      <span class={statusPillClass}><i aria-hidden="true"></i>{statusLabel}</span>
      <span class="dashboard-room__code">{room.code}</span>
    </div>
    <div class="dashboard-room__name">{room.name}</div>
    <div class="dashboard-room__meta">
      <span class="dashboard-room__meta-item">{modeLabel}</span>
      <span class="dashboard-room__meta-item">{m.room_row_seats({ count: room.maxPlayers })}</span>
    </div>
  </div>
  <div class="dashboard-room__actions">
    <span class="dashboard-room__reopen">
      {actionLabel}
      {#if canEnterRoom}
        <ArrowRight aria-hidden="true" />
      {/if}
    </span>
  </div>
</a>

<style>
  .dashboard-room {
    --room-accent: #23b7d2;
    --room-accent-soft: rgba(35, 183, 210, 0.09);
    --room-thumb-size: 4.35rem;
    --room-thumb-shadow:
      0 8px 16px rgba(16, 16, 20, 0.06),
      inset 0 0 0 1px rgba(255, 255, 255, 0.44);

    position: relative;
    display: grid;
    grid-template-columns: var(--room-thumb-size) minmax(0, 1fr) auto;
    gap: 1.05rem;
    align-items: center;
    width: 100%;
    min-height: 6.2rem;
    box-sizing: border-box;
    overflow: hidden;
    padding: 0.82rem 1.05rem;
    background:
      linear-gradient(90deg, var(--room-accent-soft), transparent 13rem),
      rgba(255, 255, 255, 0.7);
    border: 1px solid rgba(16, 16, 20, 0.085);
    border-radius: var(--radius);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.74);
    transition:
      background 200ms,
      border-color 200ms,
      box-shadow 200ms;
  }

  .dashboard-room--who-am-i {
    --room-accent: #f5b700;
    --room-accent-soft: rgba(245, 183, 0, 0.1);
  }

  .dashboard-room--quiz {
    --room-accent: #23b7d2;
    --room-accent-soft: rgba(35, 183, 210, 0.09);
  }

  .dashboard-room::before {
    position: absolute;
    inset: 0.82rem auto 0.82rem 0;
    width: 4px;
    content: "";
    background: linear-gradient(180deg, var(--room-accent), #ff6a3d);
    border-radius: 0 999px 999px 0;
  }

  .dashboard-room:hover {
    border-color: rgba(16, 16, 20, 0.18);
    background:
      linear-gradient(90deg, var(--room-accent-soft), transparent 13rem),
      rgba(255, 255, 255, 0.86);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.82);
  }

  .dashboard-room.is-disabled {
    cursor: default;
  }

  .dashboard-room.is-disabled:hover {
    border-color: rgba(16, 16, 20, 0.085);
    background:
      linear-gradient(90deg, var(--room-accent-soft), transparent 13rem),
      rgba(255, 255, 255, 0.7);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.74);
  }

  .dashboard-room:focus-visible {
    outline: none;
    border-color: rgba(16, 16, 20, 0.24);
    box-shadow:
      0 0 0 3px rgba(35, 183, 210, 0.18),
      inset 0 1px 0 rgba(255, 255, 255, 0.8);
  }

  .dashboard-room__body {
    display: grid;
    gap: 0.42rem;
    min-width: 0;
  }

  .dashboard-room__topline,
  .dashboard-room__meta,
  .dashboard-room__actions,
  .dashboard-room__reopen {
    display: flex;
    align-items: center;
  }

  .dashboard-room__topline {
    flex-wrap: wrap;
    gap: 0.42rem;
  }

  .dashboard-room__name {
    overflow: hidden;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 1.18rem;
    font-weight: 660;
    line-height: 1.1;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .dashboard-room__meta {
    flex-wrap: wrap;
    gap: 0.45rem;
    color: rgba(16, 16, 20, 0.58);
    font-size: 0.78rem;
    font-weight: 720;
  }

  .dashboard-room__meta-item {
    display: inline-flex;
    align-items: center;
    min-height: 1.5rem;
    padding: 0.25rem 0.52rem;
    background: rgba(16, 16, 20, 0.045);
    border: 1px solid rgba(16, 16, 20, 0.055);
    border-radius: 999px;
  }

  .dashboard-room__actions {
    justify-self: end;
    min-width: max-content;
  }

  .dashboard-room__reopen {
    justify-content: center;
    gap: 0.42rem;
    min-height: 2.55rem;
    padding: 0 0.95rem;
    color: #fff;
    background: #0a0a0c;
    border-radius: 999px;
    box-shadow: 0 14px 26px rgba(16, 16, 20, 0.16);
    font-size: 0.84rem;
    font-weight: 780;
    line-height: 1;
    transition:
      background 200ms,
      transform 200ms;
  }

  .dashboard-room__reopen :global(svg) {
    width: 0.95rem;
    height: 0.95rem;
    transition: transform 200ms;
  }

  .dashboard-room:hover .dashboard-room__reopen {
    background: #202024;
  }

  .dashboard-room.is-disabled .dashboard-room__reopen,
  .dashboard-room.is-disabled:hover .dashboard-room__reopen {
    color: rgba(16, 16, 20, 0.58);
    background: rgba(16, 16, 20, 0.07);
    box-shadow: none;
  }

  .dashboard-room:hover .dashboard-room__reopen :global(svg) {
    transform: translateX(2px);
  }

  .dashboard-room__pill,
  .dashboard-room__code {
    display: inline-flex;
    align-items: center;
    min-height: 1.5rem;
    padding: 0.25rem 0.52rem;
    font-size: 0.68rem;
    font-weight: 780;
    line-height: 1;
    text-transform: uppercase;
    letter-spacing: 0;
    border-radius: 999px;
  }

  .dashboard-room__pill {
    gap: 0.35rem;
  }

  .dashboard-room__pill i {
    width: 0.42rem;
    height: 0.42rem;
    background: currentcolor;
    border-radius: 999px;
  }

  .dashboard-room__pill--ready,
  .dashboard-room__pill--open {
    color: #0f766e;
    background: rgba(20, 184, 166, 0.12);
  }

  .dashboard-room__pill--live {
    color: #c2410c;
    background: rgba(255, 106, 61, 0.13);
  }

  .dashboard-room__pill--ready i,
  .dashboard-room__pill--open i {
    box-shadow: 0 0 0 4px rgba(20, 184, 166, 0.1);
  }

  .dashboard-room__pill--live i {
    box-shadow: 0 0 0 4px rgba(255, 106, 61, 0.12);
  }

  .dashboard-room__pill--done {
    color: #525258;
    background: rgba(16, 16, 20, 0.06);
  }

  .dashboard-room__pill--archived {
    color: rgba(16, 16, 20, 0.46);
    background: rgba(16, 16, 20, 0.055);
  }

  .dashboard-room__code {
    color: rgba(16, 16, 20, 0.62);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    background: rgba(255, 255, 255, 0.58);
    border: 1px solid rgba(16, 16, 20, 0.07);
  }

  @media (max-width: 640px) {
    .dashboard-room {
      --room-thumb-size: 4.05rem;

      grid-template-columns: var(--room-thumb-size) minmax(0, 1fr);
      gap: 0.78rem;
      min-height: 0;
      padding: 0.82rem;
    }

    .dashboard-room__actions {
      grid-column: 1 / -1;
      justify-self: stretch;
    }

    .dashboard-room__reopen {
      width: 100%;
      min-height: 2.65rem;
    }

    .dashboard-room__name {
      display: -webkit-box;
      overflow: hidden;
      white-space: normal;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      line-clamp: 2;
    }
  }
</style>
