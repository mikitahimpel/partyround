<script lang="ts">
  import { ArrowRight, Users } from "@lucide/svelte";
  import * as Card from "$lib/ui/components/card";
  import type { Room } from "@party-games/schema";

  type Props = {
    room: Room;
  };
  let { room }: Props = $props();

  const modeLabel = $derived(room.mode === "who-am-i" ? "Who Am I" : "Quiz");
</script>

<a href="/app/room/{room.code}" class="room-card-link">
  <Card.Root class="room-card">
    <Card.Header class="room-card__header">
      <div class="room-card__topline">
        <span class="room-card__chip">{room.status}</span>
        <span class="room-card__mode">{modeLabel}</span>
      </div>
      <Card.Title>{room.name}</Card.Title>
      <Card.Description>
        max {room.maxPlayers} players
      </Card.Description>
    </Card.Header>
    <Card.Footer class="room-card__footer">
      <span>Code: {room.code}</span>
      <span class="room-card__seats">
        <Users />
        {room.maxPlayers}
      </span>
      <ArrowRight class="room-card__arrow" />
    </Card.Footer>
  </Card.Root>
</a>
