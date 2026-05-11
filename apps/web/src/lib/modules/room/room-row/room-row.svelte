<script lang="ts">
  import { ChevronRight } from "@lucide/svelte";
  import RoomThumb from "../room-thumb/room-thumb.svelte";
  import type { Room } from "@partyround/schema";

  type Props = {
    room: Room;
  };
  let { room }: Props = $props();

  const modeLabel = $derived(room.mode === "who-am-i" ? "Who Am I" : "Quiz");
  const isFallback = $derived(room.status === "archived");
  const showStatus = $derived(room.status === "active" || room.status === "completed");
  const statusLabel = $derived(roomStatusLabel(room.status));
  const statusPillClass = $derived(statusPillVariant(room.status));

  function roomStatusLabel(status: Room["status"]) {
    if (status === "active") return "live";
    if (status === "completed") return "completed";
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
      <span>{room.maxPlayers} seats</span>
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
