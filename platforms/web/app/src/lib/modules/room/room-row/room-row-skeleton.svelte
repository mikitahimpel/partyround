<script lang="ts">
  import { Skeleton } from "@partyround/ui/skeleton";
</script>

<div class="room-row-skeleton" aria-hidden="true">
  <Skeleton width="var(--space-10)" height="var(--space-10)" radius="var(--control-radius)" />
  <div class="room-row-skeleton__text">
    <Skeleton width="40%" height="var(--space-4)" />
    <Skeleton width="62%" height="var(--space-3)" />
  </div>
  <Skeleton width="var(--space-12)" height="var(--space-5)" radius="var(--badge-radius)" />
</div>

<style>
  /* A Row's geometry: its media column, its height and its text on the card's padding edge. */
  .room-row-skeleton {
    display: grid;
    grid-template-columns: var(--row-media-size) minmax(0, 1fr) auto;
    column-gap: var(--row-gap);
    align-items: center;
    min-height: var(--row-height);
    padding-block: var(--space-2);
  }

  .room-row-skeleton__text {
    display: grid;
    gap: var(--space-2);
  }
</style>
