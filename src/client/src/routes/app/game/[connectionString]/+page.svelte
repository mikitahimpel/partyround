<script lang="ts">
  import { page } from "$app/state";
  import { createQuery } from "@tanstack/svelte-query";
  import {
    injectGameServiceQueryClient,
    injectCommonServiceQueryClient,
  } from "$lib/infra/api";
  import { authClient } from "$lib/infra/auth";
  import { goto } from "$app/navigation";
  import {
    computePlayersWithUserData,
    computeGameViewState,
    findMyRole,
  } from "$lib/features/game/game-service";
  import GameWaitingView from "$lib/features/game/game-waiting-view.svelte";
  import GameCreateRoleView from "$lib/features/game/game-create-role-view.svelte";
  import GameGuessRoleView from "$lib/features/game/game-guess-role-view.svelte";
  import GameGuessSuccessView from "$lib/features/game/game-guess-success-view.svelte";
  import GameGuessFailureView from "$lib/features/game/game-guess-failure-view.svelte";
  import GamePlayingView from "$lib/features/game/game-playing-view.svelte";
  import GameRoundRecapView from "$lib/features/game/game-round-recap-view.svelte";

  const session = authClient.useSession();
  const gameServiceQueryClient = injectGameServiceQueryClient();
  const commonServiceQueryClient = injectCommonServiceQueryClient();

  let showGuessSuccess = $state(false);
  let showGuessFailure = $state(false);

  const gameSession = createQuery(
    commonServiceQueryClient.gameSession.byConnectionString.queryOptions({
      input: {
        connectionString: page.params.connectionString,
      },
    }),
  );

  const gameSessionPlayers = createQuery(
    gameServiceQueryClient.player.all.queryOptions({
      initialData: [],
    }),
  );

  const users = $derived.by(() =>
    createQuery(
      commonServiceQueryClient.user.all.queryOptions({
        enabled: $gameSessionPlayers.data.length > 0,
        input: { ids: $gameSessionPlayers.data.map((player) => player.userId) },
        initialData: [],
      }),
    ),
  );

  const game = createQuery(gameServiceQueryClient.game.value.queryOptions());

  const roles = $derived.by(() =>
    createQuery(
      gameServiceQueryClient.role.allByRound.queryOptions({
        enabled: $game.data?.activeRound !== null,
        input: { round: $game.data?.activeRound ?? 0 },
        initialData: [],
      }),
    ),
  );

  const gameViewState = $derived.by(() =>
    $game.data && $roles.data.length && $session.data
      ? computeGameViewState(
          $game.data,
          $roles.data,
          $session.data.user.id,
          showGuessSuccess,
          showGuessFailure,
        )
      : null,
  );

  const players = $derived.by(() =>
    $gameSessionPlayers.data.length > 0 && $users.data.length > 0
      ? computePlayersWithUserData(
          $gameSessionPlayers.data,
          $users.data,
          $roles.data,
        )
      : null,
  );

  const handleGuessSuccess = () => {
    showGuessSuccess = true;
  };

  const handleContinueFromSuccess = () => {
    showGuessSuccess = false;
  };

  const handleGuessFailure = () => {
    showGuessFailure = true;
  };

  const handleTryAgain = () => {
    showGuessFailure = false;
  };

  const myRoleName = $derived.by(() => {
    if (!$session.data || !$roles.data) return "";
    try {
      const myRole = findMyRole($roles.data, $session.data.user.id);
      return myRole.name || "";
    } catch {
      return "";
    }
  });

  game.subscribe(({ error }) => {
    if (error) {
      goto("/app");
    }
  });
</script>

<div class="container mx-auto p-8 font-clash max-w-md">
  <div class="flex flex-col gap-8 items-center">
    {#if $game.data && players && $roles.data && $users.data && $gameSessionPlayers.data && $gameSession.data}
      {#if gameViewState === "waiting"}
        <GameWaitingView
          {players}
          gameSessionPlayers={$gameSessionPlayers.data}
        />
      {:else if gameViewState === "create-role"}
        <GameCreateRoleView game={$game.data} />
      {:else if gameViewState === "guess-role"}
        <GameGuessRoleView 
          onGuessSuccess={handleGuessSuccess} 
          onGuessFailure={handleGuessFailure}
        />
      {:else if gameViewState === "guess-success"}
        <GameGuessSuccessView
          guessedRole={myRoleName}
          onContinue={handleContinueFromSuccess}
        />
      {:else if gameViewState === "guess-failure"}
        <GameGuessFailureView onTryAgain={handleTryAgain} />
      {:else if gameViewState === "round-ended"}
        <GameRoundRecapView
          game={$game.data}
          gameSessionPlayers={$gameSessionPlayers.data}
        />
      {:else if gameViewState === "playing" || gameViewState === "finished"}
        <GamePlayingView
          gameName={$gameSession.data.name}
          game={$game.data}
          {players}
          roles={$roles.data}
          users={$users.data}
        />
      {/if}
    {:else}
      Loading...
    {/if}
  </div>
</div>
