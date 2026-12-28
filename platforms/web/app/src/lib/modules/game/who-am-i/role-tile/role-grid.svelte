<script lang="ts">
  import * as m from "$lib/paraglide/messages";
  import { tileStateOf, type WhoAmITable } from "../who-am-i-view";
  import RoleTile from "./role-tile.svelte";

  type Props = {
    table: WhoAmITable;
    settled: boolean;
  };

  let { table, settled }: Props = $props();

  const turnPosition = $derived(table.model.turnRole?.position);
</script>

<ul class="role-grid" aria-label={m.game_whoami_finished_cast_title()}>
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

<style>
  .role-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 10rem), 1fr));
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .role-grid > li {
    display: grid;
    min-width: 0;
  }

  @media (min-width: 1024px) {
    .role-grid {
      grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
    }
  }
</style>
