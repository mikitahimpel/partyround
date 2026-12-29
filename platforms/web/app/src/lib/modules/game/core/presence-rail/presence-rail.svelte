<script lang="ts">
  import PresenceRow from "./presence-row.svelte";
  import * as m from "$lib/paraglide/messages";
  import {
    defaultEyebrow,
    defaultLabel,
    type PresenceItem,
    type PresenceLayout,
    type PresenceMode,
  } from "./presence-labels";

  type Props = {
    mode: PresenceMode;
    layout: PresenceLayout;
    items: ReadonlyArray<PresenceItem>;
    label?: string;
    eyebrow?: string;
    counterCurrent?: number;
    counterTotal?: number;
  };

  let { mode, layout, items, label, eyebrow, counterCurrent, counterTotal }: Props = $props();

  const isStandings = $derived(mode === "standings");
  const activeCount = $derived(items.filter((item) => item.state === true).length);
  const shownCount = $derived(isStandings ? items.length : (counterCurrent ?? activeCount));
  const shownTotal = $derived(counterTotal ?? items.length);
  const eyebrowLabel = $derived(eyebrow ?? defaultEyebrow(mode));
  const countLabel = $derived(label ?? defaultLabel(mode));

  function isLeader(item: PresenceItem, index: number) {
    return isStandings && index === 0 && typeof item.state === "number" && item.state > 0;
  }
</script>

<aside
  class="presence-rail layout-{layout}"
  aria-label={m.game_presence_rail_aria()}
  data-mode={mode}
>
  <header class="presence-rail__head">
    <h2 class="presence-rail__title">{eyebrowLabel}</h2>
    <span class="presence-rail__count" aria-live="polite">
      <span>{shownCount}</span>
      {#if !isStandings}
        <span class="presence-rail__total">/</span>
        <span class="presence-rail__total">{shownTotal}</span>
      {/if}
      <span class="presence-rail__suffix">{countLabel}</span>
    </span>
  </header>

  <ul class="presence-rail__list" role="list">
    {#each items as item, index (item.id)}
      <PresenceRow
        {item}
        {mode}
        {layout}
        context={eyebrowLabel}
        isLeader={isLeader(item, index)}
      />
    {/each}
  </ul>
</aside>

<style>
  /* minmax(0, 1fr): a long name truncates in its row instead of widening the rail. */
  .presence-rail {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
    min-width: 0;
    padding: var(--space-4) var(--space-3) var(--space-3);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    box-shadow: var(--shadow-xs);
  }

  .presence-rail.layout-rail {
    position: sticky;
    top: var(--space-6);
    align-self: start;
  }

  .presence-rail.layout-strip {
    padding: var(--space-3);
  }

  .presence-rail__head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-3);
    padding-inline: var(--space-2);
  }

  .presence-rail.layout-strip .presence-rail__head {
    padding-inline: var(--space-1);
  }

  .presence-rail__title {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    line-height: var(--text-title-3--line-height);
    letter-spacing: var(--text-title-3--letter-spacing);
  }

  .presence-rail.layout-strip .presence-rail__title {
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  .presence-rail__count {
    display: inline-flex;
    align-items: baseline;
    gap: var(--space-0_5);
    color: var(--color-foreground);
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .presence-rail__total {
    color: var(--color-foreground-subtle);
    font-weight: var(--font-weight-medium);
  }

  .presence-rail__suffix {
    margin-left: var(--space-1);
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-regular);
  }

  .presence-rail__list {
    display: grid;
    gap: var(--space-0_5);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .presence-rail.layout-strip .presence-rail__list {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1_5);
  }
</style>
