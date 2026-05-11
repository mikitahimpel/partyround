<script lang="ts">
  import * as Card from "$lib/ui/components/card";
  import AvatarCircle from "$lib/ui/components/avatar-circle.svelte";
  import type { Player } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    players: ReadonlyArray<Player>;
    currentUserId: string;
  };
  let { players, currentUserId }: Props = $props();

  const playerName = (player: Player, index: number) =>
    player.userId === currentUserId ? m.game_player_list_you() : m.game_player_list_fallback_name({ index: index + 1 });

  const statusLabel = (status: Player["status"]) =>
    status === "ready"
      ? m.game_player_list_status_ready()
      : m.game_player_list_status_waiting();
</script>

<div class="player-list-grid" role="list" aria-label={m.game_player_list_aria()}>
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
              <span class="status-pill status-pill--admin" aria-label={m.game_player_list_host_aria()}>{m.game_player_list_host_pill()}</span>
            {/if}
          </div>
        </div>
        <span
          class="status-pill player-card__status {player.status === 'ready' ? 'status-pill--ready' : 'status-pill--waiting'}"
          aria-label={m.game_player_list_status_aria({ status: statusLabel(player.status) })}
        >
          {statusLabel(player.status)}
        </span>
      </Card.Content>
    </Card.Root>
  {/each}
</div>
