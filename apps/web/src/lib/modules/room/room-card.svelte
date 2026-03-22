<script lang="ts">
  import * as Card from "$lib/ui/components/card";
  import type { Room } from "@party-games/schema";

  interface Props {
    room: Room;
  }

  let { room }: Props = $props();
</script>

<a href="/app/room/{room.code}" class="block">
  <Card.Root class="hover:border-white/30 transition-colors">
    <Card.Header>
      <Card.Title>{room.name}</Card.Title>
      <Card.Description>
        {room.mode === "who-am-i" ? "Who Am I" : "Quiz"} · {room.status} · max {room.maxPlayers} players
      </Card.Description>
    </Card.Header>
    <Card.Footer>
      <span class="text-sm text-white/40">Code: {room.code}</span>
    </Card.Footer>
  </Card.Root>
</a>
