<script lang="ts">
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

  const resolvedStatusLabel = $derived(statusLabel ?? (status === "live" ? "LIVE" : "OPEN"));
  const dotColors = $derived(PLAYER_COLORS.slice(0, Math.min(playerCount, PLAYER_COLORS.length)));
  const trailingLabel = $derived(joinedLabel ?? `+${playerCount} joined`);
</script>

<div class="chip" data-theme="dark">
  <div class="chip__meta">
    <span class="chip__status chip__status--{status}"><i></i> {resolvedStatusLabel}</span>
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
  .chip {
    position: absolute;
    right: var(--space-4);
    bottom: var(--space-4);
    display: grid;
    min-width: 12rem;
    gap: var(--space-2);
    padding: var(--space-3_5);
    color: var(--color-foreground);
    background: color-mix(in oklch, var(--color-surface-overlay) 82%, transparent);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--card-nested-radius);
    box-shadow: var(--shadow-edge), var(--shadow-lg);
    backdrop-filter: blur(20px) saturate(160%);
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

  .chip__status {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1_5);
  }

  .chip__status i {
    width: 0.375rem;
    height: 0.375rem;
    border-radius: var(--pill-radius);
  }

  .chip__status--live i {
    background: var(--color-accent);
  }

  .chip__status--open i {
    background: var(--color-success);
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

  @media (max-width: 479px) {
    .chip {
      right: var(--space-3);
      bottom: var(--space-3);
      min-width: 0;
      padding: var(--space-2_5) var(--space-3);
    }

    .chip__code {
      font-size: var(--text-2xl);
    }
  }
</style>
