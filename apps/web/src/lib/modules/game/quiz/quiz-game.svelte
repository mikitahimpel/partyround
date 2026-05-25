<script lang="ts">
  import {
    getPlayersContext,
    getAnswersContext,
    getTeamsContext,
    getActionsContext,
    GamePhase,
    GamePhaseHeader,
    GameCommandRow,
    FinishedPhase,
  } from "$lib/modules/game/core";
  import { useLiveQuery } from "@tanstack/svelte-db";
  import QuizConfigForm from "./quiz-config-form/quiz-config-form.svelte";
  import QuizPlayingPhase from "./quiz-playing-phase.svelte";
  import Scoreboard from "./scoreboard/scoreboard.svelte";
  import TeamScoreboard from "./team-scoreboard/team-scoreboard.svelte";
  import { Button } from "$lib/ui/components/button";
  import { LoadingState } from "$lib/ui/components/alert";
  import { PublicKicker } from "$lib/components/layout";
  import type { Player, QuizQuestion, QuizTeamMode } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    status: string;
    roomCode: string;
    isAdmin: boolean;
    currentUserId: string;
    teamMode: QuizTeamMode;
    questionIndex: number;
    questions: ReadonlyArray<QuizQuestion>;
    currentQuestion: QuizQuestion | undefined;
  };

  let {
    status,
    roomCode,
    isAdmin,
    currentUserId,
    teamMode,
    questionIndex,
    questions,
    currentQuestion,
  }: Props = $props();

  const { sendAction } = getActionsContext();
  const { collection: playersCollection } = getPlayersContext();
  const { collection: answersCollection } = getAnswersContext();
  const { collection: teamsCollection } = getTeamsContext();
  const players = useLiveQuery((q) => q.from({ p: playersCollection }));
  const answers = useLiveQuery((q) => q.from({ a: answersCollection }));
  const teams = useLiveQuery((q) => q.from({ t: teamsCollection }));

  const activePlayers = $derived(players.data.filter((player) => player.status !== "disconnected"));
  const playerNameMap = $derived(
    new Map(players.data.map((player) => [player.userId, player.displayName] as const)),
  );
  const displayNameFor = (playerId: string) =>
    playerNameMap.get(playerId) ?? (playerId === currentUserId ? m.game_quiz_player_you() : playerId);
  const currentQuestionAnswers = $derived(
    currentQuestion
      ? answers.data.filter((answer) => answer.questionId === currentQuestion.id)
      : [],
  );
  const currentUserAnswer = $derived(
    currentQuestionAnswers.find((answer) => answer.userId === currentUserId),
  );
  const roundQuestionIds = $derived(new Set(questions.map((question) => question.id)));
  const roundAnswers = $derived(
    answers.data.filter((answer) => roundQuestionIds.has(answer.questionId)),
  );
  const scoreEntries = $derived(
    players.data.map((player) => {
      const playerAnswers = roundAnswers.filter((answer) => answer.userId === player.userId);
      return {
        userId: player.userId,
        name: displayNameFor(player.userId),
        score: playerAnswers.reduce((sum, answer) => sum + answer.points, 0),
        correctCount: playerAnswers.filter((answer) => answer.isCorrect).length,
        totalCount: questions.length,
      };
    }),
  );
  const playerScores = $derived(
    new Map(scoreEntries.map((entry) => [entry.userId, entry.score] as const)),
  );
  const teamScoreEntries = $derived(
    teams.data.map((team) => ({
      teamId: team.id,
      teamName: team.name,
      score: team.playerIds.reduce((sum, playerId) => sum + (playerScores.get(playerId) ?? 0), 0),
      members: team.playerIds.map((playerId) => ({
        name: displayNameFor(playerId),
        score: playerScores.get(playerId) ?? 0,
      })),
    })),
  );

  function buildBalancedTeams(teamPlayers: ReadonlyArray<Player>) {
    const teamNames = [m.game_quiz_team_default_name_a(), m.game_quiz_team_default_name_b()];
    const groups = teamNames.map((name, index) => ({
      id: `team-${index + 1}`,
      name,
      playerIds: [] as string[],
    }));

    teamPlayers.forEach((player, index) => {
      groups[index % groups.length].playerIds.push(player.userId);
    });

    return groups;
  }

  function configureQuiz(questions: ReadonlyArray<QuizQuestion>) {
    if (teamMode === "teams" && teams.data.length === 0) {
      sendAction("create-teams", { teams: buildBalancedTeams(activePlayers) });
    }
    sendAction("configure-quiz", { questions });
  }
</script>

