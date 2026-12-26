<script lang="ts">
  import { Plus } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";
</script>

<header class="dashboard-header">
  <h1 class="dashboard-header__title">{m.dashboard_title()}</h1>
  <p class="dashboard-header__subtitle">{m.dashboard_subtitle()}</p>
  <Button href="/app/room/create" class="dashboard-header__action">
    <Plus aria-hidden="true" />
    {m.dashboard_new_room()}
  </Button>
</header>

<style>
  .dashboard-header {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      "title action"
      "subtitle action";
    column-gap: var(--space-4);
    row-gap: var(--space-1);
    align-items: center;
  }

  .dashboard-header :global(.dashboard-header__action) {
    grid-area: action;
  }

  @media (max-width: 639px) {
    .dashboard-header {
      grid-template-areas:
        "title action"
        "subtitle subtitle";
    }
  }

  .dashboard-header__title {
    grid-area: title;
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-title-1);
    font-weight: var(--text-title-1--font-weight);
    line-height: var(--text-title-1--line-height);
    letter-spacing: var(--text-title-1--letter-spacing);
  }

  .dashboard-header__subtitle {
    grid-area: subtitle;
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }
</style>
