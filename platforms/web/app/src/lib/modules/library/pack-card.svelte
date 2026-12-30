<script lang="ts">
  import type { Pack } from "@partyround/protocol-library";
  import * as m from "$lib/paraglide/messages";
  import GameProp from "./game-prop.svelte";
  import { gameLabel } from "./game-art";
  import { summaryOf } from "./pack-draft";
  import { packSizeLabel } from "./pack-size";

  type Props = { pack: Pack };

  let { pack }: Props = $props();

  const summary = $derived(summaryOf(pack));
  const SOURCE_LABELS = {
    manual: () => null,
    ai: m.library_source_ai,
    mcp: m.library_source_mcp,
    "built-in": m.library_source_built_in,
  } as const;

  const sourceLabel = $derived(SOURCE_LABELS[pack.source]());
</script>

<a class="pack-card" href="/app/library/{pack.id}">
  <GameProp gameId={pack.gameId} />
  <span class="pack-card__text">
    <span class="pack-card__eyebrow">{gameLabel(pack.gameId)}</span>
    <span class="pack-card__title">{pack.title}</span>
    <span class="pack-card__meta">
      <span>{packSizeLabel(summary.count, summary.unit)}</span>
      <span aria-hidden="true">·</span>
      <span>{pack.language.toUpperCase()}</span>
      {#if sourceLabel}
        <span aria-hidden="true">·</span>
        <span>{sourceLabel}</span>
      {/if}
    </span>
  </span>
</a>

<style>
  .pack-card {
    display: flex;
    gap: var(--space-4);
    align-items: center;
    min-height: var(--tile-height);
    padding: var(--card-padding);
    color: var(--color-foreground);
    background: var(--color-surface);
    border-radius: var(--card-radius);
    box-shadow: var(--card-elevation);
    transition:
      var(--press-release),
      background-color var(--duration-fast) var(--ease-standard);
  }

  .pack-card:active {
    transform: scale(var(--press-scale-row));
    transition-duration: var(--duration-press);
  }

  @media (hover: hover) and (pointer: fine) {
    .pack-card:hover {
      background: var(--color-surface-raised);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .pack-card:active {
      transform: none;
    }
  }

  .pack-card__text {
    display: grid;
    gap: var(--space-0_5);
    min-width: 0;
  }

  .pack-card__eyebrow {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
  }

  .pack-card__title {
    overflow: hidden;
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    line-height: var(--text-title-3--line-height);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pack-card__meta {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-variant-numeric: tabular-nums;
  }
</style>
