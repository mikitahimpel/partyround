<script lang="ts">
  import { getPlayersContext, getRolesContext, getActionsContext, RoleCard } from "$lib/modules/game/core";
  import { Button } from "$lib/ui/components/button";
  import { useLiveQuery } from "@tanstack/svelte-db";
  import CreateRoleForm from "./create-role-view/create-role-view.svelte";
  import GuessRoleForm from "./guess-role-view/guess-role-view.svelte";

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
  <div class="animate-fade-in game-phase game-phase--{status}">
    {#if status === "planning"}
      <div class="game-phase-header">
        <div>
          <span class="public-kicker">Setup</span>
          <h2>Assign Roles</h2>
          <p>Write the names that will become the next reveal.</p>
        </div>
      </div>
      <CreateRoleForm />

    {:else if status === "playing"}
      <div class="game-phase-header">
        <div>
          <span class="public-kicker">Round</span>
          <h2>Who Am I?</h2>
          <p>Read the room, make a guess, and keep the reveal moving.</p>
        </div>
      </div>
      <div class="player-list-grid">
        {#each roles.data as role}
          <RoleCard {role} isCurrentUser={role.createdTo === userId} />
        {/each}
      </div>
      <GuessRoleForm />

    {:else if status === "round-ended"}
      <div class="game-phase-header">
        <div>
          <span class="public-kicker">Reveal</span>
          <h2>Round Complete</h2>
          <p>Everyone can see the assignments before the next round starts.</p>
        </div>
      </div>
      <div class="player-list-grid">
        {#each roles.data as role}
          <RoleCard {role} isCurrentUser={role.createdTo === userId} />
        {/each}
      </div>
      {#if isAdmin}
        <Button onclick={() => sendAction("next-round", {})} class="w-full" size="lg">
          Next Round
        </Button>
      {/if}
    {/if}
  </div>
{/key}
