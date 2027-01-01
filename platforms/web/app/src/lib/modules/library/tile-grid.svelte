<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { Skeleton } from "@partyround/ui/skeleton";
  import { tileLayout } from "./tile-layout";

  type Props = {
    /** Smallest tile width before the grid drops a column. */
    minTile: string;
    /** Renders skeleton tiles instead of the children. */
    loading?: boolean;
    /** How many skeleton tiles to draw: what the list held last time. */
    skeletonCount?: number;
    /** A fixed set of tiles (the empty state's games) spreads across the whole row; a list keeps
        empty columns so one tile stays tile-sized. */
    stretch?: boolean;
    /** How many tiles the list holds: with it, a lone last tile shares the last two rows
        instead (7 packs three across: 3 + 2 + 2, not 3 + 3 + 1); two across, it keeps its
        column. */
    count?: number;
    children?: Snippet;
  };

  const SKELETON_TILES = 3;

  let {
    minTile,
    loading = false,
    skeletonCount = SKELETON_TILES,
    stretch = false,
    count,
    children,
  }: Props = $props();

  // The columns that fit at the tile's smallest width, measured from the grid itself. Without
  // a measurement (before it mounts, or in a test DOM) the grid fills columns on its own.
  let fitting = $state(0);
  let grid = $state<HTMLElement | null>(null);
  const tiles = $derived(loading ? skeletonCount : count);
  const layout = $derived(
    tiles !== undefined && fitting > 1 ? tileLayout(tiles, fitting) : null,
  );

  // The tiles are the caller's list items, so each one's span is set on it once it is drawn.
  $effect(() => {
    if (grid === null) return;
    const items = [...grid.children] as Array<HTMLElement>;
    items.forEach((item, index) => {
      const span = layout?.spans[index];
      item.style.gridColumn = span !== undefined ? `span ${span}` : "";
    });
  });

  const measureColumns: Attachment<HTMLElement> = (node) => {
    if (typeof ResizeObserver === "undefined") return;
    const probe = document.createElement("li");
    probe.style.cssText = "position:absolute;visibility:hidden;width:var(--tile-min)";
    grid = node;
    const observer = new ResizeObserver(() => {
      node.appendChild(probe);
      const tileWidth = probe.getBoundingClientRect().width;
      probe.remove();
      const gap = Number.parseFloat(getComputedStyle(node).columnGap) || 0;
      const width = node.getBoundingClientRect().width;
      fitting = tileWidth > 0 ? Math.max(1, Math.floor((width + gap) / (tileWidth + gap))) : 0;
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      grid = null;
    };
  };
</script>

<!-- Library and game-night tiles: one grid, and a skeleton of the same tiles while loading. -->
<ul
  class={["tile-grid", { "is-stretched": stretch, "is-balanced": layout !== null }]}
  style:--tile-min={minTile}
  style:--tile-units={layout?.units}
  aria-hidden={loading || undefined}
  {@attach measureColumns}
>
  {#if loading}
    {#each { length: skeletonCount }, index (index)}
      <li class="tile-grid__skeleton">
        <Skeleton width="var(--space-16)" height="var(--space-16)" radius="var(--mark-radius)" />
        <span class="tile-grid__lines">
          <span class="tile-grid__line tile-grid__line--eyebrow">
            <Skeleton width="30%" height="var(--space-2_5)" />
          </span>
          <span class="tile-grid__line tile-grid__line--title">
            <Skeleton width="70%" height="var(--space-4)" />
          </span>
          <span class="tile-grid__line tile-grid__line--meta">
            <Skeleton width="45%" height="var(--space-2_5)" />
          </span>
        </span>
      </li>
    {/each}
  {:else}
    {@render children?.()}
  {/if}
</ul>

<style>
  /* Pack and night cards and their skeletons share one height, so a tile does not change size
     when its data arrives. It fits a night card's prop row, eyebrow and two-line title. */
  .tile-grid {
    --tile-height: 8.25rem;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--tile-min)), 1fr));
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .tile-grid.is-stretched {
    grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--tile-min)), 1fr));
  }

  .tile-grid.is-balanced {
    grid-template-columns: repeat(var(--tile-units), minmax(0, 1fr));
  }

  .tile-grid__skeleton {
    display: flex;
    gap: var(--space-4);
    align-items: center;
    min-height: var(--tile-height);
    padding: var(--card-padding);
    background: var(--color-surface);
    border-radius: var(--card-radius);
    box-shadow: var(--card-elevation);
  }

  /* The card's own lines: eyebrow, title and meta, each at its text's line box. */
  .tile-grid__lines {
    display: grid;
    flex: 1;
    gap: var(--space-0_5);
  }

  .tile-grid__line {
    display: flex;
    align-items: center;
  }

  .tile-grid__line--eyebrow,
  .tile-grid__line--meta {
    height: var(--text-caption--line-height);
  }

  .tile-grid__line--title {
    height: var(--text-title-3--line-height);
  }
</style>
