<script lang="ts">
  import { Card } from "$lib/ui/components/card";
  import { Button } from "$lib/ui/components/button";
  import { createMutation } from "@tanstack/svelte-query";
  import { injectGameServiceQueryClient } from "$lib/infra/api";
  import { authClient } from "$lib/infra/auth";
  import type { Game, Player, PlayerStatus } from "@who-am-i/core";
  import PlayerCard from "./player-card.svelte";
  import PlayerCardPlayingContent from "./player-card-playing-content.svelte";
  import { findCurrentPlayer } from "./game-service";

  type Props = {
    game: Game;
    gameSessionPlayers: Player[];
  };

  let { game, gameSessionPlayers }: Props = $props();

  const session = authClient.useSession();
  const gameServiceQueryClient = injectGameServiceQueryClient();

  const currentPlayer = $derived.by(() =>
    $session.data
      ? findCurrentPlayer(gameSessionPlayers, $session.data.user.id)
      : null,
  );

  const startNewRoundMutation = createMutation(
    gameServiceQueryClient.round.start.mutationOptions(),
  );

  const handleStartNewRound = () => {
    $startNewRoundMutation.mutate({});
  };
</script>

<div class="w-full space-y-6 flex items-center flex-col">
  <div class="text-center mb-8">
    <h2 class="text-4xl font-bold text-white mb-4 title-shadow">
      Round {game.activeRound} Completed!
    </h2>
  </div>

  <img
    class="w-72 h-72 rounded-b-4xl mb-10"
    src="/images/hourglass.png"
    alt="Hourglass"
  />

  {#if currentPlayer?.isAdmin}
    <Button
      size="lg"
      variant="secondary"
      class="w-full"
      onclick={handleStartNewRound}
      disabled={$startNewRoundMutation.isPending}
    >
      {#if $startNewRoundMutation.isPending}
        Starting New Round...
      {:else}
        Start New Round
      {/if}
    </Button>
  {:else}
    <Card class="text-center text-xl font-bold px-5 py-4">
      Waiting for the game creator to start the next round...
    </Card>
  {/if}
</div>
