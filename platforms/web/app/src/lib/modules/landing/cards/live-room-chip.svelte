<script lang="ts">
  import { LiveBadge, StatusBadge } from "@partyround/ui/badge";

  type Props = {
    status: "live" | "open";
    statusLabel?: string;
    round?: string;
    code: string;
    playerCount: number;
    joinedLabel?: string;
  };

  const PLAYER_COLORS = [
    "var(--color-player-1)",
    "var(--color-player-2)",
    "var(--color-player-3)",
    "var(--color-player-4)",
    "var(--color-player-5)",
    "var(--color-player-6)",
  ];

  let { status, statusLabel, round, code, playerCount, joinedLabel }: Props = $props();

  const resolvedStatusLabel = $derived(statusLabel ?? (status === "live" ? "Live" : "Open"));
  const dotColors = $derived(PLAYER_COLORS.slice(0, Math.min(playerCount, PLAYER_COLORS.length)));
  const trailingLabel = $derived(joinedLabel ?? `+${playerCount} joined`);
</script>

<div class="chip" data-theme="dark">
  <div class="chip__meta">
    {#if status === "live"}
      <LiveBadge>{resolvedStatusLabel}</LiveBadge>
    {:else}
      <StatusBadge variant="success">{resolvedStatusLabel}</StatusBadge>
    {/if}
    {#if round}
      <span>{round}</span>
    {/if}
  </div>
  <strong class="chip__code">{code}</strong>
  <div class="chip__players">
    {#each dotColors as color, index (index)}
      <span class="chip__dot" style:background={color}></span>
    {/each}
    <em class="chip__joined">{trailingLabel}</em>
  </div>
</div>

<style>
  /* A panel floating in the scene's corner: its own corner concentric with the scene's. */
  .chip {
    --chip-inset: var(--space-4);
    position: absolute;
    right: var(--chip-inset);
    bottom: var(--chip-inset);
    display: grid;
    min-width: 12rem;
    gap: var(--space-2);
    /* Text sits its corner's radius in, so it never runs into the curve. */
    --chip-radius: calc(var(--scene-card-radius, var(--card-radius)) - var(--chip-inset));
    padding: var(--chip-radius);
    color: var(--color-foreground);
    background: color-mix(in oklch, var(--color-surface-overlay) 82%, transparent);
    border-radius: var(--chip-radius);
    backdrop-filter: var(--material-blur);
  }

  .chip__meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
    color: var(--color-foreground-muted);
    font-size: var(--text-micro);
    font-weight: var(--font-weight-medium);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .chip__code {
    font-family: var(--font-mono);
    font-size: var(--text-3xl);
    font-weight: var(--font-weight-semibold);
    line-height: 1;
    letter-spacing: 0.02em;
  }

  .chip__players {
    display: flex;
    align-items: center;
    gap: var(--space-1);
  }

  .chip__dot {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: var(--pill-radius);
  }

  .chip__joined {
    margin-left: var(--space-2);
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-style: normal;
  }

  /* On a phone the scene is small, so the chip keeps only the status and the code, in one
     line along the bottom edge, and leaves the room in view. */
  @media (max-width: 479px) {
    .chip {
      --chip-inset: var(--space-3);
      grid-auto-flow: column;
      align-items: center;
      min-width: 0;
      gap: var(--space-3);
      padding: var(--space-2) var(--space-3);
      border-radius: var(--badge-radius);
    }

    .chip__meta span,
    .chip__players {
      display: none;
    }

    .chip__code {
      font-size: var(--text-body-lg);
    }
  }
</style>
