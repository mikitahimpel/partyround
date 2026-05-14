<script lang="ts">
  import { createQuery } from "@tanstack/svelte-query";
  import { ArrowRight } from "@lucide/svelte";
  import { goto } from "$app/navigation";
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
  const distinctModes = $derived(new Set(rooms.map((room) => room.mode)).size);

  let quickMode = $state<"who-am-i" | "quiz">("who-am-i");
  let quickName = $state("");

  function openLobby() {
    const params = new URLSearchParams({ mode: quickMode });
    if (quickName.trim()) params.set("name", quickName.trim());
    goto(`/app/room/create?${params.toString()}`);
  }
</script>

<svelte:head>
  <title>{m.dashboard_head_title()}</title>
</svelte:head>

<div class="dashboard-page">
  <header class="dashboard-hero">
    <h1 class="dashboard-hero__title">{m.dashboard_hero_title()}</h1>
    <p class="dashboard-hero__sub">{m.dashboard_hero_sub()}</p>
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
        <Input id="quick-name" placeholder={m.dashboard_quick_name_placeholder()} bind:value={quickName} />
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

      <Button onclick={openLobby} size="lg" class="dashboard-quick__cta">
        {m.dashboard_quick_open_lobby()}
        <ArrowRight />
      </Button>
    </aside>
  </main>

  {#if rooms.length >= 3}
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
        <div class="dashboard-stat__lbl">{m.dashboard_stats_modes_label()}</div>
        <div class="dashboard-stat__num">{String(distinctModes).padStart(2, "0")}</div>
        <div class="dashboard-stat__sub">{m.dashboard_stats_modes_sub()}</div>
      </div>
    </section>
  {/if}
</div>

<style>
  .dashboard-page {
    width: min(100%, 78rem);
    margin-inline: auto;
    padding: clamp(1rem, 3vw, 2.25rem) clamp(1.5rem, 5vw, 3rem) 4rem;
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  .dashboard-hero {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.4rem;
    padding: 1.25rem 0 1rem;
  }

  .dashboard-hero__sub {
    margin: 0;
    color: #7a7a82;
    font-size: 0.95rem;
  }

  .dashboard-hero__title {
    margin: 0;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.6rem, 3vw, 2.25rem);
    font-weight: 600;
    line-height: 1.05;
    letter-spacing: 0;
  }

  .dashboard-grid {
    display: grid;
    grid-template-columns: 1fr 22rem;
    gap: 1rem;
    margin-top: 0.9rem;
  }

  @media (max-width: 900px) {
    .dashboard-grid {
      grid-template-columns: 1fr;
    }
  }

  .dashboard-section-head {
    display: flex;
    align-items: end;
    justify-content: space-between;
    margin-bottom: 0.92rem;
  }

  .dashboard-section-head h2 {
    margin: 0;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.5rem, 2.6vw, 2rem);
    font-weight: 600;
    line-height: 1.1;
  }

  .dashboard-section-head a {
    color: #101014;
    font-size: 0.82rem;
    font-weight: 600;
    text-decoration: none;
    text-underline-offset: 4px;
  }

  .dashboard-section-head a:hover {
    text-decoration: underline;
  }

  .dashboard-rooms__list {
    display: flex;
    flex-direction: column;
    gap: 0.78rem;
  }

  .dashboard-room--skeleton {
    pointer-events: none;
  }

  .dashboard-room__thumb-skeleton {
    width: 4rem;
    height: 4rem;
    background: linear-gradient(110deg, #ececea 8%, #f5f4ef 18%, #ececea 33%);
    background-size: 200% 100%;
    border-radius: 0.5rem;
    animation: dashboard-skeleton 1.4s linear infinite;
  }

  .dashboard-room__name-skeleton,
  .dashboard-room__meta-skeleton {
    height: 0.85rem;
    background: linear-gradient(110deg, #ececea 8%, #f5f4ef 18%, #ececea 33%);
    background-size: 200% 100%;
    border-radius: 999px;
    animation: dashboard-skeleton 1.4s linear infinite;
  }

  .dashboard-room__name-skeleton {
    width: 55%;
    margin-bottom: 0.5rem;
  }

  .dashboard-room__meta-skeleton {
    width: 78%;
    height: 0.6rem;
  }

  @keyframes dashboard-skeleton {
    to {
      background-position-x: -200%;
    }
  }

  .dashboard-quick {
    display: flex;
    flex-direction: column;
    gap: 0.92rem;
    padding: 1.4rem;
    background: #fff;
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    box-shadow: 0 18px 44px rgba(16, 16, 20, 0.06);
    position: sticky;
    top: 1.5rem;
    align-self: start;
  }

  .dashboard-quick__title {
    margin: 0.2rem 0 0;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.5rem, 2.6vw, 2rem);
    font-weight: 600;
    line-height: 1.1;
  }

  .dashboard-quick__field {
    display: flex;
    flex-direction: column;
    gap: 0.42rem;
  }

  .dashboard-quick__opts {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem;
  }

  .dashboard-quick__opt {
    display: flex;
    flex-direction: column;
    gap: 0.38rem;
    padding: 0.7rem 0.78rem;
    background: transparent;
    border: 0;
    border-radius: 0.4rem;
    text-align: left;
    cursor: pointer;
    font: inherit;
    color: #525258;
    transition:
      background 160ms,
      color 160ms;
  }

  .dashboard-quick__opt:hover {
    background: rgba(16, 16, 20, 0.04);
    color: #101014;
  }

  .dashboard-quick__opt.active {
    background: #101014;
    color: #f5f4ef;
  }

  .dashboard-quick__opt.active .dashboard-quick__opt-name,
  .dashboard-quick__opt.active .dashboard-quick__opt-meta {
    color: inherit;
  }

  .dashboard-quick__opt-name {
    color: #101014;
    font-size: 0.92rem;
    font-weight: 700;
  }

  .dashboard-quick__opt-meta {
    color: #7a7a82;
    font-size: 0.78rem;
  }

  .dashboard-stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.78rem;
    margin-top: 1.75rem;
  }

  @media (max-width: 768px) {
    .dashboard-stats {
      grid-template-columns: 1fr;
    }
  }

  .dashboard-stat {
    padding: 1.2rem;
    background: #fff;
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
  }

  .dashboard-stat__lbl {
    font-size: 0.7rem;
    font-weight: 720;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #7a7a82;
  }

  .dashboard-stat__num {
    margin-top: 0.55rem;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 2rem;
    font-weight: 600;
    line-height: 1;
  }

  .dashboard-stat__sub {
    margin-top: 0.4rem;
    color: #7a7a82;
    font-size: 0.78rem;
  }

  @media (max-width: 640px) {
    .dashboard-hero {
      gap: 1.25rem;
    }
  }

  :global(.dashboard-quick__cta) {
    width: 100%;
  }
</style>
