<script lang="ts">
  import { Badge } from "@partyround/ui/badge";
  import { PlayerAvatar } from "@partyround/ui/avatar";
  import * as m from "$lib/paraglide/messages";
  import {
    statusLabel,
    type PresenceItem,
    type PresenceLayout,
    type PresenceMode,
  } from "./presence-labels";
  import PlayerMeta from "./player-meta.svelte";

  type Props = {
    item: PresenceItem;
    mode: PresenceMode;
    layout: PresenceLayout;
    context: string;
    isLeader: boolean;
  };
  let { item, mode, layout, context, isLeader }: Props = $props();

  const isActive = $derived(item.state === true);
  const label = $derived(statusLabel(mode, isActive));
  const score = $derived(typeof item.state === "number" ? item.state : 0);
</script>

<li
  class={["presence-row", `layout-${layout}`, { "is-current": item.isCurrent }]}
  aria-current={item.isCurrent ? "true" : undefined}
>
  <PlayerAvatar name={item.displayName} size="sm" />
  <span class="presence-row__name" title={item.displayName}>
    <span class="presence-row__label">{item.displayName}</span>
    {#if layout === "rail"}
      <PlayerMeta isCurrent={item.isCurrent} isHost={item.isAdmin === true} />
    {:else if item.isCurrent}
      <Badge variant="neutral">{m.game_player_list_you()}</Badge>
    {/if}
  </span>
  {#if mode === "standings"}
    <span class={["presence-row__score", { "is-leader": isLeader }]}>{score}</span>
  {:else}
    <Badge
      variant={isActive ? "success" : "neutral"}
      class="presence-row__status"
      aria-label={m.game_presence_status_aria({ status: label, context })}
    >
      {label}
    </Badge>
  {/if}
</li>

<style>
  .presence-row {
    display: flex;
    align-items: center;
    gap: var(--space-2_5);
    min-width: 0;
    min-height: var(--space-10);
    padding: var(--space-1_5) var(--space-2);
    border-radius: var(--control-radius);
  }

  .presence-row.is-current {
    background: var(--color-fill);
  }

  .presence-row.layout-strip {
    flex: 0 1 auto;
    gap: var(--space-2);
    min-height: var(--space-9);
    padding: var(--space-1) var(--space-2) var(--space-1) var(--space-1);
    border: 1px solid var(--color-border);
    border-radius: var(--pill-radius);
  }

  .presence-row__name {
    display: flex;
    flex: 1;
    align-items: center;
    gap: var(--space-1_5);
    min-width: 0;
  }

  .presence-row.layout-rail .presence-row__name {
    display: grid;
    gap: 0;
  }

  .presence-row__label {
    overflow: hidden;
    color: var(--color-foreground);
    font-size: var(--text-body);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-body--line-height);
    text-overflow: ellipsis;
    white-space: nowrap;
  }


  .presence-row :global(.presence-row__status) {
    text-transform: capitalize;
  }

  .presence-row__score {
    min-width: var(--space-6);
    color: var(--color-foreground);
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  .presence-row__score.is-leader {
    color: var(--color-accent-text);
  }
</style>
