<script lang="ts">
  import * as Card from "$lib/ui/components/card";
  import AvatarCircle from "$lib/ui/components/avatar-circle.svelte";
  import type { Player } from "@party-games/schema";

  type Props = {
    players: ReadonlyArray<Player>;
    currentUserId: string;
  };
  let { players, currentUserId }: Props = $props();
</script>

<div class="grid gap-3 md:grid-cols-2" role="list" aria-label="Players">
  {#each players as player}
    <Card.Root
      class={player.userId === currentUserId ? "border-blue-500" : ""}
      role="listitem"
      aria-current={player.userId === currentUserId ? "true" : undefined}
    >
      <Card.Content class="p-4 flex justify-between items-center">
        <div class="flex items-center gap-3">
          <AvatarCircle name={player.userId} />
          <div>
            <span class="font-medium text-white">{player.userId}</span>
            {#if player.isAdmin}
              <span class="ml-2 text-xs bg-yellow-500/20 text-yellow-400 px-2 py-0.5 rounded" aria-label="Room admin">Admin</span>
            {/if}
          </div>
        </div>
        <span
          class="text-sm px-2 py-1 rounded {player.status === 'ready' ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}"
          aria-label="Status: {player.status}"
        >
          {player.status}
        </span>
      </Card.Content>
    </Card.Root>
  {/each}
</div>
