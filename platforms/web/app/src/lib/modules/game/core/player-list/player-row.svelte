<script lang="ts">
  import { Badge } from "@partyround/ui/badge";
  import { PlayerAvatar } from "@partyround/ui/avatar";
  import type { Player } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    player: Player;
    isCurrent: boolean;
  };
  let { player, isCurrent }: Props = $props();

  const isReady = $derived(player.status === "ready");
  const statusLabel = $derived(
    isReady ? m.game_player_list_status_ready() : m.game_player_list_status_waiting(),
  );
</script>

<li
  class={["player-row", { "is-current": isCurrent }]}
  aria-current={isCurrent ? "true" : undefined}
>
  <PlayerAvatar name={player.displayName} />
  <span class="player-row__name" title={player.displayName}>
    <span class="player-row__label">{player.displayName}</span>
    {#if isCurrent}
      <Badge variant="neutral">{m.game_player_list_you()}</Badge>
    {/if}
  </span>
  {#if player.isAdmin}
    <Badge variant="neutral" aria-label={m.game_player_list_host_aria()}>
      {m.game_player_list_host_pill()}
    </Badge>
  {/if}
  <Badge
    variant={isReady ? "success" : "neutral"}
    class="player-row__status"
    aria-label={m.game_player_list_status_aria({ status: statusLabel })}
  >
    {statusLabel}
  </Badge>
</li>

<style>
  .player-row {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--space-11);
    padding: var(--space-1_5) var(--space-2);
    border-radius: var(--control-radius);
  }

  .player-row.is-current {
    background: var(--color-fill);
  }

  .player-row__name {
    display: flex;
    flex: 1;
    align-items: center;
    gap: var(--space-1_5);
    min-width: 0;
  }

  .player-row__label {
    overflow: hidden;
    color: var(--color-foreground);
    font-size: var(--text-body);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-body--line-height);
    text-overflow: ellipsis;
    white-space: nowrap;
  }


  .player-row :global(.player-row__status) {
    text-transform: capitalize;
  }
</style>
