<script lang="ts">
  import {
    getPlayersContext,
    getAnswersContext,
    getTeamsContext,
    getActionsContext,
  } from "$lib/modules/game/core";
  import { getApiClient } from "$lib/core";
  import { useLiveQuery } from "@tanstack/svelte-db";
  import QuizConfigForm from "./quiz-config-form/quiz-config-form.svelte";
  import QuizPlayingPhase from "./quiz-playing-phase.svelte";
  import Scoreboard from "./scoreboard/scoreboard.svelte";
  import TeamScoreboard from "./team-scoreboard/team-scoreboard.svelte";
  import { Button } from "$lib/ui/components/button";
  import type { Player, QuizQuestion, QuizTeamMode } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  type UserInfo = {
    id: string;
    name: string;
  };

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

  const apiClient = getApiClient();
  const { sendAction } = getActionsContext();
  const { collection: playersCollection } = getPlayersContext();
  const { collection: answersCollection } = getAnswersContext();
  const { collection: teamsCollection } = getTeamsContext();
  const players = useLiveQuery((q) => q.from({ p: playersCollection }));
  const answers = useLiveQuery((q) => q.from({ a: answersCollection }));
  const teams = useLiveQuery((q) => q.from({ t: teamsCollection }));

  let playerNames = $state<ReadonlyMap<string, string>>(new Map());
  let fetchedPlayerIdsKey = "";

  const activePlayers = $derived(players.data.filter((player) => player.status !== "disconnected"));
  const playerIds = $derived(
    Array.from(new Set(players.data.map((player) => player.userId))).sort(),
  );
  const displayNameFor = (playerId: string) =>
    playerNames.get(playerId) ?? (playerId === currentUserId ? m.game_quiz_player_you() : playerId);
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

  $effect(() => {
    const key = playerIds.join(",");
    if (key === fetchedPlayerIdsKey) return;
    fetchedPlayerIdsKey = key;

    if (playerIds.length === 0) {
      playerNames = new Map();
      return;
    }

    let cancelled = false;
    apiClient
      .get<ReadonlyArray<UserInfo>>(`/users?ids=${playerIds.map(encodeURIComponent).join(",")}`)
      .then((users) => {
        if (cancelled) return;
        playerNames = new Map(users.map((user) => [user.id, user.name]));
      })
      .catch(() => {
        if (cancelled) return;
        playerNames = new Map();
      });

    return () => {
      cancelled = true;
    };
  });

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
  <div class="animate-fade-in game-phase game-phase--{status}">
    {#if status === "planning"}
      <div class="game-phase-header">
        <div>
          <span class="public-kicker">{m.game_quiz_planning_kicker()}</span>
          <h2>{m.game_quiz_planning_title()}</h2>
          <p>{m.game_quiz_planning_copy()}</p>
        </div>
      </div>
      {#if isAdmin}
        <QuizConfigForm {roomCode} {teamMode} onGenerated={configureQuiz} />
      {:else}
        <p class="app-loading-state">{m.game_quiz_planning_waiting()}</p>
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
      <div class="game-phase-header results-hero">
        <div>
          <span class="public-kicker">{m.game_quiz_ended_kicker()}</span>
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
      </div>
      {#if teamMode === "teams" && teamScoreEntries.length > 0}
        <TeamScoreboard teams={teamScoreEntries} />
      {:else}
        <Scoreboard entries={scoreEntries} title={m.game_quiz_ended_breakdown_title()} />
      {/if}
      {#if isAdmin}
        <div class="game-command-row results-action-row">
          <Button onclick={() => sendAction("next-round", {})} size="lg">
            {m.game_next_round_button()}
          </Button>
        </div>
      {/if}
    {/if}
  </div>
{/key}
