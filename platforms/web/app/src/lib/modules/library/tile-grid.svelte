<script lang="ts">
  import type { Snippet } from "svelte";
  import { Skeleton } from "@partyround/ui/skeleton";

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
    children?: Snippet;
  };

  const SKELETON_TILES = 3;

  let {
    minTile,
    loading = false,
    skeletonCount = SKELETON_TILES,
    stretch = false,
    children,
  }: Props = $props();
</script>

<!-- Library and game-night tiles: one grid, and a skeleton of the same tiles while loading. -->
<ul
  class={["tile-grid", { "is-stretched": stretch }]}
  style:--tile-min={minTile}
  aria-hidden={loading || undefined}
>
  {#if loading}
    {#each { length: skeletonCount }, index (index)}
      <li class="tile-grid__skeleton">
        <Skeleton width="var(--space-16)" height="var(--space-16)" radius="var(--control-radius)" />
        <span class="tile-grid__lines">
          <Skeleton width="40%" height="var(--space-3)" />
          <Skeleton width="70%" height="var(--space-5)" />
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

  .tile-grid__skeleton {
    display: flex;
    gap: var(--space-4);
    align-items: center;
    min-height: var(--tile-height);
    padding: var(--card-padding);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
  }

  .tile-grid__lines {
    display: grid;
    flex: 1;
    gap: var(--space-2);
  }
</style>
