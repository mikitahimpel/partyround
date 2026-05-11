<script lang="ts">
  import { ArrowRight, Users } from "@lucide/svelte";
  import * as Card from "$lib/ui/components/card";
  import RoomThumb from "../room-thumb/room-thumb.svelte";
  import type { Room } from "@partyround/schema";

  type Props = {
    room: Room;
  };
  let { room }: Props = $props();

  const modeLabel = $derived(room.mode === "who-am-i" ? "Who Am I" : "Quiz");
  const isFallback = $derived(room.status === "archived");
  const statusLabel = $derived(roomStatusLabel(room.status));

  function roomStatusLabel(status: Room["status"]) {
    if (status === "created") return "ready";
    if (status === "active") return "live";
    if (status === "completed") return "completed";
    if (status === "archived") return "archived";
    return "open";
  }
</script>

<a href="/app/room/{room.code}" class="room-card-link">
  <Card.Root class="room-card room-card--{room.mode}">
    <Card.Header class="room-card__header">
      <div class="room-card__topline">
        <span class="room-card__chip"><i></i>{statusLabel}</span>
        <span class="room-card__mode">{modeLabel}</span>
      </div>
      <div class="room-card__identity">
        <RoomThumb code={room.code} mode={room.mode} fallback={isFallback} />
        <div class="room-card__copy">
          <Card.Title>{room.name}</Card.Title>
          <Card.Description>
            Code: {room.code}
          </Card.Description>
        </div>
      </div>
    </Card.Header>
    <Card.Footer class="room-card__footer">
      <div class="room-card__players" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </div>
      <span class="room-card__seats">
        <Users />
        max {room.maxPlayers} players
      </span>
      <ArrowRight class="room-card__arrow" />
    </Card.Footer>
  </Card.Root>
</a>
