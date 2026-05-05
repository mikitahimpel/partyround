<script lang="ts">
  import { createQuery } from "@tanstack/svelte-query";
  import { ArrowRight, Plus, Sparkles, Trophy, Users } from "@lucide/svelte";
  import { Button } from "$lib/ui/components/button";
  import { getApiClient } from "$lib/core";
  import { fetchMyRooms, EmptyRooms } from "$lib/modules/dashboard";
  import { RoomCard, RoomCardSkeleton } from "$lib/modules/room";

  const apiClient = getApiClient();

  const roomsQuery = createQuery(() => ({
    queryKey: ["rooms"] as const,
    queryFn: () => fetchMyRooms(apiClient),
  }));

  const rooms = $derived(roomsQuery.data ?? []);
  const openRoomCount = $derived(rooms.filter((room) => room.status === "open").length);
  const seatCount = $derived(rooms.reduce((total, room) => total + room.maxPlayers, 0));
</script>

<svelte:head>
  <title>Dashboard · Party Games</title>
</svelte:head>

<div class="app-page space-y-8">
  <section class="app-hero dashboard-hero">
    <div class="app-hero__content dashboard-hero__content">
      <span class="public-kicker">Host rooms</span>
      <div class="space-y-4">
        <h1 class="app-title">Your rooms are ready.</h1>
        <p class="app-copy">
          Reopen a lobby, tune the next round, or spin up a fresh room.
        </p>
      </div>
      <div class="dashboard-actions" aria-label="Room actions">
        <Button href="/app/room/create" class="dashboard-actions__primary">
          <Plus />
          Create Room
        </Button>
        <Button href="/join/DEMO42" variant="outline" class="dashboard-actions__secondary">
          Demo
          <ArrowRight />
        </Button>
      </div>
    </div>

    <div class="app-stage-preview app-stage-preview--dashboard" aria-hidden="true">
      <img class="app-stage-preview__primary" src="/images/props/invite-code-tile.png" alt="" />
      <img class="app-stage-preview__secondary" src="/images/props/timer-puck.png" alt="" />
      <div class="app-stage-panel">
        <div>
          <span><i></i> Host deck</span>
          <span>{openRoomCount}</span>
        </div>
        <strong>Rooms</strong>
        <p>{rooms.length || 0} saved lobbies</p>
      </div>
    </div>
  </section>

  <section class="app-metrics" aria-label="Room summary">
    <div>
      <Sparkles />
      <span>Saved rooms</span>
      <strong>{rooms.length}</strong>
    </div>
    <div>
      <Users />
      <span>Total seats</span>
      <strong>{seatCount}</strong>
    </div>
    <div>
      <Trophy />
      <span>Open</span>
      <strong>{openRoomCount}</strong>
    </div>
  </section>

  <section class="space-y-4">
    <div class="app-section-heading">
      <div>
        <h2>Rooms</h2>
        <p>Choose the lobby for the next reveal.</p>
      </div>
      <Button href="/app/room/create" variant="outline" size="sm">
        <Plus />
        New room
      </Button>
    </div>

    {#if roomsQuery.isLoading}
      <div class="rooms-grid">
        {#each Array(4) as _}
          <RoomCardSkeleton />
        {/each}
      </div>
    {:else if roomsQuery.isError}
      <div class="app-alert app-alert--error">Failed to load rooms</div>
    {:else if !roomsQuery.data || roomsQuery.data.length === 0}
      <EmptyRooms />
    {:else}
      <div class="rooms-grid">
        {#each roomsQuery.data as room}
          <RoomCard {room} />
        {/each}
      </div>
    {/if}
  </section>
</div>
