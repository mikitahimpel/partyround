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

<div class="player-list-grid" role="list" aria-label="Players">
  {#each players as player}
    <Card.Root
      class="player-card {player.userId === currentUserId ? 'player-card--current' : ''}"
      role="listitem"
      aria-current={player.userId === currentUserId ? "true" : undefined}
    >
      <Card.Content class="flex items-center justify-between p-4">
        <div class="flex items-center gap-3">
          <AvatarCircle name={player.userId} />
          <div>
            <span class="font-medium text-neutral-950">{player.userId}</span>
            {#if player.isAdmin}
              <span class="status-pill status-pill--admin ml-2" aria-label="Room admin">Admin</span>
            {/if}
          </div>
        </div>
        <span
          class="status-pill {player.status === 'ready' ? 'status-pill--ready' : 'status-pill--waiting'}"
          aria-label="Status: {player.status}"
        >
          {player.status}
        </span>
      </Card.Content>
    </Card.Root>
  {/each}
</div>
