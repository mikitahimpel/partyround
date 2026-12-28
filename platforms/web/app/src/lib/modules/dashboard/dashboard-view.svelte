<script lang="ts">
  import ConnectedAppsCard from "./connected-apps-card.svelte";
  import LinkedTvsCard from "./linked-tvs-card.svelte";
  import DashboardHeader from "./dashboard-header.svelte";
  import DashboardRooms from "./dashboard-rooms.svelte";
  import DashboardStats from "./dashboard-stats.svelte";
  import PrepareCard from "./prepare-card.svelte";
  import QuickCreateCard from "./quick-create-card.svelte";
  import { roomStatsOf, roomsViewOf, type RoomsResult } from "./rooms-view";

  type Props = {
    rooms: RoomsResult;
    onRetry: () => void;
  };

  let { rooms, onRetry }: Props = $props();

  const view = $derived(roomsViewOf(rooms));
  const stats = $derived(view._tag === "List" ? roomStatsOf(view.rooms) : null);
</script>

<div class="dashboard">
  <div class="dashboard__header"><DashboardHeader /></div>
  <div class="dashboard__rooms"><DashboardRooms {view} {onRetry} /></div>
  <aside class="dashboard__rail">
    <QuickCreateCard />
    <PrepareCard />
    {#if stats}
      <div class="dashboard__stats"><DashboardStats {stats} /></div>
    {/if}
    <LinkedTvsCard />
    <ConnectedAppsCard />
  </aside>
</div>

<style>
  .dashboard {
    display: grid;
    grid-template-areas:
      "header"
      "rail"
      "rooms";
    gap: var(--space-6);
    width: min(100%, calc(var(--app-shell-max-width, 72rem) + 2 * var(--app-shell-gutter, 1rem)));
    margin-inline: auto;
    padding: var(--space-6) var(--app-shell-gutter, 1rem) var(--space-16);
  }

  .dashboard__header {
    grid-area: header;
  }

  .dashboard__rooms {
    grid-area: rooms;
    min-width: 0;
  }

  .dashboard__rail {
    display: grid;
    grid-area: rail;
    gap: var(--space-4);
    align-content: start;
  }

  .dashboard__stats {
    display: none;
  }

  @media (min-width: 960px) {
    .dashboard {
      grid-template-columns: minmax(0, 1fr) 22rem;
      grid-template-areas:
        "header header"
        "rooms rail";
      column-gap: var(--space-8);
      padding-top: var(--space-10);
    }

    .dashboard__stats {
      display: block;
    }
  }
</style>
