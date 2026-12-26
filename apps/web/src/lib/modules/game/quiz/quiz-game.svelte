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
    PresenceRail,
  } from "$lib/modules/game/core";
  import { useLiveQuery } from "@tanstack/svelte-db";
  import QuizConfigForm from "./quiz-config-form/quiz-config-form.svelte";
  import QuizPlayingPhase from "./quiz-playing-phase.svelte";
  import Scoreboard from "./scoreboard/scoreboard.svelte";
  import TeamScoreboard from "./team-scoreboard/team-scoreboard.svelte";
  import { Button } from "@partyround/ui/button";
  import { LoadingState } from "@partyround/ui/alert";
  import { PublicKicker } from "$lib/components/layout";
  import type {
    Player,
    PublicQuizQuestion,
    QuizQuestion,
    QuizTeamMode,
  } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    status: string;
    roomCode: string;
    isAdmin: boolean;
    currentUserId: string;
    teamMode: QuizTeamMode;
    questionIndex: number;
    questions: ReadonlyArray<PublicQuizQuestion>;
    currentQuestion: PublicQuizQuestion | undefined;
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

  const { sendGame } = getActionsContext();
  const { collection: playersCollection } = getPlayersContext();
  const { collection: answersCollection } = getAnswersContext();
  const { collection: teamsCollection } = getTeamsContext();
  const players = useLiveQuery((q) => q.from({ p: playersCollection }));
  const answers = useLiveQuery((q) => q.from({ a: answersCollection }));
  const teams = useLiveQuery((q) => q.from({ t: teamsCollection }));

  const activePlayers = $derived(
    players.data.filter((player) => player.status !== "disconnected"),
  );
  const playerNameMap = $derived(
    new Map(
      players.data.map((player) => [player.userId, player.displayName] as const),
    ),
  );
  const displayNameFor = (playerId: string) =>
    playerNameMap.get(playerId) ??
    (playerId === currentUserId ? m.game_quiz_player_you() : playerId);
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
      const playerAnswers = roundAnswers.filter(
        (answer) => answer.userId === player.userId,
      );
      return {
        userId: player.userId,
        name: displayNameFor(player.userId),
        score: playerAnswers.reduce((sum, answer) => sum + (answer.points ?? 0), 0),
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
      score: team.playerIds.reduce(
        (sum, playerId) => sum + (playerScores.get(playerId) ?? 0),
        0,
      ),
      members: team.playerIds.map((playerId) => ({
        name: displayNameFor(playerId),
        score: playerScores.get(playerId) ?? 0,
      })),
    })),
  );

  /** Set of userIds who have submitted an answer for the current question. */
  const answeredUserIds = $derived(
    new Set(currentQuestionAnswers.map((answer) => answer.userId)),
  );

  /** Presence-rail items for the quiz playing phase. */
  const playingRailItems = $derived(
    activePlayers.map((player) => ({
      id: player.userId,
      displayName: player.displayName,
      isCurrent: player.userId === currentUserId,
      isAdmin: player.isAdmin,
      state: answeredUserIds.has(player.userId),
    })),
  );

  /** Standings items for the round-ended phase, sorted by score desc. */
  const standingsRailItems = $derived(
    [...scoreEntries]
      .sort((a, b) => b.score - a.score)
      .map((entry) => ({
        id: entry.userId,
        displayName: entry.name,
        isCurrent: entry.userId === currentUserId,
        state: entry.score,
      })),
  );

  function buildBalancedTeams(teamPlayers: ReadonlyArray<Player>) {
    const teamNames = [
      m.game_quiz_team_default_name_a(),
      m.game_quiz_team_default_name_b(),
    ];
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
      sendGame({ _tag: "CreateTeams", teams: buildBalancedTeams(activePlayers) });
    }
    sendGame({ _tag: "Configure", questions });
  }
</script>

