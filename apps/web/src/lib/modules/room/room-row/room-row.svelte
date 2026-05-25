<script lang="ts">
  import { ChevronRight } from "@lucide/svelte";
  import RoomThumb from "../room-thumb/room-thumb.svelte";
  import type { Room } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    room: Room;
  };
  let { room }: Props = $props();

  const modeLabel = $derived(room.mode === "who-am-i" ? m.room_card_mode_whoami() : m.room_card_mode_quiz());
  const isFallback = $derived(room.status === "archived");
  const showStatus = $derived(room.status === "active" || room.status === "completed");
  const statusLabel = $derived(roomStatusLabel(room.status));
  const statusPillClass = $derived(statusPillVariant(room.status));

  function roomStatusLabel(status: Room["status"]) {
    if (status === "active") return m.room_card_status_live();
    if (status === "completed") return m.room_card_status_completed();
    return "";
  }

  function statusPillVariant(status: Room["status"]) {
    if (status === "active") return "dashboard-room__pill dashboard-room__pill--live";
    if (status === "completed") return "dashboard-room__pill dashboard-room__pill--done";
    return "dashboard-room__pill";
  }
</script>

<a class="dashboard-room" href="/app/room/{room.code}">
  <RoomThumb code={room.code} mode={room.mode} fallback={isFallback} />
  <div class="dashboard-room__body">
    <div class="dashboard-room__name">{room.name}</div>
    <div class="dashboard-room__meta">
      <span class="dashboard-room__code">{room.code}</span>
      <span class="dashboard-room__dot">·</span>
      <span>{modeLabel}</span>
      <span class="dashboard-room__dot">·</span>
      <span>{m.room_row_seats({ count: room.maxPlayers })}</span>
    </div>
  </div>
  <div class="dashboard-room__actions">
    {#if showStatus}
      <span class={statusPillClass}>{statusLabel}</span>
    {/if}
    <span class="dashboard-room__chev">
      <ChevronRight />
    </span>
  </div>
</a>

<style>
  .dashboard-room {
    display: grid;
    grid-template-columns: var(--room-thumb-size, 4rem) 1fr auto;
    gap: 1rem;
    align-items: center;
    padding: 1rem;
    background: #fff;
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    transition:
      transform 200ms,
      border-color 200ms,
      box-shadow 200ms;
  }

  .dashboard-room:hover {
    transform: translateY(-2px);
    border-color: rgba(16, 16, 20, 0.18);
    box-shadow: 0 14px 30px rgba(16, 16, 20, 0.08);
  }

  .dashboard-room__body {
    min-width: 0;
  }

  .dashboard-room__name {
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 1.125rem;
    font-weight: 600;
    line-height: 1.1;
  }

  .dashboard-room__meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.625rem;
    margin-top: 0.25rem;
    color: #7a7a82;
    font-size: 0.82rem;
  }

  .dashboard-room__code {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    color: #7a7a82;
    font-size: 0.78rem;
    letter-spacing: 0.06em;
    padding: 0;
    background: none;
    border: none;
    border-radius: 0;
  }

  .dashboard-room__chev {
    color: #b3b3ba;
    display: inline-flex;
    align-items: center;
    transition:
      transform 200ms,
      color 200ms;
  }

  .dashboard-room:hover .dashboard-room__chev {
    color: #101014;
    transform: translateX(2px);
  }

  .dashboard-room__dot {
    color: #cdcdd3;
  }

  .dashboard-room__actions {
    display: flex;
    align-items: center;
    gap: 0.625rem;
  }

  .dashboard-room__pill {
    display: inline-flex;
    align-items: center;
    padding: 0.25rem 0.625rem;
    font-size: 0.7rem;
    font-weight: 720;
    letter-spacing: 0.04em;
    border-radius: 999px;
  }

  .dashboard-room__pill--live {
    color: #047857;
    background: rgba(16, 185, 129, 0.13);
  }

  .dashboard-room__pill--done {
    color: #525258;
    background: rgba(16, 16, 20, 0.06);
  }

  .dashboard-room {
    --room-thumb-size: 4rem;
  }
</style>
