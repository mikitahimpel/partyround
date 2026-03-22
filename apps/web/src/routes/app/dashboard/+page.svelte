<script lang="ts">
  import { createQuery } from "@tanstack/svelte-query";
  import { Button } from "$lib/ui/components/button";
  import * as Card from "$lib/ui/components/card";
  import { getApiClient } from "$lib/core";
  import { fetchMyRooms } from "$lib/modules/dashboard";
  import { RoomCard } from "$lib/modules/room";

  const apiClient = getApiClient();

  const roomsQuery = createQuery(() => ({
    queryKey: ["rooms"] as const,
    queryFn: () => fetchMyRooms(apiClient),
  }));
</script>

<div class="max-w-4xl mx-auto p-6 space-y-6">
  <div class="flex justify-between items-center">
    <h1 class="text-3xl font-bold text-white">My Rooms</h1>
    <Button href="/app/room/create">Create Room</Button>
  </div>

  {#if roomsQuery.isLoading}
    <p class="text-white/60">Loading...</p>
  {:else if roomsQuery.isError}
    <p class="text-red-500">Failed to load rooms</p>
  {:else if !roomsQuery.data || roomsQuery.data.length === 0}
    <Card.Root>
      <Card.Content class="p-8 text-center">
        <p class="text-lg text-white/60">No rooms yet. Create one to get started!</p>
      </Card.Content>
    </Card.Root>
  {:else}
    <div class="grid gap-4 md:grid-cols-2">
      {#each roomsQuery.data as room}
        <RoomCard {room} />
      {/each}
    </div>
  {/if}
</div>
