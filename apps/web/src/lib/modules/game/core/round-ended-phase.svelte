<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import type { Player, Role } from "@party-games/schema";
  import type { GameModeId } from "@party-games/schema";
  import RoleCard from "./role-card.svelte";

  type Props = {
    mode: GameModeId;
    players: ReadonlyArray<Player>;
    roles: ReadonlyArray<Role>;
    currentUserId: string;
    isAdmin: boolean;
    onNextRound: () => void;
  };

  let { mode, players, roles, currentUserId, isAdmin, onNextRound }: Props = $props();
</script>

<h2 class="text-2xl font-bold text-white">Round Complete</h2>

{#if mode === "who-am-i"}
  <div class="grid gap-3 md:grid-cols-2">
    {#each roles as role}
      <RoleCard {role} isCurrentUser={role.createdTo === currentUserId} />
    {/each}
  </div>
{/if}

{#if isAdmin}
  <Button onclick={onNextRound} class="w-full" size="lg">Next Round</Button>
{/if}
