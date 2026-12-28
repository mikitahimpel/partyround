<script lang="ts">
  import { RotateCw } from "@lucide/svelte";
  import { Alert } from "@partyround/ui/alert";
  import { Button } from "@partyround/ui/button";
  import { DelayedLoading } from "$lib/components/delayed-loading";
  import { RoomRow, RoomRowSkeleton } from "$lib/modules/room";
  import * as m from "$lib/paraglide/messages";
  import EmptyRooms from "./empty-rooms.svelte";
  import type { RoomsView } from "./rooms-view";

  type Props = {
    view: RoomsView;
    onRetry: () => void;
  };

  let { view, onRetry }: Props = $props();

  const SKELETON_ROWS = 3;
</script>

<section
  class="dashboard-rooms"
  aria-labelledby="dashboard-rooms-title"
  aria-busy={view._tag === "Loading"}
>
  <h2 class="dashboard-rooms__title" id="dashboard-rooms-title">
    {m.dashboard_rooms_heading()}
    {#if view._tag === "List"}
      <span class="dashboard-rooms__count">{view.rooms.length}</span>
    {/if}
  </h2>

  {#if view._tag === "Error"}
    <Alert variant="error">
      <span class="dashboard-rooms__error">
        {m.dashboard_rooms_error()}
        <Button variant="outline" size="sm" onclick={onRetry}>
          <RotateCw aria-hidden="true" />
          {m.dashboard_rooms_retry()}
        </Button>
      </span>
    </Alert>
  {:else if view._tag === "Loading"}
    <DelayedLoading>
      <div class="dashboard-rooms__panel">
        {#each { length: SKELETON_ROWS }, index (index)}
          <RoomRowSkeleton />
        {/each}
      </div>
    </DelayedLoading>
  {:else}
    <div class="dashboard-rooms__panel">
      {#if view._tag === "Empty"}
        <EmptyRooms />
      {:else}
        {#each view.rooms as room (room.id)}
          <RoomRow {room} />
        {/each}
      {/if}
    </div>
  {/if}
</section>

<style>
  .dashboard-rooms {
    display: grid;
    gap: var(--space-3);
    min-width: 0;
  }

  .dashboard-rooms__title {
    display: flex;
    gap: var(--space-2);
    align-items: baseline;
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    line-height: var(--text-title-3--line-height);
    letter-spacing: var(--text-title-3--letter-spacing);
  }

  .dashboard-rooms__count {
    color: var(--color-foreground-subtle);
    font-weight: var(--font-weight-medium);
    font-variant-numeric: tabular-nums;
  }

  .dashboard-rooms__panel {
    overflow: hidden;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-xs);
  }

  .dashboard-rooms__panel > :global(* + *) {
    border-top: 1px solid var(--color-border);
  }

  @media (prefers-reduced-motion: no-preference) {
    .dashboard-rooms__panel {
      animation: dashboard-rooms-enter var(--duration-enter, 220ms) var(--ease-out) both;
    }
  }

  @keyframes dashboard-rooms-enter {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }

  .dashboard-rooms__error {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    justify-content: space-between;
  }
</style>
