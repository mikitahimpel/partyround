<script lang="ts">
  import { createQuery } from "@tanstack/svelte-query";
  import { ArrowRight, Plus } from "@lucide/svelte";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { getApiClient } from "$lib/core";
  import { fetchMyRooms, EmptyRooms } from "$lib/modules/dashboard";
  import { RoomRow } from "$lib/modules/room";
  import * as m from "$lib/paraglide/messages";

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
  <title>{m.dashboard_head_title()}</title>
</svelte:head>

<div class="dashboard-page">
  <header class="dashboard-hero">
    <div class="dashboard-hero__copy">
      <span class="public-kicker public-kicker--yellow">{m.dashboard_hero_kicker()}</span>
      <h1 class="dashboard-hero__title">{m.dashboard_hero_title()}</h1>
      <p class="dashboard-hero__lead">
        {m.dashboard_hero_lead()}
      </p>
      <div class="dashboard-hero__actions">
        <Button href="/app/room/create" size="lg">
          <Plus />
          {m.dashboard_hero_cta_create()}
        </Button>
        <Button
          href={featuredRoom ? `/app/room/${featuredRoom.code}` : "/join/DEMO42"}
          size="lg"
          variant="secondary"
        >
          {m.dashboard_hero_cta_join()}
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
        <h2>{m.dashboard_rooms_heading()}</h2>
        <a href="/app/room/create">{m.dashboard_rooms_see_all()}</a>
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
        <div class="app-alert app-alert--error">{m.dashboard_rooms_error()}</div>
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
      <span class="public-kicker">{m.dashboard_quick_kicker()}</span>
      <h3 class="dashboard-quick__title">{m.dashboard_quick_title()}</h3>

      <div class="dashboard-quick__field">
        <Label for="quick-name">{m.dashboard_quick_name_label()}</Label>
        <Input id="quick-name" placeholder={m.dashboard_quick_name_placeholder()} disabled />
      </div>

      <div class="dashboard-quick__field">
        <Label>{m.dashboard_quick_mode_label()}</Label>
        <div class="dashboard-quick__opts">
          <button
            type="button"
            class="dashboard-quick__opt"
            class:active={quickMode === "who-am-i"}
            onclick={() => (quickMode = "who-am-i")}
          >
            <span class="dashboard-quick__opt-name">{m.dashboard_quick_mode_whoami_name()}</span>
            <span class="dashboard-quick__opt-meta">{m.dashboard_quick_mode_whoami_meta()}</span>
          </button>
          <button
            type="button"
            class="dashboard-quick__opt"
            class:active={quickMode === "quiz"}
            onclick={() => (quickMode = "quiz")}
          >
            <span class="dashboard-quick__opt-name">{m.dashboard_quick_mode_quiz_name()}</span>
            <span class="dashboard-quick__opt-meta">{m.dashboard_quick_mode_quiz_meta()}</span>
          </button>
        </div>
      </div>

      <Button href="/app/room/create" size="lg" class="w-full">
        {m.dashboard_quick_open_lobby()}
        <ArrowRight />
      </Button>
    </aside>
  </main>

  <section class="dashboard-stats">
    <div class="dashboard-stat">
      <div class="dashboard-stat__lbl">{m.dashboard_stats_rooms_hosted_label()}</div>
      <div class="dashboard-stat__num">{String(roomsHosted).padStart(2, "0")}</div>
      <div class="dashboard-stat__sub">
        {m.dashboard_stats_rooms_hosted_sub({ count: rooms.filter((r) => r.status !== "archived").length })}
      </div>
    </div>
    <div class="dashboard-stat">
      <div class="dashboard-stat__lbl">{m.dashboard_stats_players_seated_label()}</div>
      <div class="dashboard-stat__num">{String(seatCount).padStart(2, "0")}</div>
      <div class="dashboard-stat__sub">{m.dashboard_stats_players_seated_sub({ count: roomsHosted })}</div>
    </div>
    <div class="dashboard-stat">
      <div class="dashboard-stat__lbl">{m.dashboard_stats_streak_label()}</div>
      <div class="dashboard-stat__num">{String(longestStreak).padStart(2, "0")}</div>
      <div class="dashboard-stat__sub">{m.dashboard_stats_streak_sub()}</div>
    </div>
  </section>
</div>
