<script lang="ts">
  import { createQuery } from "@tanstack/svelte-query";
  import { ArrowRight, Gamepad2, Plus, Sparkles, Trophy, Users } from "@lucide/svelte";
  import { Button } from "$lib/ui/components/button";
  import { getApiClient } from "$lib/core";
  import { fetchMyRooms, EmptyRooms } from "$lib/modules/dashboard";
  import { RoomCard, RoomCardSkeleton } from "$lib/modules/room";
  import type { Room } from "@partyround/schema";

  const apiClient = getApiClient();

  const roomsQuery = createQuery(() => ({
    queryKey: ["rooms"] as const,
    queryFn: () => fetchMyRooms(apiClient),
  }));

  const rooms = $derived(roomsQuery.data ?? []);
  const readyRoomCount = $derived(
    rooms.filter((room) => room.status !== "archived" && room.status !== "completed").length,
  );
  const seatCount = $derived(rooms.reduce((total, room) => total + room.maxPlayers, 0));
  const featuredRoom = $derived<Room | null>(
    rooms.find((room) => room.status === "open") ?? rooms[0] ?? null,
  );
  const featuredCode = $derived(featuredRoom?.code ?? "DEMO42");
  const featuredName = $derived(featuredRoom?.name ?? "Demo Lobby");
  const featuredStatus = $derived(featuredRoom ? roomStatusLabel(featuredRoom.status) : "open");
  const featuredMode = $derived(featuredRoom?.mode === "quiz" ? "Quiz round" : "Who Am I");
  const modeCount = $derived(new Set(rooms.map((room) => room.mode)).size || 2);
  const readyLabel = $derived(featuredRoom ? `${Math.max(readyRoomCount, 1)} ready` : "demo ready");
  const roundLabel = $derived(
    rooms.length > 0 ? `Round ${String(Math.min(rooms.length, 99)).padStart(2, "0")}` : "Round 01",
  );

  function roomStatusLabel(status: Room["status"]) {
    if (status === "created") return "ready";
    if (status === "active") return "live";
    if (status === "completed") return "completed";
    if (status === "archived") return "archived";
    return "open";
  }
</script>

<svelte:head>
  <title>Dashboard · PartyRound</title>
</svelte:head>

<div class="app-page dashboard-page space-y-8">
  <section class="app-hero dashboard-hero">
    <div class="app-hero__content dashboard-hero__content">
      <span class="public-kicker">Lobby live</span>
      <div class="space-y-4">
        <h1 class="app-title">Host the next round.</h1>
        <p class="app-copy">
          Pick a lobby, wake up the room, and keep game night moving.
        </p>
      </div>
      <div class="dashboard-actions" aria-label="Room actions">
        <Button href="/app/room/create" class="dashboard-actions__primary">
          <Plus />
          Create Room
        </Button>
        <Button
          href={featuredRoom ? `/app/room/${featuredRoom.code}` : "/join/DEMO42"}
          variant="outline"
          class="dashboard-actions__secondary"
        >
          {featuredRoom ? "Open Room" : "Demo"}
          <ArrowRight />
        </Button>
      </div>
    </div>

    <div class="dashboard-live-board" aria-hidden="true">
      <img
        class="dashboard-live-board__room dashboard-live-board__room--scene"
        src="/images/props/quiz-podium-stage.png"
        alt=""
      />
      <img
        class="dashboard-live-board__question"
        src="/images/props/question-card-stack.png"
        alt=""
      />
      <div class="dashboard-live-board__mode">
        <Sparkles />
        {featuredMode}
      </div>
      <div class="dashboard-lobby-card">
        <div class="dashboard-lobby-card__meta">
          <span><i></i> {featuredStatus}</span>
          <span>{roundLabel}</span>
        </div>
        <strong>{featuredCode}</strong>
        <p>{featuredName}</p>
        <div class="dashboard-lobby-card__players">
          <span></span>
          <span></span>
          <span></span>
          <span></span>
          <em>{readyLabel}</em>
        </div>
      </div>
    </div>
  </section>

  <section class="app-metrics dashboard-metrics" aria-label="Room summary">
    <div>
      <Trophy />
      <span>Ready lobbies</span>
      <strong>{readyRoomCount}</strong>
    </div>
    <div>
      <Users />
      <span>Seats ready</span>
      <strong>{seatCount}</strong>
    </div>
    <div>
      <Gamepad2 />
      <span>Game modes</span>
      <strong>{modeCount}</strong>
    </div>
  </section>

  <section class="space-y-4">
    <div class="app-section-heading">
      <div>
        <h2>Lobbies</h2>
        <p>Choose the room for the next reveal.</p>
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
