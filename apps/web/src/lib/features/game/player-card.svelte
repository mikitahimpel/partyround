<script lang="ts">
  import type { Player } from "./types";
  import { Card } from "$lib/ui/components/card";

  export let player: Player;
</script>

<Card>
  <div class="player-info">
    <span class="player-name">{player.name}</span>
    <span
      class="player-status"
      class:connected={player.status === "connected"}
      class:disconnected={player.status === "disconnected"}
    >
      {player.status === "connected" ? "Online" : "Offline"}
    </span>
  </div>
</Card>

<style>
  .player-info {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 28px;
  }

  .player-name {
    font-size: 1.1rem;
    font-weight: 500;
  }

  .player-status {
    padding: 2px 14px;
    border-radius: 16px;
    font-size: 1rem;
    text-transform: capitalize;
    font-weight: 500;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 70px;
  }

  .connected {
    background-color: #e6f4ea;
    color: #1e7e34;
  }

  .disconnected {
    background-color: #fbe9e7;
    color: #d32f2f;
  }
</style>
