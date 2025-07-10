<script lang="ts">
  import { capitalize } from "$lib/common/string-utils";
  import { authClient } from "$lib/infra/auth";
  import type { Game, PlayerStatus, Role } from "@who-am-i/core";
  import PlayerCard from "./player-card.svelte";
  import PlayerCardPlayingContent from "./player-card-playing-content.svelte";
  import {
    findActiveRole,
    findActiveRoleUser,
    isMyTurnToGuess,
  } from "./game-service";

  type Props = {
    gameName: string;
    game: Game;
    players: {
      userId: string;
      name?: string;
      status: PlayerStatus;
      role: string | null;
    }[];
    roles: Role[];
    users: { id: string; name?: string }[];
  };

  let { gameName, game, players, roles, users }: Props = $props();

  const session = authClient.useSession();

  const activeRole = $derived.by(() => findActiveRole(roles, game));

  const activeRoleUser = $derived.by(() =>
    findActiveRoleUser(activeRole, users),
  );

  const isMyTurn = $derived(() =>
    isMyTurnToGuess(activeRole, $session.data?.user.id),
  );
</script>

<h1
  class="text-6xl font-bold text-center text-white title-shadow truncate max-w-[92%]"
>
  {gameName}
</h1>
<div
  class="grid bg-white grid-cols-3 gap-4 rounded-2xl p-4 border-2 border-black shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] w-full"
>
  <div class="flex flex-col items-center">
    <span class="text-lg font-bold">Turn</span>
    <span class="text-lg font-semibold truncate max-w-full">
      {activeRoleUser?.name ? activeRoleUser?.name : "Loading..."}
    </span>
  </div>
  <div class="flex flex-col items-center">
    <span class="text-lg font-bold">Status</span>
    <span class="text-lg font-semibold">
      {game.status ? capitalize(game.status) : "Loading..."}
    </span>
  </div>
  <div class="flex flex-col items-center">
    <span class="text-lg font-bold">Round</span>
    <span class="text-lg font-semibold">
      {game.activeRound ? game.activeRound : "Loading..."}
    </span>
  </div>
</div>

{#if game.status === "playing" && !isMyTurn}
  <div class="w-full text-center">
    <p class="text-white text-lg">
      Waiting for {activeRoleUser?.name ?? "someone"} to guess their role...
    </p>
  </div>
{/if}

{#if game.status === "finished"}
  <div class="w-full text-center">
    <div
      class="bg-green-100 border border-green-400 text-green-700 p-4 rounded-lg"
    >
      <h2 class="text-2xl font-bold mb-2">Round Complete!</h2>
      <p class="text-lg">All players have guessed their roles.</p>
    </div>
  </div>
{/if}

<div class="grid grid-cols-2 gap-4 justify-items-center w-full">
  {#each players as player (player.userId)}
    <PlayerCard name={player.name || "Not set"} status={player.status}>
      <PlayerCardPlayingContent role={player.role ?? "Waiting..."} />
    </PlayerCard>
  {/each}
</div>
