<script lang="ts">
  type Props = {
    status: "live" | "open";
    statusLabel?: string;
    round?: string;
    code: string;
    playerCount: number;
    playerColors?: string[];
    joinedLabel?: string;
  };

  const defaultColors = ["#23b7d2", "#ff6a3d", "#f5d75c", "#f6f4ef"];

  let {
    status,
    statusLabel,
    round,
    code,
    playerCount,
    playerColors = defaultColors,
    joinedLabel,
  }: Props = $props();

  const resolvedStatusLabel = $derived(statusLabel ?? (status === "live" ? "LIVE" : "OPEN"));
  const dotColors = $derived(
    Array.from({ length: Math.min(playerCount, playerColors.length) }, (_, i) => playerColors[i]),
  );
  const trailingLabel = $derived(joinedLabel ?? `+${playerCount} joined`);
</script>

<div class="chip">
  <div class="chip__meta">
    <span class="chip__status chip__status--{status}"><i></i> {resolvedStatusLabel}</span>
    {#if round}
      <span class="chip__round">{round}</span>
    {/if}
  </div>
  <strong class="chip__code">{code}</strong>
  <div class="chip__players">
    {#each dotColors as color, i (i)}
      <span class="chip__dot" style="background: {color}"></span>
    {/each}
    <em class="chip__joined">{trailingLabel}</em>
  </div>
</div>

<style>
  .chip {
    position: absolute;
    right: 1.25rem;
    bottom: 1.25rem;
    display: grid;
    z-index: 4;
    min-width: 12.25rem;
    gap: 0.62rem;
    padding: 0.95rem;
    color: #fff;
    background:
      radial-gradient(circle at 10% 10%, rgba(35, 183, 210, 0.14), transparent 9rem),
      linear-gradient(180deg, rgba(255, 255, 255, 0.075), rgba(255, 255, 255, 0.025)),
      rgba(10, 10, 12, 0.9);
    border: 1px solid rgba(255, 255, 255, 0.13);
    border-radius: var(--radius);
    box-shadow:
      0 20px 48px rgba(0, 0, 0, 0.34),
      inset 0 1px 0 rgba(255, 255, 255, 0.12);
    backdrop-filter: blur(22px);
  }

  .chip__meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }

  .chip__meta span {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    color: rgba(255, 255, 255, 0.62);
    font-size: 0.62rem;
    font-weight: 780;
    text-transform: uppercase;
    letter-spacing: 0;
  }

  .chip__status i {
    width: 0.42rem;
    height: 0.42rem;
    border-radius: 999px;
  }

  .chip__status--live i {
    background: #ff6a3d;
    box-shadow: 0 0 0 4px rgba(255, 106, 61, 0.16);
  }

  .chip__status--open i {
    background: #23b7d2;
    box-shadow: 0 0 0 4px rgba(35, 183, 210, 0.18);
  }

  .chip__code {
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 2.2rem;
    font-weight: 680;
    line-height: 0.88;
    letter-spacing: 0;
  }

  .chip__players {
    display: flex;
    align-items: center;
    gap: 0.32rem;
  }

  .chip__dot {
    width: 0.55rem;
    height: 0.55rem;
    border: 0;
    border-radius: 999px;
    box-shadow: none;
  }

  .chip__joined {
    margin-left: 0.5rem;
    color: rgba(255, 255, 255, 0.54);
    font-size: 0.72rem;
    font-style: normal;
    font-weight: 780;
  }
</style>
