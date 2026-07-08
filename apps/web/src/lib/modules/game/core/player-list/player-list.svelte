<script lang="ts">
  import * as Card from "$lib/ui/components/card";
  import AvatarCircle from "$lib/ui/components/avatar-circle.svelte";
  import PlayerListGrid from "../scaffold/player-list-grid.svelte";
  import type { Player } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    players: ReadonlyArray<Player>;
    currentUserId: string;
  };
  let { players, currentUserId }: Props = $props();

  const playerName = (player: Player) =>
    player.userId === currentUserId ? m.game_player_list_you() : player.displayName;

  const statusLabel = (status: Player["status"]) =>
    status === "ready"
      ? m.game_player_list_status_ready()
      : m.game_player_list_status_waiting();
</script>

<PlayerListGrid class="player-card-grid">
  {#each players as player}
    <Card.Root
      class="player-card {player.userId === currentUserId ? 'player-card--current' : ''}"
      role="listitem"
      aria-current={player.userId === currentUserId ? "true" : undefined}
    >
      <Card.Content class="player-card__content">
        <div class="player-card__identity">
          <AvatarCircle name={player.displayName} />
          <div class="player-card__details">
            <div class="player-card__name-row">
              <span class="player-card__name" title={player.displayName}>{playerName(player)}</span>
            </div>
            <div class="player-card__meta-row">
              <span class="player-card__meta" title={player.userId}>{player.displayName}</span>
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
</PlayerListGrid>

<style>
  :global(.player-list-grid.player-card-grid) {
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }

  :global(.card.player-card) {
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.82), rgba(255, 255, 255, 0.64)),
      rgba(255, 255, 255, 0.72);
    gap: 0;
    overflow: hidden;
    padding: 0;
    border-radius: var(--radius);
  }

  :global(.card.player-card--current) {
    border-color: rgba(35, 183, 210, 0.45);
    background:
      radial-gradient(circle at 94% 18%, rgba(35, 183, 210, 0.13), transparent 7rem),
      linear-gradient(180deg, rgba(255, 255, 255, 0.84), rgba(255, 255, 255, 0.66)),
      rgba(255, 255, 255, 0.72);
    box-shadow:
      0 24px 58px rgba(35, 183, 210, 0.1),
      inset 0 1px 0 rgba(255, 255, 255, 0.76);
  }

  :global(.card-content.player-card__content) {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 1rem;
    min-width: 0;
    min-height: 5rem;
    padding: 1rem 1.1rem;
  }

  .player-card__identity {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 0.75rem;
  }

  .player-card__details {
    display: grid;
    min-width: 0;
    justify-items: start;
    gap: 0.3rem;
  }

  .player-card__name-row,
  .player-card__meta-row {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 0.45rem;
  }

  .player-card__name {
    min-width: 0;
    overflow: hidden;
    color: #101014;
    font-size: 0.98rem;
    font-weight: 760;
    line-height: 1.2;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .player-card__meta {
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
    color: rgba(16, 16, 20, 0.48);
    font-size: 0.76rem;
    font-weight: 640;
    line-height: 1.2;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .status-pill {
    display: inline-flex;
    align-items: center;
    justify-self: start;
    min-height: 1.55rem;
    padding: 0.24rem 0.58rem;
    font-size: 0.68rem;
    font-weight: 780;
    line-height: 1;
    text-transform: uppercase;
    letter-spacing: 0;
    border-radius: 999px;
    flex-shrink: 0;
    color: rgba(16, 16, 20, 0.6);
    background: rgba(16, 16, 20, 0.055);
  }

  .status-pill--ready {
    color: #047857;
    background: rgba(16, 185, 129, 0.13);
  }

  .status-pill--waiting {
    color: rgba(16, 16, 20, 0.55);
    background: rgba(16, 16, 20, 0.055);
  }

  .status-pill--admin {
    color: #9a3412;
    background: rgba(255, 106, 61, 0.14);
  }

  .player-card__status {
    justify-self: end;
  }

  /* Mobile: collapse each player card into a compact single-line row.
     A 6-player lobby was making the page a heavy scroll; the data is the
     same (avatar, name, host badge, ready status) at less than half the
     visual weight. */
  @media (max-width: 767px) {
    :global(.card.player-card) {
      min-height: 3.5rem;
      border-radius: var(--radius);
      box-shadow: none;
      background: rgba(255, 255, 255, 0.78);
    }

    :global(.card-content.player-card__content) {
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 0.65rem;
      min-height: 0;
      padding: 0.55rem 0.75rem;
    }

    .player-card__identity {
      gap: 0.6rem;
    }

    :global(.player-card .avatar-circle) {
      width: 2rem;
      height: 2rem;
      font-size: 0.7rem;
    }

    .player-card__details {
      grid-template-columns: minmax(0, 1fr) auto;
      grid-auto-flow: column;
      align-items: center;
      gap: 0.5rem;
    }

    .player-card__meta-row {
      display: none;
    }

    .player-card__name {
      font-size: 0.92rem;
      font-weight: 720;
    }

    /* Host pill rides inline with the name on the compact row. */
    .status-pill--admin {
      order: 2;
      padding: 0.16rem 0.4rem;
      font-size: 0.6rem;
    }

    .player-card__status {
      padding: 0.2rem 0.5rem;
      font-size: 0.62rem;
    }
  }
</style>
