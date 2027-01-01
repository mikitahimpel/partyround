<script lang="ts">
  import { RotateCw, TriangleAlert } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { EmptyState } from "@partyround/ui/empty-state";
  import { RowList, RowSkeleton } from "@partyround/ui/row";
  import { Section } from "@partyround/ui/section";
  import { StateFrame, type FrameStatus } from "@partyround/ui/state-frame";
  import { LOADING_REVEAL_DELAY_MS } from "$lib/components/delayed-loading";
  import { rememberCount, skeletonPlan } from "$lib/core";
  import { RoomRow } from "$lib/modules/room";
  import * as m from "$lib/paraglide/messages";
  import FirstSteps from "./first-steps.svelte";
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
<Section {title} class="dashboard-rooms">
  <StateFrame
    status={STATUS[view._tag]}
    loadingDelayMs={LOADING_REVEAL_DELAY_MS}
    loadingLabel={m.dashboard_rooms_heading()}
    expectEmpty={skeleton.expectEmpty}
  >
    {#snippet loading()}
      <div class="dashboard-rooms__rows">
        <RowList>
          {#each { length: skeleton.count }, index (index)}
            <RowSkeleton badge badgeBelowOnPhone />
          {/each}
        </RowList>
      </div>
    {/snippet}
    {#snippet empty()}
      <FirstSteps />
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
        <RowList>
          {#each view.current as room (room.id)}
            <RoomRow {room} />
          {/each}
        </RowList>
        {#if view.ended.length > 0}
          <h3 class="dashboard-rooms__group" id="dashboard-rooms-ended">
            {m.dashboard_rooms_ended({ count: view.ended.length })}
          </h3>
          <RowList>
            {#each view.ended as room (room.id)}
              <RoomRow {room} />
            {/each}
          </RowList>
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

  /* Ended rooms sit under their own caption, after the rooms still to play in; the caption
     starts where the rows' text does. */
  .dashboard-rooms__group {
    margin: 0;
    padding: var(--space-5) 0 var(--space-2) calc(var(--row-media-size) + var(--row-gap));
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-callout--line-height);
  }
</style>
