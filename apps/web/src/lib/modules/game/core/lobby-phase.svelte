<script lang="ts">
  import type { Player } from "@partyround/schema";
  import LobbyInviteCard from "./lobby/lobby-invite-card.svelte";
  import LobbyReadyCard from "./lobby/lobby-ready-card.svelte";
  import PlayerList from "./player-list/player-list.svelte";
  import GamePhase from "./scaffold/game-phase.svelte";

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

  /** A round needs a second player before the host can start it. */
  const MINIMUM_START_SEATS = 2;

  const playerCount = $derived(players.length);
  const readyCount = $derived(players.filter((player) => player.status === "ready").length);
  const fallbackCapacity = $derived(Math.max(MINIMUM_START_SEATS, playerCount));
  const seatCapacity = $derived(Math.max(maxPlayers ?? fallbackCapacity, fallbackCapacity));
  const needsMore = $derived(playerCount < MINIMUM_START_SEATS);
</script>

<GamePhase class="lobby-phase">
  <div class="lobby">
    <div class="lobby__main">
      <LobbyInviteCard {roomCode} />
      <LobbyReadyCard
        {isAdmin}
        {isReady}
        {allReady}
        {isStarting}
        {needsMore}
        {readyCount}
        {playerCount}
        {onReady}
        {onStart}
      />
    </div>
    <aside class="lobby__rail">
      <PlayerList {players} {currentUserId} {seatCapacity} />
    </aside>
  </div>
</GamePhase>

<style>
  .lobby {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-4);
    min-width: 0;
  }

  .lobby__main {
    display: grid;
    align-content: start;
    gap: var(--space-4);
    min-width: 0;
  }

  .lobby__rail {
    min-width: 0;
  }

  @media (min-width: 1024px) {
    .lobby {
      grid-template-columns: minmax(0, 1fr) 22rem;
      align-items: start;
      gap: var(--space-6);
    }

    .lobby__rail {
      position: sticky;
      top: var(--space-6);
    }
  }

</style>
