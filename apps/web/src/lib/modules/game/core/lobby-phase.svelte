<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import { Button } from "@partyround/ui/button";
  import { Check, Copy } from "@lucide/svelte";
  import { toast } from "@partyround/ui/toast";
  import type { Player } from "@partyround/schema";
  import PlayerList from "./player-list/player-list.svelte";
  import GamePhase from "./scaffold/game-phase.svelte";
  import PresenceRail from "./presence-rail/presence-rail.svelte";
  import { useInvite } from "$lib/modules/room";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    players: ReadonlyArray<Player>;
    currentUserId: string;
    isAdmin: boolean;
    isReady: boolean;
    allReady: boolean;
    roomCode: string;
    maxPlayers?: number | null;
    isStarting?: boolean;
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
    maxPlayers = null,
    isStarting = false,
    onReady,
    onStart,
  }: Props = $props();

  const MINIMUM_START_SEATS = 2;

  const occupiedSeats = $derived(players.length);
  const fallbackSeatCapacity = $derived(Math.max(MINIMUM_START_SEATS, occupiedSeats));
  const seatCapacity = $derived(Math.max(maxPlayers ?? fallbackSeatCapacity, fallbackSeatCapacity));
  const needsMore = $derived(occupiedSeats < MINIMUM_START_SEATS);
  const startStatus = $derived(
    needsMore
      ? m.game_lobby_start_need_more()
      : allReady
        ? m.game_lobby_start_ready()
        : m.game_lobby_start_waiting(),
  );
  const actionNote = $derived(
    isStarting
      ? m.game_lobby_action_note_starting()
      : needsMore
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
  const invite = useInvite(() => roomCode);
  let resolvedUrl = $state("");
  let codeCopied = $state(false);
  let codeCopiedTimer: ReturnType<typeof setTimeout> | null = null;
  const displayUrl = $derived(resolvedUrl ? stripScheme(resolvedUrl) : "");

  onMount(() => {
    resolvedUrl = invite.inviteUrl();
  });

  onDestroy(() => {
    if (codeCopiedTimer) clearTimeout(codeCopiedTimer);
  });

  function stripScheme(url: string) {
    return url.replace(/^https?:\/\//, "");
  }

  function markCodeCopied() {
    codeCopied = true;
    if (codeCopiedTimer) clearTimeout(codeCopiedTimer);
    codeCopiedTimer = setTimeout(() => {
      codeCopied = false;
      codeCopiedTimer = null;
    }, 2000);
  }

  async function copyRoomCode() {
    try {
      await navigator.clipboard.writeText(roomCode);
      toast.success(m.room_invite_code_copied_toast());
      markCodeCopied();
    } catch {
      // Clipboard rejection is handled by the browser; keep the lobby surface stable.
    }
  }

  function copyInviteLink() {
    invite.copy().catch(() => {
      // Clipboard rejection is handled by the browser; keep the lobby surface stable.
    });
  }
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
        <div class="lobby-hero__share" aria-label={m.room_invite_players_title()}>
          <div class="lobby-hero__share-copy">
            <h2 class="lobby-hero__share-title">{m.room_invite_players_title()}</h2>
            <p>{m.game_lobby_share_copy()}</p>
          </div>

          <div class="lobby-hero__share-actions">
            <Button onclick={copyInviteLink} size="lg" class="lobby-hero__copy-primary">
              {#if invite.copied}
                <Check class="lobby-hero__action-icon" aria-hidden="true" />
                {m.room_invite_copied()}
              {:else}
                <Copy class="lobby-hero__action-icon" aria-hidden="true" />
                {m.room_invite_copy_link()}
              {/if}
            </Button>
            <Button onclick={copyRoomCode} variant="outline" size="lg" class="lobby-hero__copy-code">
              {#if codeCopied}
                <Check class="lobby-hero__action-icon" aria-hidden="true" />
                {m.room_invite_copied()}
              {:else}
                {m.room_invite_copy_code()}
              {/if}
            </Button>
          </div>

          <button
            type="button"
            class="lobby-hero__link-field"
            onclick={copyInviteLink}
            title={resolvedUrl}
            aria-label={m.room_invite_copy_link()}
          >
            <span>{displayUrl || "..."}</span>
          </button>
        </div>
      </section>

      <div class="lobby-rail-strip">
        <PresenceRail
          mode="ready"
          layout="strip"
          items={railItems}
          label={m.game_lobby_players_kicker()}
          counterCurrent={occupiedSeats}
          counterTotal={seatCapacity}
        />
      </div>

      <section class="lobby-ready-panel" aria-label={m.game_lobby_status_aria()}>
        <header class="lobby-ready-panel__head">
          <div class="lobby-ready-panel__title-row">
            <h2
              class="lobby-ready-panel__metric"
              aria-live="polite"
              aria-label={`${occupiedSeats} of ${seatCapacity} seats filled`}
            >
              {occupiedSeats}<span class="lobby-ready-panel__divider">/</span>{seatCapacity}
            </h2>
            <span class="lobby-ready-panel__caption">{m.game_lobby_players_kicker()}</span>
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
              <span class="lobby-ready-panel__pill-dot" aria-hidden="true"></span>
              {startStatus}
            {/if}
          </span>
        </header>

        <div class="lobby-ready-panel__mobile-list">
          {#if occupiedSeats > 0}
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
              disabled={isStarting}
              variant="outline"
              size="default"
              class="lobby-actions__ready"
              aria-pressed={isReady}
              aria-describedby="lobby-actions-note"
            >
              {isReady ? m.game_lobby_status_you_not_ready() : m.game_lobby_ready_button()}
            </Button>
            {#if isAdmin}
              <Button
                onclick={onStart}
                disabled={!allReady || isStarting}
                size="lg"
                class="lobby-actions__start"
                aria-describedby="lobby-actions-note"
                aria-label={allReady
                  ? m.game_lobby_start_button_aria_ready()
                  : m.game_lobby_start_button_aria_waiting()}
              >
                {isStarting ? m.game_lobby_starting_button() : m.game_lobby_start_button()}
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
      <PresenceRail
        mode="ready"
        layout="rail"
        items={railItems}
        label={m.game_lobby_players_kicker()}
        counterCurrent={occupiedSeats}
        counterTotal={seatCapacity}
      />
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

  /* Hero: one continuous invite surface; right side is an action zone, not a nested card. */
  .lobby-hero {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: stretch;
    gap: clamp(1rem, 2.8vw, 1.4rem);
    overflow: hidden;
    padding: clamp(1.1rem, 3vw, 1.55rem);
    color: rgba(255, 255, 255, 0.92);
    background:
      radial-gradient(circle at 86% 30%, rgba(245, 215, 92, 0.16), transparent 14rem),
      radial-gradient(circle at 14% 80%, rgba(35, 183, 210, 0.22), transparent 16rem),
      linear-gradient(145deg, #18181c 0%, #101014 58%, #07080a 100%);
    border: 1px solid rgba(255, 255, 255, 0.13);
    border-radius: var(--radius);
    box-shadow: 0 20px 56px rgba(16, 16, 20, 0.18);
  }

  @media (min-width: 768px) {
    .lobby-hero {
      grid-template-columns: minmax(0, 1fr) minmax(18rem, 0.72fr);
      min-height: 13.5rem;
      padding: clamp(1.35rem, 3vw, 1.85rem);
    }
  }

  @media (min-width: 1280px) {
    .lobby-hero {
      grid-template-columns: minmax(0, 1fr) minmax(19rem, 0.68fr);
      min-height: 14.5rem;
      padding: 1.7rem 1.9rem;
    }
  }

  .lobby-hero__lead {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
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
    margin-top: 0.85rem;
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2.45rem, 15vw, 4rem);
    font-weight: 680;
    line-height: 0.94;
    letter-spacing: 0.02em;
    overflow-wrap: anywhere;
    display: inline-flex;
    flex-wrap: wrap;
    gap: 0;
  }

  @media (min-width: 1024px) {
    .lobby-hero__code {
      font: 680 clamp(3.65rem, 6vw, 4.55rem) / 0.94 "ClashDisplay-Variable", sans-serif;
      letter-spacing: 0.02em;
      margin-top: 0.95rem;
    }
  }

  .lobby-hero__char {
    display: inline-block;
    opacity: 1;
    text-shadow: 0 0.16em 0.32em rgba(0, 0, 0, 0.34);
  }

  .lobby-hero__help {
    margin: 0.65rem 0 0;
    max-width: 32ch;
    color: rgba(255, 255, 255, 0.68);
    font-size: 0.88rem;
    line-height: 1.5;
  }

  @media (min-width: 1024px) {
    .lobby-hero__help {
      margin-top: 0.75rem;
      font-size: 0.95rem;
      max-width: 36ch;
    }
  }

  .lobby-hero__share {
    display: grid;
    align-content: center;
    gap: 0.85rem;
    min-width: 0;
    align-self: stretch;
    justify-self: stretch;
  }

  @media (min-width: 768px) {
    .lobby-hero__share {
      padding-left: clamp(1rem, 2.4vw, 1.45rem);
      border-left: 1px solid rgba(255, 255, 255, 0.12);
    }
  }

  .lobby-hero__share-copy {
    display: grid;
    gap: 0.28rem;
  }

  .lobby-hero__share-title {
    margin: 0;
    color: rgba(255, 255, 255, 0.92);
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.05rem, 1.7vw, 1.28rem);
    font-weight: 650;
    line-height: 1.05;
    letter-spacing: 0;
  }

  .lobby-hero__share-copy p {
    margin: 0;
    color: rgba(255, 255, 255, 0.62);
    font-size: 0.84rem;
    font-weight: 560;
    line-height: 1.35;
  }

  .lobby-hero__share-actions {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.55rem;
  }

  :global(.btn.lobby-hero__copy-primary) {
    width: 100%;
    min-height: 2.9rem;
    padding-inline: 1.35rem;
    justify-content: center;
    color: #101014;
    background: #fff;
    border-color: rgba(255, 255, 255, 0.9);
    box-shadow: 0 10px 26px rgba(0, 0, 0, 0.22);
  }

  :global(.btn.lobby-hero__copy-primary:hover) {
    color: #101014;
    background: #fff;
    border-color: #fff;
    box-shadow: 0 13px 30px rgba(0, 0, 0, 0.26);
  }

  :global(.btn.lobby-hero__copy-code) {
    width: 100%;
    min-height: 2.9rem;
    padding-inline: 1.35rem;
    justify-content: center;
    color: rgba(255, 255, 255, 0.88);
    background: rgba(255, 255, 255, 0.07);
    border-color: rgba(255, 255, 255, 0.16);
    box-shadow: none;
  }

  :global(.btn.lobby-hero__copy-code:hover) {
    color: #fff;
    background: rgba(255, 255, 255, 0.11);
    border-color: rgba(255, 255, 255, 0.28);
  }

  :global(.lobby-hero__action-icon) {
    width: 1rem;
    height: 1rem;
  }

  .lobby-hero__link-field {
    display: flex;
    align-items: center;
    width: 100%;
    min-height: 2.55rem;
    padding: 0 0.75rem;
    color: rgba(255, 255, 255, 0.58);
    font: inherit;
    font-size: 0.78rem;
    font-weight: 640;
    text-align: left;
    background: rgba(255, 255, 255, 0.045);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: calc(var(--radius) * 0.72);
    cursor: pointer;
    transition:
      background 160ms,
      border-color 160ms,
      color 160ms;
  }

  .lobby-hero__link-field:hover {
    color: rgba(255, 255, 255, 0.74);
    background: rgba(255, 255, 255, 0.07);
    border-color: rgba(255, 255, 255, 0.2);
  }

  .lobby-hero__link-field:focus-visible {
    outline: 3px solid color-mix(in oklch, #23b7d2 42%, transparent);
    outline-offset: 3px;
  }

  .lobby-hero__link-field span {
    display: block;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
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
    gap: 0.42rem;
    flex-shrink: 0;
    min-height: 2rem;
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

  .lobby-ready-panel__pill-dot {
    width: 0.48rem;
    height: 0.48rem;
    background: #23b7d2;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(35, 183, 210, 0.12);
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

  /* Footer actions: Start Game is the primary anchor (dark fill, wider).
     Ready is a secondary affordance (outline, narrower). When there's
     no Start button (non-admin), Ready takes a wider solo width but stays the
     secondary visual treatment — the host's primary CTA is the only loud thing
     on the page. */
  .lobby-actions {
    display: grid;
    gap: 0.62rem;
  }

  .lobby-actions__buttons {
    display: flex;
    align-items: stretch;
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

  :global(.btn.lobby-actions__ready) {
    flex: 0 1 11rem;
    height: 3.5rem;
    min-height: 3.5rem;
  }

  /* Start Game owns the row — wider, dark primary, same height as Ready. */
  .lobby-actions.has-start :global(.btn.lobby-actions__start) {
    flex: 1 1 0;
    height: 3.5rem;
    min-height: 3.5rem;
    font-size: 0.95rem;
    font-weight: 720;
    border-radius: var(--radius);
  }

  .lobby-actions.has-start :global(.btn.lobby-actions__start:disabled) {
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
    stroke-width: 3;
  }

  @media (min-width: 1024px) {
    :global(.btn.lobby-actions__ready) {
      flex: 0 1 12rem;
      height: 3.5rem;
      min-height: 3.5rem;
      font-size: 0.95rem;
    }

    .lobby-actions.has-start :global(.btn.lobby-actions__start) {
      height: 3.5rem;
      min-height: 3.5rem;
    }
  }

  @media (max-width: 640px) {
    .lobby-hero {
      grid-template-columns: 1fr;
      gap: 1rem;
    }

    .lobby-hero__share {
      justify-self: stretch;
      padding-top: 1rem;
      border-top: 1px solid rgba(255, 255, 255, 0.12);
    }

    .lobby-ready-panel__head {
      flex-direction: column;
      align-items: flex-start;
      gap: 0.55rem;
    }

    .lobby-ready-panel {
      gap: 0.85rem;
      padding: 1.15rem;
    }

    .lobby-ready-panel__mobile-list {
      order: 1;
    }

    .lobby-empty {
      order: 2;
    }

    .lobby-actions {
      order: 3;
    }

    .lobby-actions__buttons {
      flex-direction: column;
      gap: 0.55rem;
    }

    :global(.btn.lobby-actions__ready),
    .lobby-actions.has-start :global(.btn.lobby-actions__start) {
      width: 100%;
      flex: 0 0 auto;
    }
  }
</style>