{#key status}
  <GamePhase {status}>
    {#if status === "planning"}
      <GamePhaseHeader>
        <div>
          <PublicKicker>{m.game_quiz_planning_kicker()}</PublicKicker>
          {#if isAdmin}
            <h2>{m.game_quiz_planning_title()}</h2>
            <p>{m.game_quiz_planning_copy()}</p>
          {:else}
            <h2>{m.game_quiz_planning_attendee_title()}</h2>
            <p>{m.game_quiz_planning_attendee_copy()}</p>
          {/if}
        </div>
      </GamePhaseHeader>
      {#if isAdmin}
        <QuizConfigForm {roomCode} {teamMode} onGenerated={configureQuiz} />
      {:else}
        <LoadingState>{m.game_quiz_planning_waiting()}</LoadingState>
      {/if}

    {:else if status === "playing"}
      <QuizPlayingPhase
        {currentQuestion}
        {questionIndex}
        totalQuestions={questions.length}
        submittedAnswer={currentUserAnswer}
        answeredCount={currentQuestionAnswers.length}
        totalPlayers={activePlayers.length}
        onSubmitAnswer={(answer) => sendAction("submit-answer", answer)}
      />

    {:else if status === "round-ended"}
      <GamePhaseHeader class="results-hero">
        <div>
          <PublicKicker>{m.game_quiz_ended_kicker()}</PublicKicker>
          <h2>{m.game_quiz_ended_title()}</h2>
          <p>{m.game_quiz_ended_copy()}</p>
        </div>
        <div class="results-hero__art" aria-hidden="true">
          <img
            class="results-hero__collage"
            src="/images/props/game-props-collage.png"
            alt=""
          />
        </div>
      </GamePhaseHeader>
      {#if teamMode === "teams" && teamScoreEntries.length > 0}
        <TeamScoreboard teams={teamScoreEntries} />
      {:else}
        <Scoreboard entries={scoreEntries} title={m.game_quiz_ended_breakdown_title()} />
      {/if}
      {#if isAdmin}
        <GameCommandRow class="results-action-row">
          <Button onclick={() => sendAction("next-round", {})} size="lg">
            {m.game_next_round_button()}
          </Button>
        </GameCommandRow>
      {/if}

    {:else if status === "finished"}
      <FinishedPhase>
        {#snippet body()}
          {#if teamMode === "teams" && teamScoreEntries.length > 0}
            <TeamScoreboard teams={teamScoreEntries} />
          {:else}
            <Scoreboard entries={scoreEntries} />
          {/if}
        {/snippet}
      </FinishedPhase>
    {/if}
  </GamePhase>
{/key}

<style>
  :global(.game-phase--round-ended .game-phase-header.results-hero) {
    position: relative;
    display: grid;
    min-height: 10.75rem;
    grid-template-columns: minmax(0, 1fr) minmax(12rem, 0.42fr);
    gap: clamp(1rem, 3vw, 2rem);
    align-items: center;
    padding: 1.08rem 1.18rem;
    overflow: hidden;
    color: #fff;
    background:
      radial-gradient(circle at 86% 30%, rgba(245, 215, 92, 0.22), transparent 10rem),
      radial-gradient(circle at 18% 10%, rgba(35, 183, 210, 0.16), transparent 11rem),
      linear-gradient(145deg, #18181c 0%, #101014 58%, #07080a 100%);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: var(--radius);
    box-shadow:
      0 22px 64px rgba(16, 16, 20, 0.18),
      inset 0 1px 0 rgba(255, 255, 255, 0.13);
  }

  .results-hero__art {
    position: relative;
    z-index: 1;
    min-height: 8.7rem;
    overflow: hidden;
    pointer-events: none;
    border-radius: var(--radius);
  }

  :global(.game-phase--round-ended .results-action-row) {
    position: static;
    bottom: auto;
    z-index: auto;
    width: min(100%, 42rem);
    justify-content: flex-end;
    margin: 0.15rem auto 0;
    padding: 0;
    background: transparent;
    border: 0;
    box-shadow: none;
    backdrop-filter: none;
  }

  :global(.game-phase--round-ended .results-action-row > [data-slot="button"]) {
    min-height: 3rem;
    border-radius: var(--radius-lg);
    box-shadow: none;
  }

  :global(.game-phase--round-ended .results-hero .public-kicker) {
    margin-bottom: 0.72rem;
    color: rgba(255, 255, 255, 0.74);
    background: rgba(255, 255, 255, 0.08);
    border-color: rgba(255, 255, 255, 0.12);
  }

  :global(.game-phase--round-ended .results-hero h2) {
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2.1rem, 4.2vw, 3.1rem);
    font-weight: 680;
    line-height: 0.95;
  }

  :global(.game-phase--round-ended .results-hero p) {
    max-width: 28rem;
    color: rgba(255, 255, 255, 0.66);
  }

  :global(.results-hero > div:first-child) {
    position: relative;
    z-index: 2;
    min-width: 0;
  }

  .results-hero__art::before {
    position: absolute;
    right: -0.4rem;
    bottom: -1.6rem;
    width: 12rem;
    height: 8rem;
    content: "";
    background: radial-gradient(ellipse, rgba(245, 215, 92, 0.22), transparent 68%);
    filter: blur(2px);
  }

  .results-hero__collage {
    position: absolute;
    pointer-events: none;
    right: -3.4rem;
    bottom: -2.7rem;
    width: min(150%, 25rem);
    opacity: 0.88;
    filter: brightness(0.9) saturate(0.95) contrast(1.06) drop-shadow(0 24px 36px rgba(0, 0, 0, 0.34));
    mask-image: linear-gradient(to left, #000 0 70%, transparent 100%);
  }

  @media (max-width: 640px) {
    :global(.game-phase--round-ended .game-phase-header.results-hero) {
      min-height: 12rem;
      grid-template-columns: 1fr;
      padding: 0.95rem;
    }

    :global(.game-phase--round-ended .results-hero p) {
      max-width: 18rem;
    }

    .results-hero__art {
      position: absolute;
      right: -0.9rem;
      bottom: -0.85rem;
      width: 16.5rem;
      min-height: 8rem;
      opacity: 0.5;
    }

    .results-hero__collage {
      right: -1rem;
      bottom: -1.4rem;
      width: 18rem;
    }
  }
</style>
