<script lang="ts">
  import * as Card from "$lib/ui/components/card";
  import AvatarCircle from "$lib/ui/components/avatar-circle.svelte";
  import type { Player } from "@party-games/schema";

  type Props = {
    players: ReadonlyArray<Player>;
    currentUserId: string;
  };
  let { players, currentUserId }: Props = $props();

  const playerName = (player: Player, index: number) =>
    player.userId === currentUserId ? "You" : `Player ${index + 1}`;

  const statusLabel = (status: Player["status"]) =>
    status === "not-ready" ? "waiting" : status;
</script>

<div class="player-list-grid" role="list" aria-label="Players">
  {#each players as player, index}
    <Card.Root
      class="player-card {player.userId === currentUserId ? 'player-card--current' : ''}"
      role="listitem"
      aria-current={player.userId === currentUserId ? "true" : undefined}
    >
      <Card.Content class="player-card__content">
        <div class="player-card__identity">
          <AvatarCircle name={player.userId} />
          <div class="player-card__details">
            <div class="player-card__name-row">
              <span class="player-card__name" title={player.userId}>{playerName(player, index)}</span>
            </div>
            <div class="player-card__meta-row">
              <span class="player-card__meta" title={player.userId}>{player.userId}</span>
            </div>
            {#if player.isAdmin}
              <span class="status-pill status-pill--admin" aria-label="Room admin">Host</span>
            {/if}
          </div>
        </div>
        <span
          class="status-pill player-card__status {player.status === 'ready' ? 'status-pill--ready' : 'status-pill--waiting'}"
          aria-label="Status: {statusLabel(player.status)}"
        >
          {statusLabel(player.status)}
        </span>
      </Card.Content>
    </Card.Root>
  {/each}
</div>
