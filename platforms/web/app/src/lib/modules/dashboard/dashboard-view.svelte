<script lang="ts">
  import { AppPage } from "$lib/components/layout";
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
  const stats = $derived.by(() => {
    if (view._tag === "List") return roomStatsOf(view.rooms);
    if (view._tag === "Empty") return roomStatsOf([]);
    return null;
  });
</script>

<!-- On a phone the saved rooms follow Quick create, ahead of the cards for preparing. On a wide
     screen they take the main column and the cards form the rail. The stats card is always in the
     rail, so the rail does not shift when the rooms arrive. -->
<AppPage>
  <div class="dashboard">
    <div class="dashboard__header"><DashboardHeader /></div>
    <div class="dashboard__create"><QuickCreateCard /></div>
    <div class="dashboard__rooms"><DashboardRooms {view} {onRetry} /></div>
    <aside class="dashboard__rail">
      <PrepareCard />
      <div class="dashboard__stats"><DashboardStats {stats} /></div>
      <LinkedTvsCard />
      <ConnectedAppsCard />
    </aside>
  </div>
</AppPage>

<style>
  .dashboard {
    display: grid;
    grid-template-areas:
      "header"
      "create"
      "rooms"
      "rail";
    gap: var(--page-gap);
    min-width: 0;
  }

  .dashboard__header {
    grid-area: header;
  }

  .dashboard__create {
    grid-area: create;
  }

  .dashboard__rooms {
    grid-area: rooms;
    min-width: 0;
  }

  .dashboard__rail {
    display: grid;
    grid-area: rail;
    gap: var(--page-gap);
    align-content: start;
  }

  .dashboard__stats {
    display: none;
  }

  @media (min-width: 960px) {
    .dashboard {
      grid-template-columns: minmax(0, 1fr) var(--rail-width);
      grid-template-rows: auto auto 1fr;
      grid-template-areas:
        "header header"
        "rooms create"
        "rooms rail";
      column-gap: var(--page-gap);
    }

    .dashboard__stats {
      display: block;
    }
  }
</style>
