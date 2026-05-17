<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import type { Player } from "@partyround/schema";
  import PlayerList from "./player-list/player-list.svelte";
  import GamePhase from "./scaffold/game-phase.svelte";
  import GamePhaseHeader from "./scaffold/game-phase-header.svelte";
  import GameCommandRow from "./scaffold/game-command-row.svelte";
  import LobbyStatus from "./scaffold/lobby-status.svelte";
  import { PublicKicker } from "$lib/components/layout";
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

  let { players, currentUserId, isAdmin, isReady, allReady, roomCode, onReady, onStart }: Props = $props();

  const readyCount = $derived(players.filter((player) => player.status === "ready").length);
  const playerLabel = $derived(m.game_lobby_players_count({ count: players.length }));
  const startStatus = $derived(
    players.length < 2
      ? m.game_lobby_start_need_more()
      : allReady
        ? m.game_lobby_start_ready()
        : m.game_lobby_start_waiting(),
  );
  const actionNote = $derived(
    players.length < 2
      ? m.game_lobby_action_note_need_more()
      : allReady
        ? m.game_lobby_action_note_all_ready()
        : m.game_lobby_action_note_waiting(),
  );
</script>

<GamePhase animate={false} class="lobby-phase">
  <GamePhaseHeader class="lobby-phase__header">
    <div>
      <PublicKicker>{m.game_lobby_players_kicker()}</PublicKicker>
      <h2 aria-live="polite">{playerLabel}</h2>
      <p>{m.game_lobby_share_copy()}</p>
    </div>
    <div class="lobby-phase__invite">
      <span class="room-code-chip">{roomCode}</span>
      <InviteButton {roomCode} />
    </div>
  </GamePhaseHeader>

  <LobbyStatus>
    <div class="lobby-status__item">
      <span class="lobby-status__label">{m.game_lobby_status_ready_label()}</span>
      <strong class="lobby-status__value">{m.game_lobby_status_ready_value({ ready: readyCount, total: players.length })}</strong>
    </div>
    <div class="lobby-status__item">
      <span class="lobby-status__label">{m.game_lobby_status_you_label()}</span>
      <strong class="lobby-status__value">{isReady ? m.game_lobby_status_you_ready() : m.game_lobby_status_you_not_ready()}</strong>
    </div>
    <div class="lobby-status__item lobby-status__item--start" class:lobby-status__item--active={allReady}>
      <span class="lobby-status__label">{m.game_lobby_status_start_label()}</span>
      <strong class="lobby-status__value">{startStatus}</strong>
    </div>
  </LobbyStatus>

  <PlayerList {players} {currentUserId} />

  <GameCommandRow>
    {#if !isReady}
      <Button onclick={onReady} class="lobby-phase__action-button" size="lg">{m.game_lobby_ready_button()}</Button>
    {/if}
    {#if isAdmin}
      <Button
        onclick={onStart}
        disabled={!allReady}
        class="lobby-phase__action-button"
        size="lg"
        aria-label={allReady ? m.game_lobby_start_button_aria_ready() : m.game_lobby_start_button_aria_waiting()}
      >{m.game_lobby_start_button()}</Button>
    {/if}
    <p class="lobby-phase__action-note">{actionNote}</p>
  </GameCommandRow>
</GamePhase>

<style>
  :global(.lobby-phase__action-button) {
    flex: 1 1 0%;
  }

  :global(.lobby-phase) {
    gap: 1rem;
  }

  :global(.lobby-phase__header) {
    align-items: center;
  }

  .lobby-phase__invite {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 0.6rem;
  }

  .room-code-chip {
    display: inline-flex;
    align-items: center;
    min-height: 2.25rem;
    padding: 0 0.72rem;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 1.05rem;
    font-weight: 680;
    line-height: 1;
    background: #f5d75c;
    border: 1px solid rgba(16, 16, 20, 0.12);
    border-radius: 0.5rem;
  }

  .lobby-status__item {
    display: flex;
    min-width: 0;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.78rem 0.92rem;
    border-left: 1px solid rgba(16, 16, 20, 0.1);
  }

  .lobby-status__item:first-child {
    border-left: 0;
  }

  .lobby-status__item--active {
    background: rgba(35, 183, 210, 0.1);
  }

  .lobby-status__label {
    flex-shrink: 0;
    color: rgba(16, 16, 20, 0.54);
    font-size: 0.66rem;
    font-weight: 780;
    text-transform: uppercase;
    letter-spacing: 0;
  }

  .lobby-status__value {
    min-width: 0;
    color: #101014;
    font-size: 0.94rem;
    font-weight: 760;
    line-height: 1.15;
    text-align: right;
    overflow-wrap: anywhere;
  }

  .lobby-phase__action-note {
    width: 100%;
    margin: 0.1rem 0 0;
    color: rgba(16, 16, 20, 0.56);
    font-size: 0.88rem;
    line-height: 1.45;
    text-align: right;
  }

  @media (max-width: 640px) {
    .lobby-phase__invite {
      width: 100%;
    }

    .lobby-phase__invite :global(.invite-button) {
      flex: 1;
      justify-content: center;
    }

    .room-code-chip {
      flex-shrink: 0;
    }

    .lobby-status__item {
      padding: 0.72rem 0.8rem;
      border-top: 1px solid rgba(16, 16, 20, 0.1);
      border-left: 0;
    }

    .lobby-status__item:first-child {
      border-top: 0;
    }

    .lobby-status__value {
      font-size: 0.9rem;
    }

    .lobby-phase__action-note {
      text-align: center;
    }
  }
</style>
