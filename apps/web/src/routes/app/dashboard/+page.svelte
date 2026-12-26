<script lang="ts">
  import { ArrowRight } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { Label } from "@partyround/ui/label";
  import { AsyncResult } from "effect/reactivity";
  import { fromAtom } from "@partyround/atom-svelte";
  import { roomsAtom } from "@partyround/client-session";
  import { EmptyRooms } from "$lib/modules/dashboard";
  import { RoomRow, RoomRowSkeleton } from "$lib/modules/room";
  import { SceneCard, LiveRoomChip } from "$lib/modules/landing";
  import { PublicKicker, PublicPanel } from "$lib/components/layout";
  import { Alert } from "@partyround/ui/alert";
  import * as m from "$lib/paraglide/messages";

  const roomsResult = fromAtom(roomsAtom);
  const isLoading = $derived(AsyncResult.isInitial(roomsResult.current));
  const isError = $derived(AsyncResult.isFailure(roomsResult.current));
  const rooms = $derived(AsyncResult.getOrElse(roomsResult.current, () => []));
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

  function reviewSettings() {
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
      <div class="dashboard-deck__intro">
        <PublicKicker variant="cyan">{m.dashboard_quick_kicker()}</PublicKicker>
        <h1 class="dashboard-deck__title">{m.dashboard_quick_title()}</h1>
      </div>

      <div class="dashboard-deck__quick">
        <div class="dashboard-deck__field">
          <Label for="quick-name" class="dashboard-deck__label">{m.dashboard_quick_name_label()}</Label>
          <Input
            id="quick-name"
            class="dashboard-deck__input"
            placeholder={m.dashboard_quick_name_placeholder()}
            bind:value={quickName}
          />
        </div>

        <div class="dashboard-deck__mode">
          <Label class="dashboard-deck__label">{m.dashboard_quick_mode_label()}</Label>
          <div class="dashboard-deck__opts" role="group" aria-label={m.dashboard_quick_mode_label()}>
            <button
              type="button"
              class="dashboard-deck__opt"
              class:active={quickMode === "who-am-i"}
              aria-pressed={quickMode === "who-am-i"}
              onclick={() => (quickMode = "who-am-i")}
            >
              <span class="dashboard-deck__opt-name">{m.dashboard_quick_mode_whoami_name()}</span>
              <span class="dashboard-deck__opt-meta">{m.dashboard_quick_mode_whoami_meta()}</span>
            </button>
            <button
              type="button"
              class="dashboard-deck__opt"
              class:active={quickMode === "quiz"}
              aria-pressed={quickMode === "quiz"}
              onclick={() => (quickMode = "quiz")}
            >
              <span class="dashboard-deck__opt-name">{m.dashboard_quick_mode_quiz_name()}</span>
              <span class="dashboard-deck__opt-meta">{m.dashboard_quick_mode_quiz_meta()}</span>
            </button>
          </div>
        </div>

        <Button onclick={reviewSettings} size="lg" class="dashboard-deck__cta">
          {m.dashboard_quick_open_lobby()}
          <ArrowRight />
        </Button>
      </div>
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

  {#if isLoading}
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
  {:else if isError}
    <Alert variant="error">{m.dashboard_rooms_error()}</Alert>
  {:else if rooms.length > 0}
    <section class="dashboard-rooms">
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
    gap: clamp(1.8rem, 5vw, 4.25rem);
  }

  @media (min-width: 720px) {
    .dashboard-deck {
      grid-template-columns: minmax(0, 0.94fr) minmax(21rem, 1fr);
      align-items: center;
    }
  }

  .dashboard-deck__form {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: clamp(1.35rem, 2.7vw, 2rem);
    min-width: 0;
  }

  .dashboard-deck__intro {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: clamp(0.7rem, 1.4vw, 0.95rem);
  }

  .dashboard-deck__title {
    margin: 0;
    max-width: 12.5ch;
    color: #08080a;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2.1rem, 4.6vw, 3.4rem);
    font-weight: 680;
    line-height: 0.96;
    letter-spacing: 0;
    text-wrap: balance;
  }

  .dashboard-deck__quick {
    display: grid;
    gap: clamp(0.95rem, 1.8vw, 1.15rem);
    width: 100%;
    max-width: 34rem;
    padding: clamp(0.95rem, 2.1vw, 1.2rem);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius-lg, 0.9rem);
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(255, 255, 255, 0.74)),
      rgba(255, 255, 255, 0.82);
    box-shadow:
      0 1px 0 rgba(255, 255, 255, 0.88) inset,
      0 20px 55px rgba(16, 16, 20, 0.08);
  }

  .dashboard-deck__field {
    display: flex;
    flex-direction: column;
    gap: 0.52rem;
    width: 100%;
  }

  :global(.dashboard-deck__label) {
    color: rgba(16, 16, 20, 0.58);
  }

  :global(.dashboard-deck__input) {
    height: 3.15rem;
    border-color: rgba(16, 16, 20, 0.12);
    background: rgba(255, 255, 255, 0.95);
    box-shadow:
      0 1px 0 rgba(255, 255, 255, 0.9) inset,
      0 1px 2px rgba(16, 16, 20, 0.04);
  }

  .dashboard-deck__mode {
    display: grid;
    gap: 0.52rem;
  }

  .dashboard-deck__opts {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.25rem;
    padding: 0.25rem;
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: calc(var(--radius-lg, 0.9rem) - 0.1rem);
    background: rgba(16, 16, 20, 0.045);
    box-shadow: 0 1px 0 rgba(255, 255, 255, 0.78) inset;
  }

  .dashboard-deck__opt {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 0.18rem;
    min-width: 0;
    min-height: 3.35rem;
    padding: 0.58rem 0.72rem;
    background: transparent;
    border: 0;
    border-radius: calc(var(--radius-lg, 0.9rem) - 0.28rem);
    text-align: center;
    cursor: pointer;
    font: inherit;
    transition:
      background 160ms,
      box-shadow 160ms,
      color 160ms,
      transform 160ms;
  }

  .dashboard-deck__opt:hover {
    background: rgba(255, 255, 255, 0.7);
  }

  .dashboard-deck__opt.active {
    background: #0a0a0c;
    box-shadow:
      0 1px 0 rgba(255, 255, 255, 0.14) inset,
      0 10px 24px rgba(16, 16, 20, 0.18);
  }

  .dashboard-deck__opt:focus-visible {
    outline: none;
    box-shadow:
      0 0 0 3px color-mix(in oklch, var(--ring) 45%, transparent),
      0 10px 24px rgba(16, 16, 20, 0.16);
  }

  .dashboard-deck__opt.active .dashboard-deck__opt-name {
    color: #f6f4ef;
  }

  .dashboard-deck__opt.active .dashboard-deck__opt-meta {
    color: rgba(246, 244, 239, 0.62);
  }

  .dashboard-deck__opt-name {
    color: #101014;
    font-size: 0.88rem;
    font-weight: 700;
    line-height: 1.05;
  }

  .dashboard-deck__opt-meta {
    color: rgba(16, 16, 20, 0.55);
    font-size: 0.72rem;
    font-weight: 620;
    line-height: 1.1;
  }

  :global(.dashboard-deck__cta) {
    margin-top: 0.15rem;
    width: 100%;
    max-width: none;
    box-shadow:
      0 1px 0 rgba(255, 255, 255, 0.15) inset,
      0 14px 30px rgba(16, 16, 20, 0.16);
  }

  @media (min-width: 720px) {
    :global(.dashboard-deck__cta) {
      min-width: 0;
    }
  }

  .dashboard-deck__art {
    width: 100%;
    display: none;
  }

  @media (min-width: 720px) {
    .dashboard-deck__art {
      display: block;
      align-self: center;
    }
  }

  :global(.dashboard-deck__scene) {
    width: 100%;
    max-width: 34rem;
    justify-self: end;
  }

  .dashboard-rooms {
    width: 100%;
  }

  .dashboard-rooms__head {
    display: flex;
    align-items: end;
    justify-content: space-between;
    margin-bottom: 1rem;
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
    .dashboard-page {
      padding-top: 1rem;
    }

    .dashboard-deck__title {
      font-size: 2.1rem;
      line-height: 1;
    }

    .dashboard-deck__quick {
      padding: 0.88rem;
    }

    .dashboard-deck__opt {
      min-height: 3.25rem;
      padding-inline: 0.55rem;
    }
  }
</style>
