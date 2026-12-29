<script lang="ts">
  import { DoorOpen, RotateCw, TriangleAlert } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { EmptyState } from "@partyround/ui/empty-state";
  import { Section } from "@partyround/ui/section";
  import { StateFrame, type FrameStatus } from "@partyround/ui/state-frame";
  import { LOADING_REVEAL_DELAY_MS } from "$lib/components/delayed-loading";
  import { rememberCount, skeletonPlan } from "$lib/core";
  import { RoomRow, RoomRowSkeleton } from "$lib/modules/room";
  import * as m from "$lib/paraglide/messages";
  import type { RoomsView } from "./rooms-view";

  type Props = {
    view: RoomsView;
    onRetry: () => void;
  };

  let { view, onRetry }: Props = $props();

  const SKELETON_ROWS = 3;
  const COUNT_KEY = "dashboard-rooms";
  const skeleton = skeletonPlan(COUNT_KEY, SKELETON_ROWS);

  $effect(() => {
    if (view._tag === "List") rememberCount(COUNT_KEY, view.rooms.length);
    if (view._tag === "Empty") rememberCount(COUNT_KEY, 0);
  });

  const STATUS: Record<RoomsView["_tag"], FrameStatus> = {
    Loading: "loading",
    Error: "error",
    Empty: "empty",
    List: "ready",
  };

  const title = $derived(
    view._tag === "List"
      ? `${m.dashboard_rooms_heading()} · ${view.rooms.length}`
      : m.dashboard_rooms_heading(),
  );
</script>

<!-- Every state of the list lives in one card. The skeleton draws as many rows as the list had
     last time, and empty and error take its footprint, so the page does not move when the rooms
     arrive. -->
<Section {title} body="list" class="dashboard-rooms">
  <StateFrame
    status={STATUS[view._tag]}
    loadingDelayMs={LOADING_REVEAL_DELAY_MS}
    loadingLabel={m.dashboard_rooms_heading()}
    expectEmpty={skeleton.expectEmpty}
  >
    {#snippet loading()}
      <div class="dashboard-rooms__rows">
        {#each { length: skeleton.count }, index (index)}
          <RoomRowSkeleton />
        {/each}
      </div>
    {/snippet}
    {#snippet empty()}
      <EmptyState title={m.dashboard_empty_title()} description={m.dashboard_empty_subtitle()}>
        {#snippet media()}<DoorOpen />{/snippet}
        {#snippet action()}
          <Button href="/app/room/create" variant="secondary">{m.dashboard_empty_cta()}</Button>
        {/snippet}
      </EmptyState>
    {/snippet}
    {#snippet error()}
      <EmptyState tone="danger" title={m.dashboard_rooms_error()}>
        {#snippet media()}<TriangleAlert />{/snippet}
        {#snippet action()}
          <Button variant="secondary" onclick={onRetry}>
            <RotateCw aria-hidden="true" />
            {m.dashboard_rooms_retry()}
          </Button>
        {/snippet}
      </EmptyState>
    {/snippet}
    {#if view._tag === "List"}
      <div class="dashboard-rooms__rows">
        {#each view.current as room (room.id)}
          <RoomRow {room} />
        {/each}
        {#if view.ended.length > 0}
          <h3 class="dashboard-rooms__group">
            {m.dashboard_rooms_ended({ count: view.ended.length })}
          </h3>
          {#each view.ended as room (room.id)}
            <RoomRow {room} />
          {/each}
        {/if}
      </div>
    {/if}
  </StateFrame>
</Section>

<style>
  .dashboard-rooms__rows {
    display: grid;
    align-content: start;
  }

  .dashboard-rooms__rows > :global(*) {
    border-top: 1px solid var(--color-border);
  }

  /* Ended rooms sit under their own caption, after the rooms still to play in. */
  .dashboard-rooms__group {
    margin: 0;
    padding: var(--space-5) var(--card-padding) var(--space-2);
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-callout--line-height);
  }

  .dashboard-rooms__rows > :global(:last-child) {
    border-bottom-left-radius: var(--card-radius);
    border-bottom-right-radius: var(--card-radius);
  }
</style>
