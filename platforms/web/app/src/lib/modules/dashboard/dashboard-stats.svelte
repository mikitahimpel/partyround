<script lang="ts">
  import * as m from "$lib/paraglide/messages";
  import type { RoomStats } from "./rooms-view";

  type Props = {
    stats: RoomStats;
  };

  let { stats }: Props = $props();
</script>

<dl class="dashboard-stats">
  <div class="dashboard-stats__item">
    <dt>{m.dashboard_stats_rooms_hosted_label()}</dt>
    <dd>
      <span class="dashboard-stats__value">{stats.hosted}</span>
      <span class="dashboard-stats__sub">
        {m.dashboard_stats_rooms_hosted_sub({ count: stats.open })}
      </span>
    </dd>
  </div>
  <div class="dashboard-stats__item">
    <dt>{m.dashboard_stats_players_seated_label()}</dt>
    <dd>
      <span class="dashboard-stats__value">{stats.seats}</span>
      <span class="dashboard-stats__sub">
        {m.dashboard_stats_players_seated_sub({ count: stats.hosted })}
      </span>
    </dd>
  </div>
</dl>

<style>
  .dashboard-stats {
    display: grid;
    grid-template-columns: 1fr 1fr;
    margin: 0;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
  }

  .dashboard-stats__item {
    display: grid;
    gap: var(--space-1);
    padding: var(--space-4) var(--space-5);
  }

  .dashboard-stats__item + .dashboard-stats__item {
    border-left: 1px solid var(--color-border);
  }

  dt {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    line-height: var(--text-caption--line-height);
  }

  dd {
    display: grid;
    margin: 0;
  }

  .dashboard-stats__value {
    color: var(--color-foreground);
    font-size: var(--text-title-2);
    font-weight: var(--text-title-2--font-weight);
    line-height: var(--text-title-2--line-height);
    letter-spacing: var(--text-title-2--letter-spacing);
    font-variant-numeric: tabular-nums;
  }

  .dashboard-stats__sub {
    color: var(--color-foreground-subtle);
    font-size: var(--text-caption);
    line-height: var(--text-caption--line-height);
  }
</style>
