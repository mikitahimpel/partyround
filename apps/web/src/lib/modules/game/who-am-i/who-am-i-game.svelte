<script lang="ts">
  import { BadgeHelp, Eye, Sparkles, Trophy } from "@lucide/svelte";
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

  const sortedRoles = $derived(
    [...roles.data].sort((a, b) => a.position - b.position),
  );
  const guessedCount = $derived(sortedRoles.filter((role) => role.isGuessed).length);
  const currentMystery = $derived(sortedRoles.find((role) => !role.isGuessed) ?? sortedRoles[0]);
  const currentMysteryLabel = $derived(
    currentMystery ? (currentMystery.isGuessed ? (currentMystery.name ?? "Revealed") : "Who?") : "Waiting",
  );
  const roundLabel = $derived(currentMystery ? `Round ${currentMystery.round + 1}` : "Round 1");
</script>

{#key status}
  <div class="animate-fade-in game-phase game-phase--{status}">
    {#if status === "planning"}
      <div class="who-stage who-stage--planning">
        <div class="who-stage__copy">
          <span class="public-kicker">Setup</span>
          <h2>Assign Roles</h2>
          <p>Write the names that will become the next reveal. Every sealed card adds a little more suspense to the table.</p>
          <div class="who-stage__stats" aria-label="Role setup progress">
            <div>
              <span>Cards sealed</span>
              <strong>{sortedRoles.length}</strong>
            </div>
            <div>
              <span>Phase</span>
              <strong>Setup</strong>
            </div>
          </div>
        </div>
        <div class="who-stage__art" aria-hidden="true">
          <img class="who-stage__prop who-stage__prop--role" src="/images/props/mystery-role-token.png" alt="" />
          <img class="who-stage__prop who-stage__prop--name" src="/images/props/player-name-token.png" alt="" />
          <div class="who-stage__mini-card">
            <Sparkles />
            <span>Secret deck</span>
            <strong>Locked</strong>
          </div>
        </div>
      </div>
      <CreateRoleForm />

    {:else if status === "playing"}
      <div class="who-stage who-stage--playing">
        <div class="who-stage__copy">
          <span class="public-kicker">Round</span>
          <h2>Who Am I?</h2>
          <p>Read the room, ask clean questions, and make the reveal feel like a proper table moment.</p>
          <div class="who-stage__stats" aria-label="Round progress">
            <div>
              <span>Revealed</span>
              <strong>{guessedCount}/{sortedRoles.length}</strong>
            </div>
            <div>
              <span>{roundLabel}</span>
              <strong>Live</strong>
            </div>
          </div>
        </div>
        <div class="who-spotlight" aria-label="Current mystery">
          <span class="who-spotlight__label">
            <BadgeHelp />
            Current mystery
          </span>
          <strong>{currentMysteryLabel}</strong>
          <p>{currentMystery ? `Seat ${currentMystery.position + 1} is on the table.` : "Waiting for the first role."}</p>
        </div>
      </div>
      <div class="who-card-table player-list-grid">
        {#each sortedRoles as role}
          <RoleCard {role} isCurrentUser={role.createdTo === userId} />
        {/each}
      </div>
      <GuessRoleForm />

    {:else if status === "round-ended"}
      <div class="who-stage who-stage--revealed">
        <div class="who-stage__copy">
          <span class="public-kicker">Reveal</span>
          <h2>Round Complete</h2>
          <p>Every identity is on the table. Take the victory lap, then deal the next round.</p>
          <div class="who-stage__stats" aria-label="Reveal summary">
            <div>
              <span>Cards revealed</span>
              <strong>{guessedCount}/{sortedRoles.length}</strong>
            </div>
            <div>
              <span>Next</span>
              <strong>Fresh deck</strong>
            </div>
          </div>
        </div>
        <div class="who-spotlight who-spotlight--winner" aria-hidden="true">
          <span class="who-spotlight__label">
            <Trophy />
            Reveal board
          </span>
          <strong>All cards open</strong>
          <p>The table is ready for another mystery.</p>
        </div>
      </div>
      <div class="who-card-table player-list-grid">
        {#each sortedRoles as role}
          <RoleCard {role} isCurrentUser={role.createdTo === userId} />
        {/each}
      </div>
      {#if isAdmin}
        <div class="game-command-row">
          <Button onclick={() => sendAction("next-round", {})} class="w-full" size="lg">
            <Eye />
            Next Round
          </Button>
        </div>
      {/if}
    {/if}
  </div>
{/key}
