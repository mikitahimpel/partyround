<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import RoomThumb from "../room-thumb/room-thumb.svelte";
  import type { Room } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    room: Room;
  };
  let { room }: Props = $props();

  const modeLabel = $derived(room.mode === "who-am-i" ? m.room_card_mode_whoami() : m.room_card_mode_quiz());
  const isFallback = $derived(room.status === "archived");
  const statusLabel = $derived(roomStatusLabel(room.status));
  const statusPillClass = $derived(statusPillVariant(room.status));

  function roomStatusLabel(status: Room["status"]) {
    if (status === "created") return m.room_card_status_ready();
    if (status === "active") return m.room_card_status_live();
    if (status === "completed") return m.room_card_status_completed();
    if (status === "archived") return m.room_card_status_archived();
    return m.room_card_status_open();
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
      <span>{m.room_row_seats({ count: room.maxPlayers })}</span>
    </div>
  </div>
  <div class="dashboard-room__actions">
    <span class={statusPillClass}>{statusLabel}</span>
    <Button variant="secondary" size="sm">{m.room_row_reopen()}</Button>
  </div>
</a>
