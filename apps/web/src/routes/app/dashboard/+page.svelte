<script lang="ts">
  import { createQuery } from "@tanstack/svelte-query";
  import { ArrowRight, Sparkles } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { getApiClient } from "$lib/core";
  import { fetchMyRooms, EmptyRooms } from "$lib/modules/dashboard";
  import { RoomRow } from "$lib/modules/room";
  import { SceneCard, LiveRoomChip } from "$lib/modules/landing";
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

  const featuredRoom = $derived(
    rooms.find((room) => room.status === "active") ?? rooms[0] ?? null,
  );
  const sceneStatus = $derived<"live" | "open">(
    featuredRoom?.status === "active" ? "live" : "open",
  );
  const sceneStatusLabel = $derived(
    featuredRoom?.status === "active"
      ? m.dashboard_hero_scene_status_live()
      : m.dashboard_hero_scene_status_open(),
  );
  const sceneCode = $derived(featuredRoom?.code ?? "DEMO42");
  const sceneRound = $derived(
    featuredRoom ? featuredRoom.name.toUpperCase() : m.dashboard_hero_scene_round_empty(),
  );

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
  <section class="dashboard-hero">
    <div class="dashboard-hero__copy">
      <span class="public-kicker">{m.dashboard_hero_kicker()}</span>
      <h1 class="dashboard-hero__title">{m.dashboard_hero_title()}</h1>
      <p class="display-copy dashboard-hero__sub">{m.dashboard_hero_sub()}</p>

      <div class="dashboard-hero__actions">
        <Button href="/app/room/create" size="lg" class="dashboard-hero__cta-primary">
          <Sparkles />
          {m.dashboard_hero_primary_cta()}
          <ArrowRight />
        </Button>
        <Button
          href="#dashboard-rooms"
          size="lg"
          variant="outline"
          class="dashboard-hero__cta-secondary"
        >
          {m.dashboard_hero_secondary_cta()}
        </Button>
      </div>
    </div>

    <div class="dashboard-hero__art dashboard-hero__art--desktop">
      <SceneCard src="/images/props/lobby-invite-stage.png" class="dashboard-hero__scene">
        <LiveRoomChip
          status={sceneStatus}
          statusLabel={sceneStatusLabel}
          round={sceneRound}
          code={sceneCode}
          playerCount={Math.max(1, Math.min(4, roomsHosted || 1))}
          joinedLabel={m.dashboard_hero_scene_joined({ count: roomsHosted })}
        />
      </SceneCard>
    </div>
  </section>

  <section id="dashboard-rooms" class="dashboard-rooms">
    <div class="dashboard-section-head">
      <h2 class="dashboard-section-head__title">{m.dashboard_rooms_heading()}</h2>
      <a href="/app/room/create" class="dashboard-section-head__link">
        {m.dashboard_rooms_see_all()}
      </a>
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

  <section class="dashboard-quick public-panel">
    <header class="dashboard-quick__head">
      <span class="public-kicker public-kicker--cyan">{m.dashboard_quick_kicker()}</span>
      <h3 class="dashboard-quick__title">{m.dashboard_quick_title()}</h3>
    </header>

    <div class="dashboard-quick__body">
      <div class="dashboard-quick__field">
        <Label for="quick-name">{m.dashboard_quick_name_label()}</Label>
        <Input
          id="quick-name"
          placeholder={m.dashboard_quick_name_placeholder()}
          bind:value={quickName}
        />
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
    </div>
  </section>

  {#if rooms.length >= 3}
    <section class="dashboard-stats">
      <div class="dashboard-stat public-panel">
        <div class="dashboard-stat__lbl">{m.dashboard_stats_rooms_hosted_label()}</div>
        <div class="dashboard-stat__num">{String(roomsHosted).padStart(2, "0")}</div>
        <div class="dashboard-stat__sub">
          {m.dashboard_stats_rooms_hosted_sub({ count: rooms.filter((r) => r.status !== "archived").length })}
        </div>
      </div>
      <div class="dashboard-stat public-panel">
        <div class="dashboard-stat__lbl">{m.dashboard_stats_players_seated_label()}</div>
        <div class="dashboard-stat__num">{String(seatCount).padStart(2, "0")}</div>
        <div class="dashboard-stat__sub">{m.dashboard_stats_players_seated_sub({ count: roomsHosted })}</div>
      </div>
      <div class="dashboard-stat public-panel">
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
    padding: clamp(1rem, 3vw, 2.25rem) clamp(1.25rem, 5vw, 3rem) clamp(2.5rem, 5vw, 4rem);
    display: flex;
    flex-direction: column;
    gap: clamp(2rem, 4vw, 3rem);
  }

  .dashboard-hero {
    display: grid;
    align-items: center;
    gap: clamp(1.75rem, 4vw, 4rem);
  }

  @media (min-width: 960px) {
    .dashboard-hero {
      grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    }
  }

  .dashboard-hero__copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
    min-width: 0;
  }

  .dashboard-hero__title {
    margin: 0;
    max-width: 16ch;
    color: #08080a;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2.1rem, 4.8vw, 3.75rem);
    font-weight: 680;
    line-height: 0.96;
    letter-spacing: 0;
    text-wrap: balance;
  }

  .dashboard-hero__sub {
    margin: 0;
    font-size: clamp(0.95rem, 1.4vw, 1.05rem);
    line-height: 1.55;
  }

  .dashboard-hero__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.65rem;
    margin-top: 0.35rem;
  }

  :global(.dashboard-hero__cta-secondary) {
    border-color: rgba(16, 16, 20, 0.12);
    background: rgba(255, 255, 255, 0.58);
    box-shadow:
      0 14px 30px rgba(16, 16, 20, 0.06),
      inset 0 1px 0 rgba(255, 255, 255, 0.64);
    backdrop-filter: blur(18px);
  }

  .dashboard-hero__art {
    width: 100%;
  }

  .dashboard-hero__art--desktop {
    display: none;
  }

  @media (min-width: 960px) {
    .dashboard-hero__art--desktop {
      display: block;
    }
  }

  :global(.dashboard-hero__scene) {
    width: 100%;
    max-width: 32rem;
    justify-self: end;
  }

  .dashboard-section-head {
    display: flex;
    align-items: end;
    justify-content: space-between;
    margin-bottom: 1rem;
  }

  .dashboard-section-head__title {
    margin: 0;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.5rem, 2.6vw, 2rem);
    font-weight: 620;
    line-height: 1.05;
    letter-spacing: 0;
  }

  .dashboard-section-head__link {
    color: rgba(16, 16, 20, 0.7);
    font-size: 0.82rem;
    font-weight: 600;
    text-underline-offset: 4px;
  }

  .dashboard-section-head__link:hover {
    color: #101014;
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
    display: grid;
    gap: clamp(1.25rem, 2.5vw, 2rem);
    padding: clamp(1.4rem, 2.5vw, 2rem);
  }

  @media (min-width: 720px) {
    .dashboard-quick {
      grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
      align-items: start;
    }
  }

  .dashboard-quick__head {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.85rem;
  }

  .dashboard-quick__title {
    margin: 0;
    max-width: 14ch;
    color: #08080a;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.4rem, 2.4vw, 1.85rem);
    font-weight: 660;
    line-height: 1;
    letter-spacing: 0;
    text-wrap: balance;
  }

  .dashboard-quick__body {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    min-width: 0;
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
    gap: 0.32rem;
    padding: 0.78rem 0.88rem;
    background: rgba(255, 255, 255, 0.55);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius-md, 0.85rem);
    text-align: left;
    cursor: pointer;
    font: inherit;
    transition:
      background 160ms,
      border-color 160ms,
      color 160ms;
  }

  .dashboard-quick__opt:hover {
    background: rgba(255, 255, 255, 0.85);
    border-color: rgba(16, 16, 20, 0.18);
  }

  .dashboard-quick__opt.active {
    background: #0a0a0c;
    border-color: #0a0a0c;
  }

  .dashboard-quick__opt.active .dashboard-quick__opt-name {
    color: #f6f4ef;
  }

  .dashboard-quick__opt.active .dashboard-quick__opt-meta {
    color: rgba(246, 244, 239, 0.62);
  }

  .dashboard-quick__opt-name {
    color: #101014;
    font-size: 0.92rem;
    font-weight: 700;
  }

  .dashboard-quick__opt-meta {
    color: rgba(16, 16, 20, 0.55);
    font-size: 0.78rem;
  }

  :global(.dashboard-quick__cta) {
    width: 100%;
    margin-top: 0.25rem;
  }

  .dashboard-stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.85rem;
  }

  @media (max-width: 768px) {
    .dashboard-stats {
      grid-template-columns: 1fr;
    }
  }

  .dashboard-stat {
    padding: 1.25rem;
  }

  .dashboard-stat__lbl {
    font-size: 0.7rem;
    font-weight: 720;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: rgba(16, 16, 20, 0.55);
  }

  .dashboard-stat__num {
    margin-top: 0.55rem;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 2rem;
    font-weight: 620;
    line-height: 1;
  }

  .dashboard-stat__sub {
    margin-top: 0.4rem;
    color: rgba(16, 16, 20, 0.55);
    font-size: 0.78rem;
  }

  @media (max-width: 640px) {
    .dashboard-hero__title {
      font-size: 2.1rem;
      line-height: 1;
    }

    .dashboard-hero__actions {
      width: 100%;
    }

    :global(.dashboard-hero__cta-primary),
    :global(.dashboard-hero__cta-secondary) {
      flex: 1 1 auto;
      justify-content: center;
    }
  }
</style>
