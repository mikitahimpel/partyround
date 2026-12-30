<script lang="ts">
  import { GamePhaseHeader, PresenceRail } from "$lib/modules/game/core";
  import { ReadyPackList } from "$lib/modules/library";
  import type { Player, QuizQuestion, QuizTeamMode } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";
  import QuizConfigForm from "../quiz-config-form/quiz-config-form.svelte";
  import StageLayout from "../stage-layout/stage-layout.svelte";
  import TeamList from "../team-list/team-list.svelte";
  import PlanningWaiting from "./planning-waiting.svelte";

  type TeamDraft = {
    readonly id: string;
    readonly name: string;
    readonly playerIds: ReadonlyArray<string>;
  };

  type Props = {
    isAdmin: boolean;
    roomCode: string;
    teamMode: QuizTeamMode;
    players: ReadonlyArray<Player>;
    currentUserId: string;
    /** The teams the room will play in once the host accepts the questions. */
    teams: ReadonlyArray<TeamDraft>;
    onGenerated: (questions: ReadonlyArray<QuizQuestion>) => void;
  };
  let { isAdmin, roomCode, teamMode, players, currentUserId, teams, onGenerated }: Props =
    $props();

  const railItems = $derived(
    players.map((player) => ({
      id: player.userId,
      displayName: player.displayName,
      isCurrent: player.userId === currentUserId,
      isAdmin: player.isAdmin,
      state: true,
    })),
  );
  const teamCards = $derived(
    teams.map((team) => ({
      id: team.id,
      name: team.name,
      playerNames: team.playerIds.map(nameOf),
    })),
  );

  function nameOf(playerId: string) {
    return players.find((player) => player.userId === playerId)?.displayName ?? playerId;
  }
</script>

{#if isAdmin}
  <div class="planning">
    <GamePhaseHeader>
      <div>
        <h2>{m.game_quiz_planning_title()}</h2>
        <p>{m.game_quiz_planning_copy()}</p>
      </div>
    </GamePhaseHeader>
    <ReadyPackList {roomCode} gameId="quiz" />
    <div class="planning__ai">
      <h3 class="planning__ai-title">{m.game_quiz_planning_ai_title()}</h3>
      <p class="planning__ai-copy">{m.game_quiz_planning_ai_description()}</p>
    </div>
    <QuizConfigForm {roomCode} {teamMode} {onGenerated} />
    {#if teamMode === "teams" && teamCards.length > 0}
      <TeamList teams={teamCards} />
    {/if}
  </div>
{:else}
  <StageLayout>
    <PlanningWaiting />
    {#snippet rail()}
      <PresenceRail mode="ready" layout="rail" items={railItems} />
    {/snippet}
  </StageLayout>
{/if}

<style>
  .planning {
    display: grid;
    gap: var(--space-4);
    min-width: 0;
  }

  /* The AI comes second: a heading that parts it from the ready packs above. */
  .planning__ai {
    display: grid;
    gap: var(--space-1);
    margin-top: var(--space-4);
  }

  .planning__ai-title {
    margin: 0;
    font-size: var(--text-title-3);
    font-weight: var(--font-weight-semibold);
  }

  .planning__ai-copy {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }
</style>
