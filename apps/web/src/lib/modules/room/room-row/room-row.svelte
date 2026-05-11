<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import RoomThumb from "../room-thumb/room-thumb.svelte";
  import type { Room } from "@partyround/schema";

  type Props = {
    room: Room;
  };
  let { room }: Props = $props();

  const modeLabel = $derived(room.mode === "who-am-i" ? "Who Am I" : "Quiz");
  const isFallback = $derived(room.status === "archived");
  const statusLabel = $derived(roomStatusLabel(room.status));
  const statusPillClass = $derived(statusPillVariant(room.status));

  function roomStatusLabel(status: Room["status"]) {
    if (status === "created") return "ready";
    if (status === "active") return "live";
    if (status === "completed") return "completed";
    if (status === "archived") return "archived";
    return "open";
  }

  function statusPillVariant(status: Room["status"]) {
    if (status === "active" || status === "created" || status === "open") {
      return "dashboard-room__pill dashboard-room__pill--ready";
    }
    if (status === "completed") return "dashboard-room__pill dashboard-room__pill--wait";
    return "dashboard-room__pill dashboard-room__pill--host";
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
    <span class={statusPillClass}>{statusLabel}</span>
    <Button variant="secondary" size="sm">Reopen</Button>
  </div>
</a>
