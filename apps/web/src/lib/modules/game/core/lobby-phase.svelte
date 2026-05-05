<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import type { Player } from "@party-games/schema";
  import PlayerList from "./player-list/player-list.svelte";
  import { InviteButton } from "$lib/modules/room";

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
  const playerLabel = $derived(`${players.length} ${players.length === 1 ? "player" : "players"} in the room`);
  const startStatus = $derived(
    players.length < 2 ? "Need one more" : allReady ? "Ready to start" : "Waiting on ready",
  );
  const actionNote = $derived(
    players.length < 2
      ? "Invite at least one more player to start."
      : allReady
        ? "Everyone is ready."
        : "Waiting for everyone to mark ready.",
  );
</script>

<section class="game-phase lobby-phase">
  <div class="game-phase-header lobby-phase__header">
    <div>
      <span class="public-kicker">Players</span>
      <h2 aria-live="polite">{playerLabel}</h2>
      <p>Share the link, then start once everyone is ready.</p>
    </div>
    <div class="lobby-phase__invite">
      <span class="room-code-chip">{roomCode}</span>
      <InviteButton {roomCode} />
    </div>
  </div>

  <div class="lobby-status" aria-label="Lobby status">
    <div class="lobby-status__item">
      <span class="lobby-status__label">Ready</span>
      <strong class="lobby-status__value">{readyCount} of {players.length}</strong>
    </div>
    <div class="lobby-status__item">
      <span class="lobby-status__label">You</span>
      <strong class="lobby-status__value">{isReady ? "Ready" : "Not ready"}</strong>
    </div>
    <div class="lobby-status__item lobby-status__item--start" class:lobby-status__item--active={allReady}>
      <span class="lobby-status__label">Start</span>
      <strong class="lobby-status__value">{startStatus}</strong>
    </div>
  </div>

  <PlayerList {players} {currentUserId} />

  <div class="game-command-row">
    {#if !isReady}
      <Button onclick={onReady} class="flex-1" size="lg">Ready</Button>
    {/if}
    {#if isAdmin}
      <Button
        onclick={onStart}
        disabled={!allReady}
        class="flex-1"
        size="lg"
        aria-label={allReady ? "Start Game" : "Start Game (waiting for all players to be ready)"}
      >Start Game</Button>
    {/if}
    <p class="lobby-phase__action-note">{actionNote}</p>
  </div>
</section>
