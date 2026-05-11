<script lang="ts">
  import { createQuery } from "@tanstack/svelte-query";
  import { ArrowRight, Plus } from "@lucide/svelte";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { getApiClient } from "$lib/core";
  import { fetchMyRooms, EmptyRooms } from "$lib/modules/dashboard";
  import { RoomRow } from "$lib/modules/room";

  const apiClient = getApiClient();

  const roomsQuery = createQuery(() => ({
    queryKey: ["rooms"] as const,
    queryFn: () => fetchMyRooms(apiClient),
  }));

  const rooms = $derived(roomsQuery.data ?? []);
  const roomsHosted = $derived(rooms.length);
  const seatCount = $derived(rooms.reduce((total, room) => total + room.maxPlayers, 0));
  const longestStreak = $derived(Math.min(roomsHosted, 99));
  const featuredRoom = $derived(
    rooms.find((room) => room.status === "open" || room.status === "active") ?? rooms[0] ?? null,
  );

  let quickMode = $state<"who-am-i" | "quiz">("who-am-i");
</script>

<svelte:head>
  <title>Dashboard · PartyRound</title>
</svelte:head>

<div class="dashboard-page">
  <header class="dashboard-hero">
    <div class="dashboard-hero__copy">
      <span class="public-kicker public-kicker--yellow">Signed in</span>
      <h1 class="dashboard-hero__title">Host the next round.</h1>
      <p class="dashboard-hero__lead">
        Pick a lobby, wake up the room, and keep game night moving.
      </p>
      <div class="dashboard-hero__actions">
        <Button href="/app/room/create" size="lg">
          <Plus />
          Create lobby
        </Button>
        <Button
          href={featuredRoom ? `/app/room/${featuredRoom.code}` : "/join/DEMO42"}
          size="lg"
          variant="secondary"
        >
          Join with a code
        </Button>
      </div>
    </div>
    <div class="dashboard-hero__art" aria-hidden="true">
      <img src="/images/props/quiz-podium-stage-cutout.png" alt="" />
    </div>
  </header>

  <main class="dashboard-grid">
    <section class="dashboard-rooms">
      <div class="dashboard-section-head">
        <h2>Your saved rooms</h2>
        <a href="/app/room/create">See all →</a>
      </div>

      {#if roomsQuery.isLoading}
        <div class="dashboard-rooms__list">
          {#each Array(3) as _}
            <div class="dashboard-room dashboard-room--skeleton">
              <span class="dashboard-room__thumb-skeleton"></span>
              <div class="dashboard-room__body">
                <div class="dashboard-room__name-skeleton"></div>
                <div class="dashboard-room__meta-skeleton"></div>
              </div>
            </div>
          {/each}
        </div>
      {:else if roomsQuery.isError}
        <div class="app-alert app-alert--error">Failed to load rooms</div>
      {:else if rooms.length === 0}
        <EmptyRooms />
      {:else}
        <div class="dashboard-rooms__list">
          {#each rooms as room}
            <RoomRow {room} />
          {/each}
        </div>
      {/if}
    </section>

    <aside class="dashboard-quick">
      <span class="public-kicker">Quick create</span>
      <h3 class="dashboard-quick__title">Shape the next room.</h3>

      <div class="dashboard-quick__field">
        <Label for="quick-name">Room name</Label>
        <Input id="quick-name" placeholder="Wednesday wind-down" disabled />
      </div>

      <div class="dashboard-quick__field">
        <Label>Mode</Label>
        <div class="dashboard-quick__opts">
          <button
            type="button"
            class="dashboard-quick__opt"
            class:active={quickMode === "who-am-i"}
            onclick={() => (quickMode = "who-am-i")}
          >
            <span class="dashboard-quick__opt-name">Who Am I</span>
            <span class="dashboard-quick__opt-meta">3–10 · ~12 min</span>
          </button>
          <button
            type="button"
            class="dashboard-quick__opt"
            class:active={quickMode === "quiz"}
            onclick={() => (quickMode = "quiz")}
          >
            <span class="dashboard-quick__opt-name">Quiz round</span>
            <span class="dashboard-quick__opt-meta">3–12 · ~15 min</span>
          </button>
        </div>
      </div>

      <Button href="/app/room/create" size="lg" class="w-full">
        Open lobby
        <ArrowRight />
      </Button>
    </aside>
  </main>

  <section class="dashboard-stats">
    <div class="dashboard-stat">
      <div class="dashboard-stat__lbl">Rooms hosted</div>
      <div class="dashboard-stat__num">{String(roomsHosted).padStart(2, "0")}</div>
      <div class="dashboard-stat__sub">
        {rooms.filter((r) => r.status !== "archived").length} active
      </div>
    </div>
    <div class="dashboard-stat">
      <div class="dashboard-stat__lbl">Players seated</div>
      <div class="dashboard-stat__num">{String(seatCount).padStart(2, "0")}</div>
      <div class="dashboard-stat__sub">Across {roomsHosted} rooms</div>
    </div>
    <div class="dashboard-stat">
      <div class="dashboard-stat__lbl">Longest streak</div>
      <div class="dashboard-stat__num">{String(longestStreak).padStart(2, "0")}</div>
      <div class="dashboard-stat__sub">Rounds in one night</div>
    </div>
  </section>
</div>
