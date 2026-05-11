<script lang="ts">
  import { BadgeHelp, Eye, Sparkles, Trophy } from "@lucide/svelte";
  import { getPlayersContext, getRolesContext, getActionsContext, RoleCard } from "$lib/modules/game/core";
  import { Button } from "$lib/ui/components/button";
  import { useLiveQuery } from "@tanstack/svelte-db";
  import CreateRoleForm from "./create-role-view/create-role-view.svelte";
  import GuessRoleForm from "./guess-role-view/guess-role-view.svelte";
  import * as m from "$lib/paraglide/messages";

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
    currentMystery
      ? (currentMystery.isGuessed
          ? (currentMystery.name ?? m.game_whoami_mystery_revealed())
          : m.game_whoami_mystery_who())
      : m.game_whoami_mystery_waiting(),
  );
  const roundLabel = $derived(
    currentMystery
      ? m.game_whoami_playing_round_label({ round: currentMystery.round + 1 })
      : m.game_whoami_playing_round_label({ round: 1 }),
  );
</script>

{#key status}
  <div class="animate-fade-in game-phase game-phase--{status}">
    {#if status === "planning"}
      <div class="who-stage who-stage--planning">
        <div class="who-stage__copy">
          <span class="public-kicker">{m.game_whoami_planning_kicker()}</span>
          <h2>{m.game_whoami_planning_title()}</h2>
          <p>{m.game_whoami_planning_copy()}</p>
          <div class="who-stage__stats" aria-label={m.game_whoami_planning_stats_aria()}>
            <div>
              <span>{m.game_whoami_planning_stat_cards_label()}</span>
              <strong>{sortedRoles.length}</strong>
            </div>
            <div>
              <span>{m.game_whoami_planning_stat_phase_label()}</span>
              <strong>{m.game_whoami_planning_stat_phase_value()}</strong>
            </div>
          </div>
        </div>
        <div class="who-stage__art" aria-hidden="true">
          <img class="who-stage__prop who-stage__prop--role" src="/images/props/mystery-role-token.png" alt="" />
          <img class="who-stage__prop who-stage__prop--name" src="/images/props/player-name-token.png" alt="" />
          <div class="who-stage__mini-card">
            <Sparkles />
            <span>{m.game_whoami_planning_deck_label()}</span>
            <strong>{m.game_whoami_planning_deck_value()}</strong>
          </div>
        </div>
      </div>
      <CreateRoleForm />

    {:else if status === "playing"}
      <div class="who-stage who-stage--playing">
        <div class="who-stage__copy">
          <span class="public-kicker">{m.game_whoami_playing_kicker()}</span>
          <h2>{m.game_whoami_playing_title()}</h2>
          <p>{m.game_whoami_playing_copy()}</p>
          <div class="who-stage__stats" aria-label={m.game_whoami_playing_stats_aria()}>
            <div>
              <span>{m.game_whoami_playing_stat_revealed_label()}</span>
              <strong>{m.game_whoami_playing_stat_revealed_value({ guessed: guessedCount, total: sortedRoles.length })}</strong>
            </div>
            <div>
              <span>{roundLabel}</span>
              <strong>{m.game_whoami_playing_round_status_live()}</strong>
            </div>
          </div>
        </div>
        <div class="who-spotlight" aria-label={m.game_whoami_spotlight_aria()}>
          <span class="who-spotlight__label">
            <BadgeHelp />
            {m.game_whoami_spotlight_label()}
          </span>
          <strong>{currentMysteryLabel}</strong>
          <p>{currentMystery ? m.game_whoami_spotlight_seat_copy({ seat: currentMystery.position + 1 }) : m.game_whoami_spotlight_waiting_copy()}</p>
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
          <span class="public-kicker">{m.game_whoami_ended_kicker()}</span>
          <h2>{m.game_whoami_ended_title()}</h2>
          <p>{m.game_whoami_ended_copy()}</p>
          <div class="who-stage__stats" aria-label={m.game_whoami_ended_stats_aria()}>
            <div>
              <span>{m.game_whoami_ended_stat_revealed_label()}</span>
              <strong>{m.game_whoami_playing_stat_revealed_value({ guessed: guessedCount, total: sortedRoles.length })}</strong>
            </div>
            <div>
              <span>{m.game_whoami_ended_stat_next_label()}</span>
              <strong>{m.game_whoami_ended_stat_next_value()}</strong>
            </div>
          </div>
        </div>
        <div class="who-spotlight who-spotlight--winner" aria-hidden="true">
          <span class="who-spotlight__label">
            <Trophy />
            {m.game_whoami_ended_reveal_label()}
          </span>
          <strong>{m.game_whoami_ended_reveal_title()}</strong>
          <p>{m.game_whoami_ended_reveal_copy()}</p>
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
            {m.game_next_round_button()}
          </Button>
        </div>
      {/if}
    {/if}
  </div>
{/key}
