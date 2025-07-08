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
    createPlayersWithUserData,
    createGameViewState,
  } from "$lib/features/game/game-service";
  import GameWaitingView from "$lib/features/game/game-waiting-view.svelte";
  import GameCreateRoleView from "$lib/features/game/game-create-role-view.svelte";
  import GameGuessRoleView from "$lib/features/game/game-guess-role-view.svelte";
  import GamePlayingView from "$lib/features/game/game-playing-view.svelte";

  const session = authClient.useSession();
  const gameServiceQueryClient = injectGameServiceQueryClient();
  const commonServiceQueryClient = injectCommonServiceQueryClient();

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
    $game.data && $roles.data && $session.data
      ? createGameViewState($game.data, $roles.data, $session.data.user.id)
      : null,
  );

  const players = $derived.by(() =>
    $gameSessionPlayers.data.length > 0 &&
    $users.data.length > 0 &&
    $roles.data.length > 0
      ? createPlayersWithUserData(
          $gameSessionPlayers.data,
          $users.data,
          $roles.data,
        )
      : null,
  );

  game.subscribe(({ error }) => {
    if (error) {
      goto("/app");
    }
  });
</script>

<div class="container mx-auto px-4 py-8 font-clash max-w-md">
  <div class="flex flex-col gap-8 items-center">
    <h1
      class="text-5xl font-bold text-center text-white title-shadow truncate max-w-[80%]"
    >
      {$gameSession.data?.name}
    </h1>

    {#if $game.data && players && $roles.data && $users.data && $gameSessionPlayers.data}
      {#if gameViewState === "waiting"}
        <GameWaitingView
          {players}
          gameSessionPlayers={$gameSessionPlayers.data}
        />
      {:else if gameViewState === "create-role"}
        <GameCreateRoleView game={$game.data} />
      {:else if gameViewState === "guess-role"}
        <GameGuessRoleView />
      {:else if gameViewState === "playing" || gameViewState === "finished"}
        <GamePlayingView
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
