<script lang="ts">
  import { BadgeHelp, Eye, Sparkles, Trophy } from "@lucide/svelte";
  import {
    getPlayersContext,
    getRolesContext,
    getActionsContext,
    RoleCard,
    GamePhase,
    GameCommandRow,
    PlayerListGrid,
    FinishedPhase,
  } from "$lib/modules/game/core";
  import { Button } from "$lib/ui/components/button";
  import { PublicKicker } from "$lib/components/layout";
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
  <GamePhase {status}>
    {#if status === "planning"}
      <div class="who-stage who-stage--planning">
        <div class="who-stage__copy">
          <PublicKicker>{m.game_whoami_planning_kicker()}</PublicKicker>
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
          <PublicKicker>{m.game_whoami_playing_kicker()}</PublicKicker>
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
      <GuessRoleForm />
      <PlayerListGrid class="who-card-table">
        {#each sortedRoles as role}
          <RoleCard {role} isCurrentUser={role.createdTo === userId} />
        {/each}
      </PlayerListGrid>

    {:else if status === "round-ended"}
      <div class="who-stage who-stage--revealed">
        <div class="who-stage__copy">
          <PublicKicker>{m.game_whoami_ended_kicker()}</PublicKicker>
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
      <PlayerListGrid class="who-card-table">
        {#each sortedRoles as role}
          <RoleCard {role} isCurrentUser={role.createdTo === userId} />
        {/each}
      </PlayerListGrid>
      {#if isAdmin}
        <GameCommandRow>
          <Button onclick={() => sendAction("next-round", {})} class="who-next-round-button" size="lg">
            <Eye />
            {m.game_next_round_button()}
          </Button>
        </GameCommandRow>
      {/if}

    {:else if status === "finished"}
      <FinishedPhase>
        {#snippet body()}
          <PlayerListGrid class="who-card-table">
            {#each sortedRoles as role}
              <RoleCard {role} isCurrentUser={role.createdTo === userId} />
            {/each}
          </PlayerListGrid>
        {/snippet}
      </FinishedPhase>
    {/if}
  </GamePhase>
{/key}

<style>
  :global(.who-next-round-button) {
    width: 100%;
  }

  .who-stage {
    position: relative;
    display: grid;
    min-width: 0;
    grid-template-columns: minmax(0, 1fr) minmax(14rem, 0.46fr);
    gap: clamp(1rem, 3vw, 2rem);
    align-items: stretch;
    min-height: 15rem;
    padding: clamp(1rem, 3vw, 1.35rem);
    overflow: hidden;
    color: #fff;
    background:
      radial-gradient(circle at 86% 18%, rgba(245, 215, 92, 0.18), transparent 12rem),
      radial-gradient(circle at 18% 20%, rgba(35, 183, 210, 0.18), transparent 13rem),
      linear-gradient(145deg, #19191d 0%, #101014 58%, #07080a 100%);
    border: 1px solid rgba(255, 255, 255, 0.13);
    border-radius: var(--radius);
    box-shadow:
      0 28px 78px rgba(16, 16, 20, 0.2),
      inset 0 1px 0 rgba(255, 255, 255, 0.13);
  }

  .who-stage::after {
    position: absolute;
    inset: 1rem;
    pointer-events: none;
    content: "";
    background:
      linear-gradient(135deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.015)),
      radial-gradient(circle at 16% 16%, rgba(255, 106, 61, 0.12), transparent 10rem);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 0.48rem;
  }

  .who-stage__copy,
  .who-stage__art,
  .who-spotlight {
    position: relative;
    z-index: 2;
  }

  .who-stage__copy {
    display: flex;
    min-width: 0;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 0.9rem;
  }

  .who-stage :global(.public-kicker) {
    color: rgba(255, 255, 255, 0.74);
    background: rgba(255, 255, 255, 0.08);
    border-color: rgba(255, 255, 255, 0.13);
    box-shadow: none;
  }

  .who-stage h2 {
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2.2rem, 5vw, 3.8rem);
    font-weight: 680;
    line-height: 0.92;
    letter-spacing: 0;
  }

  .who-stage p {
    max-width: 35rem;
    margin: 0;
    color: rgba(255, 255, 255, 0.67);
    font-size: 0.98rem;
    line-height: 1.65;
  }

  .who-stage__stats {
    display: flex;
    flex-wrap: wrap;
    gap: 0.64rem;
    margin-top: 0.15rem;
  }

  .who-stage__stats div {
    display: grid;
    min-width: 7.5rem;
    gap: 0.24rem;
    padding: 0.68rem 0.78rem;
    background: rgba(255, 255, 255, 0.075);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: var(--radius);
    backdrop-filter: blur(16px);
  }

  .who-stage__stats span,
  .who-stage__mini-card span,
  .who-spotlight__label {
    font-size: 0.66rem;
    font-weight: 790;
    line-height: 1;
    text-transform: uppercase;
    letter-spacing: 0;
  }

  .who-stage__stats span {
    color: rgba(255, 255, 255, 0.52);
  }

  .who-stage__stats strong {
    color: #fff;
    font-size: 0.94rem;
    font-weight: 780;
  }

  .who-stage__art {
    min-height: 12.5rem;
    overflow: hidden;
    border-radius: var(--radius);
  }

  .who-stage__art::before {
    position: absolute;
    inset: 12% 4% 2% 16%;
    content: "";
    background:
      radial-gradient(circle at 50% 48%, rgba(35, 183, 210, 0.2), transparent 10rem),
      linear-gradient(135deg, rgba(255, 255, 255, 0.09), rgba(255, 255, 255, 0.02));
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 45% 55% 50% 50%;
    transform: rotate(-10deg);
  }

  .who-stage__prop {
    position: absolute;
    pointer-events: none;
    filter: drop-shadow(0 22px 34px rgba(0, 0, 0, 0.32));
  }

  .who-stage__prop--role {
    right: 6%;
    bottom: -8%;
    width: min(72%, 15rem);
    transform: rotate(7deg);
  }

  .who-stage__prop--name {
    top: 10%;
    left: 2%;
    width: min(54%, 11rem);
    opacity: 0.88;
    transform: rotate(-8deg);
  }

  .who-stage__mini-card,
  .who-spotlight {
    color: #fff;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.085), rgba(255, 255, 255, 0.025)),
      rgba(10, 10, 12, 0.88);
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: var(--radius);
    box-shadow: 0 22px 52px rgba(0, 0, 0, 0.34);
    backdrop-filter: blur(22px);
  }

  .who-stage__mini-card {
    position: absolute;
    right: 0.35rem;
    bottom: 0.35rem;
    display: grid;
    gap: 0.45rem;
    width: min(82%, 12.5rem);
    padding: 0.82rem;
  }

  .who-stage__mini-card :global(svg),
  .who-spotlight :global(svg) {
    width: 1rem;
    height: 1rem;
  }

  .who-stage__mini-card span {
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
    color: rgba(255, 255, 255, 0.62);
  }

  .who-stage__mini-card strong {
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 1.75rem;
    font-weight: 680;
    line-height: 0.92;
  }

  .who-spotlight {
    display: flex;
    min-width: 0;
    flex-direction: column;
    justify-content: flex-end;
    gap: 0.65rem;
    padding: 1rem;
  }

  .who-spotlight__label {
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
    color: rgba(255, 255, 255, 0.62);
  }

  .who-spotlight strong {
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2.4rem, 7vw, 4.2rem);
    font-weight: 680;
    line-height: 0.84;
    overflow-wrap: anywhere;
  }

  .who-spotlight p {
    color: rgba(255, 255, 255, 0.58);
    font-size: 0.84rem;
    line-height: 1.45;
  }

  .who-spotlight--winner {
    background:
      radial-gradient(circle at 100% 0%, rgba(245, 215, 92, 0.16), transparent 8rem),
      linear-gradient(180deg, rgba(255, 255, 255, 0.085), rgba(255, 255, 255, 0.025)),
      rgba(10, 10, 12, 0.88);
  }

  :global(.who-card-table) {
    position: relative;
  }

  :global(.who-card-table::before) {
    position: absolute;
    inset: -0.75rem;
    z-index: -1;
    pointer-events: none;
    content: "";
    background: radial-gradient(ellipse at center, rgba(16, 16, 20, 0.055), transparent 70%);
  }

  @media (max-width: 1023px) {
    .who-stage {
      grid-template-columns: 1fr;
    }

    .who-stage__art {
      min-height: 11rem;
    }
  }

  @media (max-width: 640px) {
    .who-stage {
      min-height: auto;
      padding: 0.92rem;
    }

    .who-stage::after {
      inset: 0.72rem;
    }

    .who-stage h2 {
      font-size: 2.35rem;
    }

    .who-stage__stats {
      width: 100%;
    }

    .who-stage__stats div {
      flex: 1 1 8rem;
    }

    .who-stage__art {
      min-height: 9.8rem;
    }

    .who-spotlight strong {
      font-size: 2.55rem;
    }
  }
</style>
