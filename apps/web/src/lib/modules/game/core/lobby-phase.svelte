<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import type { Player } from "@partyround/schema";
  import PlayerList from "./player-list/player-list.svelte";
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

<section class="game-phase lobby-phase">
  <div class="game-phase-header lobby-phase__header">
    <div>
      <span class="public-kicker">{m.game_lobby_players_kicker()}</span>
      <h2 aria-live="polite">{playerLabel}</h2>
      <p>{m.game_lobby_share_copy()}</p>
    </div>
    <div class="lobby-phase__invite">
      <span class="room-code-chip">{roomCode}</span>
      <InviteButton {roomCode} />
    </div>
  </div>

  <div class="lobby-status" aria-label={m.game_lobby_status_aria()}>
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
  </div>

  <PlayerList {players} {currentUserId} />

  <div class="game-command-row">
    {#if !isReady}
      <Button onclick={onReady} class="flex-1" size="lg">{m.game_lobby_ready_button()}</Button>
    {/if}
    {#if isAdmin}
      <Button
        onclick={onStart}
        disabled={!allReady}
        class="flex-1"
        size="lg"
        aria-label={allReady ? m.game_lobby_start_button_aria_ready() : m.game_lobby_start_button_aria_waiting()}
      >{m.game_lobby_start_button()}</Button>
    {/if}
    <p class="lobby-phase__action-note">{actionNote}</p>
  </div>
</section>
