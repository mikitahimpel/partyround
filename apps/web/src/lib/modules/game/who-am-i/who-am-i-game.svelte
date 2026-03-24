<script lang="ts">
  import { getPlayersContext, getRolesContext, getActionsContext, RoleCard } from "$lib/modules/game/core";
  import { useLiveQuery } from "@tanstack/svelte-db";
  import CreateRoleForm from "./create-role-view.svelte";
  import GuessRoleForm from "./guess-role-view.svelte";

  type Props = {
    status: string;
    isAdmin: boolean;
  };

  let { status, isAdmin }: Props = $props();

  const { collection: rolesCollection } = getRolesContext();
  const { userId } = getPlayersContext();
  const { sendAction } = getActionsContext();
  const roles = useLiveQuery((q) => q.from({ r: rolesCollection }));
</script>

{#key status}
  <div class="animate-fade-in space-y-6">
    {#if status === "planning"}
      <h2 class="text-2xl font-bold text-white">Assign Roles</h2>
      <CreateRoleForm />

    {:else if status === "playing"}
      <h2 class="text-2xl font-bold text-white">Who Am I?</h2>
      <div class="grid gap-3 md:grid-cols-2">
        {#each roles.data as role}
          <RoleCard {role} isCurrentUser={role.createdTo === userId} />
        {/each}
      </div>
      <GuessRoleForm />

    {:else if status === "round-ended"}
      <h2 class="text-2xl font-bold text-white">Round Complete</h2>
      <div class="grid gap-3 md:grid-cols-2">
        {#each roles.data as role}
          <RoleCard {role} isCurrentUser={role.createdTo === userId} />
        {/each}
      </div>
      {#if isAdmin}
        <button onclick={() => sendAction("next-round", {})} class="w-full text-lg font-semibold py-3 rounded-md bg-white text-black hover:bg-white/90">
          Next Round
        </button>
      {/if}
    {/if}
  </div>
{/key}
