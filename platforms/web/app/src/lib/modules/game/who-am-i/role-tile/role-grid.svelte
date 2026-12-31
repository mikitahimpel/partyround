<script lang="ts">
  import * as m from "$lib/paraglide/messages";
  import { tileStateOf, type WhoAmITable } from "../who-am-i-view";
  import { gridColumns } from "./grid-columns";
  import RoleTile from "./role-tile.svelte";

  type Props = {
    table: WhoAmITable;
    settled: boolean;
  };

  let { table, settled }: Props = $props();

  const turnPosition = $derived(table.model.turnRole?.position);
  const count = $derived(table.model.roles.length);
</script>

<!-- The columns are worked out for each width the grid can take (up to five tiles across), so
     the tiles split into even rows: six are three and three, never five and a lone one. -->
<div class="role-grid-frame">
  <ul
    class="role-grid"
    aria-label={m.game_whoami_finished_cast_title()}
    style:--role-cols-2={gridColumns(count, 2)}
    style:--role-cols-3={gridColumns(count, 3)}
    style:--role-cols-4={gridColumns(count, 4)}
    style:--role-cols-5={gridColumns(count, 5)}
  >
    {#each table.model.roles as role (role.position)}
      <li>
        <RoleTile
          holder={table.nameOf(role.createdTo)}
          roleName={role.name}
          state={tileStateOf(role, settled)}
          isYou={role.createdTo === table.userId}
          isTurn={role.position === turnPosition}
          image={role.image}
        />
      </li>
    {/each}
  </ul>
</div>

<style>
  .role-grid-frame {
    container-type: inline-size;
  }

  /* A tile needs about 10rem; each step below is the width where one more fits beside the
     others with the gap between them. */
  .role-grid {
    --role-cols: 1;
    display: grid;
    grid-template-columns: repeat(var(--role-cols), minmax(0, 1fr));
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  @container (min-width: 20.75rem) {
    .role-grid {
      --role-cols: var(--role-cols-2);
    }
  }

  @container (min-width: 31.5rem) {
    .role-grid {
      --role-cols: var(--role-cols-3);
    }
  }

  @container (min-width: 42.25rem) {
    .role-grid {
      --role-cols: var(--role-cols-4);
    }
  }

  /* Five across only where each tile keeps the desktop's 13rem. */
  @container (min-width: 68rem) {
    .role-grid {
      --role-cols: var(--role-cols-5);
    }
  }

  .role-grid > li {
    display: grid;
    min-width: 0;
  }
</style>
