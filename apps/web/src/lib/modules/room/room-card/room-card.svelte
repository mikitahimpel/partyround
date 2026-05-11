<script lang="ts">
  import { ArrowRight, Users } from "@lucide/svelte";
  import * as Card from "$lib/ui/components/card";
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

  function roomStatusLabel(status: Room["status"]) {
    if (status === "created") return m.room_card_status_ready();
    if (status === "active") return m.room_card_status_live();
    if (status === "completed") return m.room_card_status_completed();
    if (status === "archived") return m.room_card_status_archived();
    return m.room_card_status_open();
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
            {m.room_card_code({ code: room.code })}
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
        {m.room_card_seats({ count: room.maxPlayers })}
      </span>
      <ArrowRight class="room-card__arrow" />
    </Card.Footer>
  </Card.Root>
</a>
