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

<!-- On a phone: Quick create, the saved rooms, then the cards for preparing. On a wide screen
     the main column holds the saved rooms and, under them, Prepare ahead and the TV and apps
     cards side by side, so it never ends short of a rail four cards deep; the rail keeps only
     Quick create and the stats. The stats card is always in the rail, so the rail does not
     shift when the rooms arrive. -->
<AppPage>
  <div class="dashboard">
    <div class="dashboard__header"><DashboardHeader /></div>
    <div class="dashboard__main">
      <div class="dashboard__rooms"><DashboardRooms {view} {onRetry} /></div>
      <div class="dashboard__prepare"><PrepareCard /></div>
      <div class="dashboard__more">
        <LinkedTvsCard />
        <ConnectedAppsCard />
      </div>
    </div>
    <aside class="dashboard__rail">
      <div class="dashboard__create"><QuickCreateCard /></div>
      <div class="dashboard__stats"><DashboardStats {stats} /></div>
    </aside>
  </div>
</AppPage>

<style>
  /* A phone stacks every card in one column, in its own order: the wrappers take no box. */
  .dashboard {
    display: grid;
    gap: var(--page-gap);
    min-width: 0;
  }

  .dashboard__main,
  .dashboard__rail {
    display: contents;
  }

  .dashboard__header {
    order: 0;
  }

  .dashboard__create {
    order: 1;
  }

  .dashboard__rooms {
    order: 2;
    min-width: 0;
  }

  .dashboard__prepare {
    order: 3;
  }

  .dashboard__more {
    display: grid;
    order: 4;
    gap: var(--page-gap);
    align-items: start;
  }

  .dashboard__stats {
    display: none;
  }

  @media (min-width: 960px) {
    .dashboard {
      grid-template-columns: minmax(0, 1fr) var(--rail-width);
      align-items: start;
      column-gap: var(--page-gap);
    }

    .dashboard__header {
      grid-column: 1 / -1;
    }

    .dashboard__main,
    .dashboard__rail {
      display: grid;
      gap: var(--page-gap);
      min-width: 0;
    }

    /* The phone's order is for one column; each column here keeps its markup's order. */
    .dashboard__main > *,
    .dashboard__rail > * {
      order: 0;
    }

    /* Side by side, the two cards share one height. */
    .dashboard__more {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      align-items: stretch;
    }

    /* The shorter card keeps its content at the top, the extra height below it. */
    .dashboard__more > :global(.section) {
      align-content: start;
    }

    .dashboard__stats {
      display: block;
    }
  }
</style>
