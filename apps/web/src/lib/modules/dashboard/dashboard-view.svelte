<script lang="ts">
    import { createQuery } from "@tanstack/svelte-query";
    import { Button } from "$lib/ui/components/button";
    import * as Card from "$lib/ui/components/card";
    import { getApiClient } from "$lib/core";
    import { fetchMyRooms } from "./dashboard-service";

    const apiClient = getApiClient();

    const roomsQuery = createQuery({
        queryKey: ["rooms"],
        queryFn: () => fetchMyRooms(apiClient),
    });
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
                <p class="text-lg text-white/60">
                    No rooms yet. Create one to get started!
                </p>
            </Card.Content>
        </Card.Root>
    {:else}
        <div class="grid gap-4 md:grid-cols-2">
            {#each roomsQuery.data as room}
                <a href="/app/room/{room.code}" class="block">
                    <Card.Root class="hover:border-white/30 transition-colors">
                        <Card.Header>
                            <Card.Title>{room.name}</Card.Title>
                            <Card.Description>
                                {room.mode === "who-am-i" ? "Who Am I" : "Quiz"} ·
                                {room.status} · max {room.maxPlayers} players
                            </Card.Description>
                        </Card.Header>
                        <Card.Footer>
                            <span class="text-sm text-white/40"
                                >Code: {room.code}</span
                            >
                        </Card.Footer>
                    </Card.Root>
                </a>
            {/each}
        </div>
    {/if}
</div>
