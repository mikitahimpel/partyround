<script lang="ts">
  import { createQuery } from "@tanstack/svelte-query";
  import { ArrowRight } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { getApiClient } from "$lib/core";
  import { EmptyRooms, fetchMyRooms } from "$lib/modules/dashboard";
  import { RoomRow, RoomRowSkeleton } from "$lib/modules/room";
  import { SceneCard, LiveRoomChip } from "$lib/modules/landing";
  import { PublicKicker, PublicPanel } from "$lib/components/layout";
  import { Alert } from "$lib/ui/components/alert";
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

  const sceneCode = $derived(rooms[0]?.code ?? "DEMO42");
  const sceneRoundLabel = $derived(
    quickMode === "who-am-i"
      ? m.dashboard_quick_mode_whoami_name().toUpperCase()
      : m.dashboard_quick_mode_quiz_name().toUpperCase(),
  );
  const sceneJoinedLabel = $derived(
    roomsHosted > 0
      ? m.dashboard_hero_scene_joined({ count: roomsHosted })
      : m.dashboard_hero_scene_joined({ count: 0 }),
  );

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
  <section class="dashboard-deck">
    <div class="dashboard-deck__form">
      <PublicKicker variant="cyan">{m.dashboard_quick_kicker()}</PublicKicker>
      <h1 class="dashboard-deck__title">{m.dashboard_quick_title()}</h1>

      <div class="dashboard-deck__field">
        <Label for="quick-name">{m.dashboard_quick_name_label()}</Label>
        <Input
          id="quick-name"
          placeholder={m.dashboard_quick_name_placeholder()}
          bind:value={quickName}
        />
      </div>

      <div class="dashboard-deck__field">
        <Label>{m.dashboard_quick_mode_label()}</Label>
        <div class="dashboard-deck__opts">
          <button
            type="button"
            class="dashboard-deck__opt"
            class:active={quickMode === "who-am-i"}
            onclick={() => (quickMode = "who-am-i")}
          >
            <span class="dashboard-deck__opt-name">{m.dashboard_quick_mode_whoami_name()}</span>
            <span class="dashboard-deck__opt-meta">{m.dashboard_quick_mode_whoami_meta()}</span>
          </button>
          <button
            type="button"
            class="dashboard-deck__opt"
            class:active={quickMode === "quiz"}
            onclick={() => (quickMode = "quiz")}
          >
            <span class="dashboard-deck__opt-name">{m.dashboard_quick_mode_quiz_name()}</span>
            <span class="dashboard-deck__opt-meta">{m.dashboard_quick_mode_quiz_meta()}</span>
          </button>
        </div>
      </div>

      <Button onclick={openLobby} size="lg" class="dashboard-deck__cta">
        {m.dashboard_quick_open_lobby()}
        <ArrowRight />
      </Button>
    </div>

    <div class="dashboard-deck__art">
      <SceneCard src="/images/props/lobby-invite-stage.png" class="dashboard-deck__scene">
        <LiveRoomChip
          status="open"
          statusLabel={m.dashboard_hero_scene_status_open()}
          round={sceneRoundLabel}
          code={sceneCode}
          playerCount={Math.max(1, Math.min(4, roomsHosted || 1))}
          joinedLabel={sceneJoinedLabel}
        />
      </SceneCard>
    </div>
  </section>

  {#if roomsQuery.isLoading}
    <section class="dashboard-rooms">
      <header class="dashboard-rooms__head">
        <h2 class="dashboard-rooms__title">{m.dashboard_rooms_heading()}</h2>
      </header>
      <div class="dashboard-rooms__list">
        {#each Array(3) as _}
          <RoomRowSkeleton />
        {/each}
      </div>
    </section>
  {:else if roomsQuery.isError}
    <Alert variant="error">{m.dashboard_rooms_error()}</Alert>
  {:else if rooms.length > 0}
    <section class="dashboard-rooms" class:single={rooms.length === 1}>
      <header class="dashboard-rooms__head">
        <h2 class="dashboard-rooms__title">
          {m.dashboard_rooms_heading()}
          <span class="dashboard-rooms__count">· {String(roomsHosted).padStart(2, "0")}</span>
        </h2>
      </header>
      <div class="dashboard-rooms__list">
        {#each rooms as room}
          <RoomRow {room} />
        {/each}
      </div>
    </section>
  {:else}
    <EmptyRooms />
  {/if}

  {#if rooms.length >= 3}
    <section class="dashboard-stats">
      <PublicPanel class="dashboard-stat">
        <div class="dashboard-stat__lbl">{m.dashboard_stats_rooms_hosted_label()}</div>
        <div class="dashboard-stat__num">{String(roomsHosted).padStart(2, "0")}</div>
        <div class="dashboard-stat__sub">
          {m.dashboard_stats_rooms_hosted_sub({ count: rooms.filter((r) => r.status !== "archived").length })}
        </div>
      </PublicPanel>
      <PublicPanel class="dashboard-stat">
        <div class="dashboard-stat__lbl">{m.dashboard_stats_players_seated_label()}</div>
        <div class="dashboard-stat__num">{String(seatCount).padStart(2, "0")}</div>
        <div class="dashboard-stat__sub">{m.dashboard_stats_players_seated_sub({ count: roomsHosted })}</div>
      </PublicPanel>
      <PublicPanel class="dashboard-stat">
        <div class="dashboard-stat__lbl">{m.dashboard_stats_modes_label()}</div>
        <div class="dashboard-stat__num">{String(distinctModes).padStart(2, "0")}</div>
        <div class="dashboard-stat__sub">{m.dashboard_stats_modes_sub()}</div>
      </PublicPanel>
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

  .dashboard-deck {
    display: grid;
    align-items: stretch;
    gap: clamp(1.75rem, 4vw, 3.5rem);
  }

  @media (min-width: 720px) {
    .dashboard-deck {
      grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
      align-items: center;
    }
  }

  .dashboard-deck__form {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
    min-width: 0;
  }

  .dashboard-deck__title {
    margin: 0 0 0.25rem;
    max-width: 14ch;
    color: #08080a;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2.1rem, 4.6vw, 3.4rem);
    font-weight: 680;
    line-height: 0.96;
    letter-spacing: 0;
    text-wrap: balance;
  }

  .dashboard-deck__field {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
    width: 100%;
    max-width: 32rem;
  }

  .dashboard-deck__opts {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem;
  }

  .dashboard-deck__opt {
    display: flex;
    flex-direction: column;
    gap: 0.32rem;
    padding: 0.85rem 0.95rem;
    background: rgba(255, 255, 255, 0.6);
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

  .dashboard-deck__opt:hover {
    background: rgba(255, 255, 255, 0.88);
    border-color: rgba(16, 16, 20, 0.18);
  }

  .dashboard-deck__opt.active {
    background: #0a0a0c;
    border-color: #0a0a0c;
  }

  .dashboard-deck__opt.active .dashboard-deck__opt-name {
    color: #f6f4ef;
  }

  .dashboard-deck__opt.active .dashboard-deck__opt-meta {
    color: rgba(246, 244, 239, 0.62);
  }

  .dashboard-deck__opt-name {
    color: #101014;
    font-size: 0.95rem;
    font-weight: 700;
  }

  .dashboard-deck__opt-meta {
    color: rgba(16, 16, 20, 0.55);
    font-size: 0.78rem;
  }

  :global(.dashboard-deck__cta) {
    margin-top: 0.5rem;
    width: 100%;
    max-width: 32rem;
  }

  @media (min-width: 720px) {
    :global(.dashboard-deck__cta) {
      width: auto;
      min-width: 14rem;
    }
  }

  .dashboard-deck__art {
    width: 100%;
    display: none;
  }

  @media (min-width: 720px) {
    .dashboard-deck__art {
      display: block;
    }
  }

  :global(.dashboard-deck__scene) {
    width: 100%;
    max-width: 32rem;
    justify-self: end;
  }

  .dashboard-rooms__head {
    display: flex;
    align-items: end;
    justify-content: space-between;
    margin-bottom: 1rem;
  }

  .dashboard-rooms.single {
    max-width: 48rem;
  }

  .dashboard-rooms__title {
    margin: 0;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.35rem, 2.4vw, 1.75rem);
    font-weight: 620;
    line-height: 1.05;
    letter-spacing: 0;
  }

  .dashboard-rooms__count {
    color: rgba(16, 16, 20, 0.4);
    font-weight: 500;
    margin-left: 0.25rem;
  }

  .dashboard-rooms__list {
    display: flex;
    flex-direction: column;
    gap: 0.78rem;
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

  :global(.dashboard-stat) {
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
    .dashboard-rooms.single {
      max-width: none;
    }

    .dashboard-deck__title {
      font-size: 2.1rem;
      line-height: 1;
    }
  }
</style>
