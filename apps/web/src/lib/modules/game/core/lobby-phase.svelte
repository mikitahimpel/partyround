<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import { Check } from "@lucide/svelte";
  import type { Player } from "@partyround/schema";
  import PlayerList from "./player-list/player-list.svelte";
  import GamePhase from "./scaffold/game-phase.svelte";
  import PresenceRail from "./presence-rail/presence-rail.svelte";
  import { InviteButton, InviteCard } from "$lib/modules/room";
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
  const actionNote = $derived(
    needsMore
      ? m.game_lobby_action_note_need_more()
      : allReady
        ? m.game_lobby_action_note_all_ready()
        : m.game_lobby_action_note_waiting(),
  );

  const railItems = $derived(
    players.map((player) => ({
      id: player.userId,
      displayName: player.displayName,
      isCurrent: player.userId === currentUserId,
      isAdmin: player.isAdmin,
      state: player.status === "ready",
    })),
  );

  const codeCharacters = $derived(Array.from(roomCode));
</script>

<GamePhase animate={false} class="lobby-phase">
  <div class="lobby-grid">
    <div class="lobby-grid__main">
      <section class="lobby-hero" aria-label="Room invite">
        <div class="lobby-hero__lead">
          <span class="lobby-hero__kicker">
            <i></i>
            {m.room_layout_code_card_kicker()}
          </span>
          <div class="lobby-hero__code" aria-label={`Room code ${roomCode}`}>
            {#each codeCharacters as char, index (index)}
              <span class="lobby-hero__char" style:--char-index={index}>{char}</span>
            {/each}
          </div>
          <p class="lobby-hero__help">{m.room_layout_code_card_help()}</p>
        </div>
        <div class="lobby-hero__share">
          <div class="lobby-hero__share-card">
            <InviteCard {roomCode} />
          </div>
          <div class="lobby-hero__share-button">
            <InviteButton {roomCode} />
          </div>
        </div>
      </section>

      <div class="lobby-rail-strip">
        <PresenceRail mode="ready" layout="strip" items={railItems} />
      </div>

      <section class="lobby-ready-panel" aria-label={m.game_lobby_status_aria()}>
        <header class="lobby-ready-panel__head">
          <div class="lobby-ready-panel__title-row">
            <h2 class="lobby-ready-panel__metric" aria-live="polite">
              {readyCount}<span class="lobby-ready-panel__divider">/</span>{total}
            </h2>
            <span class="lobby-ready-panel__caption">{m.game_lobby_players_kicker()} {m.game_lobby_status_ready_label().toLowerCase()}</span>
          </div>
          <span
            class="lobby-ready-panel__pill"
            class:is-ready={isReady}
            class:is-need={needsMore}
          >
            {#if isReady}
              <Check class="lobby-ready-panel__pill-icon" aria-hidden="true" />
              {m.game_lobby_status_you_ready()}
            {:else}
              {startStatus}
            {/if}
          </span>
        </header>

        <div class="lobby-ready-panel__mobile-list">
          {#if total > 0}
            <PlayerList {players} {currentUserId} />
          {/if}
        </div>

        {#if needsMore}
          <div class="lobby-empty" aria-hidden="true">
            <div class="lobby-empty__slot"></div>
            <p class="lobby-empty__copy">{m.game_lobby_action_note_need_more()}</p>
          </div>
        {/if}

        <footer
          class="lobby-actions"
          class:is-solo={!isAdmin}
          class:has-start={isAdmin}
          aria-label={m.game_lobby_status_start_label()}
        >
          <div class="lobby-actions__buttons">
            <Button
              onclick={onReady}
              variant="outline"
              size="default"
              class="lobby-actions__ready"
              aria-pressed={isReady}
              aria-describedby="lobby-actions-note"
            >
              {isReady ? m.game_lobby_status_you_ready() : m.game_lobby_ready_button()}
            </Button>
            {#if isAdmin}
              <Button
                onclick={onStart}
                disabled={!allReady}
                size="lg"
                class="lobby-actions__start"
                aria-describedby="lobby-actions-note"
                aria-label={allReady
                  ? m.game_lobby_start_button_aria_ready()
                  : m.game_lobby_start_button_aria_waiting()}
              >
                {m.game_lobby_start_button()}
              </Button>
            {/if}
          </div>
          <p id="lobby-actions-note" class="lobby-actions__note" aria-live="polite">
            {actionNote}
          </p>
        </footer>
      </section>
    </div>

    <aside class="lobby-grid__rail">
      <PresenceRail mode="ready" layout="rail" items={railItems} />
    </aside>
  </div>
</GamePhase>

<style>
  :global(.lobby-phase) {
    gap: 0;
  }

  /* The whole lobby is a single 2-col grid at xl+; single column otherwise. */
  .lobby-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.4rem;
    min-width: 0;
  }

  @media (min-width: 1280px) {
    .lobby-grid {
      grid-template-columns: minmax(0, 1fr) 22rem;
      gap: 1.5rem;
      align-items: start;
    }
  }

  @media (min-width: 1536px) {
    .lobby-grid {
      grid-template-columns: minmax(0, 56rem) 24rem;
    }
  }

  .lobby-grid__main {
    display: flex;
    flex-direction: column;
    gap: 1.4rem;
    min-width: 0;
  }

  .lobby-grid__rail {
    display: none;
    min-width: 0;
  }

  @media (min-width: 1280px) {
    .lobby-grid__rail {
      display: block;
    }
  }

  /* Hero — single source of room code + share */
  .lobby-hero {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 1.5rem;
    overflow: hidden;
    padding: clamp(1.25rem, 3vw, 1.75rem);
    color: rgba(255, 255, 255, 0.92);
    background:
      radial-gradient(circle at 86% 30%, rgba(245, 215, 92, 0.16), transparent 14rem),
      radial-gradient(circle at 14% 80%, rgba(35, 183, 210, 0.22), transparent 16rem),
      linear-gradient(145deg, #18181c 0%, #101014 58%, #07080a 100%);
    border: 1px solid rgba(255, 255, 255, 0.13);
    border-radius: var(--radius);
    box-shadow: 0 24px 70px rgba(16, 16, 20, 0.22);
  }

  @media (min-width: 1024px) {
    .lobby-hero {
      display: flex;
      flex-direction: column;
      gap: 0;
      padding: 2.4rem 2.6rem 2.2rem;
      min-height: 22rem;
    }
  }

  .lobby-hero__lead {
    min-width: 0;
  }

  .lobby-hero__kicker {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.38rem 0.7rem;
    color: #fff;
    font-size: 0.72rem;
    font-weight: 720;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 999px;
  }

  .lobby-hero__kicker i {
    width: 0.42rem;
    height: 0.42rem;
    background: #23b7d2;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(35, 183, 210, 0.18);
  }

  .lobby-hero__code {
    margin-top: 0.95rem;
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2.4rem, 6vw, 3.6rem);
    font-weight: 600;
    line-height: 0.92;
    letter-spacing: 0.04em;
    overflow-wrap: anywhere;
    display: inline-flex;
    flex-wrap: wrap;
    gap: 0;
  }

  @media (min-width: 1024px) {
    .lobby-hero__code {
      font: 680 clamp(4.5rem, 9vw, 7rem)/0.92 "ClashDisplay-Variable", sans-serif;
      letter-spacing: 0.04em;
      margin-top: 1.4rem;
    }
  }

  .lobby-hero__char {
    display: inline-block;
    opacity: 0;
    transform: translateY(20px);
    animation: lobby-char-rise 460ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
    animation-delay: calc(180ms + var(--char-index) * 60ms);
  }

  @keyframes lobby-char-rise {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .lobby-hero__help {
    margin: 0.6rem 0 0;
    max-width: 32ch;
    color: rgba(255, 255, 255, 0.68);
    font-size: 0.88rem;
    line-height: 1.5;
  }

  @media (min-width: 1024px) {
    .lobby-hero__help {
      margin-top: 1.2rem;
      font-size: 1rem;
      max-width: 36ch;
    }
  }

  .lobby-hero__share {
    align-self: end;
    justify-self: end;
  }

  @media (min-width: 1024px) {
    .lobby-hero__share {
      margin-top: 1.6rem;
      align-self: flex-end;
    }
  }

  .lobby-hero__share-card {
    display: none;
  }

  .lobby-hero__share-button :global(.invite-button) {
    color: #101014;
    background: #fff;
    border-color: rgba(255, 255, 255, 0.9);
    box-shadow: 0 10px 24px rgba(0, 0, 0, 0.28);
  }

  .lobby-hero__share-button :global(.invite-button:hover) {
    color: #101014;
    background: #fff;
    border-color: #fff;
    box-shadow: 0 14px 32px rgba(0, 0, 0, 0.34);
  }

  @media (min-width: 1024px) {
    .lobby-hero__share-card {
      display: block;
    }

    .lobby-hero__share-button {
      display: none;
    }
  }

  /* Inline rail strip — only visible at lg (no rail column) */
  .lobby-rail-strip {
    display: none;
  }

  @media (min-width: 1024px) and (max-width: 1279px) {
    .lobby-rail-strip {
      display: block;
    }
  }

  /* Ready check panel (frost) */
  .lobby-ready-panel {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: 1.4rem;
    background: rgba(255, 255, 255, 0.74);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
    box-shadow:
      0 28px 80px rgba(16, 16, 20, 0.075),
      inset 0 1px 0 rgba(255, 255, 255, 0.72);
    backdrop-filter: blur(22px);
  }

  .lobby-ready-panel__head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
  }

  .lobby-ready-panel__title-row {
    display: flex;
    align-items: baseline;
    gap: 0.7rem;
    min-width: 0;
  }

  .lobby-ready-panel__metric {
    margin: 0;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.85rem, 3.8vw, 2.6rem);
    font-weight: 600;
    line-height: 1;
    letter-spacing: 0;
    font-variant-numeric: tabular-nums;
  }

  .lobby-ready-panel__divider {
    margin: 0 0.06em;
    color: rgba(16, 16, 20, 0.3);
    font-weight: 500;
  }

  .lobby-ready-panel__caption {
    color: rgba(16, 16, 20, 0.55);
    font-size: 0.7rem;
    font-weight: 720;
    letter-spacing: 0;
    text-transform: uppercase;
  }

  .lobby-ready-panel__pill {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
    padding: 0.36rem 0.7rem;
    color: rgba(16, 16, 20, 0.62);
    font-size: 0.7rem;
    font-weight: 720;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    background: rgba(16, 16, 20, 0.05);
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: 999px;
  }

  .lobby-ready-panel__pill.is-ready {
    color: #047857;
    background: rgba(16, 185, 129, 0.16);
    border-color: rgba(16, 185, 129, 0.26);
  }

  /* "Need more players" is a quiet info, not an alarm. Stays neutral. */
  .lobby-ready-panel__pill.is-need {
    color: rgba(16, 16, 20, 0.62);
    background: rgba(16, 16, 20, 0.05);
    border-color: rgba(16, 16, 20, 0.1);
  }

  /* The player-card grid only shows below lg; the strip (lg) and the rail (xl+)
     take over the live-presence role above 1024px, so this duplicate must go away. */
  .lobby-ready-panel__mobile-list {
    display: block;
  }

  @media (min-width: 1024px) {
    .lobby-ready-panel__mobile-list {
      display: none;
    }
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

  /* Footer actions: Start Game is the primary anchor (dark fill, taller, wider).
     Ready is a secondary affordance (outline, shorter, narrower). When there's
     no Start button (non-admin), Ready takes a wider solo width but stays the
     secondary visual treatment — the host's primary CTA is the only loud thing
     on the page. */
  .lobby-actions {
    display: grid;
    gap: 0.62rem;
  }

  .lobby-actions__buttons {
    display: flex;
    align-items: center;
    gap: 0.8rem;
  }

  .lobby-actions.is-solo .lobby-actions__buttons {
    justify-content: center;
  }

  .lobby-actions__note {
    margin: 0;
    color: rgba(16, 16, 20, 0.58);
    font-size: 0.82rem;
    font-weight: 620;
    line-height: 1.35;
  }

  :global(.lobby-actions__ready) {
    flex: 0 1 11rem;
    min-height: 2.75rem;
  }

  /* Start Game owns the row — taller, wider, dark primary. */
  .lobby-actions.has-start :global(.lobby-actions__start) {
    flex: 1 1 0;
    min-height: 4rem;
    font-size: 1.05rem;
    font-weight: 720;
    border-radius: var(--radius);
  }

  .lobby-actions.has-start :global(.lobby-actions__start:disabled) {
    color: rgba(16, 16, 20, 0.68);
    background: rgba(16, 16, 20, 0.1);
    border: 1px solid rgba(16, 16, 20, 0.12);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.58),
      0 10px 24px rgba(16, 16, 20, 0.06);
    opacity: 1;
  }

  .lobby-actions.is-solo :global(.lobby-actions__ready) {
    flex: 0 1 auto;
    width: min(22rem, 100%);
  }

  :global(.lobby-ready-panel__pill-icon) {
    width: 0.85rem;
    height: 0.85rem;
    margin-right: 0.32rem;
    stroke-width: 3;
  }

  @media (min-width: 1024px) {
    :global(.lobby-actions__ready) {
      flex: 0 1 12rem;
      min-height: 3rem;
      font-size: 0.95rem;
    }

    .lobby-actions.has-start :global(.lobby-actions__start) {
      min-height: 4rem;
    }
  }

  @media (max-width: 640px) {
    .lobby-hero {
      grid-template-columns: 1fr;
      gap: 1rem;
    }

    .lobby-hero__share {
      justify-self: stretch;
    }

    .lobby-hero__share-button :global(.invite-button) {
      width: 100%;
      justify-content: center;
    }

    .lobby-ready-panel__head {
      flex-direction: column;
      align-items: flex-start;
      gap: 0.55rem;
    }

    .lobby-actions {
      order: 1;
    }

    .lobby-empty {
      order: 2;
    }

    .lobby-ready-panel__mobile-list {
      order: 3;
    }

    .lobby-actions__buttons {
      flex-direction: column-reverse;
      gap: 0.55rem;
    }

    :global(.lobby-actions__ready),
    .lobby-actions.has-start :global(.lobby-actions__start) {
      width: 100%;
      flex: 0 0 auto;
    }
  }
</style>
