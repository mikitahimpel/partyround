<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import { Check } from "@lucide/svelte";
  import type { Player } from "@partyround/schema";
  import PlayerList from "./player-list/player-list.svelte";
  import GamePhase from "./scaffold/game-phase.svelte";
  import { InviteButton } from "$lib/modules/room";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    players: ReadonlyArray<Player>;
    currentUserId: string;
    isAdmin: boolean;
    isReady: boolean;
    allReady: boolean;
    roomCode: string;
    onReady: () => void;
    onStart: () => void;
  };

  let {
    players,
    currentUserId,
    isAdmin,
    isReady,
    allReady,
    roomCode,
    onReady,
    onStart,
  }: Props = $props();

  const readyCount = $derived(players.filter((p) => p.status === "ready").length);
  const total = $derived(players.length);
  const needsMore = $derived(total < 2);
  const startStatus = $derived(
    needsMore
      ? m.game_lobby_start_need_more()
      : allReady
        ? m.game_lobby_start_ready()
        : m.game_lobby_start_waiting(),
  );
</script>

<GamePhase animate={false} class="lobby-phase">
  <section class="lobby-hero">
    <div class="lobby-hero__lead">
      <span class="lobby-hero__kicker">
        <i></i>
        {m.room_layout_code_card_kicker()}
      </span>
      <div class="lobby-hero__code" aria-label={`Room code ${roomCode}`}>{roomCode}</div>
      <p class="lobby-hero__help">{m.room_layout_code_card_help()}</p>
    </div>
    <div class="lobby-hero__actions">
      <InviteButton {roomCode} />
    </div>
  </section>

  <section class="lobby-players" aria-label={m.game_lobby_status_aria()}>
    <header class="lobby-players__head">
      <div class="lobby-players__title-row">
        <h2 class="lobby-players__title" aria-live="polite">
          {readyCount}<span class="lobby-players__divider">/</span>{total}
        </h2>
        <span class="lobby-players__caption">{m.game_lobby_players_kicker()} {m.game_lobby_status_ready_label().toLowerCase()}</span>
      </div>
      <span
        class="lobby-players__pill"
        class:lobby-players__pill--ready={!needsMore && allReady}
        class:lobby-players__pill--need={needsMore}
      >
        {startStatus}
      </span>
    </header>

    {#if total > 0}
      <PlayerList {players} {currentUserId} />
    {/if}

    {#if needsMore}
      <div class="lobby-empty" aria-hidden="true">
        <div class="lobby-empty__slot"></div>
        <p class="lobby-empty__copy">{m.game_lobby_action_note_need_more()}</p>
      </div>
    {/if}
  </section>

  <footer class="lobby-actions" class:lobby-actions--solo={!isAdmin}>
    <Button
      onclick={onReady}
      variant={isReady || isAdmin ? "outline" : "default"}
      size="lg"
      class="lobby-actions__ready"
      aria-pressed={isReady}
    >
      {#if isReady}
        <Check class="lobby-actions__icon" />
        {m.game_lobby_status_you_ready()}
      {:else}
        {m.game_lobby_ready_button()}
      {/if}
    </Button>
    {#if isAdmin}
      <Button
        onclick={onStart}
        disabled={!allReady}
        size="lg"
        class="lobby-actions__start"
        aria-label={allReady
          ? m.game_lobby_start_button_aria_ready()
          : m.game_lobby_start_button_aria_waiting()}
      >
        {m.game_lobby_start_button()}
      </Button>
    {/if}
  </footer>
</GamePhase>

<style>
  :global(.lobby-phase) {
    gap: 1.25rem;
  }

  /* Hero — single source of room code + share */
  .lobby-hero {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 1.25rem;
    overflow: hidden;
    padding: clamp(1.25rem, 3vw, 1.75rem);
    color: rgba(255, 255, 255, 0.92);
    background:
      radial-gradient(circle at 86% 30%, rgba(245, 215, 92, 0.16), transparent 14rem),
      radial-gradient(circle at 14% 80%, rgba(35, 183, 210, 0.18), transparent 16rem),
      linear-gradient(145deg, #18181c 0%, #101014 58%, #07080a 100%);
    border: 1px solid rgba(255, 255, 255, 0.13);
    border-radius: var(--radius);
    box-shadow: 0 24px 70px rgba(16, 16, 20, 0.22);
  }

  .lobby-hero__lead {
    min-width: 0;
  }

  .lobby-hero__kicker {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.32rem 0.6rem 0.32rem 0.55rem;
    color: #fff;
    font-size: 0.7rem;
    font-weight: 780;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 999px;
  }

  .lobby-hero__kicker i {
    width: 0.42rem;
    height: 0.42rem;
    background: #f5d75c;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(245, 215, 92, 0.22);
    animation: lobby-pulse 2.2s ease-in-out infinite;
  }

  @keyframes lobby-pulse {
    0%, 100% {
      box-shadow: 0 0 0 4px rgba(245, 215, 92, 0.22);
    }
    50% {
      box-shadow: 0 0 0 4px rgba(245, 215, 92, 0.08);
    }
  }

  .lobby-hero__code {
    margin-top: 0.85rem;
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2.4rem, 6vw, 3.6rem);
    font-weight: 600;
    line-height: 0.96;
    letter-spacing: 0.04em;
    overflow-wrap: anywhere;
  }

  .lobby-hero__help {
    margin: 0.6rem 0 0;
    max-width: 32ch;
    color: rgba(255, 255, 255, 0.68);
    font-size: 0.88rem;
    line-height: 1.5;
  }

  .lobby-hero__actions {
    align-self: end;
    justify-self: end;
  }

  .lobby-hero__actions :global(.invite-button) {
    color: #101014;
    background: #fff;
    border-color: rgba(255, 255, 255, 0.9);
    box-shadow: 0 10px 24px rgba(0, 0, 0, 0.28);
  }

  .lobby-hero__actions :global(.invite-button:hover) {
    color: #101014;
    background: #fff;
    border-color: #fff;
    box-shadow: 0 14px 32px rgba(0, 0, 0, 0.34);
  }

  /* Players section — ready/total as the headline */
  .lobby-players {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .lobby-players__head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 1rem;
  }

  .lobby-players__title-row {
    display: flex;
    align-items: baseline;
    gap: 0.7rem;
    min-width: 0;
  }

  .lobby-players__title {
    margin: 0;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.85rem, 3.8vw, 2.6rem);
    font-weight: 650;
    line-height: 1;
    letter-spacing: 0;
  }

  .lobby-players__divider {
    margin: 0 0.06em;
    color: rgba(16, 16, 20, 0.3);
    font-weight: 500;
  }

  .lobby-players__caption {
    color: rgba(16, 16, 20, 0.55);
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .lobby-players__pill {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
    padding: 0.36rem 0.7rem;
    color: rgba(16, 16, 20, 0.62);
    font-size: 0.74rem;
    font-weight: 740;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    background: rgba(16, 16, 20, 0.05);
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: 999px;
  }

  .lobby-players__pill--ready {
    color: #047857;
    background: rgba(16, 185, 129, 0.13);
    border-color: rgba(16, 185, 129, 0.22);
  }

  .lobby-players__pill--need {
    color: #9a3412;
    background: rgba(255, 106, 61, 0.13);
    border-color: rgba(255, 106, 61, 0.22);
  }

  /* Empty-slot affordance — invitation, not void */
  .lobby-empty {
    display: flex;
    align-items: center;
    gap: 0.9rem;
    padding: 0.95rem 1rem;
    background:
      repeating-linear-gradient(
        135deg,
        rgba(16, 16, 20, 0.025) 0 0.6rem,
        transparent 0.6rem 1.2rem
      );
    border: 1px dashed rgba(16, 16, 20, 0.18);
    border-radius: var(--radius);
  }

  .lobby-empty__slot {
    flex-shrink: 0;
    width: 2.1rem;
    height: 2.1rem;
    background: rgba(16, 16, 20, 0.04);
    border: 1px dashed rgba(16, 16, 20, 0.2);
    border-radius: 999px;
  }

  .lobby-empty__copy {
    margin: 0;
    color: rgba(16, 16, 20, 0.6);
    font-size: 0.92rem;
    line-height: 1.45;
  }

  /* Footer actions — two clean CTAs */
  .lobby-actions {
    display: flex;
    align-items: stretch;
    gap: 0.65rem;
  }

  .lobby-actions--solo {
    justify-content: center;
  }

  :global(.lobby-actions__ready) {
    flex: 1 1 auto;
    min-height: 3.25rem;
  }

  :global(.lobby-actions__start) {
    flex: 1 1 auto;
    min-height: 3.25rem;
  }

  .lobby-actions--solo :global(.lobby-actions__ready) {
    flex: 0 1 auto;
    width: min(22rem, 100%);
  }

  :global(.lobby-actions__icon) {
    width: 1.05rem;
    height: 1.05rem;
    margin-right: 0.4rem;
  }

  @media (max-width: 640px) {
    .lobby-hero {
      grid-template-columns: 1fr;
      gap: 1rem;
    }

    .lobby-hero__actions {
      justify-self: stretch;
    }

    .lobby-hero__actions :global(.invite-button) {
      width: 100%;
      justify-content: center;
    }

    .lobby-players__head {
      flex-direction: column;
      align-items: flex-start;
      gap: 0.55rem;
    }

    .lobby-actions {
      flex-direction: column;
    }
  }
</style>
