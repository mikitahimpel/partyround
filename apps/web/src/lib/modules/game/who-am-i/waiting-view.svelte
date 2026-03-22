<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import { createMutation } from "@tanstack/svelte-query";
  import { injectGameServiceQueryClient } from "$lib/infra/api";
  import { authClient } from "$lib/infra/auth";
  import type { Player, PlayerStatus } from "@who-am-i/core";
  import PlayerCard from "./player-card.svelte";
  import PlayerCardPreparationContent from "./player-card-preparation-content.svelte";
  import {
    findCurrentPlayer,
    findCurrentPlayerStatus,
    isStartGameAvailable,
  } from "./game-service";

  type Props = {
    players: {
      userId: string;
      name?: string;
      status: PlayerStatus;
      role: string | null;
    }[];
    gameSessionPlayers: Player[];
  };

  let { players, gameSessionPlayers }: Props = $props();

  const session = authClient.useSession();
  const gameServiceQueryClient = injectGameServiceQueryClient();

  const currentPlayer = $derived.by(() =>
    $session.data
      ? findCurrentPlayer(gameSessionPlayers, $session.data.user.id)
      : null,
  );

  const currentPlayerStatus = $derived.by(() =>
    currentPlayer ? findCurrentPlayerStatus(currentPlayer) : null,
  );

  const updatePlayerStatusMutation = createMutation(
    gameServiceQueryClient.player.changeStatus.mutationOptions(),
  );

  const startGameMutation = createMutation(
    gameServiceQueryClient.game.start.mutationOptions(),
  );

  const isStartGameAvail = $derived(() =>
    isStartGameAvailable(gameSessionPlayers, $startGameMutation.isPending),
  );

  const handleUpdatePlayerStatus = () => {
    $updatePlayerStatusMutation.mutate({
      status: currentPlayerStatus === "ready" ? "not ready" : "ready",
    });
  };

  const handleStartGame = () => {
    $startGameMutation.mutate({});
  };
</script>

<div class="flex gap-4 w-full">
  <Button
    disabled={$updatePlayerStatusMutation.isPending}
    onclick={handleUpdatePlayerStatus}
    variant="secondary"
    class="flex-1"
  >
    {currentPlayerStatus === "ready" ? "Not ready" : "Ready"}
  </Button>
  {#if currentPlayer?.isAdmin}
    <Button
      disabled={!isStartGameAvail}
      onclick={handleStartGame}
      variant="secondary"
      class="flex-1"
    >
      Start
    </Button>
  {/if}
</div>

<div class="grid grid-cols-2 gap-4 justify-items-center w-full">
  {#each players as player (player.userId)}
    <PlayerCard name={player.name || "Not set"} status={player.status}>
      <PlayerCardPreparationContent status={player.status} />
    </PlayerCard>
  {/each}
</div>
