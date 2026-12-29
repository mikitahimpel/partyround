<script lang="ts">
  import * as m from "$lib/paraglide/messages";

  type Props = {
    isCurrent: boolean;
    isHost: boolean;
  };
  let { isCurrent, isHost }: Props = $props();
</script>

<!-- "You · Host" under a player's name. A caption instead of badges, so a long name keeps the
     row's width and the status badge stays the only chip on the row. -->
{#if isCurrent || isHost}
  <span class="player-meta">
    {#if isCurrent}<span>{m.game_player_list_you()}</span>{/if}
    {#if isCurrent && isHost}<span aria-hidden="true">·</span>{/if}
    {#if isHost}<span>{m.game_player_list_host_pill()}</span>{/if}
  </span>
{/if}

<style>
  .player-meta {
    display: flex;
    gap: var(--space-1);
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    line-height: var(--text-caption--line-height);
    white-space: nowrap;
  }
</style>