{#key status}
  {#if status === "planning"}
    <GamePhase {status}>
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
        <QuizConfigForm
          {roomCode}
          {teamMode}
          onGenerated={configureQuiz}
        />
      {:else}
        <LoadingState>{m.game_quiz_planning_waiting()}</LoadingState>
      {/if}
    </GamePhase>
  {:else if status === "playing"}
    <GamePhase status="playing" class="quiz-stage">
      <QuizPlayingPhase
        {currentQuestion}
        {questionIndex}
        totalQuestions={questions.length}
        submittedAnswer={currentUserAnswer}
        answeredCount={currentQuestionAnswers.length}
        totalPlayers={activePlayers.length}
        onSubmitAnswer={(answer) => sendGame({ _tag: "SubmitAnswer", ...answer })}
      >
        {#snippet heroWrapper(hero)}
          <section class="quiz-stage-bleed">
            <div class="quiz-stage-bleed__inner quiz-stage__grid">
              <div class="quiz-stage__main">
                {@render hero()}
              </div>
              <aside class="quiz-stage__rail">
                <PresenceRail mode="answered" layout="rail" items={playingRailItems} />
              </aside>
            </div>
          </section>
        {/snippet}
        {#snippet betweenHeroAndBody()}
          <div class="quiz-stage__strip">
            <PresenceRail mode="answered" layout="strip" items={playingRailItems} />
          </div>
        {/snippet}
      </QuizPlayingPhase>
    </GamePhase>
  {:else if status === "round-ended"}
    <GamePhase status="round-ended" class="quiz-stage quiz-stage--ended">
      <section class="quiz-stage-bleed quiz-stage-bleed--ended">
        <div class="quiz-stage-bleed__inner quiz-stage__grid">
          <div class="quiz-stage__main">
            <section
              class="quiz-ended-hero"
              aria-label={m.game_quiz_ended_title()}
            >
              <header class="quiz-ended-hero__top">
                <PublicKicker>{m.game_quiz_ended_kicker()}</PublicKicker>
              </header>
              <h1 class="quiz-ended-hero__title">{m.game_quiz_ended_title()}</h1>
              <p class="quiz-ended-hero__copy">{m.game_quiz_ended_copy()}</p>
            </section>
          </div>
          <aside class="quiz-stage__rail">
            <PresenceRail
              mode="standings"
              layout="rail"
              items={standingsRailItems}
            />
          </aside>
        </div>
      </section>

      <div class="quiz-stage__grid quiz-stage__grid--body">
        <div class="quiz-stage__main">
          <div class="quiz-stage__strip">
            <PresenceRail
              mode="standings"
              layout="strip"
              items={standingsRailItems}
            />
          </div>

          {#if teamMode === "teams" && teamScoreEntries.length > 0}
            <TeamScoreboard teams={teamScoreEntries} />
          {:else}
            <Scoreboard
              entries={scoreEntries}
              title={m.game_quiz_ended_breakdown_title()}
            />
          {/if}

          {#if isAdmin}
            <GameCommandRow class="quiz-ended-actions">
              <Button onclick={() => sendGame({ _tag: "NextRound" })} size="lg">
                {m.game_next_round_button()}
              </Button>
            </GameCommandRow>
          {/if}
        </div>
      </div>
    </GamePhase>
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
{/key}

<style>
  /* The whole quiz stage is a 2-col grid at xl+; single column otherwise. */

  .quiz-stage__grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.4rem;
    min-width: 0;
  }

  @media (min-width: 1280px) {
    .quiz-stage__grid {
      grid-template-columns: minmax(0, 1fr) 22rem;
      gap: 1.5rem;
      align-items: start;
    }
  }

  @media (min-width: 1536px) {
    .quiz-stage__grid {
      grid-template-columns: minmax(0, 56rem) 24rem;
    }
  }

  .quiz-stage__main {
    display: flex;
    flex-direction: column;
    gap: 1.2rem;
    min-width: 0;
    /* sub-stagger: main column rides between hero (80ms) and rail (260ms) */
  }

  @media (min-width: 1024px) {
    .quiz-stage__main {
      gap: 1.4rem;
    }
  }

  /* Strip presence rail — only visible at lg (no rail column). */
  .quiz-stage__strip {
    display: none;
  }

  @media (min-width: 1024px) and (max-width: 1279px) {
    .quiz-stage__strip {
      display: block;
    }
  }

  /* Rail column — visible at xl+. */
  .quiz-stage__rail {
    display: none;
    min-width: 0;
    /* sub-stagger: rail = 260ms beat */
    opacity: 0;
    transform: translateX(8px);
    animation: quiz-rail-rise 480ms cubic-bezier(0.22, 1, 0.36, 1) 260ms both;
  }

  @media (min-width: 1280px) {
    .quiz-stage__rail {
      display: block;
    }
  }

  /* Viewport-spanning bleed wrapper — anchored on .room-page's centered
     container so the broadcast band's center IS the viewport's center.
     At lg+ the wrapper carries the dark surface; mobile keeps the hero
     as its own self-contained card. */
  .quiz-stage-bleed {
    position: relative;
    color: #fff;
  }

  @media (min-width: 1024px) {
    .quiz-stage-bleed {
      width: 100vw;
      margin-left: calc(50% - 50vw);
      background:
        radial-gradient(circle at 86% 18%, rgba(84, 224, 212, 0.18), transparent 28rem),
        radial-gradient(circle at 14% 88%, rgba(245, 215, 92, 0.1), transparent 28rem),
        linear-gradient(145deg, #18181c 0%, #101014 58%, #07080a 100%);
      border-block: 1px solid rgba(255, 255, 255, 0.08);
      box-shadow: 0 24px 70px rgba(16, 16, 20, 0.22);
    }

    .quiz-stage-bleed--ended {
      background:
        radial-gradient(circle at 88% 22%, rgba(255, 154, 75, 0.22), transparent 28rem),
        radial-gradient(circle at 12% 92%, rgba(245, 215, 92, 0.12), transparent 28rem),
        linear-gradient(145deg, #18181c 0%, #101014 58%, #07080a 100%);
    }
  }

  .quiz-stage-bleed__inner {
    width: 100%;
  }

  @media (min-width: 1024px) {
    .quiz-stage-bleed__inner {
      max-width: 78rem;
      margin-inline: auto;
      padding: 1.5rem clamp(1.5rem, 5vw, 3rem) 2rem;
    }
  }

  @media (min-width: 1536px) {
    .quiz-stage-bleed__inner {
      max-width: 86rem;
    }
  }

  /* Body grid below the bleed band — single column (rail is already inside
     the bleed above). */
  .quiz-stage__grid--body {
    grid-template-columns: minmax(0, 1fr);
  }

  @media (min-width: 1280px) {
    .quiz-stage__grid--body {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  @media (min-width: 1536px) {
    .quiz-stage__grid--body {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  /* Round-ended hero — dark on mobile (self-contained card), transparent
     at lg+ where the bleed wrapper owns the surface. */
  .quiz-ended-hero {
    position: relative;
    display: grid;
    gap: 0.6rem;
    padding: clamp(1.15rem, 2.8vw, 1.6rem);
    color: #fff;
    background:
      radial-gradient(circle at 88% 22%, rgba(255, 154, 75, 0.22), transparent 14rem),
      radial-gradient(circle at 12% 92%, rgba(245, 215, 92, 0.12), transparent 14rem),
      linear-gradient(145deg, #18181c 0%, #101014 58%, #07080a 100%);
    border: 1px solid rgba(255, 255, 255, 0.13);
    border-radius: var(--radius);
    box-shadow: 0 24px 70px rgba(16, 16, 20, 0.22);
    /* sub-stagger: hero = 80ms */
    opacity: 0;
    transform: scale(0.985);
    animation: quiz-hero-rise-ended 520ms cubic-bezier(0.22, 1, 0.36, 1) 80ms both;
  }

  @media (min-width: 1024px) {
    .quiz-ended-hero {
      padding: 1rem 0 0;
      gap: 1.85rem;
      background: transparent;
      border: none;
      box-shadow: none;
      border-radius: 0;
    }
  }

  :global(.quiz-ended-hero .public-kicker) {
    color: rgba(255, 255, 255, 0.74);
    background: rgba(255, 255, 255, 0.06);
    border-color: rgba(255, 255, 255, 0.12);
  }

  :global(.quiz-ended-hero .public-kicker::before) {
    background: #ff9a4b;
    box-shadow: 0 0 0 3px rgba(255, 154, 75, 0.18);
  }

  .quiz-ended-hero__top {
    margin: 0;
  }

  .quiz-ended-hero__title {
    margin: 0;
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2rem, 5.4vw, 2.6rem);
    font-weight: 680;
    line-height: 1;
    letter-spacing: 0;
    /* sub-stagger: display title = 180ms */
    opacity: 0;
    transform: translateY(18px);
    animation: quiz-question-rise 540ms cubic-bezier(0.22, 1, 0.36, 1) 180ms both;
  }

  @media (min-width: 1024px) {
    .quiz-ended-hero__title {
      font-size: clamp(2.6rem, 4.6vw, 3.4rem);
      line-height: 1;
    }
  }

  .quiz-ended-hero__copy {
    margin: 0;
    max-width: 36ch;
    color: rgba(255, 255, 255, 0.7);
    font-size: 0.96rem;
    line-height: 1.55;
  }

  @media (min-width: 1024px) {
    .quiz-ended-hero__copy {
      font-size: 1.02rem;
      max-width: 40ch;
    }
  }

  :global(.quiz-ended-actions) {
    margin-top: 0.4rem;
  }

  @keyframes quiz-hero-rise-ended {
    from {
      opacity: 0;
      transform: scale(0.985);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes quiz-question-rise {
    from {
      opacity: 0;
      transform: translateY(18px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes quiz-rail-rise {
    from {
      opacity: 0;
      transform: translateX(8px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .quiz-stage__rail,
    .quiz-ended-hero,
    .quiz-ended-hero__title {
      opacity: 1;
      transform: none;
      animation: none;
    }
  }
</style>
