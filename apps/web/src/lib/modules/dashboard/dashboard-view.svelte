<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import * as Card from "$lib/ui/components/card";

  interface Room {
    id: string;
    code: string;
    name: string;
    mode: string;
    status: string;
    maxPlayers: number;
  }

  let rooms: Room[] = $state([]);
  let loading = $state(true);

  $effect(() => {
    fetch("/api/rooms", {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    })
      .then((r) => r.json())
      .then((data) => {
        rooms = data;
        loading = false;
      })
      .catch(() => {
        loading = false;
      });
  });
</script>

<div class="max-w-4xl mx-auto p-6 space-y-6">
  <div class="flex justify-between items-center">
    <h1 class="text-3xl font-bold text-white">My Rooms</h1>
    <Button href="/app/room/create">Create Room</Button>
  </div>

  {#if loading}
    <p class="text-white/60">Loading...</p>
  {:else if rooms.length === 0}
    <Card.Root>
      <Card.Content class="p-8 text-center">
        <p class="text-lg text-white/60">No rooms yet. Create one to get started!</p>
      </Card.Content>
    </Card.Root>
  {:else}
    <div class="grid gap-4 md:grid-cols-2">
      {#each rooms as room}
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
      {/each}
    </div>
  {/if}
</div>
